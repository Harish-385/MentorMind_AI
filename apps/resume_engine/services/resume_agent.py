import os
import json
import PyPDF2
import docx
from core import groq_client
from core.prompts import resume_prompts
from core.rag.retriever import RAGRetriever

class ResumeAgent:
    """
    ResumeAgent handles document parsing, ATS resume evaluation, job description comparison, 
    and career preparation recommendations using Groq LLM completions.
    """

    def parse_resume(self, file_path_or_obj):
        """
        Parses resume text from a PDF, DOCX, or text file.
        Accepts a local file path (string) or an uploaded file-like object.
        """
        text = ""
        # 1. If it's a string file path
        if isinstance(file_path_or_obj, str):
            if not os.path.exists(file_path_or_obj):
                raise FileNotFoundError(f"Resume file not found at: {file_path_or_obj}")
                
            ext = os.path.splitext(file_path_or_obj)[1].lower()
            if ext == ".pdf":
                text = self._parse_pdf_file(file_path_or_obj)
            elif ext == ".docx":
                text = self._parse_docx_file(file_path_or_obj)
            else:
                with open(file_path_or_obj, "r", encoding="utf-8", errors="ignore") as f:
                    text = f.read()
        else:
            # 2. If it's a file-like stream object (such as InMemoryUploadedFile)
            try:
                file_path_or_obj.seek(0)
            except Exception:
                pass
            filename = getattr(file_path_or_obj, "name", "").lower()
            if filename.endswith(".pdf"):
                text = self._parse_pdf_stream(file_path_or_obj)
            elif filename.endswith(".docx"):
                text = self._parse_docx_stream(file_path_or_obj)
            else:
                try:
                    text = file_path_or_obj.read().decode("utf-8", errors="ignore")
                except AttributeError:
                    # Fallback if it's already a text stream or bytes stream
                    data = file_path_or_obj.read()
                    if isinstance(data, bytes):
                        text = data.decode("utf-8", errors="ignore")
                    else:
                        text = str(data)
                        
        return text.strip()

    def _parse_pdf_file(self, path):
        text = ""
        with open(path, "rb") as f:
            reader = PyPDF2.PdfReader(f)
            for page in reader.pages:
                page_text = page.extract_text()
                if page_text:
                    text += page_text + "\n"
        return text

    def _parse_pdf_stream(self, file_obj):
        text = ""
        reader = PyPDF2.PdfReader(file_obj)
        for page in reader.pages:
            page_text = page.extract_text()
            if page_text:
                text += page_text + "\n"
        return text

    def _parse_docx_file(self, path):
        doc = docx.Document(path)
        return "\n".join([p.text for p in doc.paragraphs])

    def _parse_docx_stream(self, file_obj):
        doc = docx.Document(file_obj)
        return "\n".join([p.text for p in doc.paragraphs])

    def _clean_and_parse_json(self, raw_response):
        """Strips markdown code block wrappers and parses JSON robustly."""
        if not raw_response:
            return None
        text = raw_response.strip()
        # Remove markdown JSON wrappers if present
        if text.startswith("```"):
            # find first newline
            first_nl = text.find("\n")
            if first_nl != -1:
                text = text[first_nl:].strip()
            # remove trailing backticks
            if text.endswith("```"):
                text = text[:-3].strip()
        
        try:
            return json.loads(text)
        except Exception as e:
            print(f"[ResumeAgent] Strict Validation: Failed to parse raw JSON: {e}")
            return None

    def _validate_analysis_data(self, data):
        """Enforces schema validation and type safety on analysis output."""
        if not isinstance(data, dict):
            return None
            
        validated = {}
        
        # Validate scores
        for score_key in ["ats_score", "resume_score"]:
            val = data.get(score_key, 0)
            try:
                val = int(float(val))
                val = max(0, min(100, val))
            except (ValueError, TypeError):
                val = 50  # Sensible fallback score
            validated[score_key] = val
            
        # Validate list of strings fields
        list_fields = [
            "strengths", "weaknesses", "recommendations", 
            "detected_skills", "missing_skills", "recommended_skills"
        ]
        for list_key in list_fields:
            raw_list = data.get(list_key, [])
            if not isinstance(raw_list, list):
                raw_list = [str(raw_list)] if raw_list else []
            else:
                raw_list = [str(item).strip() for item in raw_list if item is not None]
            validated[list_key] = raw_list
            
        return validated

    def _validate_jd_match_data(self, data):
        """Enforces schema validation and type safety on JD match output."""
        if not isinstance(data, dict):
            return None
            
        validated = {}
        
        # Validate score
        score_key = "jd_match_score"
        val = data.get(score_key, 0)
        try:
            val = int(float(val))
            val = max(0, min(100, val))
        except (ValueError, TypeError):
            val = 50
        validated[score_key] = val
        
        # Validate list of strings fields
        list_fields = [
            "matching_keywords", "missing_keywords", 
            "strengths", "weaknesses", "recommendations"
        ]
        for list_key in list_fields:
            raw_list = data.get(list_key, [])
            if not isinstance(raw_list, list):
                raw_list = [str(raw_list)] if raw_list else []
            else:
                raw_list = [str(item).strip() for item in raw_list if item is not None]
            validated[list_key] = raw_list
            
        return validated

    def _load_kb_context(self, query="resume ATS guidelines resume tips"):
        """
        Loads the knowledge base documents from Postgres RAG db or knowledge_base/resume/ fallback.
        """
        try:
            retriever = RAGRetriever()
            context = retriever.retrieve_context(query=query, source_type="resume", k=4)
            if context:
                return context
        except Exception as e:
            print(f"[ResumeAgent] RAG retrieval failed: {e}")

        # Fallback to local files with caching
        from django.core.cache import cache
        cache_key = "resume_guidebook_kb_fallback_text"
        cached_text = cache.get(cache_key)
        if cached_text:
            return cached_text

        kb_text = ""
        try:
            base_dir = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
            kb_dir = os.path.join(base_dir, "knowledge_base", "resume")
            if os.path.exists(kb_dir):
                for filename in os.listdir(kb_dir):
                    if filename.endswith(".pdf"):
                        path = os.path.join(kb_dir, filename)
                        try:
                            extracted = self._parse_pdf_file(path)
                            if extracted:
                                kb_text += f"\n--- Guide: {filename} ---\n{extracted.strip()}\n"
                        except Exception as ex:
                            print(f"[ResumeAgent] Error parsing KB file {filename}: {ex}")
        except Exception as e:
            print(f"[ResumeAgent] Error listing KB directory: {e}")
        
        if kb_text:
            cache.set(cache_key, kb_text, 86400) # cache for 24 hours
        return kb_text

    def analyze_resume(self, resume_text, target_role=None):
        """
        Evaluates resume text, calculating ATS scores, resume scores, strengths, weaknesses, 
        and skill gaps. Uses Groq LLM if API Key is configured, otherwise executes the rule-based fallback.
        """
        if not target_role:
            target_role = "General Student"

        kb_text = self._load_kb_context()
        prompt = resume_prompts.RESUME_ANALYSIS_USER_PROMPT.format(
            target_role=target_role,
            kb_context=kb_text,
            resume_text=resume_text
        )
        system_prompt = resume_prompts.RESUME_ANALYSIS_SYSTEM_PROMPT

        # Try generating LLM completion in JSON mode
        response = groq_client.generate_completion(
            prompt=prompt,
            system_prompt=system_prompt,
            response_format={"type": "json_object"},
            model=groq_client.get_model_for_task("chat_quality")
        )

        if response:
            parsed = self._clean_and_parse_json(response)
            if parsed:
                validated = self._validate_analysis_data(parsed)
                if validated:
                    return validated

        # Fallback to heuristics in development / if key is missing or invalid
        return self._fallback_analysis(resume_text, target_role)

    def compare_with_jd(self, resume_text, job_description, detected_skills=None):
        """
        Compares resume text against a specific job description to compute a matching index
        using intelligent semantic skill recognition, alias normalization, and graph relationship check.
        """
        from apps.resume_engine.services.semantic_matcher import (
            extract_skills_from_jd,
            extract_skills_from_resume_text,
            match_skills_pipeline
        )
        
        # 1. Extract required skills from the job description
        required_skills = extract_skills_from_jd(job_description)
        
        # 2. Get student's skills
        if not detected_skills:
            detected_skills = extract_skills_from_resume_text(resume_text)
            
        # 3. Match skills using our semantic matcher pipeline
        match_results = match_skills_pipeline(required_skills, detected_skills)
        
        # 4. Map output to be compatible with both Phase 6 requirements and existing frontend layout keys
        compatibility_score = match_results["compatibility_score"]
        
        # Build matching and missing keywords list for frontend compatibility
        matching_keywords = []
        for s in match_results["matched_skills"]:
            # extract original skill name from display: "Python (Matched exactly)" -> "Python"
            name = s.split(" (")[0]
            matching_keywords.append(name)
        for s in match_results["semantic_matches"]:
            name = s.split(" (")[0]
            matching_keywords.append(name)
            
        missing_keywords = match_results["missing_skills"]
        
        # Prepare response
        return {
            "jd_match_score": compatibility_score,
            "compatibility_score": compatibility_score,
            "insufficient_data": match_results.get("insufficient_data", False),
            "matching_keywords": matching_keywords,
            "missing_keywords": missing_keywords,
            "matched_skills": match_results["matched_skills"],
            "semantic_matches": match_results["semantic_matches"],
            "partially_matched_skills": match_results["partially_matched_skills"],
            "missing_skills": match_results["missing_skills"],
            "scores_breakdown": match_results["scores_breakdown"],
            "strengths": [f"Good alignment on required skill: {kw}" for kw in matching_keywords[:3]] or ["Matches base resume structure."],
            "weaknesses": [f"Lacks key job requirement: {kw}" for kw in missing_keywords[:3]] or ["Aligned on core required keywords."],
            "recommendations": [f"Acquire skills in {kw} to close active gaps." for kw in missing_keywords[:2]]
        }

    def generate_recommendations(self, resume_text, target_role=None, job_description=None):
        """
        Compiles actionable optimization tips based on resume evaluation and optional JD matching.
        """
        analysis = self.analyze_resume(resume_text, target_role)
        recommendations = analysis.get("recommendations", [])

        if job_description:
            match_data = self.compare_with_jd(resume_text, job_description)
            jd_recs = match_data.get("recommendations", [])
            recommendations.extend(jd_recs)

        # Remove duplicates while preserving list formatting
        seen = set()
        unique_recs = []
        for r in recommendations:
            if r not in seen:
                seen.add(r)
                unique_recs.append(r)
        return unique_recs

    def _fallback_analysis(self, resume_text, target_role):
        """
        A robust NLP keyword-matching heuristic engine that provides realistic mock evaluations 
        when the Groq API client is not configured.
        """
        resume_lower = resume_text.lower()
        
        # Simple technical keyword dictionaries
        skills_db = {
            "react", "javascript", "html", "css", "django", "python", "postgresql", 
            "git", "docker", "ci/cd", "typescript", "unit testing", "rest api", 
            "kubernetes", "aws", "nodejs", "sql", "java", "c++"
        }
        
        detected = [skill for skill in skills_db if skill in resume_lower]
        missing = [skill for skill in skills_db if skill not in resume_lower]

        # Calculate scores based on matching keywords density
        ats_score = 45 + len(detected) * 2
        ats_score = min(ats_score, 88)
        
        # Slight variation for resume layout/completeness score
        resume_score = ats_score - 2

        # Strengths
        strengths = [
            "Good structure with clear separation between Education, Projects, and Skills.",
            "Includes active contact links and professional identifiers."
        ]
        if len(detected) >= 5:
            strengths.append(f"Demonstrates functional familiarity with modern web tools suitable for {target_role} fields.")
        if "git" in detected:
            strengths.append("Mentions project control systems (Git/Github) representing team workflow readiness.")

        # Weaknesses
        weaknesses = []
        if len(detected) < 4:
            weaknesses.append("Very low density of core technical industry keywords.")
        if "docker" not in detected and "ci/cd" not in detected:
            weaknesses.append("Lack of cloud orchestration or CI/CD automated deployment references.")
        if "unit testing" not in detected:
            weaknesses.append("No testing framework (e.g., PyTest, Jest) is mentioned in software development logs.")
            
        # Recommendations
        recommendations = [
            "Quantify project contributions by incorporating numeric metrics (e.g. 'boosted UI responsiveness by 25%', 'reduced api latency by 150ms').",
            "Rewrite passive experience points using active verbs like 'Designed', 'Orchestrated', and 'Optimized' instead of 'Responsible for'."
        ]
        
        # Add dynamic recommendations based on missing skills
        for item in missing[:2]:
            recommendations.append(f"Acquire skills in {item.capitalize()} and describe a hands-on project using it to close active gaps.")

        return {
            "ats_score": ats_score,
            "resume_score": resume_score,
            "strengths": strengths,
            "weaknesses": weaknesses,
            "recommendations": recommendations,
            "detected_skills": [s.capitalize() for s in detected],
            "missing_skills": [m.capitalize() for m in missing],
            "recommended_skills": [m.capitalize() for m in missing[:3]]
        }

    def _fallback_jd_match(self, resume_text, job_description):
        """Heuristics-based JD matching fallback."""
        resume_lower = resume_text.lower()
        jd_lower = job_description.lower()

        core_terms = [
            "react", "python", "django", "javascript", "typescript", "docker", "aws", 
            "kubernetes", "sql", "git", "rest api", "testing", "agile", "nosql", "css"
        ]

        jd_keywords = [term for term in core_terms if term in jd_lower]
        matching = [m for m in jd_keywords if m in resume_lower]
        missing = [m for m in jd_keywords if m not in resume_lower]

        if not jd_keywords:
            match_score = 45
        else:
            match_score = int((len(matching) / len(jd_keywords)) * 100)
            if missing:
                penalty = len(missing) * 4
                match_score = max(0, match_score - penalty)
            if missing and match_score > 85:
                match_score = 85

        strengths = []
        if matching:
            strengths.append(f"Good keyword alignment for: {', '.join([m.capitalize() for m in matching[:3]])}.")
        else:
            strengths.append("Matches base resume structure but overlaps zero direct technical descriptors.")

        weaknesses = []
        if missing:
            weaknesses.append(f"Missing core job requirements: {', '.join([m.capitalize() for m in missing[:3]])}.")
        else:
            weaknesses.append("High alignment on all core keywords parsed from the job description.")

        recommendations = []
        for m in missing[:2]:
            recommendations.append(f"Update your projects descriptions to highlight any academic or self-study projects involving {m.capitalize()}.")

        return {
            "jd_match_score": match_score,
            "matching_keywords": [m.capitalize() for m in matching],
            "missing_keywords": [m.capitalize() for m in missing],
            "strengths": strengths,
            "weaknesses": weaknesses,
            "recommendations": recommendations
        }
