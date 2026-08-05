import os
import json
import logging
from django.conf import settings
from ..models import SkillMaster, SkillAlias
from core.groq_client import generate_completion, get_model_for_task

logger = logging.getLogger(__name__)

# Global singleton for sentence-transformers model
_TRANSFORMERS_MODEL = None

def get_sentence_transformers_model():
    """
    Singleton loader for SentenceTransformer model to avoid multiple instantiations.
    """
    global _TRANSFORMERS_MODEL
    if _TRANSFORMERS_MODEL is None:
        try:
            from sentence_transformers import SentenceTransformer
            logger.info("Loading SentenceTransformer model 'all-MiniLM-L6-v2'...")
            # Disable symlinks warning in Windows if applicable
            os.environ["HF_HUB_DISABLE_SYMLINKS_WARNING"] = "1"
            _TRANSFORMERS_MODEL = SentenceTransformer("all-MiniLM-L6-v2")
        except Exception as e:
            logger.error(f"[SemanticMatcher] Failed to load SentenceTransformer: {e}")
            _TRANSFORMERS_MODEL = None
    return _TRANSFORMERS_MODEL

def compute_cosine_similarity(text1, text2):
    """
    Computes cosine similarity between two text inputs using the loaded model.
    Falls back to a simple case-insensitive jaccard word overlap similarity if model loading fails.
    """
    model = get_sentence_transformers_model()
    if not model:
        t1, t2 = text1.lower().strip(), text2.lower().strip()
        if t1 == t2:
            return 1.0
        w1, w2 = set(t1.split()), set(t2.split())
        intersection = w1.intersection(w2)
        union = w1.union(w2)
        return len(intersection) / len(union) if union else 0.0

    try:
        emb1 = model.encode(text1, convert_to_tensor=True)
        emb2 = model.encode(text2, convert_to_tensor=True)
        from sentence_transformers.util import cos_sim
        return float(cos_sim(emb1, emb2)[0][0])
    except Exception as e:
        logger.error(f"[SemanticMatcher] Similarity computation failed: {e}")
        return 0.0

def normalize_skill(skill_name):
    """
    Normalizes any input skill name to a canonical SkillMaster name.
    1. Case-insensitive exact match in SkillMaster.
    2. Case-insensitive exact match in SkillAlias.
    3. High-confidence semantic embedding match (threshold >= 0.85).
    """
    if not skill_name:
        return ""

    skill_cleaned = skill_name.strip()
    
    # 1. Direct exact match in SkillMaster (case-insensitive)
    master_match = SkillMaster.objects.filter(name__iexact=skill_cleaned).first()
    if master_match:
        return master_match.name

    # 2. Exact match in SkillAlias (case-insensitive)
    alias_match = SkillAlias.objects.filter(alias__iexact=skill_cleaned).first()
    if alias_match:
        return alias_match.skill.name

    # 3. High-confidence semantic embedding match (similarity >= 0.85)
    all_skills = list(SkillMaster.objects.all())
    best_match = None
    best_score = 0.0

    for s in all_skills:
        score = compute_cosine_similarity(skill_cleaned, s.name)
        if score > best_score:
            best_score = score
            best_match = s.name
        
        # Also check aliases for semantic closeness
        for alias_obj in s.aliases.all():
            score_alias = compute_cosine_similarity(skill_cleaned, alias_obj.alias)
            if score_alias > best_score:
                best_score = score_alias
                best_match = s.name

    if best_score >= 0.85 and best_match:
        logger.info(f"[SemanticMatcher] Normalized '{skill_name}' to '{best_match}' semantically (score: {best_score:.2f})")
        return best_match

    return skill_cleaned

def is_descendant_skill(child_name, parent_name):
    """
    Recursively checks if child_name is a subskill/descendant of parent_name in the knowledge graph.
    """
    try:
        child_skill = SkillMaster.objects.get(name=child_name)
    except SkillMaster.DoesNotExist:
        return False

    current = child_skill.parent
    visited = set()
    while current:
        if current.name == parent_name:
            return True
        if current.id in visited:
            break
        visited.add(current.id)
        current = current.parent

    return False

