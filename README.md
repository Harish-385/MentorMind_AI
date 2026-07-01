# VisionVoice AI- Premium Career Readiness Platform

VisionVoice AI is a comprehensive, gamified career preparation and skill progression SaaS platform. The system is powered by a multi-agent framework on the backend (Django REST Framework) and features an elegant, Linear/Apple/OpenAI-inspired dashboard workflow on the frontend (React 19 + Vite + Vanilla CSS).

---

## 🤖 1. Specialized AI Agents
The system delegates specific user workflows to specialized backend agent services:

### 1.1. Load Balancer Agent (`apps/load_balancer/`)
* **Purpose:** Acts as the gateway query classifier. It intercepts natural language inputs from the user, analyzes semantic intent, and maps the request to the correct specialist agent (e.g. Resume, Interview, or Roadmap agents) with reasoning logs.

### 1.2. Resume Intelligence Agent (`apps/resume_engine/`)
* **Purpose:** Inspects resumes for ATS compatibility, performs keyword density parsing, extracts current user skills, flags missing skill gaps relative to placement expectations, and generates detailed recommendations.
* **Resume Builder Sub-Agent:** Handles template styling configurations, collateral editing, and A4 printing compilation layout previews.

### 1.3. Communication Coach Agent (`apps/communication_hub/`)
* **Purpose:** Assesses spoken fluency, confidence, grammar, and vocabulary metrics.
* **Sub-Features:**
  - *Speak Analysis Studio:* Records speech on specific prompts and evaluates filler word usage, pacing, and qualitative notes.
  - *Daily Challenge Studio:* Features an auto-scrolling teleprompter passage scroller to gauge reading fluency and handles webcam speech video assessments.
  - *Conversation Partner speaking room:* Prompts users with verbal roleplays (friendly, tech, workplace, leadership) and returns contextual AI responses.

### 1.4. Mock Interviews Agent (`apps/interview/`)
* **Purpose:** Conducts conversational mock interviews (HR, Technical, Behavioral) based on job descriptions. Evaluates each response to generate question-specific scores, qualitative feedback remarks, and recommended model answers.

### 1.5. Career Coach Agent (`apps/learning/`)
* **Purpose:** Reviews user profile cgpa, career aspirations, and graduation timeline data to provide structural career advice, job profile benchmarking, and recommended learning pathways.

### 1.6. Smart Roadmap Agent (`apps/learning/`)
* **Purpose:** Transforms skill gaps into concrete, sequential step progress indicators, generating structured learning tasks and tracking completion status.

---

## 🖥️ 2. Static vs. Dynamic Fields by Screen

### 2.1. Main Dashboard
* **Static Fields:** Title labels ("Welcome back"), section headers ("Agent Hub", "Daily Focus", "Advisor Feed"), KPI labels ("Resume Score", "Interview Readiness"), and heat-map instructions.
* **Dynamic Fields:**
  - Student profile parameters: name, graduation year, department code (AD, EEE, CSE, AI&ML), and target goal.
  - Placement Readiness score indicator.
  - Top KPI scores with animated circular progress rings.
  - "Continue Learning" roadmap milestone text.
  - Today's challenge checklist completion state.
  - Activity contribution heat-map grid cells (color intensity mapped to student engagement).
  - Floating AI Coach Advice text card.
  - Activity Timeline chronological list.

### 2.2. Resume Analysis
* **Static Fields:** Title, instructions, drag-and-drop zone labels, card headers.
* **Dynamic Fields:**
  - File upload drag-and-drop progress and file metadata.
  - ATS compatibility match percentage score.
  - List of matched roles and target recommendations.
  - Color-coded skill chips: *Detected Skills* (Green) vs. *Missing Skills* (Orange).
  - AI recommendations checkbox checklist.
  - History grid list of past uploads.
  - Full analysis modal popup: keyword density metrics, missing skill chips, and a custom SVG Radar Chart showing role compatibility.

### 2.3. Resume Builder
* **Static Fields:** Template grid labels, step back button, navigation indicators.
* **Dynamic Fields:**
  - Template selector options (Minimal, Modern, Creative) and template previews.
  - Resume editor form inputs: Full Name, contact details, Education lists, Work Experience bullets, Project lists, and Skills string.
  - Live A4 document layout preview showing real-time text updates.
  - Device simulator select (Desktop, Mobile, A4 layout).
  - AI Assistant Panel Smart Rewrite suggestions.
  - Progress checks checklists.

### 2.4. Speak Analysis
* **Static Fields:** Main guidelines, Title, and practice rules.
* **Dynamic Fields:**
  - Current prompt topic question.
  - Audio recording stopwatch timer.
  - Animated live sound wave bars.
  - Microphone button status.
  - Live Q&A transcript box.
  - Competency feedback badges (Confidence, Fluency, Vocabulary, Grammar).
  - Detailed Report Modal stats: optimal vs. actual speech pace, filler word counters, emotion classification metrics, and custom competency Radar Charts.

### 2.5. Daily Challenge
* **Static Fields:** Challenges headers, calendar layout structures.
* **Dynamic Fields:**
  - Streak flame counter, XP Level, and XP progress bar metrics.
  - Challenge completion indicator (e.g. 1/2 Completed).
  - Teleprompter reading fluency passage text, speed sliders, scroll offset, and feedback chips.
  - Video recording preview (webcam feed or scanning mock graphic), timer, and retake controls.
  - Calendar highlighted active participation days.
  - Replay session modal: transcript logs, strengths, improvements, and AI coach remarks.

