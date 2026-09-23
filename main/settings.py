from pathlib import Path
from datetime import timedelta
import os
import dj_database_url
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")

SECRET_KEY = os.environ.get(
    "SECRET_KEY", "django-insecure-m7!%p6bjic)cj10!47=h&shjw)&0=&#w-@8=q@^dx-6#bcedfc"
)

DEBUG = os.environ.get("DEBUG", "True") == "True"

ALLOWED_HOSTS = [h.strip() for h in os.environ.get("ALLOWED_HOSTS", "").split(",") if h.strip()]
if not ALLOWED_HOSTS:
    ALLOWED_HOSTS = ["*"]
for domain in ["api.learn2lead.ramcoad.com", "learn2lead.ramcoad.com"]:
    if domain not in ALLOWED_HOSTS:
        ALLOWED_HOSTS.append(domain)
railway_domain = os.environ.get("RAILWAY_PUBLIC_DOMAIN")
if railway_domain and railway_domain not in ALLOWED_HOSTS:
    ALLOWED_HOSTS.append(railway_domain)

INSTALLED_APPS = [
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    # Third-party
    "corsheaders",
    "rest_framework",
    "rest_framework_simplejwt",
    "rest_framework_simplejwt.token_blacklist",
    # Local apps
    "apps.accounts",
    "apps.resume_engine",
    "apps.admin",
    "apps.communication_hub",
    "apps.load_balancer",
    "apps.interview",
    "apps.knowledge_base_app",
    "apps.learning",
]

MIDDLEWARE = [
    "corsheaders.middleware.CorsMiddleware",
    "django.middleware.security.SecurityMiddleware",
    "django.middleware.gzip.GZipMiddleware",
    "whitenoise.middleware.WhiteNoiseMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]

ROOT_URLCONF = "main.urls"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.debug",
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ],
        },
    },
]

WSGI_APPLICATION = "main.wsgi.application"

DATABASES = {
    "default": dj_database_url.config(
        default="postgresql://postgres:123@127.0.0.1:5432/mentormind_ai",
        conn_max_age=600,
    )
}

AUTH_PASSWORD_VALIDATORS = []

LANGUAGE_CODE = "en-us"
TIME_ZONE = "UTC"
USE_I18N = True
USE_TZ = True

STATIC_URL = "static/"
STATIC_ROOT = BASE_DIR / "staticfiles"
STORAGES = {
    "default": {
        "BACKEND": "django.core.files.storage.FileSystemStorage",
    },
    "staticfiles": {
        "BACKEND": "whitenoise.storage.CompressedManifestStaticFilesStorage",
    },
}
MEDIA_URL = "/media/"
MEDIA_ROOT = BASE_DIR / "media"

DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

# ── Cache (file-based for cross-thread progress tracking) ─────────────────────
CACHES = {
    "default": {
        "BACKEND": "django.core.cache.backends.filebased.FileBasedCache",
        "LOCATION": BASE_DIR / "cache",
    }
}

# ── Security (Railway terminates TLS upstream and proxies via X-Forwarded-Proto) ──
SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
import sys
IS_TESTING = "test" in sys.argv
if not DEBUG and not IS_TESTING:
    SECURE_SSL_REDIRECT = os.environ.get("SECURE_SSL_REDIRECT", "False") == "True"
    SESSION_COOKIE_SECURE = os.environ.get("SESSION_COOKIE_SECURE", "False") == "True"
    CSRF_COOKIE_SECURE = os.environ.get("CSRF_COOKIE_SECURE", "False") == "True"

# ── Django REST Framework ─────────────────────────────────────────────────────
REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": (
        "rest_framework_simplejwt.authentication.JWTAuthentication",
    ),
    "DEFAULT_PERMISSION_CLASSES": (
        "rest_framework.permissions.IsAuthenticated",
    ),
}

# ── Simple JWT ────────────────────────────────────────────────────────────────
SIMPLE_JWT = {
    "ACCESS_TOKEN_LIFETIME": timedelta(minutes=15),
    "REFRESH_TOKEN_LIFETIME": timedelta(days=7),
    "ROTATE_REFRESH_TOKENS": True,
    "BLACKLIST_AFTER_ROTATION": True,
    "AUTH_HEADER_TYPES": ("Bearer",),
}