def save_new_alias_if_valid(canonical_name, new_alias):
    """
    Continuous Learning: Automatically saves validated synonyms as new aliases in the database.
    """
    if not canonical_name or not new_alias:
        return False

    canonical_name = canonical_name.strip()
    new_alias = new_alias.strip()

    if canonical_name.lower() == new_alias.lower():
        return False

    try:
        skill = SkillMaster.objects.get(name=canonical_name)
        # Check if alias already exists
        if not SkillAlias.objects.filter(alias__iexact=new_alias).exists() and not SkillMaster.objects.filter(name__iexact=new_alias).exists():
            SkillAlias.objects.create(skill=skill, alias=new_alias)
            logger.info(f"[ContinuousLearning] Saved new alias '{new_alias}' for skill '{canonical_name}'")
            return True
    except SkillMaster.DoesNotExist:
        pass
    return False

def run_llm_verification(required_skills, student_skills):
    """
    Queries LLM as a high-fidelity verifier when embedding similarity is uncertain.
    Returns structured matches matching Phase 5.
    """
    system_prompt = (
        "You are an expert technical recruiting AI. Compare the required job skills with the student's skills.\n"
        "Analyze whether the required skills are satisfied by the student's skills either exactly, "
        "semantically (e.g. PyTorch satisfies Deep Learning, FastAPI is relevant for Backend Development), "
        "or partially (e.g. Machine Learning is a specialization/part of Artificial Intelligence, LangGraph contributes to Agentic AI).\n\n"
        "Identify:\n"
        "- exact_matches: array of objects with keys 'required' and 'matched_with'\n"
        "- semantic_matches: array of objects with keys 'required', 'matched_with', and 'reason'\n"
        "- partial_matches: array of objects with keys 'required', 'matched_with', and 'reason'\n"
        "- missing_skills: array of strings of required skills that have no matches\n\n"
        "Respond strictly with valid JSON. Do not include markdown code block wrappers."
    )

    prompt = (
        f"Required Job Skills: {json.dumps(required_skills)}\n"
        f"Student's Skills: {json.dumps(student_skills)}\n\n"
        "Generate the comparison classification now."
    )

    response = generate_completion(
        prompt=prompt,
        system_prompt=system_prompt,
        response_format={"type": "json_object"},
        model=get_model_for_task("reasoning_heavy")
    )

    fallback = {
        "exact_matches": [],
        "semantic_matches": [],
        "partial_matches": [],
        "missing_skills": required_skills
    }

    if not response:
        return fallback

    try:
        # Clean response if markdown wrappers exist
        text = response.strip()
        if text.startswith("```"):
            first_nl = text.find("\n")
            if first_nl != -1:
                text = text[first_nl:].strip()
            if text.endswith("```"):
                text = text[:-3].strip()

        data = json.loads(text)
        return {
            "exact_matches": data.get("exact_matches", []),
            "semantic_matches": data.get("semantic_matches", []),
            "partial_matches": data.get("partial_matches", []),
            "missing_skills": data.get("missing_skills", [])
        }
    except Exception as e:
        logger.error(f"[SemanticMatcher] Failed to parse LLM verification response: {e}")
        return fallback

