# Design Document: VisionVoice AI AI — Agentic AI Career & Communication Coach

## Overview

VisionVoice AI is a modular, agentic coaching platform that helps students improve their careers and communication skills through five distinct AI-powered modules: Resume Engine, Communication Hub, Career Coach, Interview Coach, and Learning Tracker. The platform is built on a React/Tailwind CSS frontend, a Django REST Framework backend, and an AI stack comprising Groq API (LLM inference), LangChain (prompt orchestration), FAISS (semantic vector search), and LangGraph (multi-step agentic workflows, future phase).

The system follows clean architecture principles — each module is a self-contained Django app with its own models, serializers, services (business logic), and API views. A shared `core` package provides cross-cutting concerns: authentication, AI client initialization, file handling, and analytics. This separation ensures individual modules can be developed, tested, and scaled independently without coupling.

The frontend mirrors the modularity on the client side: each coach module is a lazy-loaded React feature slice with its own state, API hooks, and UI components, all sharing a common design system built on Tailwind CSS.

---

## Architecture

### High-Level System Architecture

```mermaid
graph TD
    subgraph Frontend ["Frontend — React + Tailwind CSS"]
        UI[React App]
        RM[Resume Module]
        CM[Communication Module]
        CCM[Career Coach Module]
        IM[Interview Module]
        LT[Learning Tracker Module]
        UI --> RM & CM & CCM & IM & LT
    end

    subgraph Backend ["Backend — Django REST Framework"]
        API[API Gateway / Router]
        AUTH[Auth Service]
        RE[resume_engine app]
        CH[communication_hub app]
        CC[career_coach app]
        IC[interview_coach app]
        LTB[learning_tracker app]
        CORE[core — shared services]
        API --> AUTH
        API --> RE & CH & CC & IC & LTB
        RE & CH & CC & IC & LTB --> CORE
    end

    subgraph AIStack ["AI Stack"]
        GROQ[Groq API — LLM Inference]
        LC[LangChain — Prompt Chains]
        FAISS[FAISS — Vector Store]
        LG[LangGraph — Agents future]
        LC --> GROQ
        LC --> FAISS
        LG --> LC
    end

    subgraph DataLayer ["Data Layer"]
        PG[(PostgreSQL)]
        FS[File Storage S3 / Local]
        CACHE[Redis Cache]
    end

    Frontend -- HTTPS REST + JWT --> API
    CORE --> AIStack
    CORE --> DataLayer
```

### Module Dependency Map

```mermaid
graph LR
    CORE[core]
    RE[resume_engine] --> CORE
    CH[communication_hub] --> CORE
    CC[career_coach] --> CORE
    IC[interview_coach] --> CORE
    LT[learning_tracker] --> CORE
    CC --> RE
    IC --> CC
    LT --> CC & RE & CH
```

---

## Sequence Diagrams — Main Flows

### Resume Analysis Flow

```mermaid
sequenceDiagram
    participant S as Student (React)
    participant API as DRF API
    participant RE as ResumeEngine Service
    participant AI as LangChain + Groq
    participant FAISS as FAISS Vector Store
    participant DB as PostgreSQL

    S->>API: POST /api/resume/analyze/ {file: PDF}
    API->>RE: parse_and_analyze(file)
    RE->>RE: extract_text(pdf)
    RE->>FAISS: similarity_search(resume_chunks)
    FAISS-->>RE: top_k job description embeddings
    RE->>AI: analyze_resume_chain.run(text, jd_context)
    AI-->>RE: {score, gaps, suggestions}
    RE->>DB: save ResumeAnalysis record
    RE-->>API: AnalysisResponse
    API-->>S: 200 {analysis_id, score, feedback}
```

### Interview Practice Flow

```mermaid
sequenceDiagram
    participant S as Student (React)
    participant API as DRF API
    participant IC as InterviewCoach Service
    participant AI as LangChain + Groq
    participant DB as PostgreSQL

    S->>API: POST /api/interview/session/start/ {role, difficulty}
    API->>IC: create_session(user, role, difficulty)
    IC->>DB: save InterviewSession
    IC->>AI: generate_questions_chain.run(role, difficulty)
    AI-->>IC: [questions list]
    IC-->>API: {session_id, first_question}
    API-->>S: 200 {session_id, question}

    S->>API: POST /api/interview/session/{id}/answer/ {answer}
    API->>IC: evaluate_answer(session_id, answer)
    IC->>AI: evaluate_answer_chain.run(question, answer)
    AI-->>IC: {score, feedback, follow_up}
    IC->>DB: save InterviewResponse
    IC-->>API: EvaluationResponse
    API-->>S: 200 {score, feedback, next_question}
```