# ── CORS ──────────────────────────────────────────────────────────────────────
CORS_ALLOWED_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:5174",
    "http://127.0.0.1:5174",
    "http://localhost:8000",
    "http://127.0.0.1:8000",
    "https://learn2lead.ramcoad.com",
    "https://api.learn2lead.ramcoad.com",
] + [o.strip() for o in os.environ.get("CORS_ALLOWED_ORIGINS", "").split(",") if o.strip()]
CORS_ALLOW_ALL_ORIGINS = True
CORS_ALLOW_CREDENTIALS = True

# CSRF-protected views (e.g. /admin/) need to trust the deployed frontend's origin(s).
CSRF_TRUSTED_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:8000",
    "http://127.0.0.1:8000",
    "https://learn2lead.ramcoad.com",
    "https://api.learn2lead.ramcoad.com",
] + [o.strip() for o in os.environ.get("CSRF_TRUSTED_ORIGINS", "").split(",") if o.strip()]
if railway_domain:
    CSRF_TRUSTED_ORIGINS.append(f"https://{railway_domain}")

CORS_ALLOW_HEADERS = [
    "accept",
    "accept-encoding",
    "authorization",
    "content-type",
    "dnt",
    "origin",
    "user-agent",
    "x-csrftoken",
    "x-requested-with",
    "x-user-timezone",
]

# ── LLM & ASR Model Configuration ─────────────────────────────────────────────
#
# Model registry for the Learn2Lead AI platform.
# Each task key maps to: { "primary": ..., "fallback": ..., "notes": ... }
# Providers:
#   groq       → Fast LLM inference (Llama 4 Scout, Whisper)
#   openrouter → Heavy/reasoning LLMs (Llama 4 Maverick, DeepSeek, Qwen)
#   sarvam     → Indian-language ASR (Saaras)
#   self_hosted→ Locally deployed models (BGE-M3, GLiNER, LayoutLMv3 etc.)
#