def match_skills_pipeline(required_skills, student_skills, threshold=0.70):
    """
    Executes the final skill matching pipeline (Phase 4, 5, 6, 8):
    1. Normalization (Phase 2)
    2. Exact alias/string matching
    3. Semantic embeddings matching (Phase 4)
    4. Graph relationship lookups (Phase 3)
    5. LLM verification for uncertain elements (Phase 5)
    6. Continuous learning updates (Phase 8)
    7. Match scoring based on skill weights (Phase 6)
    """
    # Normalize student skills
    normalized_student = list(set([normalize_skill(s) for s in student_skills if s]))

    exact_matches = []
    semantic_matches = []
    partial_matches = []
    missing_skills = []
    uncertain_required = []

    # Map required skills by canonical names
    normalized_req_map = {}
    for r in required_skills:
        if not r:
            continue
        norm_r = normalize_skill(r)
        normalized_req_map[norm_r] = r

    for norm_r, orig_r in normalized_req_map.items():
        matched = False
        
        # 1. Exact match check
        if norm_r in normalized_student:
            exact_matches.append({
                "required": orig_r,
                "matched_with": orig_r,
                "display": f"{orig_r} (Matched exactly)"
            })
            continue

        # 2. Embedding semantic check
        best_score = 0.0
        best_student_skill = None
        for s in normalized_student:
            score = compute_cosine_similarity(norm_r, s)
            if score > best_score:
                best_score = score
                best_student_skill = s

        if best_score >= threshold:
            semantic_matches.append({
                "required": orig_r,
                "matched_with": best_student_skill,
                "reason": f"Semantic Match (similarity score: {best_score:.2f})",
                "display": f"{orig_r} (Matched semantically with {best_student_skill})"
            })
            # Continuous learning: Save new alias
            save_new_alias_if_valid(norm_r, orig_r)
            continue

        # 3. Graph relationship check (Partial match)
        # Check if student has a child of the required skill (e.g. required: AI, student has: ML)
        partial_candidate = None
        for s in normalized_student:
            if is_descendant_skill(s, norm_r):
                partial_candidate = s
                break

        if partial_candidate:
            partial_matches.append({
                "required": orig_r,
                "matched_with": partial_candidate,
                "reason": f"{partial_candidate} is a specialization of {orig_r}",
                "display": f"{orig_r} (Partially matched: {partial_candidate} is a specialization)"
            })
            continue

        # 4. If similarity is in the uncertain zone (0.50 - threshold), route to LLM
        if best_score >= 0.50:
            uncertain_required.append(orig_r)
        else:
            missing_skills.append(orig_r)

    # 5. LLM verification for uncertain elements
    if uncertain_required:
        llm_results = run_llm_verification(uncertain_required, student_skills)
        
        for item in llm_results.get("exact_matches", []):
            exact_matches.append({
                "required": item["required"],
                "matched_with": item["matched_with"],
                "display": f"{item['required']} (Matched exactly via LLM)"
            })
        
        for item in llm_results.get("semantic_matches", []):
            semantic_matches.append({
                "required": item["required"],
                "matched_with": item["matched_with"],
                "reason": item.get("reason", "Equivalent skill matched via LLM"),
                "display": f"{item['required']} (Matched semantically with {item['matched_with']})"
            })
            # Save synonym
            norm_canonical = normalize_skill(item["matched_with"])
            save_new_alias_if_valid(norm_canonical, item["required"])

        for item in llm_results.get("partial_matches", []):
            partial_matches.append({
                "required": item["required"],
                "matched_with": item["matched_with"],
                "reason": item.get("reason", "Partial matching via LLM verification"),
                "display": f"{item['required']} (Partially matched: {item['matched_with']})"
            })

        for item in llm_results.get("missing_skills", []):
            missing_skills.append(item)

    # Clean duplicates & format output lists
    seen_reqs = set()
    final_exact = []
    for item in exact_matches:
        if item["required"] not in seen_reqs:
            seen_reqs.add(item["required"])
            final_exact.append(item)

    final_semantic = []
    for item in semantic_matches:
        if item["required"] not in seen_reqs:
            seen_reqs.add(item["required"])
            final_semantic.append(item)

    final_partial = []
    for item in partial_matches:
        if item["required"] not in seen_reqs:
            seen_reqs.add(item["required"])
            final_partial.append(item)

    final_missing = []
    for item in missing_skills:
        if item not in seen_reqs and item not in final_missing:
            final_missing.append(item)

    # 6. Skill Match Scoring (Phase 6)
    # Weights retrieval
    total_weight = 0
    earned_weight = 0
    
    # Track weights for each match
    scores_breakdown = []

    def get_skill_weight(skill_name):
        norm = normalize_skill(skill_name)
        try:
            sm = SkillMaster.objects.get(name=norm)
            return sm.weight
        except SkillMaster.DoesNotExist:
            return 10  # Default weight

    for item in final_exact:
        wt = get_skill_weight(item["required"])
        total_weight += wt
        earned_weight += wt
        scores_breakdown.append({"skill": item["required"], "weight": wt, "match_type": "exact", "earned": wt})

    for item in final_semantic:
        wt = get_skill_weight(item["required"])
        total_weight += wt
        earned_weight += wt
        scores_breakdown.append({"skill": item["required"], "weight": wt, "match_type": "semantic", "earned": wt})

    for item in final_partial:
        wt = get_skill_weight(item["required"])
        total_weight += wt
        earned_wt = int(wt * 0.5)  # 50% weight for partial match
        earned_weight += earned_wt
        scores_breakdown.append({"skill": item["required"], "weight": wt, "match_type": "partial", "earned": earned_wt})

    for item in final_missing:
        wt = get_skill_weight(item)
        total_weight += wt
        scores_breakdown.append({"skill": item, "weight": wt, "match_type": "missing", "earned": 0})

    compatibility_score = 0
    if total_weight > 0:
        compatibility_score = int((earned_weight / total_weight) * 100)

    return {
        "compatibility_score": compatibility_score,
        "insufficient_data": total_weight == 0,
        "matched_skills": [item["display"] for item in final_exact],
        "semantic_matches": [f"{item['required']} (via {item['matched_with']}): {item['reason']}" for item in final_semantic],
        "partially_matched_skills": [f"{item['required']} (via {item['matched_with']}): {item['reason']}" for item in final_partial],
        "missing_skills": final_missing,
        "scores_breakdown": scores_breakdown
    }