### Placement Readiness Tracking Flow

```mermaid
sequenceDiagram
    participant S as Student (React)
    participant API as DRF API
    participant LT as LearningTracker Service
    participant CC as CareerCoach Service
    participant DB as PostgreSQL

    S->>API: GET /api/tracker/readiness/
    API->>LT: compute_readiness_score(user)
    LT->>DB: fetch all module progress records
    LT->>CC: get_skill_gap_analysis(user)
    CC-->>LT: {gaps, recommendations}
    LT->>LT: aggregate_weighted_score(modules)
    LT-->>API: ReadinessReport
    API-->>S: 200 {overall_score, breakdown, next_steps}
```

---

## Components and Interfaces

### 1. `core` — Shared Services

**Purpose**: Cross-cutting concerns — AI client, auth, file handling, base serializers.

**Interface (Python)**:
```python
# core/ai_client.py
class AIClient:
    def get_llm(self, model: str = "llama3-8b-8192") -> ChatGroq: ...
    def get_embeddings(self) -> HuggingFaceEmbeddings: ...
    def get_vector_store(self, index_path: str) -> FAISS: ...

# core/base_service.py
class BaseService:
    def __init__(self, user: User) -> None: ...

# core/file_handler.py
class FileHandler:
    def extract_text_from_pdf(self, file_obj: InMemoryUploadedFile) -> str: ...
    def extract_text_from_docx(self, file_obj: InMemoryUploadedFile) -> str: ...
```

**Responsibilities**:
- Initialize and cache AI clients (Groq LLM, embeddings, FAISS)
- Provide base service class with user context
- Handle file parsing (PDF, DOCX) via PyMuPDF / python-docx
- Expose shared exceptions and response schemas

---

### 2. `resume_engine` — Resume Analysis Module

**Purpose**: Parse resumes, score them against job descriptions, identify skill gaps, and suggest improvements.

**Interface (Python)**:
```python
# resume_engine/services.py
class ResumeService(BaseService):
    def analyze_resume(self, file: InMemoryUploadedFile, target_role: str) -> ResumeAnalysisResult: ...
    def get_improvement_suggestions(self, analysis_id: int) -> list[Suggestion]: ...
    def get_analysis_history(self) -> QuerySet[ResumeAnalysis]: ...

# resume_engine/serializers.py
class ResumeAnalysisSerializer(ModelSerializer):
    class Meta:
        model = ResumeAnalysis
        fields = ["id", "score", "gaps", "suggestions", "created_at"]
```

**Responsibilities**:
- PDF/DOCX text extraction via `core.FileHandler`
- Semantic matching against FAISS job description index
- LangChain prompt chain for scoring and gap identification
- Persist analysis records to PostgreSQL

---

### 3. `communication_hub` — Communication Skills Module

**Purpose**: Evaluate written and verbal communication; provide language learning exercises.

**Interface (Python)**:
```python
# communication_hub/services.py
class CommunicationService(BaseService):
    def analyze_writing(self, text: str, context: str) -> WritingFeedback: ...
    def generate_language_exercise(self, language: str, level: str) -> Exercise: ...
    def evaluate_exercise_response(self, exercise_id: int, response: str) -> EvaluationResult: ...
    def get_progress_summary(self) -> ProgressSummary: ...
```

**Responsibilities**:
- Grammar, clarity, and tone analysis via LangChain + Groq
- Language exercise generation (vocabulary, grammar drills)
- Track communication skill progress over time

---

### 4. `career_coach` — Career Guidance Module

**Purpose**: Identify skill gaps relative to target roles, provide learning roadmaps, and track goals.

