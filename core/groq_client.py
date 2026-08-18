import os
from groq import Groq

def get_groq_client():
    api_key = os.environ.get("GROQ_API_KEY")
    if not api_key:
        try:
            # Try reading .env file from the project root
            base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
            env_path = os.path.join(base_dir, ".env")
            if os.path.exists(env_path):
                with open(env_path, "r", encoding="utf-8") as f:
                    for line in f:
                        line = line.strip()
                        if line and not line.startswith("#"):
                            parts = line.split("=", 1)
                            if len(parts) == 2 and parts[0].strip() == "GROQ_API_KEY":
                                api_key = parts[1].strip().strip("'\"")
                                os.environ["GROQ_API_KEY"] = api_key
                                break
        except Exception as e:
            print(f"[groq_client] Error parsing .env manually: {e}")

    if api_key:
        return Groq(api_key=api_key)
    return None

from django.conf import settings
import requests
import json

def get_model_for_task(task_type, provider="groq"):
    """
    Retrieves the configured model name for a specific task type and provider.
    Falls back to safe defaults if settings are not loaded.
    """
    try:
        return settings.LLM_CONFIG[provider]["models"][task_type]
    except Exception:
        # Fallback defaults aligned with the Learn2Lead AI architecture table.
        # Primary tier  → Llama 4 Scout  (fast, low-cost)
        # Heavy tier    → Llama 4 Maverick (complex reasoning, long-context)
        SCOUT   = "meta-llama/llama-4-scout-17b-16e-instruct"
        MAVERICK = "meta-llama/llama-4-maverick-17b-128e-instruct"

        fallback_models = {
            # Load balancing tiers
            "fast_tasks":                   SCOUT,
            "heavy_reasoning":              MAVERICK,
            "multilingual":                 "qwen/qwen3-32b",

            # Resume Intelligence
            "resume_skill_extract":         SCOUT,
            "resume_missing_skills":        SCOUT,
            "resume_suggestions":           MAVERICK,
            "resume_bullet_rewrite":        SCOUT,

            # Communication Coach — LLM
            "comm_grammar_eval":            SCOUT,
            "comm_vocab_eval":              SCOUT,
            "comm_speech_feedback":         SCOUT,
            "comm_reading_gen":             SCOUT,
            "comm_topic_gen":               SCOUT,
            "comm_daily_challenge_gen":     SCOUT,

            # Communication Coach — ASR
            "speech_fast":                  "whisper-large-v3-turbo",
            "speech_best":                  "whisper-large-v3",

            # Mock Interviews
            "interview_technical_q":        SCOUT,
            "interview_complex_q":          MAVERICK,
            "interview_hr_q":               SCOUT,
            "interview_role_q":             MAVERICK,
            "interview_company_q":          MAVERICK,
            "interview_followup_q":         SCOUT,
            "interview_tech_eval":          MAVERICK,
            "interview_hr_eval":            SCOUT,
            "interview_rt_feedback":        SCOUT,
            "interview_final_report":       MAVERICK,
            "interview_coding_eval":        "deepseek/deepseek-coder-v2-instruct",

            # Career Roadmap
            "career_skill_extract":         SCOUT,
            "career_gap_analysis":          MAVERICK,
            "career_roadmap_gen":           MAVERICK,
            "career_project_rec":           SCOUT,
            "career_task_rec":              SCOUT,
            "career_progress_adapt":        SCOUT,

            # Reasoning / experimental
            "reasoning_experimental":       "deepseek/deepseek-r1",
        }
        return fallback_models.get(task_type, SCOUT)

def generate_completion(prompt, system_prompt=None, response_format=None, model="openai/gpt-oss-20b", provider="groq"):
    """
    Sends a chat completion request to Groq or OpenRouter and returns the text response.
    """
    if provider == "groq":
        client = get_groq_client()
        if not client:
            print("[groq_client] Groq client is not initialized.")
            return None

        messages = []
        if system_prompt:
            messages.append({"role": "system", "content": system_prompt})
        messages.append({"role": "user", "content": prompt})

        kwargs = {
            "model": model,
            "messages": messages,
            "temperature": 0.2,
        }

        if response_format:
            kwargs["response_format"] = response_format

        try:
            chat_completion = client.chat.completions.create(**kwargs)
            return chat_completion.choices[0].message.content
        except Exception as e:
            print(f"[groq_client] Groq error generating completion: {e}")
            return None

    elif provider == "openrouter":
        api_key = os.environ.get("OPENROUTER_API_KEY")
        if not api_key:
            try:
                # Try getting from settings if environment isn't fully loaded
                api_key = settings.LLM_CONFIG["openrouter"]["api_key"]
            except Exception:
                pass
        
        if not api_key:
            print("[groq_client] OpenRouter API key not configured.")
            return None

        headers = {
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
            "HTTP-Referer": "http://localhost:8000",
            "X-Title": "Learn2Lead AI"
        }

        messages = []
        if system_prompt:
            messages.append({"role": "system", "content": system_prompt})
        messages.append({"role": "user", "content": prompt})

        payload = {
            "model": model,
            "messages": messages,
            "temperature": 0.2
        }

        if response_format:
            payload["response_format"] = response_format

        try:
            response = requests.post(
                "https://openrouter.ai/api/v1/chat/completions",
                headers=headers,
                json=payload,
                timeout=30
            )
            if response.status_code == 200:
                data = response.json()
                return data["choices"][0]["message"]["content"]
            else:
                print(f"[groq_client] OpenRouter request failed ({response.status_code}): {response.text}")
                return None
        except Exception as e:
            print(f"[groq_client] OpenRouter exception: {e}")
            return None

    return None
