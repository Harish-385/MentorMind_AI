"""
models.py — Backend data models for the Placement/Career Admin Dashboard.

Covers all 19 admin sections:
1. Dashboard Overview (computed from models below, no dedicated model)
2. Student Management
3. Resume Intelligence
4. Communication Coach
5. Mock Interview Management
6. Career Roadmap Management
7. AI Content Management
8. Student Analytics (computed)
9. Department Analytics (computed)
10. Top Performers (computed from PlacementScore)
11. Company Management
12. Placement Tracker
13. Resources
14. Notifications
15. Reports (generated, no dedicated storage model except ReportExport log)
16. AI Configuration
17. Feedback
18. System Logs
19. Role Management
"""

from django.db import models
from django.conf import settings
from django.contrib.auth.models import AbstractUser
from django.core.validators import MinValueValidator, MaxValueValidator
from django.utils import timezone


# ──────────────────────────────────────────────────────────────────────────
# 19. ROLE MANAGEMENT
# ──────────────────────────────────────────────────────────────────────────

class Role(models.Model):
    """Defines a role tier: Super Admin, Placement Officer, Faculty, Student."""

    SUPER_ADMIN = 'super_admin'
    PLACEMENT_OFFICER = 'placement_officer'
    FACULTY = 'faculty'
    STUDENT = 'student'

    ROLE_CHOICES = [
        (SUPER_ADMIN, 'Super Admin'),
        (PLACEMENT_OFFICER, 'Placement Officer'),
        (FACULTY, 'Faculty'),
        (STUDENT, 'Student'),
    ]

    name = models.CharField(max_length=30, choices=ROLE_CHOICES, unique=True)
    description = models.TextField(blank=True)

    # Granular permission flags (applies across the whole admin surface).
    can_read = models.BooleanField(default=True)
    can_write = models.BooleanField(default=False)
    can_delete = models.BooleanField(default=False)
    can_export = models.BooleanField(default=False)
    can_manage_ai = models.BooleanField(default=False)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.get_name_display()


class User(AbstractUser):
    """Custom user model used across the platform (students, faculty, admins)."""

    role = models.ForeignKey(Role, on_delete=models.SET_NULL, null=True, related_name='users')
    phone = models.CharField(max_length=15, blank=True)
    is_active_today = models.BooleanField(default=False)
    last_active_at = models.DateTimeField(null=True, blank=True)
    avatar_url = models.URLField(blank=True)

    # Override inherited M2M fields to avoid reverse-accessor clash with auth.User
    groups = models.ManyToManyField(
        'auth.Group',
        verbose_name='groups',
        blank=True,
        related_name='mm_admin_user_set',
        related_query_name='mm_admin_user',
    )
    user_permissions = models.ManyToManyField(
        'auth.Permission',
        verbose_name='user permissions',
        blank=True,
        related_name='mm_admin_user_set',
        related_query_name='mm_admin_user',
    )

    def __str__(self):
        return self.get_full_name() or self.username


# ──────────────────────────────────────────────────────────────────────────
# 2. STUDENT MANAGEMENT
# ──────────────────────────────────────────────────────────────────────────

class Department(models.Model):
    code = models.CharField(max_length=10, unique=True)  # AI&ML, CSE, IT, ECE, EEE...
    name = models.CharField(max_length=100)

    def __str__(self):
        return self.code


class Student(models.Model):
    YEAR_CHOICES = [(1, 'I'), (2, 'II'), (3, 'III'), (4, 'IV')]
    PLACEMENT_STATUS = [
        ('not_started', 'Not Started'),
        ('in_progress', 'In Progress'),
        ('placement_ready', 'Placement Ready'),
        ('placed', 'Placed'),
    ]
    ACCOUNT_STATUS = [
        ('active', 'Active'),
        ('suspended', 'Suspended'),
        ('deleted', 'Deleted'),
    ]

    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='student_profile')
    register_number = models.CharField(max_length=30, unique=True)
    department = models.ForeignKey(Department, on_delete=models.SET_NULL, null=True, related_name='students')
    year = models.IntegerField(choices=YEAR_CHOICES, default=1)
    section = models.CharField(max_length=5, blank=True)
    cgpa = models.DecimalField(max_digits=4, decimal_places=2, default=0)
    career_goal = models.CharField(max_length=150, blank=True)

    placement_status = models.CharField(max_length=20, choices=PLACEMENT_STATUS, default='not_started')
    account_status = models.CharField(max_length=20, choices=ACCOUNT_STATUS, default='active')

    total_exp = models.PositiveIntegerField(default=0)  # gamified experience points
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f'{self.user.get_full_name()} ({self.register_number})'