**Interface (Python)**:
```python
# career_coach/services.py
class CareerCoachService(BaseService):
    def analyze_skill_gaps(self, target_role: str, current_skills: list[str]) -> SkillGapReport: ...
    def generate_roadmap(self, gap_report_id: int) -> LearningRoadmap: ...
    def update_goal(self, goal_id: int, status: str) -> CareerGoal: ...
    def get_dashboard(self) -> CareerDashboard: ...
```

**Responsibilities**:
- Compare student skill profile against role requirements (FAISS + LangChain)
- Generate structured learning roadmaps with milestones
- Maintain and track career goals

---

### 5. `interview_coach` — Interview Practice Module

**Purpose**: Simulate technical and behavioral interviews, evaluate answers, and provide targeted feedback.

**Interface (Python)**:
```python
# interview_coach/services.py
class InterviewCoachService(BaseService):
    def start_session(self, role: str, difficulty: str, interview_type: str) -> InterviewSession: ...
    def get_next_question(self, session_id: int) -> InterviewQuestion: ...
    def submit_answer(self, session_id: int, question_id: int, answer: str) -> AnswerEvaluation: ...
    def end_session(self, session_id: int) -> SessionReport: ...
```

**Responsibilities**:
- Generate contextually appropriate interview questions via LangChain
- Evaluate answers for relevance, depth, and communication quality
- Produce per-session performance reports

---

### 6. `learning_tracker` — Placement Readiness Module

**Purpose**: Aggregate progress across all modules, compute placement readiness scores, and surface next steps.

**Interface (Python)**:
```python
# learning_tracker/services.py
class LearningTrackerService(BaseService):
    def compute_readiness_score(self) -> ReadinessReport: ...
    def log_activity(self, module: str, activity_type: str, metadata: dict) -> ActivityLog: ...
    def get_weekly_summary(self) -> WeeklySummary: ...
    def get_badge_progress(self) -> list[BadgeProgress]: ...
```

**Responsibilities**:
- Pull progress data from all five modules
- Apply weighted scoring model for placement readiness
- Generate actionable weekly summaries and badge/achievement tracking

---

## Data Models

### `core` — Shared Models

```python
# Extends Django's AbstractUser
class StudentProfile(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE)
    target_role = models.CharField(max_length=200, blank=True)
    current_skills = models.JSONField(default=list)
    education_level = models.CharField(max_length=100, blank=True)
    years_of_experience = models.PositiveSmallIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
```

### `resume_engine` Models

```python
class Resume(models.Model):
    student = models.ForeignKey(StudentProfile, on_delete=models.CASCADE)
    file = models.FileField(upload_to="resumes/")
    raw_text = models.TextField()
    uploaded_at = models.DateTimeField(auto_now_add=True)

class ResumeAnalysis(models.Model):
    resume = models.ForeignKey(Resume, on_delete=models.CASCADE, related_name="analyses")
    target_role = models.CharField(max_length=200)
    score = models.FloatField()  # 0.0 – 100.0
    gaps = models.JSONField(default=list)          # [{"skill": str, "severity": str}]
    suggestions = models.JSONField(default=list)   # [{"section": str, "text": str}]
    created_at = models.DateTimeField(auto_now_add=True)
```

### `communication_hub` Models

```python
class CommunicationSession(models.Model):
    student = models.ForeignKey(StudentProfile, on_delete=models.CASCADE)
    session_type = models.CharField(max_length=50)  # "writing" | "language"
    language = models.CharField(max_length=50, blank=True)
    level = models.CharField(max_length=20, blank=True)   # "A1"–"C2"
    created_at = models.DateTimeField(auto_now_add=True)

class Exercise(models.Model):
    session = models.ForeignKey(CommunicationSession, on_delete=models.CASCADE)
    prompt = models.TextField()
    expected_patterns = models.JSONField(default=list)
    difficulty = models.CharField(max_length=20)
    created_at = models.DateTimeField(auto_now_add=True)

class ExerciseResponse(models.Model):
    exercise = models.ForeignKey(Exercise, on_delete=models.CASCADE)
    student_response = models.TextField()
    score = models.FloatField()
    feedback = models.TextField()
    submitted_at = models.DateTimeField(auto_now_add=True)
```

### `career_coach` Models

