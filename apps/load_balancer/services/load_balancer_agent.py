import time
import json
import logging
from core.groq_client import generate_completion, get_model_for_task
from ..models import RoutingRequest

logger = logging.getLogger(__name__)

class LoadBalancerAgent:
    def __init__(self):
        pass

    def route_query(self, user, query):
        """
        Routes the user prompt to the correct target agent by classifying user intent.
        Logs the routing request with performance metrics.
        """
        start_time = time.time()
        
        system_prompt = (
            "You are an agentic load balancer and query router for a career platform. "
            "You must classify the user query into one of these four specialist modules:\n"
            "- 'resume' (Resume Intelligence: resume scoring, ATS parsing, CV improvements, skills matching)\n"
            "- 'communication' (Communication Hub: speaking coach, vocal analysis, writing assistants, grammar exercises, language chat)\n"
            "- 'interview' (Interview Coach: mock interviews, technical coding questions, HR behavioral preparation)\n"
            "- 'career' (Smart Roadmap: student profiles, readiness stats, placement prep steps, learning milestones, goals)\n\n"
            "You must return a JSON object containing:\n"
            "- intent: one of ['resume', 'communication', 'interview', 'career']\n"
            "- routed_agent: one of ['ResumeAgent', 'CommunicationAgent', 'InterviewAgent', 'SmartRoadmap']\n"
            "- confidence_score: float (0.0 to 1.0 representing classification confidence)\n"
            "- reasoning: brief string explanation of why this agent was chosen.\n"
            "- target_skill: string (the specific skill/technology name the user wants to learn, e.g. 'Rust', if applicable, otherwise null/empty string).\n\n"
            "Respond strictly with valid JSON."
        )

        prompt = f"User Query: {query}"
        
        route_data = None
        try:
            response = generate_completion(
                prompt=prompt,
                system_prompt=system_prompt,
                response_format={"type": "json_object"},
                model=get_model_for_task("classifier")
            )
            if response:
                route_data = json.loads(response)
        except Exception as e:
            logger.error(f"[LoadBalancerAgent] Groq classification failed: {e}")

        # Fallback to keyword-based routing if LLM fails or is disabled
        if not route_data:
            route_data = self._fallback_routing(query)

        # Heuristic regex backup if target_skill is not in route_data
        if "target_skill" not in route_data or not route_data["target_skill"]:
            import re
            match = re.search(r"(?:learn|study|master)\s+([a-zA-Z\+\#\.\s]+)(?:\b|$)", query, re.IGNORECASE)
            route_data["target_skill"] = match.group(1).strip() if match else ""

        end_time = time.time()
        duration_ms = int((end_time - start_time) * 1000)

        # Create Routing Request audit log in database
        routing_log = RoutingRequest.objects.create(
            user=user if user.is_authenticated else None,
            query=query,
            classified_intent=route_data.get("intent", "career"),
            routed_agent=route_data.get("routed_agent", "SmartRoadmap"),
            confidence_score=float(route_data.get("confidence_score", 0.70)),
            response_time_ms=duration_ms
        )

        return {
            "routing_id": routing_log.id,
            "query": query,
            "intent": routing_log.classified_intent,
            "routed_agent": routing_log.routed_agent,
            "confidence_score": routing_log.confidence_score,
            "response_time_ms": duration_ms,
            "reasoning": route_data.get("reasoning", "Routing classification completed."),
            "target_skill": route_data.get("target_skill", "")
        }

    def _fallback_routing(self, query):
        """
        Strict keyword heuristics router fallback if LLM classification fails.
        """
        q = query.lower()
        
        resume_keywords = ["resume", "cv", "ats", "portfolio", "uploaded", "ats_score"]
        comm_keywords = [
            "speak", "writing", "english", "talk", "voice", "grammar", "pronunciation", 
            "fluency", "german", "japanese", "tamil", "hindi", "lessons", "coach"
        ]
        interview_keywords = ["interview", "hr", "mock", "behavioral", "technical", "coding", "sde"]
        
        # Check matching counts
        res_hits = sum(1 for kw in resume_keywords if kw in q)
        comm_hits = sum(1 for kw in comm_keywords if kw in q)
        int_hits = sum(1 for kw in interview_keywords if kw in q)
        
        if res_hits > 0 and res_hits >= comm_hits and res_hits >= int_hits:
            return {
                "intent": "resume",
                "routed_agent": "ResumeAgent",
                "confidence_score": 0.85,
                "reasoning": "Routed to Resume Intelligence based on keyword match."
            }
        elif comm_hits > 0 and comm_hits >= res_hits and comm_hits >= int_hits:
            return {
                "intent": "communication",
                "routed_agent": "CommunicationAgent",
                "confidence_score": 0.85,
                "reasoning": "Routed to Communication Hub based on keyword match."
            }
        elif int_hits > 0 and int_hits >= res_hits and int_hits >= comm_hits:
            return {
                "intent": "interview",
                "routed_agent": "InterviewAgent",
                "confidence_score": 0.85,
                "reasoning": "Routed to Interview Coach based on keyword match."
            }
        else:
            return {
                "intent": "career",
                "routed_agent": "SmartRoadmap",
                "confidence_score": 0.70,
                "reasoning": "Defaulted to Smart Roadmap."
            }
