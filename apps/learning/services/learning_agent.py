import os
import json
import logging
from core.groq_client import generate_completion, get_model_for_task
from core.rag.retriever import RAGRetriever

logger = logging.getLogger(__name__)

class LearningAgent:
    """
    LearningAgent coordinates student profile information, resume feedback, 
    and indexed RAG roadmaps to generate customized, action-oriented study milestones.
    """
    def __init__(self):
        self.retriever = RAGRetriever()

    def generate_personalized_roadmap(self, user, student_profile=None, resume_analysis=None):
        """
        Generates a 5-6 step customized learning roadmap for the student.
        Retrieves relevant guidelines from the RAG store based on target role and skills.
        """
        # 1. Establish context details
        target_role = "Software Developer"
        skills_info = "Python, SQL, HTML, CSS, JavaScript"
        goals_info = "Secure a placement as a software engineer"
        
        if student_profile:
            target_role = student_profile.target_role or target_role
            skills_info = student_profile.current_skills or skills_info
            goals_info = student_profile.career_goal or goals_info

        resume_gaps = ""
        if resume_analysis:
            # Fetch missing skills and weaknesses if available
            gaps = getattr(resume_analysis, "skillgap", None)
            missing = gaps.missing_skills if gaps else []
            weaknesses = resume_analysis.weaknesses or []
            resume_gaps = (
                f"Resume Score: {resume_analysis.resume_score}/100\n"
                f"Missing Skills Gaps: {', '.join(missing) if missing else 'None'}\n"
                f"Weaknesses identified: {', '.join(weaknesses) if weaknesses else 'None'}\n"
            )

        # 2. Retrieve relevant roadmap context from RAG
        query = f"{target_role} {skills_info} roadmap study plan"
        rag_context = ""
        try:
            rag_context = self.retriever.retrieve_context(query=query, source_type="language", k=3)
        except Exception as e:
            logger.error(f"[LearningAgent] RAG retrieval failed: {e}")

        # 3. Formulate the prompt for Groq
        system_prompt = (
            "You are an expert career coach and technical learning mentor. "
            "Your task is to generate a highly detailed, personalized 5-step learning/placement roadmap for a student. "
            "The roadmap must guide them sequentially from learning core missing skills to optimizing their resume, "
            "practicing coding, and preparing for mock behavioral interviews.\n\n"
            "You must return a JSON array containing exactly 5 tasks, each with the following keys:\n"
            "- task_name: a clear, descriptive title of the milestone (string)\n"
            "- description: a comprehensive, step-by-step learning plan (3-4 detailed sentences) outlining exact sub-topics to study, projects to build, and concrete steps to take (string)\n"
            "- duration: estimated timeline, e.g. 'Weeks 1-2', 'Week 3', 'Week 4-5' (string)\n"
            "- category: one of 'Technical Skills', 'Resume Optimization', 'Mock Interviews', 'Portfolio Project' (string)\n"
            "- resource_link: a high-quality online resource, documentation, or tutorial link with exact clickable URLs (e.g., 'React Documentation (https://react.dev)', 'freeCodeCamp Python Guide (https://www.freecodecamp.org/news/...)') that are highly relevant to this specific task (string)\n\n"
            "Format the response strictly as valid JSON (no markdown block wrapper like ```json, just raw JSON text)."
        )

        prompt = (
            f"Candidate profile:\n"
            f"- Target Role: {target_role}\n"
            f"- Current Skills: {skills_info}\n"
            f"- Career Goal: {goals_info}\n\n"
            f"Resume gaps:\n{resume_gaps}\n"
            f"RAG guidebooks context:\n{rag_context}\n\n"
            f"Generate the personalized roadmap now."
        )

        response = generate_completion(
            prompt=prompt,
            system_prompt=system_prompt,
            response_format={"type": "json_object"},
            model=get_model_for_task("reasoning_heavy")
        )

        tasks = []
        if response:
            try:
                # Handle possible list wrapped inside a dict key like "tasks" or "roadmap"
                data = json.loads(response)
                if isinstance(data, list):
                    tasks = data
                elif isinstance(data, dict):
                    # Check keys like 'tasks' or 'roadmap'
                    for k in ["tasks", "roadmap", "milestones"]:
                        if k in data and isinstance(data[k], list):
                            tasks = data[k]
                            break
                    if not tasks:
                        # Fallback: if it's a dict with tasks mapped inside, use its values
                        tasks = list(data.values())[0] if data else []
            except Exception as e:
                logger.error(f"[LearningAgent] Error parsing roadmap JSON: {e}")

        is_fallback = False
        # Fallback tasks if generation fails or returns invalid output
        if not isinstance(tasks, list) or len(tasks) == 0:
            is_fallback = True
            tasks = [
                {
                    "task_name": f"Master Core {target_role} Skillsets",
                    "description": f"Focus on deep diving into core missing technologies: {skills_info}. Build a micro-project to apply these skills practically.",
                    "duration": "Weeks 1-2",
                    "category": "Technical Skills",
                    "resource_link": "Official Documentation and Developer Roadmaps Guide"
                },
                {
                    "task_name": "Optimize Resume ATS Score",
                    "description": "Align your resume descriptors with the job keywords. Focus on adding quantifiable achievements (e.g. reduced load times by 30%).",
                    "duration": "Week 3",
                    "category": "Resume Optimization",
                    "resource_link": "ATS Rules & Keywords Guide"
                },
                {
                    "task_name": "Build a Highlight Portfolio Project",
                    "description": "Build and deploy a full-stack project utilizing your target stack. Host it on GitHub with a comprehensive README detailing architecture.",
                    "duration": "Weeks 4-5",
                    "category": "Portfolio Project",
                    "resource_link": "GitHub Project Best Practices Guide"
                },
                {
                    "task_name": "Behavioral & STAR Prep",
                    "description": "Practice mock behavioral interview questions. Structure your replies using the STAR framework (Situation, Task, Action, Result).",
                    "duration": "Week 6",
                    "category": "Mock Interviews",
                    "resource_link": "HR and Behavioral Interview Prep Guides"
                },
                {
                    "task_name": "Mock Coding Sessions",
                    "description": "Conduct mock technical interview sessions. Solve intermediate algorithm challenges and explain your complexity choices.",
                    "duration": "Week 7",
                    "category": "Mock Interviews",
                    "resource_link": "Technical Interview Study Roadmap"
                }
            ]

        return tasks, is_fallback