```python
class SkillGapReport(models.Model):
    student = models.ForeignKey(StudentProfile, on_delete=models.CASCADE)
    target_role = models.CharField(max_length=200)
    missing_skills = models.JSONField(default=list)
    recommended_resources = models.JSONField(default=list)
    created_at = models.DateTimeField(auto_now_add=True)

class LearningRoadmap(models.Model):
    gap_report = models.OneToOneField(SkillGapReport, on_delete=models.CASCADE)
    milestones = models.JSONField(default=list)   # [{week, goal, resources}]
    estimated_weeks = models.PositiveSmallIntegerField()
    created_at = models.DateTimeField(auto_now_add=True)

class CareerGoal(models.Model):
    student = models.ForeignKey(StudentProfile, on_delete=models.CASCADE)
    title = models.CharField(max_length=255)
    status = models.CharField(max_length=20, default="pending")  # pending|active|done
    due_date = models.DateField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
```

### `interview_coach` Models

```python
class InterviewSession(models.Model):
    student = models.ForeignKey(StudentProfile, on_delete=models.CASCADE)
    role = models.CharField(max_length=200)
    interview_type = models.CharField(max_length=30)  # "technical" | "behavioral" | "mixed"
    difficulty = models.CharField(max_length=20)       # "easy" | "medium" | "hard"
    status = models.CharField(max_length=20, default="active")
    overall_score = models.FloatField(null=True, blank=True)
    started_at = models.DateTimeField(auto_now_add=True)
    ended_at = models.DateTimeField(null=True, blank=True)

class InterviewQuestion(models.Model):
    session = models.ForeignKey(InterviewSession, on_delete=models.CASCADE)
    question_text = models.TextField()
    question_type = models.CharField(max_length=30)   # "technical" | "behavioral"
    order_index = models.PositiveSmallIntegerField()
    ideal_answer_hints = models.JSONField(default=list)

class InterviewResponse(models.Model):
    question = models.ForeignKey(InterviewQuestion, on_delete=models.CASCADE)
    student_answer = models.TextField()
    score = models.FloatField()
    feedback = models.TextField()
    follow_up_question = models.TextField(blank=True)
    submitted_at = models.DateTimeField(auto_now_add=True)
```

### `learning_tracker` Models

```python
class ActivityLog(models.Model):
    student = models.ForeignKey(StudentProfile, on_delete=models.CASCADE)
    module = models.CharField(max_length=50)   # "resume"|"communication"|"career"|"interview"
    activity_type = models.CharField(max_length=100)
    metadata = models.JSONField(default=dict)
    logged_at = models.DateTimeField(auto_now_add=True)

class PlacementReadiness(models.Model):
    student = models.ForeignKey(StudentProfile, on_delete=models.CASCADE)
    overall_score = models.FloatField()
    resume_score = models.FloatField(default=0)
    communication_score = models.FloatField(default=0)
    career_score = models.FloatField(default=0)
    interview_score = models.FloatField(default=0)
    computed_at = models.DateTimeField(auto_now_add=True)

class Badge(models.Model):
    name = models.CharField(max_length=100, unique=True)
    description = models.TextField()
    icon = models.CharField(max_length=100)
    criteria = models.JSONField()

class StudentBadge(models.Model):
    student = models.ForeignKey(StudentProfile, on_delete=models.CASCADE)
    badge = models.ForeignKey(Badge, on_delete=models.CASCADE)
    earned_at = models.DateTimeField(auto_now_add=True)
```

---

## Algorithmic Pseudocode with Formal Specifications

### Algorithm 1: Resume Analysis Pipeline

