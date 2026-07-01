# VisionVoice AI - Agents & Components Documentation

## Overview

VisionVoice AI is a comprehensive career and skill development platform built with Django REST Framework. The system is organized around specialized agents, each managing a distinct set of components for specific user workflows. Below is a detailed breakdown of each agent and its associated components.

---

## 📚 Table of Contents

1. [Learning Agent](#learning-agent)
2. [Interview Agent](#interview-agent)
3. [Resume Agent](#resume-agent)
4. [Communication Agent](#communication-agent)
5. [Career Coach Agent](#career-coach-agent)
6. [Skill Gap Agent](#skill-gap-agent)

---

## Learning Agent

**Purpose:** Manages personalized learning pathways for skill development and career progression.

### Components

#### Models
- **LearningPlan**
  - Represents a comprehensive learning roadmap for a user
  - Fields: `user`, `title`, `target_role`, `start_date`, `end_date`, `status`
  - Tracks overall learning progress and timeline

- **LearningTask**
  - Individual learning milestones within a plan
  - Fields: `plan` (FK), `task_name`, `description`, `duration`, `category`, `resource_link`, `completed`, `completed_at`
  - Tracks task completion status and timestamps

#### API Endpoints
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/learning/plan/` | Fetch user's current active learning plan |
| POST | `/api/learning/generate/` | Generate personalized learning roadmap |
| POST | `/api/learning/tasks/<pk>/toggle/` | Toggle task completion status |

#### Serializers
- **LearningTaskSerializer**
  - Serializes individual tasks with completion data
  - Includes: `id`, `task_name`, `description`, `duration`, `category`, `resource_link`, `completed`, `completed_at`

- **LearningPlanSerializer**
  - Serializes complete learning plans with nested tasks
  - Includes: `id`, `title`, `target_role`, `start_date`, `end_date`, `status`, `tasks`, `completion_percentage` (computed)

#### Services
- **LearningAgent** (`apps/learning/services/learning_agent.py`)
  - `generate_personalized_roadmap()`: Generates tailored learning tasks based on:
    - User profile and target role
    - Resume analysis (skill gaps, weaknesses)
    - Career aspirations
  - Returns list of task data with resource recommendations

#### Features
- Personalized roadmap generation using resume analysis
- Progress tracking with completion percentage
- Task categorization by skill domain
- Duration estimation for each learning milestone

---

## Interview Agent

**Purpose:** Conducts AI-powered mock interviews with feedback and scoring.

### Components

#### Models
- **InterviewSession**
  - Represents a complete interview session
  - Fields: `user`, `interview_type`, `job_description`, `score`, `feedback`, `is_completed`, `current_question_index`, `max_questions`, `created_at`
  - Tracks session progress and overall performance

- **InterviewHistory**
  - Q&A records within a session
  - Fields: `session` (FK), `question`, `answer`, `model_answer`, `score`, `feedback`, `created_at`
  - Stores individual question evaluation and scoring

#### API Endpoints
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/interview/sessions/` | List all interview sessions for user |
| GET | `/api/interview/sessions/<pk>/` | Retrieve specific interview session |
| POST | `/api/interview/start/` | Start new interview session |
| POST | `/api/interview/submit_answer/` | Submit answer and get next question |

#### Serializers
- **InterviewHistorySerializer**
  - Serializes Q&A pairs
  - Includes: `id`, `question`, `answer`, `model_answer`, `score`, `feedback`, `created_at`

- **InterviewSessionSerializer**
  - Serializes complete interview sessions with history
  - Includes: `id`, `interview_type`, `score`, `feedback`, `is_completed`, `current_question_index`, `max_questions`, `job_description`, `created_at`, `history`

#### Services
- **InterviewAgent** (`apps/interview/services/interview_agent.py`)
  - `generate_next_question()`: Generates contextual interview questions based on:
    - Interview type (behavioral, technical, etc.)
    - Job description
    - Student profile
    - Previous answers in history
  - `evaluate_question_response()`: Scores and provides feedback on answers
    - Returns: `score`, `feedback`, `model_answer`
  - `evaluate_overall_session()`: Provides aggregate performance metrics
    - Returns: `score`, `feedback`, `strengths`, `weaknesses`, `recommendations`

#### Features
- Dynamic question generation based on job description
- Real-time answer evaluation with scoring
- Comprehensive feedback with model answers
- Interview type customization (behavioral, technical, etc.)
- Session progress tracking

---

## Resume Agent

**Purpose:** Analyzes resumes for ATS compatibility, skill detection, and optimization recommendations.

### Components

#### Models
- **Resume**
  - Stores uploaded resume files
  - Fields: `user` (FK), `file`, `extracted_text`, `uploaded_at`
  - Tracks upload history and extracted content

- **ResumeAnalysis**
  - Detailed analysis results
  - Fields: `resume` (OneToOne FK), `ats_score`, `resume_score`, `jd_match_score`, `detected_skills`, `strengths`, `weaknesses`, `recommendations`, `created_at`
  - Provides: ATS compatibility score, skill assessment, strengths/weaknesses, improvement recommendations

- **SkillGap**
  - Identified skill gaps relative to job requirements
  - Fields: `analysis` (OneToOne FK), `missing_skills`, `recommended_skills`
  - Bridges resume analysis with learning recommendations

#### API Endpoints
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/resume/upload/` | Upload and analyze resume |
| GET | `/api/resume/analysis/<pk>/` | Retrieve resume analysis |
| GET | `/api/resume/skill-gaps/<pk>/` | Get identified skill gaps |

#### Services
- **ResumeAgent** (to be implemented in `apps/resume_engine/services/`)
  - Resume parsing and text extraction
  - ATS score calculation
  - Skill detection and matching
  - JD (Job Description) matching
  - Gap analysis relative to target roles

#### Features
- ATS (Applicant Tracking System) compatibility scoring
- Skill extraction and detection
- Resume vs. job description matching
- Detailed strengths and weaknesses assessment
- Actionable improvement recommendations
- Integration with learning plan generation

---

## Communication Agent

**Purpose:** Assesses and improves communication skills through speaking sessions and assessments.

### Components

#### Models
- **CommunicationAssessment**
  - Comprehensive communication skills evaluation
  - Fields: `user`, `grammar_score`, `fluency_score`, `confidence_score`, `vocabulary_score`, `overall_score`, `strengths`, `weaknesses`, `recommendations`, `assessment_type`, `assessment_date`
  - Tracks multi-dimensional communication metrics

- **SpeakingSession**
  - Individual speaking practice sessions
  - Fields: `user`, `audio_file`, `transcript`, `score`, `feedback`, `created_at`
  - Records audio and AI-generated feedback

- **LanguageProgress**
  - Language learning progression tracking
  - Fields: `user`, `language`, `level`, `score`, `lessons_completed`
  - Tracks progress across multiple languages and levels

- **CommunicationDailyActivity**
  - Daily engagement tracking
  - Fields: `user`, `date`, `has_visited`, `has_completed_challenge`
  - Gamification and consistency tracking (unique_together: user, date)

#### API Endpoints
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/communication/assess/` | Create communication assessment |
| GET | `/api/communication/assessments/` | List user assessments |
| POST | `/api/communication/speaking-session/` | Submit speaking session |
| GET | `/api/communication/progress/` | Get language progress |

#### Serializers
- **CommunicationAssessmentSerializer**
  - Includes: `id`, `grammar_score`, `fluency_score`, `confidence_score`, `vocabulary_score`, `overall_score`, `strengths`, `weaknesses`, `recommendations`, `assessment_type`, `assessment_date`

- **SpeakingSessionSerializer**
  - Includes: `id`, `audio_file`, `transcript`, `score`, `feedback`, `created_at`

- **LanguageProgressSerializer**
  - Includes: `id`, `language`, `level`, `score`, `lessons_completed`

#### Services
- **CommunicationAgent** (`apps/communication_hub/services/communication_agent.py`)
  - Speech recognition and transcription
  - Grammar and fluency analysis
  - Confidence assessment
  - Vocabulary evaluation
  - Personalized feedback generation

#### Features
- Multi-dimensional communication assessment
- Audio recording and analysis
- Real-time transcription and feedback
- Grammar and fluency scoring
- Vocabulary assessment
- Language level tracking
- Daily challenge system for engagement

---

## Career Coach Agent

**Purpose:** Provides career guidance, mentoring, and personalized career advice.

### Components

#### Purpose & Responsibility
- Career path recommendations
- Role transition guidance
- Salary and market insights
- Industry trend analysis
- Mentorship and personalized advice

#### Planned Components
- **CareerAdvice Model** (to be implemented)
  - Store personalized career recommendations
  
- **CareerPathway Model** (to be implemented)
  - Track potential career trajectories
  
- **API Endpoints** (to be implemented)
  - GET `/api/career/advice/`
  - POST `/api/career/generate-roadmap/`
  - GET `/api/career/market-insights/`

#### Integration Points
- Uses student profile for career preferences
- Consumes resume analysis for current skillset
- Integrates with learning agent for skill development recommendations
- Coordinates with interview agent for role-specific prep

---

## Skill Gap Agent

**Purpose:** Identifies skill deficiencies and bridges gaps through targeted recommendations.

### Components

#### Purpose & Responsibility
- Analyze resume against job requirements
- Identify missing technical and soft skills
- Recommend skill development priorities
- Track skill acquisition progress

#### Current Implementation
- **SkillGap Model** (implemented in `apps/resume_engine/models.py`)
  - Fields: `analysis` (OneToOne FK), `missing_skills`, `recommended_skills`

#### Integration with Other Components
- **Resume Analysis** → Skill Detection
  - Extracts detected skills from resume
  - Compares against job requirements
  
- **Learning Plan Generation** → Skill Development
  - Learning agent uses skill gaps to prioritize tasks
  - Generates learning recommendations for missing skills
  
- **Interview Prep** → Skill Assessment
  - Interview questions tailored to skill gaps
  - Feedback highlights skill-specific improvements

#### API Integration Points
| Component | Integration |
|-----------|-------------|
| Resume Engine | Reads `detected_skills` from ResumeAnalysis |
| Learning Agent | Uses `missing_skills` for roadmap generation |
| Interview Agent | Customizes questions based on skill gaps |
| Communication Agent | Prioritizes soft skills assessment |

#### Planned Enhancements
- Skill proficiency level assessment
- Industry benchmark comparison
- Priority ranking by market demand
- Skill correlation and prerequisite mapping

---

## Student Profile & Accounts

**Purpose:** Central user management and profile information.

### Components

#### Models
- **StudentProfile** (`apps/accounts/models.py`)
  - Fields: `user`, `target_role`, `current_skills`, `experience_level`, `bio`, `resume_url`
  - Central repository for user career information
  - Used by all agents for personalization

#### API Endpoints
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/accounts/profile/` | Get user profile |
| PUT | `/api/accounts/profile/` | Update user profile |

#### Serializers
- **StudentProfileSerializer** (`apps/accounts/serializers.py`)
  - Includes profile fields and read-only computed data

---

## System Architecture Overview

```
┌─────────────────────────────────────────────────────────┐
│               VisionVoice AI Platform                    │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  ┌──────────────────┐  ┌──────────────────────────┐   │
│  │  Learning Agent  │  │  Resume Agent            │   │
│  ├──────────────────┤  ├──────────────────────────┤   │
│  │ • LearningPlan   │  │ • Resume                 │   │
│  │ • LearningTask   │  │ • ResumeAnalysis         │   │
│  │ • Roadmap Gen    │  │ • SkillGap               │   │
│  └──────────────────┘  └──────────────────────────┘   │
│                                                         │
│  ┌──────────────────┐  ┌──────────────────────────┐   │
│  │ Interview Agent  │  │ Communication Agent      │   │
│  ├──────────────────┤  ├──────────────────────────┤   │
│  │ • Session        │  │ • Assessment             │   │
│  │ • History        │  │ • SpeakingSession        │   │
│  │ • Q&A Eval       │  │ • LanguageProgress       │   │
│  └──────────────────┘  └──────────────────────────┘   │
│                                                         │
│  ┌──────────────────────────────────────────────────┐  │
│  │        Career Coach & Skill Gap Agents          │  │
│  ├──────────────────────────────────────────────────┤  │
│  │ • Career Recommendations  • Skill Prioritization│  │
│  └──────────────────────────────────────────────────┘  │
│                                                         │
│  ┌──────────────────────────────────────────────────┐  │
│  │    Central: StudentProfile (User Context)       │  │
│  └──────────────────────────────────────────────────┘  │
│                                                         │
└─────────────────────────────────────────────────────────┘
```

---

## Data Flow Example: Generating a Learning Plan

```
1. User completes/uploads resume
   ↓
2. Resume Agent analyzes resume
   ├─ Detects skills
   ├─ Calculates ATS score
   └─ Identifies skill gaps
   ↓
3. Learning Agent triggered
   ├─ Reads StudentProfile (target role)
   ├─ Reads ResumeAnalysis (detected skills, gaps)
   ├─ Reads SkillGap data
   └─ Generates personalized LearningPlan
   ↓
4. User follows Learning Path
   ├─ Completes LearningTasks
   └─ Updates progress
   ↓
5. Interview Agent prepares
   ├─ Reads target role from StudentProfile
   ├─ Reads skill gaps
   └─ Customizes interview questions
```

---

## Development Roadmap

### Phase 1: Core Implementation ✅
- [x] Resume Agent - Analysis & Skill Detection
- [x] Learning Agent - Personalized Roadmaps
- [x] Interview Agent - Mock Interviews
- [x] Communication Agent - Skills Assessment

### Phase 2: Enhancement (In Progress)
- [ ] Career Coach Agent - Career Path Guidance
- [ ] Advanced Skill Gap Analysis
- [ ] Integration with Job Market Data
- [ ] AI-powered Interview Feedback Refinement

### Phase 3: Optimization
- [ ] Performance tuning for large datasets
- [ ] Advanced analytics dashboards
- [ ] Real-time progress notifications
- [ ] Peer comparison and benchmarking

---

## Quick Reference: Agent Responsibilities

| Agent | Primary Function | Key Models | Main Workflow |
|-------|------------------|-----------|---------------|
| **Learning** | Skill development path | LearningPlan, LearningTask | Plan → Tasks → Progress |
| **Interview** | Mock interviews & feedback | InterviewSession, InterviewHistory | Session → Q&A → Evaluation |
| **Resume** | Resume analysis & matching | Resume, ResumeAnalysis, SkillGap | Upload → Analyze → Gaps |
| **Communication** | Communication assessment | CommunicationAssessment, SpeakingSession | Session → Analysis → Progress |
| **Career Coach** | Career guidance | (To be implemented) | Profile → Recommendation |
| **Skill Gap** | Gap identification | SkillGap | Resume Analysis → Gaps → Learning |

---

## Common Integration Points

### All Agents Access
- **StudentProfile**: Target role, experience level, career goals
- **User Authentication**: Permission and context

### Learning ← Resume
- Skill gaps determine learning priorities
- Detected skills inform pathway customization

### Interview ← Learning + Resume
- Questions tailored to skill gaps and target role
- Feedback references learning recommendations

### Communication ← All Agents
- Soft skills assessment complements technical skills
- Communication scores influence career readiness

---

## API Response Structure

### Success Response
```json
{
  "data": { /* resource data */ },
  "status": 200,
  "message": "Operation successful"
}
```

### Error Response
```json
{
  "detail": "Error message",
  "status": 400
}
```

---

## Environment Setup

Ensure the following environment variables are configured:
- `DJANGO_SECRET_KEY`: Django secret key
- `DATABASE_URL`: Database connection string
- `LLM_API_KEY`: For AI-powered features (Interview, Learning, Communication agents)
- `STORAGE_PATH`: For resume and audio file uploads

---

## Contributing

When adding new components or agents:

1. **Create Models** in `apps/{agent_name}/models.py`
2. **Define Serializers** in `apps/{agent_name}/serializers.py`
3. **Implement Views** in `apps/{agent_name}/views.py`
4. **Add Services** in `apps/{agent_name}/services/{agent_name}_agent.py`
5. **Configure URLs** in `apps/{agent_name}/urls.py`
6. **Update This Documentation** with new components and workflows

---

**Last Updated:** June 2026  
**Version:** 1.0.0