LLM_CONFIG = {
    # ── Groq: fast inference ───────────────────────────────────────────────────
    "groq": {
        "base_url": "https://api.groq.com/openai/v1",
        "api_key": os.environ.get("GROQ_API_KEY"),
        "models": {
            # Load balancing tiers
            # Available on this account: openai/gpt-oss-20b (fast), openai/gpt-oss-120b (heavy)
            "fast_tasks":            "openai/gpt-oss-20b",
            "heavy_reasoning":       "openai/gpt-oss-120b",

            # General purpose alias used throughout communication agents
            "chat_quality":          "openai/gpt-oss-20b",

            # Resume Intelligence
            "resume_skill_extract":         "openai/gpt-oss-20b",
            "resume_missing_skills":        "openai/gpt-oss-20b",
            "resume_suggestions":           "openai/gpt-oss-120b",
            "resume_bullet_rewrite":        "openai/gpt-oss-20b",

            # Communication Coach — LLM tasks
            "comm_grammar_eval":            "openai/gpt-oss-20b",
            "comm_vocab_eval":              "openai/gpt-oss-20b",
            "comm_speech_feedback":         "openai/gpt-oss-20b",
            "comm_reading_gen":             "openai/gpt-oss-20b",
            "comm_topic_gen":               "openai/gpt-oss-20b",
            "comm_daily_challenge_gen":     "openai/gpt-oss-20b",

            # Communication Coach — ASR (Groq Whisper endpoint)
            "speech_fast":                  "whisper-large-v3-turbo",
            "speech_best":                  "whisper-large-v3",

            # Mock Interviews
            "interview_technical_q":        "openai/gpt-oss-20b",
            "interview_complex_q":          "openai/gpt-oss-120b",
            "interview_hr_q":               "openai/gpt-oss-20b",
            "interview_role_q":             "openai/gpt-oss-120b",
            "interview_company_q":          "openai/gpt-oss-120b",
            "interview_followup_q":         "openai/gpt-oss-20b",
            "interview_tech_eval":          "openai/gpt-oss-120b",
            "interview_hr_eval":            "openai/gpt-oss-20b",
            "interview_rt_feedback":        "openai/gpt-oss-20b",
            "interview_final_report":       "openai/gpt-oss-120b",

            # Career Roadmap
            "career_skill_extract":         "openai/gpt-oss-20b",
            "career_gap_analysis":          "openai/gpt-oss-120b",
            "career_roadmap_gen":           "openai/gpt-oss-120b",
            "career_project_rec":           "openai/gpt-oss-20b",
            "career_task_rec":              "openai/gpt-oss-20b",
            "career_progress_adapt":        "openai/gpt-oss-20b",

            # Multilingual fallback (using the best available)
            "multilingual":                 "openai/gpt-oss-120b",
            "reasoning_heavy":              "openai/gpt-oss-120b",
        },
    },

    # ── OpenRouter: heavy/reasoning/long-context models ───────────────────────
    "openrouter": {
        "base_url": "https://openrouter.ai/api/v1",
        "api_key": os.environ.get("OPENROUTER_API_KEY"),
        "models": {
            # Fallbacks for heavy tasks
            "resume_suggestions_fb":        "qwen/qwen3-235b-a22b",
            "resume_missing_skills_fb":     "qwen/qwen3-235b-a22b",
            "resume_bullet_rewrite_fb":     "mistralai/mistral-small-3.2-24b-instruct",

            "comm_grammar_eval_fb":         "qwen/qwen3-235b-a22b",
            "comm_vocab_eval_fb":           "mistralai/mistral-small-3.2-24b-instruct",
            "comm_speech_feedback_fb":      "meta-llama/llama-4-maverick-17b-128e-instruct",
            "comm_reading_gen_fb":          "qwen/qwen3-235b-a22b",
            "comm_topic_gen_fb":            "mistralai/mistral-small-3.2-24b-instruct",
            "comm_daily_challenge_gen_fb":  "qwen/qwen3-235b-a22b",

            "interview_complex_q_fb":       "deepseek/deepseek-r1",
            "interview_company_q_fb":       "google/gemini-2.0-flash-001",
            "interview_tech_eval_fb":       "qwen/qwen3-235b-a22b",
            "interview_hr_eval_fb":         "anthropic/claude-sonnet-4-5",
            "interview_final_report_fb":    "anthropic/claude-sonnet-4-5",
            "interview_coding_eval":        "deepseek/deepseek-coder-v2-instruct",

            "career_gap_analysis_fb":       "qwen/qwen3-235b-a22b",
            "career_roadmap_gen_fb":        "qwen/qwen3-235b-a22b",
            "career_project_rec_fb":        "qwen/qwen3-235b-a22b",
            "career_task_rec_fb":           "mistralai/mistral-small-3.2-24b-instruct",

            "reasoning_experimental":       "deepseek/deepseek-r1",
        },
    },

    # ── Sarvam AI: Indian-language ASR ────────────────────────────────────────
    "sarvam": {
        "base_url": "https://api.sarvam.ai",
        "api_key": os.environ.get("SARVAM_API_KEY"),
        "models": {
            "asr_indian_english":           "saaras:v2",          # Primary for Indian English / code-switching
            "asr_indic":                    "saaras:v2",          # Tamil / Hindi / regional
        },
    },

    # ── Self-hosted / local pipeline components ────────────────────────────────
    "self_hosted": {
        "models": {
            # Resume extraction & structure
            "resume_extraction":            "docling+pymupdf",    # Primary; fallback: unstructured+tika
            "resume_layout":                "LayoutLMv3",          # Section detection; fallback: Donut
            "resume_entity_extract":        "GLiNER",             # NER; fallback: spaCy
            "resume_ocr":                   "PaddleOCR",          # Scanned resumes

            # Embeddings & retrieval (BGE-M3 via sentence-transformers or FlagEmbedding)
            "embedding_primary":            "BAAI/bge-m3",
            "embedding_fallback":           "intfloat/multilingual-e5-large",
            "reranker_primary":             "BAAI/bge-reranker-v2-m3",
            "reranker_fallback":            "jinaai/jina-reranker-v2-base-multilingual",

            # Audio pipeline
            "vad":                          "silero-vad",          # Voice activity detection
            "noise_reduction":              "DeepFilterNet",
            "word_timestamps":              "WhisperX",
            "pronunciation_eval":           "wav2vec2-xls-r-300m", # + phoneme alignment
            "fluency_scoring":              "silero-vad+librosa",  # WPM, pauses, fillers

            # Ranking / adaptive difficulty (lightweight ML)
            "difficulty_adapt":             "LightGBM",
            "learning_path_order":          "knowledge-graph-rules",
            "load_balancer_router":         "RouteLLM",
        },
    },
}

# ── Email Configuration ───────────────────────────────────────────────────────
EMAIL_BACKEND = 'django.core.mail.backends.smtp.EmailBackend'
EMAIL_HOST = 'smtp.gmail.com'
EMAIL_PORT = 587
EMAIL_USE_TLS = True
EMAIL_HOST_USER = 'leanr2leadrit@gmail.com'
EMAIL_HOST_PASSWORD = 'qycfkmmenxzhdgju'
DEFAULT_FROM_EMAIL = 'MentorMind <leanr2leadrit@gmail.com>'