```python
def analyze_resume(file: InMemoryUploadedFile, target_role: str, student: StudentProfile) -> ResumeAnalysisResult:
    """
    Preconditions:
      - file is a valid PDF or DOCX (non-empty, size < 5MB)
      - target_role is a non-empty string
      - student is an authenticated StudentProfile instance

    Postconditions:
      - Returns ResumeAnalysisResult with score in [0.0, 100.0]
      - Persists Resume and ResumeAnalysis records to DB
      - gaps list contains zero or more SkillGap entries
      - suggestions list contains zero or more actionable Suggestion entries

    Loop Invariants (chunk processing):
      - All processed chunks have been embedded before next chunk begins
      - FAISS index state is read-only during the entire pipeline run
    """
    # Step 1: Extract text
    raw_text = file_handler.extract_text(file)
    assert len(raw_text) > 50, "Resume text too short to analyze"

    # Step 2: Save raw resume
    resume = Resume.objects.create(student=student, file=file, raw_text=raw_text)

    # Step 3: Chunking for semantic search
    chunks = text_splitter.split_text(raw_text)  # RecursiveCharacterTextSplitter
    assert len(chunks) >= 1

    # Step 4: FAISS similarity search against JD embeddings
    jd_context = vector_store.similarity_search(target_role, k=5)

    # Step 5: LangChain analysis chain
    chain_result = resume_analysis_chain.run({
        "resume_text": raw_text,
        "job_description_context": jd_context,
        "target_role": target_role
    })
    # chain_result is structured JSON: {score, gaps, suggestions}
    assert 0.0 <= chain_result["score"] <= 100.0

    # Step 6: Persist analysis
    analysis = ResumeAnalysis.objects.create(
        resume=resume,
        target_role=target_role,
        score=chain_result["score"],
        gaps=chain_result["gaps"],
        suggestions=chain_result["suggestions"]
    )

    return ResumeAnalysisResult.from_model(analysis)
```

---

### Algorithm 2: Interview Session — Answer Evaluation

```python
def evaluate_answer(session_id: int, question_id: int, answer: str, student: StudentProfile) -> AnswerEvaluation:
    """
    Preconditions:
      - session exists, belongs to student, and status == "active"
      - question belongs to the session
      - answer is a non-empty string (len > 10 chars)

    Postconditions:
      - Returns AnswerEvaluation with score in [0.0, 10.0]
      - Persists InterviewResponse record
      - If last question: session status updated to "completed", overall_score computed

    Loop Invariants (multi-turn answer context):
      - Prior responses in session are retrieved in order_index order
      - Context window respects LLM token limit (<= 4000 tokens)
    """
    session = InterviewSession.objects.get(id=session_id, student=student, status="active")
    question = InterviewQuestion.objects.get(id=question_id, session=session)

    # Build conversation history for context-aware evaluation
    prior_responses = InterviewResponse.objects.filter(
        question__session=session
    ).select_related("question").order_by("question__order_index")

    evaluation = answer_evaluation_chain.run({
        "role": session.role,
        "question": question.question_text,
        "ideal_hints": question.ideal_answer_hints,
        "student_answer": answer,
        "prior_context": [r.student_answer for r in prior_responses]
    })
    assert 0.0 <= evaluation["score"] <= 10.0

    response = InterviewResponse.objects.create(
        question=question,
        student_answer=answer,
        score=evaluation["score"],
        feedback=evaluation["feedback"],
        follow_up_question=evaluation.get("follow_up", "")
    )

    # Check if session is complete
    total_questions = session.questions.count()
    answered = session.questions.filter(responses__isnull=False).count()
    if answered >= total_questions:
        _finalize_session(session)

    return AnswerEvaluation.from_model(response)
```

---

### Algorithm 3: Placement Readiness Score Computation