### 2.6. Conversation Partner
* **Static Fields:** Practice guidelines description, mode cards labels.
* **Dynamic Fields:**
  - Current level, streak flame, XP goal progress, and duration targets.
  - Conversation modes selector grid.
  - AI Coach avatar pulsing waves, recording state timers, and large mic button glowing shadows.
  - Conversational transcript logs (🤖 AI Coach vs. 👤 You).
  - Live audio feedback badges (Confidence, Fluency, Vocabulary, Grammar).
  - Vocabulary learned cards: terms, dictionary meanings, and usage examples.
  - AI Corrections cards: "You Said" vs. "Suggested" with grammar explanations.
  - Conversation history table grid.

### 2.7. Admin Dashboard
* **Static Fields:** Portal header labels, table headers, form inputs labels.
* **Dynamic Fields:**
  - Selected department pill filters (AD, EEE, CSE, AI&ML).
  - Performers Leaderboard rows: Rank, Name, Register Number, Department, CGPA, Target Goal, and EXP score.
  - Schema selector list (Skills, Roles, Maps, Prerequisites, Resources, Tasks, Assessments, Roadmaps).
  - Dynamic CRUD tables displaying data records.
  - Relationships select input selectors (populated dynamically from other schemas, such as selecting a skill inside the ProjectTask modal).

---

## 🛠️ 3. Currently Implemented Models & APIs

### 3.1. Django Models (`apps/`)

* **Accounts App (`apps/accounts/models.py`)**
  - `StudentProfile`: Stores college credentials, CGPA, career goals, target roles, current skills, and years of experience.
* **Learning App (`apps/learning/models.py`)**
  - `LearningPlan`: Stores overall career roadmap files and progress states.
  - `LearningTask`: Stores individual roadmap milestones, category tags, resource links, and completion statuses.
* **Interview App (`apps/interview/models.py`)**
  - `InterviewSession`: Stores mock interview sessions, type, scores, and overall feedback.
  - `InterviewHistory`: Stores individual Q&A responses, evaluation scores, and suggested model answers.
* **Communication Hub App (`apps/communication_hub/models.py`)**
  - `CommunicationAssessment`: Stores multi-dimensional grades (grammar, fluency, confidence, vocabulary).
  - `CommunicationDailyActivity`: Tracks daily logins and challenge completion dates.
  - `SpeakingSession`: Stores audio recordings metadata, transcripts, scores, and coaching feedback.
  - `LanguageProgress`: Tracks course lessons and levels progress.
* **Knowledge Base App (`apps/knowledge_base_app/models.py`)**
  - `RAGDocument` & `RAGChunk`: Handles semantic vector chunking data for LLM context retrieval.

### 3.2. Django REST API Endpoints

#### Authentication & Profiles
* `POST /api/auth/register/` — Register new user profile.
* `POST /api/auth/login/` — Authenticate and receive JWT tokens.
* `POST /api/auth/logout/` — Invalidate user tokens.
* `GET /api/auth/profile/` — Fetch user profile credentials.

#### Resume Intelligence
* `POST /api/resume/upload/` — Upload and analyze resume against target role.
* `GET /api/resume/analytics/` — Retrieve resume match history.

#### Learning & Roadmaps
* `GET /api/learning/plan/` — Retrieve active learning roadmap.
* `POST /api/learning/generate/` — Generate personalized path based on profile.
* `POST /api/learning/tasks/<pk>/toggle/` — Mark learning task as complete/incomplete.

#### Mock Interviews
* `GET /api/interview/sessions/` — List interview history sessions.
* `POST /api/interview/start/` — Initiate technical/behavioral sessions.
* `POST /api/interview/submit_answer/` — Submit answer, evaluate, and fetch next question.

#### Communication Coach
* `GET /api/communication/analytics/` — Fetch speaking scores history.

---

## ⚡ 4. Client-Side Mocked Databases (LocalStorage)

To ensure zero database schema lock bottlenecks, the following features use a high-fidelity, persistent LocalStorage schema:

1. **Conversation Partner Room:** Dynamic mock speech dialog exchanges, live audio assessment updates, vocabulary cards, and correction tips are managed reactively and preserved in history.
2. **Admin Panel Workspace (Credentials: `0000` / `harish`):**
   - Performers Leaderboard is classified by departments dynamically.
   - 11 relational schemas are managed via local storage collections:
     - `admin_db_skills` (`Skill`)
     - `admin_db_career_roles` (`CareerRole`)
     - `admin_db_role_skill_maps` (`RoleSkillMap`)
     - `admin_db_skill_prerequisites` (`SkillPrerequisite`)
     - `admin_db_learning_resources` (`LearningResource`)
     - `admin_db_project_tasks` (`ProjectTask`)
     - `admin_db_assessments` (`Assessment`)
     - `admin_db_roadmap_templates` (`RoadmapTemplate`)
     - `admin_db_user_roadmaps` (`UserRoadmap`)
     - `admin_db_user_skill_progress` (`UserSkillProgress`)
     - `admin_db_recommendation_logs` (`RecommendationLog`)
