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
        """Enforces schema validation and type safety on the new JD match output."""
        if not isinstance(data, dict):
            return None
            
        validated = {}
        
        # 1. Match score
        try:
            val = int(float(data.get("jd_match_score", 0)))
            validated["jd_match_score"] = max(0, min(100, val))
        except (ValueError, TypeError):
            validated["jd_match_score"] = 50

        # 2. Text fields
        validated["match_level"] = str(data.get("match_level", "Good Match")).strip()
        validated["role_inferred"] = str(data.get("role_inferred", "AI/ML Engineer")).strip()
        validated["summary"] = str(data.get("summary", "Your resume has been analyzed.")).strip()

        # 3. Requirement Lists (Core, Preferred, Bonus)
        for list_key in ["core_requirements", "preferred_skills", "bonus_skills"]:
            raw_list = data.get(list_key, [])
            validated_list = []
            if isinstance(raw_list, list):
                for item in raw_list:
                    if isinstance(item, dict):
                        validated_list.append({
                            "skill": str(item.get("skill", "")).strip(),
                            "status": str(item.get("status", "missing")).strip(),
                            "matched_with": str(item.get("matched_with", "")) if item.get("matched_with") else None,
                            "evidence": str(item.get("evidence", "None")).strip()
                        })
            validated[list_key] = validated_list

        # 4. Coverage
        cov = data.get("skill_coverage", {})
        if not isinstance(cov, dict):
            cov = {}
        core_val = cov.get("core") or data.get("core_coverage") or data.get("core")
        pref_val = cov.get("preferred") or data.get("preferred_coverage") or data.get("preferred")
        bonus_val = cov.get("bonus") or data.get("bonus_coverage") or data.get("bonus")

        # Dynamic fallback calculation if keys are missing or 0
        core_reqs = validated.get("core_requirements", [])
        pref_skills = validated.get("preferred_skills", [])
        bon_skills = validated.get("bonus_skills", [])

        if not core_val and core_reqs:
            core_val = int((sum(1 for x in core_reqs if x["status"] != "missing") / len(core_reqs)) * 100)
        if not pref_val and pref_skills:
            pref_val = int((sum(1 for x in pref_skills if x["status"] != "missing") / len(pref_skills)) * 100)
        if not bonus_val and bon_skills:
            bonus_val = int((sum(1 for x in bon_skills if x["status"] != "missing") / len(bon_skills)) * 100)

        validated["skill_coverage"] = {
            "core": max(0, min(100, int(float(core_val or 0)))),
            "preferred": max(0, min(100, int(float(pref_val or 0)))),
            "bonus": max(0, min(100, int(float(bonus_val or 0))))
        }

        # 5. Prioritized recommendations
        rec_p = data.get("recommendations_prioritized", {})
        validated["recommendations_prioritized"] = {
            "high": [str(x).strip() for x in rec_p.get("high", [])] if isinstance(rec_p, dict) and isinstance(rec_p.get("high"), list) else [],
            "medium": [str(x).strip() for x in rec_p.get("medium", [])] if isinstance(rec_p, dict) and isinstance(rec_p.get("medium"), list) else [],
            "low": [str(x).strip() for x in rec_p.get("low", [])] if isinstance(rec_p, dict) and isinstance(rec_p.get("low"), list) else []
        }

        # 6. Legacy compatibility lists
        list_fields = ["matching_keywords", "missing_keywords", "strengths", "weaknesses", "recommendations"]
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
        using dynamic classification, weighted scoring, and evidence location mapping.
        """
        prompt = resume_prompts.JD_CLASSIFICATION_AND_MATCH_USER_PROMPT.format(
            resume_text=resume_text,
            job_description=job_description
        )
        system_prompt = resume_prompts.JD_CLASSIFICATION_AND_MATCH_SYSTEM_PROMPT

        # Try generating LLM completion in JSON mode
        response = groq_client.generate_completion(
            prompt=prompt,
            system_prompt=system_prompt,
            response_format={"type": "json_object"},
            model=groq_client.get_model_for_task("reasoning_heavy")
        )

        if response:
            parsed = self._clean_and_parse_json(response)
            if parsed:
                validated = self._validate_jd_match_data(parsed)
                if validated:
                    return validated

        # Fallback to heuristics in development / if key is missing or invalid
        return self._fallback_jd_match(resume_text, job_description)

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
        """
        Heuristic-based JD matching fallback that outputs the exact new structured format 
        if LLM is unavailable, analyzing dynamic keywords and evidence in the text.
        """
        resume_lower = resume_text.lower()
        jd_lower = job_description.lower()

        # Simple keywords dictionary representing job families
        families = {
            "AI/ML Engineer": ["python", "machine learning", "scikit-learn", "tensorflow", "pytorch", "data processing", "generative ai", "llm", "rag", "docker", "git", "aws", "kubernetes"],
            "Backend Developer": ["python", "django", "postgresql", "rest api", "sql", "git", "docker", "aws", "redis", "celery", "mysql"],
            "Full Stack Developer": ["javascript", "react", "html", "css", "nodejs", "git", "sql", "python", "django", "typescript"],
            "DevOps Engineer": ["aws", "docker", "kubernetes", "git", "ci/cd", "linux", "terraform", "bash", "nginx"],
            "Software Engineer": ["python", "java", "c++", "git", "sql", "data structures", "algorithms", "docker", "ci/cd", "agile", "testing", "linux"]
        }

        # Infer job family based on keyword overlap
        inferred_role = "Software Engineer"
        max_overlap = -1
        for role, keywords in families.items():
            overlap = sum(1 for kw in keywords if kw in jd_lower)
            if overlap > max_overlap:
                max_overlap = overlap
                inferred_role = role

        # Get list of keywords for this inferred role
        role_keywords = families.get(inferred_role, ["python", "git", "sql", "javascript", "docker", "aws", "data structures", "algorithms", "testing", "agile", "linux", "c++"])
        
        # Classify them into Core, Preferred, Bonus dynamically
        core_list = role_keywords[:5]
        preferred_list = role_keywords[5:9]
        bonus_list = role_keywords[9:]

        def evaluate_skill(skill):
            skill_lower = skill.lower()
            if skill_lower not in resume_lower:
                return "missing", "None", None

            # Determine evidence level by looking for projects / experience contexts
            evidence = "Skills section"
            # Very simple heuristics to check if the skill is near words like "experience" or "projects"
            experience_keywords = ["experience", "work", "developer at", "engineer at", "internship", "employment"]
            project_keywords = ["project", "developed", "built", "implemented", "designed"]
            
            # Find index of skill
            idx = resume_lower.find(skill_lower)
            # Take a small window around it to see context
            window = resume_lower[max(0, idx - 100):min(len(resume_lower), idx + 100)]
            
            if any(w in window for w in experience_keywords):
                evidence = "Work Experience"
            elif any(w in window for w in project_keywords):
                evidence = "Projects"
            elif "certif" in window or "license" in window:
                evidence = "Certifications"

            # Check if semantic match (just checking for short version vs long version)
            status = "exact"
            if skill_lower == "generative ai" and "genai" in resume_lower:
                status = "semantic"
            elif skill_lower == "rag" and "retrieval augmented" in resume_lower:
                status = "semantic"
            elif skill_lower == "tensorflow" and "pytorch" in resume_lower:
                status = "related"
            elif skill_lower == "postgresql" and "mysql" in resume_lower:
                status = "related"

            return status, evidence, skill

        # Match skills in each category
        core_requirements = []
        core_matched = 0
        for skill in core_list:
            status, evidence, matched_with = evaluate_skill(skill)
            if status != "missing":
                core_matched += 1
            core_requirements.append({
                "skill": skill.capitalize(),
                "status": status,
                "matched_with": matched_with.capitalize() if matched_with else None,
                "evidence": evidence
            })

        preferred_skills = []
        pref_matched = 0
        for skill in preferred_list:
            status, evidence, matched_with = evaluate_skill(skill)
            if status != "missing":
                pref_matched += 1
            preferred_skills.append({
                "skill": skill.capitalize(),
                "status": status,
                "matched_with": matched_with.capitalize() if matched_with else None,
                "evidence": evidence
            })

        bonus_skills = []
        bonus_matched = 0
        for skill in bonus_list:
            status, evidence, matched_with = evaluate_skill(skill)
            if status != "missing":
                bonus_matched += 1
            bonus_skills.append({
                "skill": skill.capitalize(),
                "status": status,
                "matched_with": matched_with.capitalize() if matched_with else None,
                "evidence": evidence
            })

        # Calculate weighted scoring
        core_pct = int((core_matched / len(core_list)) * 100) if core_list else 0
        pref_pct = int((pref_matched / len(preferred_list)) * 100) if preferred_list else 0
        bonus_pct = int((bonus_matched / len(bonus_list)) * 100) if bonus_list else 0

        # Weighted match score
        jd_match_score = int((core_pct * 0.65) + (pref_pct * 0.25) + (bonus_pct * 0.10))

        match_level = "Action Required"
        if jd_match_score >= 80:
            match_level = "Excellent Match"
        elif jd_match_score >= 60:
            match_level = "Good Match"
        elif jd_match_score >= 40:
            match_level = "Fair Match"

        # Prioritized recommendations
        high_recs = []
        med_recs = []
        low_recs = []
        for req in core_requirements:
            if req["status"] == "missing":
                high_recs.append(f"Strengthen evidence of {req['skill']} by adding a project showing algorithm and evaluation metrics.")
        for req in preferred_skills:
            if req["status"] == "missing":
                med_recs.append(f"Add {req['skill']} experience if you have used it in software applications.")
        for req in bonus_skills:
            if req["status"] == "missing":
                low_recs.append(f"Consider exploring {req['skill']} to expand your profile for advanced roles.")

        if not high_recs:
            high_recs.append("Quantify your project results by adding clear business metrics (e.g. latency, cost).")

        summary = f"Your resume shows a {match_level} for the inferred {inferred_role} role. You have matched {core_matched} of {len(core_list)} core requirements. Main areas of improvement are in: {', '.join([r['skill'] for r in core_requirements if r['status'] == 'missing'])}."

        # Compile flat recommendations
        flat_recs = high_recs[:2] + med_recs[:1] + low_recs[:1]

        matching_keywords = [r["skill"] for r in core_requirements + preferred_skills + bonus_skills if r["status"] != "missing"]
        missing_keywords = [r["skill"] for r in core_requirements + preferred_skills + bonus_skills if r["status"] == "missing"]

        return {
            "jd_match_score": jd_match_score,
            "match_level": match_level,
            "role_inferred": inferred_role,
            "core_requirements": core_requirements,
            "preferred_skills": preferred_skills,
            "bonus_skills": bonus_skills,
            "skill_coverage": {
                "core": core_pct,
                "preferred": pref_pct,
                "bonus": bonus_pct
            },
            "summary": summary,
            "recommendations_prioritized": {
                "high": high_recs,
                "medium": med_recs,
                "low": low_recs
            },
            "matching_keywords": matching_keywords,
            "missing_keywords": missing_keywords,
            "strengths": [f"Demonstrated core proficiency in {s}" for s in matching_keywords[:3]],
            "weaknesses": [f"Lacks requirement for {s}" for s in missing_keywords[:3]],
            "recommendations": flat_recs
        }
