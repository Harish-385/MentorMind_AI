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
        # Fallback defaults — models confirmed available on this Groq account:
        # openai/gpt-oss-20b  (fast, low-cost, suitable for most tasks)
        # openai/gpt-oss-120b (heavy reasoning, long-context tasks)
        FAST   = "openai/gpt-oss-20b"
        HEAVY  = "openai/gpt-oss-120b"

        fallback_models = {
            # Load balancing tiers
            "fast_tasks":                   FAST,
            "heavy_reasoning":              HEAVY,
            "multilingual":                 HEAVY,

            # General purpose alias used by communication agents
            "chat_quality":                 FAST,

            # Resume Intelligence
            "resume_skill_extract":         FAST,
            "resume_missing_skills":        FAST,
            "resume_suggestions":           HEAVY,
            "resume_bullet_rewrite":        FAST,

            # Communication Coach — LLM
            "comm_grammar_eval":            FAST,
            "comm_vocab_eval":              FAST,
            "comm_speech_feedback":         FAST,
            "comm_reading_gen":             FAST,
            "comm_topic_gen":               FAST,
            "comm_daily_challenge_gen":     FAST,

            # Communication Coach — ASR
            "speech_fast":                  "whisper-large-v3-turbo",
            "speech_best":                  "whisper-large-v3",

            # Mock Interviews
            "interview_technical_q":        FAST,
            "interview_complex_q":          HEAVY,
            "interview_hr_q":               FAST,
            "interview_role_q":             HEAVY,
            "interview_company_q":          HEAVY,
            "interview_followup_q":         FAST,
            "interview_tech_eval":          HEAVY,
            "interview_hr_eval":            FAST,
            "interview_rt_feedback":        FAST,
            "interview_final_report":       HEAVY,
            "interview_coding_eval":        HEAVY,

            # Career Roadmap
            "career_skill_extract":         FAST,
            "career_gap_analysis":          HEAVY,
            "career_roadmap_gen":           HEAVY,
            "career_project_rec":           FAST,
            "career_task_rec":              FAST,
            "career_progress_adapt":        FAST,

            # Reasoning / experimental
            "reasoning_experimental":       HEAVY,
            "reasoning_heavy":              HEAVY,
        }
        return fallback_models.get(task_type, FAST)

def generate_completion(prompt, system_prompt=None, response_format=None, model="openai/gpt-oss-20b", provider="groq", temperature=0.0):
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
            "temperature": temperature,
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
            "temperature": temperature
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