```python
def compute_readiness_score(student: StudentProfile) -> ReadinessReport:
    """
    Preconditions:
      - student is a valid authenticated StudentProfile

    Postconditions:
      - Returns ReadinessReport with overall_score in [0.0, 100.0]
      - Each module sub-score is in [0.0, 100.0]
      - Persists PlacementReadiness snapshot to DB
      - If any module has no data, its contribution is 0 (not an error)

    Loop Invariants:
      - Weighted sum never exceeds 100.0 given weights sum to 1.0
    """
    WEIGHTS = {
        "resume":        0.30,
        "interview":     0.30,
        "career":        0.20,
        "communication": 0.20,
    }

    scores = {}

    # Resume: average of last 3 analysis scores
    resume_analyses = ResumeAnalysis.objects.filter(
        resume__student=student
    ).order_by("-created_at")[:3]
    scores["resume"] = mean([a.score for a in resume_analyses]) if resume_analyses else 0.0

    # Interview: average of last 5 session overall scores
    interview_sessions = InterviewSession.objects.filter(
        student=student, status="completed", overall_score__isnull=False
    ).order_by("-ended_at")[:5]
    scores["interview"] = mean([s.overall_score for s in interview_sessions]) if interview_sessions else 0.0

    # Career: percentage of completed career goals
    total_goals = CareerGoal.objects.filter(student=student).count()
    done_goals = CareerGoal.objects.filter(student=student, status="done").count()
    scores["career"] = (done_goals / total_goals * 100) if total_goals > 0 else 0.0

    # Communication: average exercise scores from last 7 days
    cutoff = now() - timedelta(days=7)
    comm_responses = ExerciseResponse.objects.filter(
        exercise__session__student=student,
        submitted_at__gte=cutoff
    )
    scores["communication"] = mean([r.score for r in comm_responses]) if comm_responses else 0.0

    # Weighted aggregate
    overall = sum(scores[m] * WEIGHTS[m] for m in WEIGHTS)
    assert 0.0 <= overall <= 100.0

    readiness = PlacementReadiness.objects.create(
        student=student,
        overall_score=overall,
        resume_score=scores["resume"],
        communication_score=scores["communication"],
        career_score=scores["career"],
        interview_score=scores["interview"]
    )

    return ReadinessReport.from_model(readiness, scores)
```

---

## Key Functions with Formal Specifications

### `ResumeService.get_improvement_suggestions()`

```python
def get_improvement_suggestions(self, analysis_id: int) -> list[Suggestion]:
```

**Preconditions**:
- `analysis_id` refers to an existing `ResumeAnalysis` owned by `self.user`
- The analysis `gaps` field is non-empty

**Postconditions**:
- Returns list of `Suggestion` objects, one per gap entry
- Each suggestion has non-empty `section` and `text` fields
- Order mirrors gap severity (high → medium → low)
- No DB writes; read-only operation

---

### `InterviewCoachService.start_session()`

```python
def start_session(self, role: str, difficulty: str, interview_type: str) -> InterviewSession:
```

**Preconditions**:
- `role` is a non-empty string (max 200 chars)
- `difficulty` ∈ {"easy", "medium", "hard"}
- `interview_type` ∈ {"technical", "behavioral", "mixed"}
- No other active session exists for the same user (enforced at service level)

**Postconditions**:
- Creates and returns a new `InterviewSession` with `status="active"`
- Generates between 5 and 10 `InterviewQuestion` records linked to the session
- Questions are ordered by `order_index` starting at 0

---

### `LearningTrackerService.log_activity()`

```python
def log_activity(self, module: str, activity_type: str, metadata: dict) -> ActivityLog:
```

**Preconditions**:
- `module` ∈ {"resume", "communication", "career", "interview"}
- `activity_type` is a non-empty string
- `metadata` is a serializable dict (JSON-safe)

**Postconditions**:
- Persists `ActivityLog` record with `logged_at = now()`
- Triggers badge evaluation asynchronously (Celery task)
- Returns the saved `ActivityLog` instance

---

## API Endpoint Reference

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register/` | Student registration |
| POST | `/api/auth/login/` | JWT login → `{access, refresh}` |
| POST | `/api/auth/token/refresh/` | Refresh access token |
| GET/PUT | `/api/auth/profile/` | Get/update student profile |

### Resume Engine
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/resume/analyze/` | Upload resume + target role → analysis |
| GET | `/api/resume/analyses/` | List analysis history |
| GET | `/api/resume/analyses/{id}/` | Get single analysis detail |
| GET | `/api/resume/analyses/{id}/suggestions/` | Get improvement suggestions |

### Communication Hub
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/communication/writing/analyze/` | Submit text for writing feedback |
| POST | `/api/communication/language/exercise/` | Generate language exercise |
| POST | `/api/communication/language/exercise/{id}/submit/` | Submit exercise response |
| GET | `/api/communication/progress/` | Get communication progress summary |

### Career Coach
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/career/skill-gap/` | Analyze skill gaps for target role |
| GET | `/api/career/skill-gap/{id}/roadmap/` | Get learning roadmap |
| GET/POST | `/api/career/goals/` | List / create career goals |
| PATCH | `/api/career/goals/{id}/` | Update goal status |
| GET | `/api/career/dashboard/` | Career dashboard summary |