class StudentScoreSnapshot(models.Model):
    """Cached/aggregated scores used for filtering & leaderboards (recomputed periodically)."""

    student = models.OneToOneField(Student, on_delete=models.CASCADE, related_name='score_snapshot')
    resume_score = models.FloatField(default=0)
    communication_score = models.FloatField(default=0)
    interview_score = models.FloatField(default=0)
    roadmap_progress = models.FloatField(default=0)
    overall_placement_score = models.FloatField(default=0)
    rank = models.PositiveIntegerField(null=True, blank=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f'Scores for {self.student}'


# ──────────────────────────────────────────────────────────────────────────
# 3. RESUME INTELLIGENCE MANAGEMENT
# ──────────────────────────────────────────────────────────────────────────

class ResumeTemplate(models.Model):
    name = models.CharField(max_length=120)
    preview_url = models.URLField(blank=True)
    file_url = models.URLField(blank=True)
    is_active = models.BooleanField(default=True)
    download_count = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name


class ATSRule(models.Model):
    """Configurable rule used by the ATS scoring engine."""

    name = models.CharField(max_length=120)
    rule_type = models.CharField(max_length=50)  # e.g. 'keyword_match', 'section_presence'
    config_json = models.JSONField(default=dict)
    weight = models.FloatField(default=1.0)
    is_active = models.BooleanField(default=True)

    def __str__(self):
        return self.name


class AISuggestionRule(models.Model):
    """Controls what kind of AI suggestions get surfaced to students."""

    name = models.CharField(max_length=120)
    trigger_condition = models.CharField(max_length=255)
    suggestion_text_template = models.TextField()
    is_active = models.BooleanField(default=True)

    def __str__(self):
        return self.name


class ResumeAnalysis(models.Model):
    student = models.ForeignKey(Student, on_delete=models.CASCADE, related_name='resume_analyses')
    template_used = models.ForeignKey(ResumeTemplate, null=True, blank=True, on_delete=models.SET_NULL)
    file_url = models.URLField(blank=True)
    ats_score = models.FloatField(default=0)
    missing_skills = models.JSONField(default=list)  # list of skill strings
    ai_suggestions = models.JSONField(default=list)
    analyzed_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f'{self.student} — ATS {self.ats_score}'


# ──────────────────────────────────────────────────────────────────────────
# 4. COMMUNICATION COACH
# ──────────────────────────────────────────────────────────────────────────

class DailyChallenge(models.Model):
    title = models.CharField(max_length=150)
    description = models.TextField()
    challenge_date = models.DateField(default=timezone.now)
    is_active = models.BooleanField(default=True)

    def __str__(self):
        return self.title


class ReadingPassage(models.Model):
    title = models.CharField(max_length=150)
    content = models.TextField()
    difficulty = models.CharField(max_length=20, choices=[('Easy', 'Easy'), ('Medium', 'Medium'), ('Hard', 'Hard')])
    audio_url = models.URLField(blank=True)

    def __str__(self):
        return self.title


class VocabularyList(models.Model):
    title = models.CharField(max_length=150)
    words_json = models.JSONField(default=list)  # [{word, meaning, example}]
    difficulty = models.CharField(max_length=20, default='Medium')

    def __str__(self):
        return self.title


class CommunicationActivity(models.Model):
    ACTIVITY_TYPES = [('reading', 'Reading'), ('voice', 'Voice'), ('conversation', 'Conversation'), ('topic', 'AI Topic')]
    title = models.CharField(max_length=150)
    activity_type = models.CharField(max_length=20, choices=ACTIVITY_TYPES)
    config_json = models.JSONField(default=dict)
    is_active = models.BooleanField(default=True)

    def __str__(self):
        return self.title


class CommunicationSession(models.Model):
    SESSION_TYPES = [('reading', 'Reading'), ('voice', 'Voice'), ('conversation', 'Conversation'), ('challenge', 'Daily Challenge')]
    student = models.ForeignKey(Student, on_delete=models.CASCADE, related_name='communication_sessions')
    session_type = models.CharField(max_length=20, choices=SESSION_TYPES)
    related_activity = models.ForeignKey(CommunicationActivity, null=True, blank=True, on_delete=models.SET_NULL)
    fluency_score = models.FloatField(default=0)
    duration_seconds = models.PositiveIntegerField(default=0)
    completed_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f'{self.student} — {self.session_type}'


# ──────────────────────────────────────────────────────────────────────────
# 5. MOCK INTERVIEW MANAGEMENT
# ──────────────────────────────────────────────────────────────────────────

class InterviewCategory(models.Model):
    name = models.CharField(max_length=120)  # Technical, HR, Aptitude, etc.
    description = models.TextField(blank=True)

    def __str__(self):
        return self.name


class InterviewQuestion(models.Model):
    DIFFICULTY = [('Easy', 'Easy'), ('Medium', 'Medium'), ('Hard', 'Hard')]
    category = models.ForeignKey(InterviewCategory, on_delete=models.CASCADE, related_name='questions')
    role_tag = models.CharField(max_length=120, blank=True)  # e.g. 'AI/ML Engineer'
    question_text = models.TextField()
    ideal_answer = models.TextField(blank=True)
    difficulty = models.CharField(max_length=10, choices=DIFFICULTY, default='Medium')
    company_source = models.CharField(max_length=120, blank=True)  # uploaded company-specific Qs
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.question_text[:60]


class InterviewSet(models.Model):
    """A curated bundle of questions for a mock interview session."""

    title = models.CharField(max_length=150)
    category = models.ForeignKey(InterviewCategory, on_delete=models.SET_NULL, null=True)
    questions = models.ManyToManyField(InterviewQuestion, related_name='sets')
    difficulty = models.CharField(max_length=10, choices=InterviewQuestion.DIFFICULTY, default='Medium')

    def __str__(self):
        return self.title


class MockInterviewSession(models.Model):
    student = models.ForeignKey(Student, on_delete=models.CASCADE, related_name='interview_sessions')
    interview_set = models.ForeignKey(InterviewSet, null=True, blank=True, on_delete=models.SET_NULL)
    score = models.FloatField(default=0)
    feedback_json = models.JSONField(default=dict)
    completed_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f'{self.student} — {self.score}'


# ──────────────────────────────────────────────────────────────────────────
# 6. CAREER ROADMAP MANAGEMENT (+ skills, prerequisites, learning resources)
# ──────────────────────────────────────────────────────────────────────────

class Skill(models.Model):
    name = models.CharField(max_length=150)
    category = models.CharField(max_length=120)
    description = models.TextField(blank=True)

    def __str__(self):
        return self.name


class SkillPrerequisite(models.Model):
    skill = models.ForeignKey(Skill, on_delete=models.CASCADE, related_name='prerequisites')
    prerequisite_skill = models.ForeignKey(Skill, on_delete=models.CASCADE, related_name='required_for')

    class Meta:
        unique_together = ('skill', 'prerequisite_skill')


class CareerRole(models.Model):
    title = models.CharField(max_length=150)
    department = models.ForeignKey(Department, on_delete=models.SET_NULL, null=True)
    salary_range = models.CharField(max_length=60, blank=True)
    description = models.TextField(blank=True)

    def __str__(self):
        return self.title


class RoleSkillMap(models.Model):
    IMPORTANCE = [('High', 'High'), ('Medium', 'Medium'), ('Low', 'Low')]
    role = models.ForeignKey(CareerRole, on_delete=models.CASCADE, related_name='skill_maps')
    skill = models.ForeignKey(Skill, on_delete=models.CASCADE, related_name='role_maps')
    importance_level = models.CharField(max_length=10, choices=IMPORTANCE, default='High')

    class Meta:
        unique_together = ('role', 'skill')


class LearningResource(models.Model):
    RESOURCE_TYPES = [('Course', 'Course'), ('Video', 'Video'), ('Article', 'Article'), ('Book', 'Book')]
    title = models.CharField(max_length=150)
    skill = models.ForeignKey(Skill, on_delete=models.CASCADE, related_name='resources')
    resource_type = models.CharField(max_length=20, choices=RESOURCE_TYPES, default='Course')
    url = models.URLField()
    duration = models.CharField(max_length=50, blank=True)

    def __str__(self):
        return self.title


class ProjectTask(models.Model):
    DIFFICULTY = [('Easy', 'Easy'), ('Medium', 'Medium'), ('Hard', 'Hard')]
    title = models.CharField(max_length=150)
    associated_skill = models.ForeignKey(Skill, on_delete=models.CASCADE, related_name='tasks')
    difficulty = models.CharField(max_length=10, choices=DIFFICULTY, default='Medium')
    estimated_hours = models.PositiveIntegerField(default=8)
    description = models.TextField(blank=True)

    def __str__(self):
        return self.title


class Assessment(models.Model):
    title = models.CharField(max_length=150)
    skill = models.ForeignKey(Skill, on_delete=models.CASCADE, related_name='assessments')
    question_count = models.PositiveIntegerField(default=10)
    duration_minutes = models.PositiveIntegerField(default=20)

    def __str__(self):
        return self.title


class RoadmapTemplate(models.Model):
    title = models.CharField(max_length=150)
    target_role = models.ForeignKey(CareerRole, on_delete=models.SET_NULL, null=True, related_name='roadmaps')
    steps_count = models.PositiveIntegerField(default=5)
    description = models.TextField(blank=True)

    def __str__(self):
        return self.title


class RoadmapStep(models.Model):
    """Ordered step within a RoadmapTemplate — links to a skill/resource/task."""

    roadmap_template = models.ForeignKey(RoadmapTemplate, on_delete=models.CASCADE, related_name='steps')
    order = models.PositiveIntegerField(default=1)
    title = models.CharField(max_length=150)
    skill = models.ForeignKey(Skill, null=True, blank=True, on_delete=models.SET_NULL)
    resource = models.ForeignKey(LearningResource, null=True, blank=True, on_delete=models.SET_NULL)

    class Meta:
        ordering = ['order']


class UserRoadmap(models.Model):
    STATUS = [('Active', 'Active'), ('Completed', 'Completed')]
    student = models.ForeignKey(Student, on_delete=models.CASCADE, related_name='roadmaps')
    roadmap_template = models.ForeignKey(RoadmapTemplate, on_delete=models.CASCADE, related_name='assigned_users')
    progress_percentage = models.PositiveIntegerField(default=0, validators=[MinValueValidator(0), MaxValueValidator(100)])
    status = models.CharField(max_length=20, choices=STATUS, default='Active')
    assigned_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f'{self.student} — {self.roadmap_template}'


class UserSkillProgress(models.Model):
    STATUS = [('Learning', 'Learning'), ('Mastered', 'Mastered')]
    student = models.ForeignKey(Student, on_delete=models.CASCADE, related_name='skill_progress')
    skill = models.ForeignKey(Skill, on_delete=models.CASCADE, related_name='user_progress')
    progress = models.PositiveIntegerField(default=0, validators=[MinValueValidator(0), MaxValueValidator(100)])
    status = models.CharField(max_length=20, choices=STATUS, default='Learning')

    class Meta:
        unique_together = ('student', 'skill')


class RecommendationLog(models.Model):
    student = models.ForeignKey(Student, on_delete=models.CASCADE, related_name='recommendation_logs')
    recommendation_type = models.CharField(max_length=80)  # Learning Resource / Project Task / Career Role
    details = models.TextField()
    timestamp = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f'{self.student} — {self.recommendation_type}'


# ──────────────────────────────────────────────────────────────────────────
# 7. AI CONTENT MANAGEMENT
# ──────────────────────────────────────────────────────────────────────────

class AIContentItem(models.Model):
    CONTENT_TYPES = [
        ('communication_topic', 'Communication Topic'),
        ('reading_passage', 'Reading Passage'),
        ('conversation_topic', 'Conversation Topic'),
        ('interview_prompt', 'Interview Prompt'),
        ('daily_challenge', 'Daily Challenge'),
    ]
    content_type = models.CharField(max_length=30, choices=CONTENT_TYPES)
    title = models.CharField(max_length=150)
    body = models.TextField()
    is_ai_generated = models.BooleanField(default=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f'[{self.content_type}] {self.title}'


# ──────────────────────────────────────────────────────────────────────────
# 11. COMPANY MANAGEMENT
# ──────────────────────────────────────────────────────────────────────────

class Company(models.Model):
    name = models.CharField(max_length=150)
    logo_url = models.URLField(blank=True)
    website = models.URLField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name


class JobRole(models.Model):
    company = models.ForeignKey(Company, on_delete=models.CASCADE, related_name='job_roles')
    title = models.CharField(max_length=150)
    ctc = models.CharField(max_length=60, blank=True)
    eligibility_criteria = models.TextField(blank=True)
    interview_pattern = models.TextField(blank=True)
    pattern_file_url = models.URLField(blank=True)
    hiring_process_json = models.JSONField(default=list)  # ordered list of stages
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f'{self.company} — {self.title}'


class CompanyPreviousQuestion(models.Model):
    job_role = models.ForeignKey(JobRole, on_delete=models.CASCADE, related_name='previous_questions')
    question_text = models.TextField()
    year_asked = models.PositiveIntegerField(null=True, blank=True)

    def __str__(self):
        return self.question_text[:60]


# ──────────────────────────────────────────────────────────────────────────
# 12. PLACEMENT TRACKER
# ──────────────────────────────────────────────────────────────────────────

class PlacementApplication(models.Model):
    STAGES = [
        ('applied', 'Applied'),
        ('shortlisted', 'Shortlisted'),
        ('assessment', 'Assessment'),
        ('interview', 'Interview'),
        ('selected', 'Selected'),
        ('rejected', 'Rejected'),
    ]
    student = models.ForeignKey(Student, on_delete=models.CASCADE, related_name='applications')
    job_role = models.ForeignKey(JobRole, on_delete=models.CASCADE, related_name='applications')
    current_stage = models.CharField(max_length=20, choices=STAGES, default='applied')
    applied_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f'{self.student} → {self.job_role} ({self.current_stage})'


# ──────────────────────────────────────────────────────────────────────────
# 13. RESOURCES (general repository — distinct from LearningResource which is skill-bound)
# ──────────────────────────────────────────────────────────────────────────

class ResourceItem(models.Model):
    RESOURCE_TYPES = [
        ('course', 'Course'),
        ('book', 'Book'),
        ('youtube', 'YouTube'),
        ('coding_platform', 'Coding Platform'),
        ('document', 'Document'),
        ('pdf', 'PDF'),
    ]
    title = models.CharField(max_length=150)
    resource_type = models.CharField(max_length=20, choices=RESOURCE_TYPES)
    url = models.URLField(blank=True)
    file_url = models.URLField(blank=True)
    description = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.title


# ──────────────────────────────────────────────────────────────────────────
# 14. NOTIFICATIONS
# ──────────────────────────────────────────────────────────────────────────

class Notification(models.Model):
    TARGET_TYPES = [
        ('department', 'Department'),
        ('year', 'Year'),
        ('individual', 'Individual'),
        ('broadcast', 'Broadcast'),
    ]
    title = models.CharField(max_length=150)
    message = models.TextField()
    target_type = models.CharField(max_length=20, choices=TARGET_TYPES)
    target_department = models.ForeignKey(Department, null=True, blank=True, on_delete=models.SET_NULL)
    target_year = models.IntegerField(null=True, blank=True)
    target_student = models.ForeignKey(Student, null=True, blank=True, on_delete=models.SET_NULL, related_name='notifications')
    sent_by = models.ForeignKey(User, null=True, on_delete=models.SET_NULL, related_name='sent_notifications')
    sent_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.title


# ──────────────────────────────────────────────────────────────────────────
# 15. REPORTS (export audit trail; report content is generated on demand)
# ──────────────────────────────────────────────────────────────────────────

class ReportExport(models.Model):
    REPORT_TYPES = [
        ('student', 'Student Report'),
        ('department', 'Department Report'),
        ('placement', 'Placement Report'),
        ('communication', 'Communication Report'),
        ('resume', 'Resume Report'),
    ]
    FORMATS = [('pdf', 'PDF'), ('excel', 'Excel')]

    report_type = models.CharField(max_length=20, choices=REPORT_TYPES)
    export_format = models.CharField(max_length=10, choices=FORMATS)
    filters_json = models.JSONField(default=dict)
    generated_by = models.ForeignKey(User, null=True, on_delete=models.SET_NULL)
    file_url = models.URLField(blank=True)
    generated_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f'{self.report_type} ({self.export_format})'


# ──────────────────────────────────────────────────────────────────────────
# 16. AI CONFIGURATION
# ──────────────────────────────────────────────────────────────────────────

class AIProviderConfig(models.Model):
    PROVIDERS = [
        ('openai', 'OpenAI'),
        ('gemini', 'Gemini'),
        ('deepseek', 'DeepSeek'),
        ('groq', 'Groq'),
    ]
    provider = models.CharField(max_length=20, choices=PROVIDERS, unique=True)
    api_key = models.CharField(max_length=255, blank=True)  # store encrypted in real deployments
    default_model = models.CharField(max_length=120, blank=True)
    temperature = models.FloatField(default=0.7, validators=[MinValueValidator(0), MaxValueValidator(2)])
    is_active = models.BooleanField(default=False)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.get_provider_display()


class PromptTemplate(models.Model):
    name = models.CharField(max_length=120)
    provider = models.ForeignKey(AIProviderConfig, on_delete=models.CASCADE, related_name='prompt_templates')
    use_case = models.CharField(max_length=120)  # 'resume_feedback', 'interview_question_gen', etc.
    template_text = models.TextField()
    is_active = models.BooleanField(default=True)

    def __str__(self):
        return self.name


# ──────────────────────────────────────────────────────────────────────────
# 17. FEEDBACK
# ──────────────────────────────────────────────────────────────────────────

class Feedback(models.Model):
    FEEDBACK_TYPES = [
        ('bug_report', 'Bug Report'),
        ('suggestion', 'Suggestion'),
        ('rating', 'Rating'),
        ('feature_request', 'Feature Request'),
    ]
    STATUS = [('open', 'Open'), ('in_review', 'In Review'), ('resolved', 'Resolved'), ('closed', 'Closed')]

    submitted_by = models.ForeignKey(User, null=True, on_delete=models.SET_NULL, related_name='feedback_items')
    feedback_type = models.CharField(max_length=20, choices=FEEDBACK_TYPES)
    title = models.CharField(max_length=150, blank=True)
    description = models.TextField()
    rating_value = models.PositiveSmallIntegerField(null=True, blank=True, validators=[MinValueValidator(1), MaxValueValidator(5)])
    status = models.CharField(max_length=20, choices=STATUS, default='open')
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f'{self.feedback_type} — {self.title or self.description[:30]}'


# ──────────────────────────────────────────────────────────────────────────
# 18. SYSTEM LOGS
# ──────────────────────────────────────────────────────────────────────────

class LoginLog(models.Model):
    user = models.ForeignKey(User, null=True, on_delete=models.SET_NULL, related_name='login_logs')
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    user_agent = models.CharField(max_length=255, blank=True)
    success = models.BooleanField(default=True)
    timestamp = models.DateTimeField(auto_now_add=True)


class AIUsageLog(models.Model):
    user = models.ForeignKey(User, null=True, on_delete=models.SET_NULL, related_name='ai_usage_logs')
    provider = models.CharField(max_length=20, blank=True)
    use_case = models.CharField(max_length=120, blank=True)
    tokens_used = models.PositiveIntegerField(default=0)
    timestamp = models.DateTimeField(auto_now_add=True)


class ErrorLog(models.Model):
    level = models.CharField(max_length=20, default='ERROR')
    message = models.TextField()
    stack_trace = models.TextField(blank=True)
    context_json = models.JSONField(default=dict)
    timestamp = models.DateTimeField(auto_now_add=True)


class APICallLog(models.Model):
    endpoint = models.CharField(max_length=255)
    method = models.CharField(max_length=10)
    status_code = models.PositiveIntegerField()
    response_time_ms = models.PositiveIntegerField(default=0)
    user = models.ForeignKey(User, null=True, on_delete=models.SET_NULL, related_name='api_call_logs')
    timestamp = models.DateTimeField(auto_now_add=True)


class SecurityLog(models.Model):
    EVENT_TYPES = [
        ('password_change', 'Password Change'),
        ('suspicious_login', 'Suspicious Login'),
        ('permission_change', 'Permission Change'),
        ('account_suspended', 'Account Suspended'),
        ('account_deleted', 'Account Deleted'),
    ]
    event_type = models.CharField(max_length=30, choices=EVENT_TYPES)
    user = models.ForeignKey(User, null=True, on_delete=models.SET_NULL, related_name='security_logs')
    description = models.TextField(blank=True)
    timestamp = models.DateTimeField(auto_now_add=True)