def extract_skills_from_jd(jd_text):
    """
    Asks the LLM to extract a clean list of required technical and professional skills from the JD.
    """
    system_prompt = (
        "You are an expert recruiter AI. Extract a clean, flat list of all required skills, "
        "technologies, frameworks, databases, and languages mentioned in the following Job Description.\n"
        "If the text is brief (e.g. just a job title or a one-line summary) and doesn't explicitly list "
        "technologies, infer the typical, industry-standard skills expected for that role/title instead of "
        "returning an empty list.\n"
        "Return a JSON object with a single key 'required_skills' containing a list of strings.\n"
        "Return only valid JSON, no markdown wrappers."
    )
    prompt = f"Job Description:\n{jd_text}"
    response = generate_completion(
        prompt=prompt,
        system_prompt=system_prompt,
        response_format={"type": "json_object"},
        model=get_model_for_task("fast")
    )
    if response:
        try:
            text = response.strip()
            if text.startswith("```"):
                first_nl = text.find("\n")
                if first_nl != -1:
                    text = text[first_nl:].strip()
                if text.endswith("```"):
                    text = text[:-3].strip()
            data = json.loads(text)
            return data.get("required_skills", [])
        except Exception as e:
            logger.error(f"[SemanticMatcher] Failed to parse JD skill extraction: {e}")
    
    # Heuristics fallback: Match against known skills in the database
    skills = list(SkillMaster.objects.all().values_list('name', flat=True))
    detected = []
    jd_lower = jd_text.lower()
    for s in skills:
        if s.lower() in jd_lower:
            detected.append(s)
    return detected

def extract_skills_from_resume_text(resume_text):
    """
    Asks the LLM to extract a clean list of technical and professional skills from the resume text.
    """
    system_prompt = (
        "You are an expert ATS parser. Extract all technical skills, programming languages, "
        "frameworks, tools, and platforms mentioned in the resume text.\n"
        "Return a JSON object with a single key 'skills' containing a list of strings.\n"
        "Return only valid JSON, no markdown wrappers."
    )
    prompt = f"Resume Text:\n{resume_text}"
    response = generate_completion(
        prompt=prompt,
        system_prompt=system_prompt,
        response_format={"type": "json_object"},
        model=get_model_for_task("fast")
    )
    if response:
        try:
            text = response.strip()
            if text.startswith("```"):
                first_nl = text.find("\n")
                if first_nl != -1:
                    text = text[first_nl:].strip()
                if text.endswith("```"):
                    text = text[:-3].strip()
            data = json.loads(text)
            return data.get("skills", [])
        except Exception as e:
            logger.error(f"[SemanticMatcher] Failed to parse Resume skill extraction: {e}")
    
    # Heuristics fallback: Match against known skills in the database
    skills = list(SkillMaster.objects.all().values_list('name', flat=True))
    detected = []
    resume_lower = resume_text.lower()
    for s in skills:
        if s.lower() in resume_lower:
            detected.append(s)
    return detected