### Interview Coach
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/interview/sessions/` | Start new interview session |
| GET | `/api/interview/sessions/{id}/` | Get session state + next question |
| POST | `/api/interview/sessions/{id}/answer/` | Submit answer → evaluation |
| POST | `/api/interview/sessions/{id}/end/` | End session → session report |
| GET | `/api/interview/sessions/` | List past sessions |

### Learning Tracker
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/tracker/readiness/` | Compute + get placement readiness |
| GET | `/api/tracker/activity/` | Activity log history |
| GET | `/api/tracker/summary/weekly/` | Weekly performance summary |
| GET | `/api/tracker/badges/` | Earned badges + progress |

---

## Frontend Architecture (React + TypeScript + Tailwind CSS)

### Directory Structure

```
frontend/
├── src/
│   ├── app/
│   │   ├── store.ts               # Redux Toolkit store
│   │   └── router.tsx             # React Router v6 routes
│   ├── core/
│   │   ├── api/
│   │   │   ├── apiClient.ts       # Axios instance + JWT interceptors
│   │   │   └── endpoints.ts       # API endpoint constants
│   │   ├── components/            # Shared UI components
│   │   │   ├── Button.tsx
│   │   │   ├── Card.tsx
│   │   │   ├── ProgressBar.tsx
│   │   │   └── ScoreBadge.tsx
│   │   ├── hooks/
│   │   │   ├── useAuth.ts
│   │   │   └── useToast.ts
│   │   └── types/                 # Global TypeScript types
│   ├── features/
│   │   ├── auth/
│   │   ├── resume/
│   │   ├── communication/
│   │   ├── career/
│   │   ├── interview/
│   │   └── tracker/
│   └── main.tsx
```

### Feature Slice Pattern (Resume example)

```typescript
// features/resume/resumeSlice.ts
interface ResumeState {
  analyses: ResumeAnalysis[]
  currentAnalysis: ResumeAnalysis | null
  isLoading: boolean
  error: string | null
}

// features/resume/hooks/useResumeAnalysis.ts
export function useResumeAnalysis() {
  const dispatch = useAppDispatch()
  const { currentAnalysis, isLoading } = useAppSelector(s => s.resume)

  const analyzeResume = async (file: File, targetRole: string): Promise<void> => {
    const formData = new FormData()
    formData.append("file", file)
    formData.append("target_role", targetRole)
    await dispatch(analyzeResumeThunk(formData))
  }

  return { analyzeResume, currentAnalysis, isLoading }
}
```

---

## Error Handling

### Error Scenario 1: AI Service Unavailable (Groq API Timeout)

**Condition**: Groq API returns 503 or times out after 30s  
**Response**: Return `503` to client with `{"error": "AI service temporarily unavailable. Please retry in a moment."}`  
**Recovery**: Exponential back-off retry (3 attempts: 1s, 2s, 4s) via `tenacity`. If all fail, log to Sentry and return degraded response (raw text analysis only, no AI scoring).

### Error Scenario 2: Invalid/Corrupt Resume File

**Condition**: Uploaded file is not parseable (corrupted PDF, password-protected, empty)  
**Response**: Return `400` with `{"error": "Unable to parse the uploaded file. Please upload a valid PDF or DOCX."}`  
**Recovery**: No retry; prompt user to re-upload. Log file metadata for debugging.

### Error Scenario 3: FAISS Index Missing

**Condition**: Vector store file not found at startup or during search  
**Response**: Log critical error, fall back to keyword-based matching (no embedding search)  
**Recovery**: Alert ops team; rebuild index from seed job description dataset as a management command.

### Error Scenario 4: Concurrent Interview Sessions

**Condition**: User attempts to start a second session while one is active  
**Response**: Return `409` with `{"error": "You already have an active interview session.", "active_session_id": <id>}`  
**Recovery**: Client routes user to the existing session.

---

## Testing Strategy

### Unit Testing Approach

Each service class is unit-tested with mocked AI calls and an in-memory SQLite DB (pytest-django). Key test cases per module:

- `ResumeService`: test valid PDF analysis, empty text rejection, score boundary (0–100)
- `InterviewCoachService`: test session creation, answer evaluation scoring, session finalization
- `LearningTrackerService`: test weighted score formula, zero-data edge case, badge trigger
- `CareerCoachService`: test skill gap diff logic, roadmap milestone generation

### Property-Based Testing Approach

**Library**: Hypothesis (Python) for backend; fast-check for TypeScript frontend.

Key properties to verify:
- **Score invariant**: ∀ resume ∈ valid_resumes → score ∈ [0.0, 100.0]
- **Readiness composition**: overall_score = Σ(weight_i × module_score_i) where Σ weights = 1.0
- **Session ordering**: ∀ session → questions returned in ascending order_index
- **Idempotency**: calling `compute_readiness_score` twice with same DB state returns same overall_score

### Integration Testing Approach

- Use `pytest` + `factory_boy` for fixture generation
- Test full request-response cycle via Django test client
- Verify JWT auth flow end-to-end
- Test AI chain mocking with `LangChain` community fake LLMs

---

## Performance Considerations

- **FAISS index**: Pre-built and loaded once at Django startup via `AppConfig.ready()`. Index is read-only during runtime; rebuilt offline via management command when JD dataset updates.
- **Async AI calls**: Long-running LangChain chains are offloaded to Celery + Redis workers to keep API response times under 2s. Endpoints return `202 Accepted` + `task_id`; client polls `/api/tasks/{id}/status/`.
- **Caching**: Resume analysis results and readiness scores are cached in Redis for 10 minutes (invalidated on new activity). Avoids redundant LLM calls.
- **Pagination**: All list endpoints use cursor-based pagination (page_size=20) to handle large history sets.
- **Database indexes**: Foreign keys, `created_at` DESC, and `student + status` composite indexes on high-query tables.

---

## Security Considerations

- **Authentication**: JWT (djangorestframework-simplejwt) with short-lived access tokens (15 min) and refresh tokens (7 days, rotated on use).
- **Authorization**: All views use `IsAuthenticated` permission. Service layer enforces object-level ownership (`student=request.user.studentprofile`).
- **File uploads**: Validate MIME type server-side (not just extension). Enforce 5MB size limit. Store files in isolated S3 bucket (or local `MEDIA_ROOT` in dev) — never serve from Django process.
- **Secrets management**: `GROQ_API_KEY`, `SECRET_KEY`, DB credentials via environment variables; never committed to source control.
- **Rate limiting**: `django-ratelimit` on AI endpoints (10 req/min per user) to prevent runaway LLM costs.
- **CORS**: Restrict `CORS_ALLOWED_ORIGINS` to known frontend origin(s) only.
- **Input sanitization**: All user text inputs stripped of HTML/script tags before being passed to LLM prompts to prevent prompt injection.

---

## Dependencies

### Backend (Python)
| Package | Purpose |
|---------|---------|
| `djangorestframework` | REST API framework |
| `djangorestframework-simplejwt` | JWT authentication |
| `psycopg2-binary` | PostgreSQL adapter |
| `langchain` | LLM chain orchestration |
| `langchain-groq` | Groq LLM provider |
| `langchain-community` | FAISS integration, HuggingFace embeddings |
| `faiss-cpu` | Vector similarity search |
| `sentence-transformers` | Embedding model |
| `PyMuPDF` (fitz) | PDF text extraction |
| `python-docx` | DOCX text extraction |
| `celery` | Async task queue |
| `redis` | Celery broker + caching |
| `tenacity` | Retry logic for AI calls |
| `django-cors-headers` | CORS configuration |
| `django-ratelimit` | Rate limiting |
| `pytest-django` | Testing framework |
| `hypothesis` | Property-based testing |
| `factory-boy` | Test fixture factories |

### Frontend (TypeScript)
| Package | Purpose |
|---------|---------|
| `react` + `react-dom` | UI framework |
| `typescript` | Type safety |
| `tailwindcss` | Utility-first CSS |
| `@reduxjs/toolkit` | State management |
| `react-router-dom` v6 | Client-side routing |
| `axios` | HTTP client |
| `react-hook-form` | Form state management |
| `zod` | Schema validation |
| `recharts` | Progress/score charts |
| `fast-check` | Property-based testing |
| `vitest` | Test runner |
