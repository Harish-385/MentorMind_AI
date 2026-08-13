"""
views.py — DRF-based backend logic for the Placement/Career Admin Dashboard.

Pattern used:
- Standard CRUD entities -> ModelViewSet (gives list/create/retrieve/update/delete for free).
- Dashboard/analytics/leaderboard endpoints -> plain APIView with aggregation logic.
- Account actions (reset password, suspend, delete) -> extra @action on StudentViewSet.
- AI config & notifications -> small amount of custom logic (sending, masking secrets).

Wire these into urls.py with a DRF router, e.g.:

    from rest_framework.routers import DefaultRouter
    router = DefaultRouter()
    router.register('students', StudentViewSet)
    router.register('skills', SkillViewSet)
    ... etc for every *ViewSet below
    urlpatterns = router.urls + [
        path('dashboard/overview/', DashboardOverviewView.as_view()),
        path('analytics/student/<int:student_id>/', StudentAnalyticsView.as_view()),
        path('analytics/department/', DepartmentAnalyticsView.as_view()),
        path('leaderboard/', LeaderboardView.as_view()),
        path('reports/generate/', GenerateReportView.as_view()),
    ]
"""

import io
import re
from datetime import timedelta

from django.contrib.auth import get_user_model
from django.contrib.auth.hashers import make_password
from django.contrib.auth.models import User as DjangoUser
from django.db.models import Avg, Count, Q
from django.utils import timezone
from rest_framework import viewsets, status, permissions
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import (
    Role, Department, Student, StudentScoreSnapshot,
    ResumeTemplate, ATSRule, AISuggestionRule, ResumeAnalysis,
    DailyChallenge, ReadingPassage, VocabularyList, CommunicationActivity, CommunicationSession,
    InterviewCategory, InterviewQuestion, InterviewSet, MockInterviewSession,
    Skill, SkillPrerequisite, CareerRole, RoleSkillMap, LearningResource, ProjectTask,
    Assessment, RoadmapTemplate, RoadmapStep, UserRoadmap, UserSkillProgress, RecommendationLog,
    AIContentItem,
    Company, JobRole, CompanyPreviousQuestion,
    PlacementApplication,
    ResourceItem,
    Notification,
    ReportExport,
    AIProviderConfig, PromptTemplate,
    Feedback,
    LoginLog, AIUsageLog, ErrorLog, APICallLog, SecurityLog,
)
from .serializers import (
    RoleSerializer, DepartmentSerializer, StudentSerializer, StudentScoreSnapshotSerializer,
    ResumeTemplateSerializer, ATSRuleSerializer, AISuggestionRuleSerializer, ResumeAnalysisSerializer,
    DailyChallengeSerializer, ReadingPassageSerializer, VocabularyListSerializer,
    CommunicationActivitySerializer, CommunicationSessionSerializer,
    InterviewCategorySerializer, InterviewQuestionSerializer, InterviewSetSerializer,
    MockInterviewSessionSerializer,
    SkillSerializer, SkillPrerequisiteSerializer, CareerRoleSerializer, RoleSkillMapSerializer,
    LearningResourceSerializer, ProjectTaskSerializer, AssessmentSerializer,
    RoadmapTemplateSerializer, RoadmapStepSerializer, UserRoadmapSerializer,
    UserSkillProgressSerializer, RecommendationLogSerializer,
    AIContentItemSerializer,
    CompanySerializer, JobRoleSerializer, CompanyPreviousQuestionSerializer,
    PlacementApplicationSerializer,
    ResourceItemSerializer,
    NotificationSerializer,
    ReportExportSerializer,
    AIProviderConfigSerializer, PromptTemplateSerializer,
    FeedbackSerializer,
    LoginLogSerializer, AIUsageLogSerializer, ErrorLogSerializer, APICallLogSerializer, SecurityLogSerializer,
)

User = get_user_model()


class IsAdminStaff(permissions.BasePermission):
    """Only authenticated staff/admin-role users may touch these endpoints."""

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and (request.user.is_staff or getattr(request.user, 'role', None))
        )


class BaseAdminViewSet(viewsets.ModelViewSet):
    """Common base: admin-only access + simple search via `?search=` query param."""

    permission_classes = [IsAdminStaff]
    search_fields = []  # override per viewset

    def get_queryset(self):
        qs = super().get_queryset()
        search = self.request.query_params.get('search')
        if search and self.search_fields:
            q = Q()
            for f in self.search_fields:
                q |= Q(**{f'{f}__icontains': search})
            qs = qs.filter(q)
        return qs


# ──────────────────────────────────────────────────────────────────────────
# 1. DASHBOARD OVERVIEW
# ──────────────────────────────────────────────────────────────────────────

class DashboardOverviewView(APIView):
    permission_classes = [IsAdminStaff]

    def get(self, request):
        today = timezone.now().date()
        data = {
            'total_students': Student.objects.exclude(account_status='deleted').count(),
            'active_users_today': User.objects.filter(last_login__date=today).count(),
            'resume_analyses': ResumeAnalysis.objects.count(),
            'mock_interviews_completed': MockInterviewSession.objects.count(),
            'communication_sessions': CommunicationSession.objects.count(),
            'roadmaps_generated': UserRoadmap.objects.count(),
            'ai_requests_today': AIUsageLog.objects.filter(timestamp__date=today).count(),
            'placement_ready_students': Student.objects.filter(placement_status='placement_ready').count(),
        }
        return Response(data)


# ──────────────────────────────────────────────────────────────────────────
# 2. STUDENT MANAGEMENT
# ──────────────────────────────────────────────────────────────────────────

class StudentViewSet(BaseAdminViewSet):
    queryset = Student.objects.select_related('user', 'department', 'score_snapshot').all()
    serializer_class = StudentSerializer
    search_fields = ['user__first_name', 'user__last_name', 'register_number']

    def get_queryset(self):
        qs = super().get_queryset()
        params = self.request.query_params
        if dept := params.get('department'):
            qs = qs.filter(department__code=dept)
        if year := params.get('year'):
            qs = qs.filter(year=year)
        if section := params.get('section'):
            qs = qs.filter(section=section)
        if pstatus := params.get('placement_status'):
            qs = qs.filter(placement_status=pstatus)
        if min_comm := params.get('min_communication_score'):
            qs = qs.filter(score_snapshot__communication_score__gte=min_comm)
        if min_resume := params.get('min_resume_score'):
            qs = qs.filter(score_snapshot__resume_score__gte=min_resume)
        if min_interview := params.get('min_interview_score'):
            qs = qs.filter(score_snapshot__interview_score__gte=min_interview)
        return qs.exclude(account_status='deleted') if not params.get('include_deleted') else qs

    @action(detail=True, methods=['get'])
    def profile(self, request, pk=None):
        """Full profile view: scores, sessions, roadmaps, applications."""
        student = self.get_object()
        return Response({
            'student': StudentSerializer(student).data,
            'scores': StudentScoreSnapshotSerializer(getattr(student, 'score_snapshot', None)).data
                       if hasattr(student, 'score_snapshot') else None,
            'resume_analyses': ResumeAnalysisSerializer(student.resume_analyses.all(), many=True).data,
            'interview_sessions': MockInterviewSessionSerializer(student.interview_sessions.all(), many=True).data,
            'communication_sessions': CommunicationSessionSerializer(student.communication_sessions.all(), many=True).data,
            'roadmaps': UserRoadmapSerializer(student.roadmaps.all(), many=True).data,
            'applications': PlacementApplicationSerializer(student.applications.all(), many=True).data,
        })

    @action(detail=True, methods=['post'])
    def reset_password(self, request, pk=None):
        student = self.get_object()
        new_password = request.data.get('new_password')
        if not new_password:
            return Response({'detail': 'new_password is required.'}, status=status.HTTP_400_BAD_REQUEST)
        student.user.password = make_password(new_password)
        student.user.save(update_fields=['password'])
        SecurityLog.objects.create(
            event_type='password_change', user=student.user,
            description=f'Password reset by admin {request.user}',
        )
        return Response({'detail': 'Password reset successfully.'})

    @action(detail=True, methods=['post'])
    def suspend(self, request, pk=None):
        student = self.get_object()
        student.account_status = 'suspended'
        student.save(update_fields=['account_status'])
        student.user.is_active = False
        student.user.save(update_fields=['is_active'])
        SecurityLog.objects.create(
            event_type='account_suspended', user=student.user,
            description=f'Suspended by admin {request.user}',
        )
        return Response({'detail': 'Account suspended.'})

    @action(detail=True, methods=['post'])
    def reactivate(self, request, pk=None):
        student = self.get_object()
        student.account_status = 'active'
        student.save(update_fields=['account_status'])
        student.user.is_active = True
        student.user.save(update_fields=['is_active'])
        return Response({'detail': 'Account reactivated.'})

    def destroy(self, request, *args, **kwargs):
        """Soft-delete: mark as deleted rather than hard-removing student records."""
        student = self.get_object()
        student.account_status = 'deleted'
        student.save(update_fields=['account_status'])
        student.user.is_active = False
        student.user.save(update_fields=['is_active'])
        SecurityLog.objects.create(
            event_type='account_deleted', user=student.user,
            description=f'Deleted by admin {request.user}',
        )
        return Response({'detail': 'Account deleted.'}, status=status.HTTP_200_OK)


class DepartmentViewSet(BaseAdminViewSet):
    queryset = Department.objects.all()
    serializer_class = DepartmentSerializer
    search_fields = ['name', 'code']


# ──────────────────────────────────────────────────────────────────────────
# 3. RESUME INTELLIGENCE MANAGEMENT
# ──────────────────────────────────────────────────────────────────────────

class ResumeTemplateViewSet(BaseAdminViewSet):
    queryset = ResumeTemplate.objects.all()
    serializer_class = ResumeTemplateSerializer
    search_fields = ['name']

    def perform_create(self, serializer):
        template = serializer.save()
        # Create a notification for all student users
        from django.contrib.auth.models import User
        from apps.accounts.models import Notification
        students = User.objects.filter(is_staff=False)
        for s in students:
            Notification.objects.create(
                user=s,
                title="New Template Added",
                message=f"A new resume template '{template.name}' has been added by the admin."
            )


class ATSRuleViewSet(BaseAdminViewSet):
    queryset = ATSRule.objects.all()
    serializer_class = ATSRuleSerializer
    search_fields = ['name', 'rule_type']


class AISuggestionRuleViewSet(BaseAdminViewSet):
    queryset = AISuggestionRule.objects.all()
    serializer_class = AISuggestionRuleSerializer
    search_fields = ['name']


class ResumeAnalysisViewSet(BaseAdminViewSet):
    queryset = ResumeAnalysis.objects.select_related('student', 'template_used').all()
    serializer_class = ResumeAnalysisSerializer


class ResumeIntelligenceStatsView(APIView):
    permission_classes = [IsAdminStaff]

    def get(self, request):
        qs = ResumeAnalysis.objects.all()
        avg_ats = qs.aggregate(avg=Avg('ats_score'))['avg'] or 0

        # Flatten missing_skills (JSON list field) to find most common gaps.
        skill_counts = {}
        for missing in qs.values_list('missing_skills', flat=True):
            for s in (missing or []):
                skill_counts[s] = skill_counts.get(s, 0) + 1
        common_missing = sorted(skill_counts.items(), key=lambda x: -x[1])[:10]

        templates_used = (
            qs.exclude(template_used__isnull=True)
            .values('template_used__name')
            .annotate(count=Count('id'))
            .order_by('-count')
        )

        return Response({
            'total_resume_analyses': qs.count(),
            'average_ats_score': round(avg_ats, 2),
            'common_missing_skills': [{'skill': s, 'count': c} for s, c in common_missing],
            'resume_templates_used': list(templates_used),
            'resume_download_count': ResumeTemplate.objects.aggregate(total=Count('download_count'))['total'] or 0,
        })


# ──────────────────────────────────────────────────────────────────────────
# 4. COMMUNICATION COACH
# ──────────────────────────────────────────────────────────────────────────

class DailyChallengeViewSet(BaseAdminViewSet):
    queryset = DailyChallenge.objects.all()
    serializer_class = DailyChallengeSerializer
    search_fields = ['title']


class ReadingPassageViewSet(BaseAdminViewSet):
    queryset = ReadingPassage.objects.all()
    serializer_class = ReadingPassageSerializer
    search_fields = ['title']


class VocabularyListViewSet(BaseAdminViewSet):
    queryset = VocabularyList.objects.all()
    serializer_class = VocabularyListSerializer
    search_fields = ['title']


class CommunicationActivityViewSet(BaseAdminViewSet):
    queryset = CommunicationActivity.objects.all()
    serializer_class = CommunicationActivitySerializer
    search_fields = ['title']


class CommunicationCoachStatsView(APIView):
    permission_classes = [IsAdminStaff]

    def get(self, request):
        sessions = CommunicationSession.objects.all()
        return Response({
            'daily_challenges_completed': sessions.filter(session_type='challenge').count(),
            'reading_sessions': sessions.filter(session_type='reading').count(),
            'voice_sessions': sessions.filter(session_type='voice').count(),
            'conversation_sessions': sessions.filter(session_type='conversation').count(),
            'average_fluency_score': round(sessions.aggregate(avg=Avg('fluency_score'))['avg'] or 0, 2),
        })


# ──────────────────────────────────────────────────────────────────────────
# 5. MOCK INTERVIEW MANAGEMENT
# ──────────────────────────────────────────────────────────────────────────

class InterviewCategoryViewSet(BaseAdminViewSet):
    queryset = InterviewCategory.objects.all()
    serializer_class = InterviewCategorySerializer
    search_fields = ['name']


class InterviewQuestionViewSet(BaseAdminViewSet):
    queryset = InterviewQuestion.objects.select_related('category').all()
    serializer_class = InterviewQuestionSerializer
    search_fields = ['question_text', 'role_tag', 'company_source']

    def get_queryset(self):
        qs = super().get_queryset()
        if role := self.request.query_params.get('role_tag'):
            qs = qs.filter(role_tag__icontains=role)
        if diff := self.request.query_params.get('difficulty'):
            qs = qs.filter(difficulty=diff)
        if company := self.request.query_params.get('company_source'):
            qs = qs.filter(company_source__icontains=company)
        return qs

    @action(detail=False, methods=['post'], url_path='upload-company-questions')
    def upload_company_questions(self, request):
        """Bulk-create questions tagged with a company source.

        Expects: {"company_source": "...", "category_id": 1, "questions": [{question_text, difficulty}, ...]}
        """
        company_source = request.data.get('company_source')
        category_id = request.data.get('category_id')
        questions = request.data.get('questions', [])
        if not (company_source and category_id and questions):
            return Response({'detail': 'company_source, category_id and questions are required.'},
                             status=status.HTTP_400_BAD_REQUEST)
        created = [
            InterviewQuestion.objects.create(
                category_id=category_id,
                question_text=q.get('question_text', ''),
                difficulty=q.get('difficulty', 'Medium'),
                company_source=company_source,
            )
            for q in questions
        ]
        return Response(InterviewQuestionSerializer(created, many=True).data, status=status.HTTP_201_CREATED)


class InterviewSetViewSet(BaseAdminViewSet):
    queryset = InterviewSet.objects.all()
    serializer_class = InterviewSetSerializer
    search_fields = ['title']


class MockInterviewSessionViewSet(BaseAdminViewSet):
    queryset = MockInterviewSession.objects.select_related('student', 'interview_set').all()
    serializer_class = MockInterviewSessionSerializer


# ──────────────────────────────────────────────────────────────────────────
# 6. CAREER ROADMAP MANAGEMENT (skills, prerequisites, roles, resources, roadmaps)
# ──────────────────────────────────────────────────────────────────────────

class SkillViewSet(BaseAdminViewSet):
    queryset = Skill.objects.all()
    serializer_class = SkillSerializer
    search_fields = ['name', 'category']


class SkillPrerequisiteViewSet(BaseAdminViewSet):
    queryset = SkillPrerequisite.objects.select_related('skill', 'prerequisite_skill').all()
    serializer_class = SkillPrerequisiteSerializer


class CareerRoleViewSet(BaseAdminViewSet):
    queryset = CareerRole.objects.select_related('department').all()
    serializer_class = CareerRoleSerializer
    search_fields = ['title']


class RoleSkillMapViewSet(BaseAdminViewSet):
    queryset = RoleSkillMap.objects.select_related('role', 'skill').all()
    serializer_class = RoleSkillMapSerializer


class LearningResourceViewSet(BaseAdminViewSet):
    queryset = LearningResource.objects.select_related('skill').all()
    serializer_class = LearningResourceSerializer
    search_fields = ['title']


class ProjectTaskViewSet(BaseAdminViewSet):
    queryset = ProjectTask.objects.select_related('associated_skill').all()
    serializer_class = ProjectTaskSerializer
    search_fields = ['title']


class AssessmentViewSet(BaseAdminViewSet):
    queryset = Assessment.objects.select_related('skill').all()
    serializer_class = AssessmentSerializer
    search_fields = ['title']


class RoadmapTemplateViewSet(BaseAdminViewSet):
    queryset = RoadmapTemplate.objects.select_related('target_role').prefetch_related('steps').all()
    serializer_class = RoadmapTemplateSerializer
    search_fields = ['title']

    @action(detail=True, methods=['post'], url_path='add-course')
    def add_course(self, request, pk=None):
        return self._add_step(request, pk, kind='course')

    @action(detail=True, methods=['post'], url_path='add-youtube-link')
    def add_youtube_link(self, request, pk=None):
        return self._add_step(request, pk, kind='youtube')

    @action(detail=True, methods=['post'], url_path='add-practice-platform')
    def add_practice_platform(self, request, pk=None):
        return self._add_step(request, pk, kind='practice_platform')

    def _add_step(self, request, pk, kind):
        """Shared helper: attaches a LearningResource of the given kind as a roadmap step."""
        roadmap = self.get_object()
        title = request.data.get('title')
        url = request.data.get('url')
        skill_id = request.data.get('skill_id')
        if not (title and url and skill_id):
            return Response({'detail': 'title, url and skill_id are required.'}, status=status.HTTP_400_BAD_REQUEST)

        resource_type_map = {'course': 'Course', 'youtube': 'Video', 'practice_platform': 'Article'}
        resource = LearningResource.objects.create(
            title=title, skill_id=skill_id, resource_type=resource_type_map[kind], url=url,
        )
        order = roadmap.steps.count() + 1
        step = RoadmapStep.objects.create(
            roadmap_template=roadmap, order=order, title=title, skill_id=skill_id, resource=resource,
        )
        roadmap.steps_count = roadmap.steps.count()
        roadmap.save(update_fields=['steps_count'])
        return Response(RoadmapStepSerializer(step).data, status=status.HTTP_201_CREATED)


class RoadmapStepViewSet(BaseAdminViewSet):
    queryset = RoadmapStep.objects.select_related('roadmap_template', 'skill', 'resource').all()
    serializer_class = RoadmapStepSerializer


class UserRoadmapViewSet(BaseAdminViewSet):
    queryset = UserRoadmap.objects.select_related('student', 'roadmap_template').all()
    serializer_class = UserRoadmapSerializer


class UserSkillProgressViewSet(BaseAdminViewSet):
    queryset = UserSkillProgress.objects.select_related('student', 'skill').all()
    serializer_class = UserSkillProgressSerializer


class RecommendationLogViewSet(BaseAdminViewSet):
    queryset = RecommendationLog.objects.select_related('student').all()
    serializer_class = RecommendationLogSerializer


# ──────────────────────────────────────────────────────────────────────────
# 7. AI CONTENT MANAGEMENT
# ──────────────────────────────────────────────────────────────────────────

class AIContentItemViewSet(BaseAdminViewSet):
    queryset = AIContentItem.objects.all()
    serializer_class = AIContentItemSerializer
    search_fields = ['title', 'body']

    def get_queryset(self):
        qs = super().get_queryset()
        if content_type := self.request.query_params.get('content_type'):
            qs = qs.filter(content_type=content_type)
        return qs


# ──────────────────────────────────────────────────────────────────────────
# 8. STUDENT ANALYTICS
# ──────────────────────────────────────────────────────────────────────────

class StudentAnalyticsView(APIView):
    permission_classes = [IsAdminStaff]

    def get(self, request, student_id):
        student = Student.objects.select_related('score_snapshot').filter(id=student_id).first()
        if not student:
            return Response({'detail': 'Student not found.'}, status=status.HTTP_404_NOT_FOUND)

        snapshot = getattr(student, 'score_snapshot', None)

        since = timezone.now() - timedelta(days=180)
        monthly_progress = (
            CommunicationSession.objects.filter(student=student, completed_at__gte=since)
            .extra(select={'month': "strftime('%%Y-%%m', completed_at)"})
            .values('month')
            .annotate(avg_score=Avg('fluency_score'), sessions=Count('id'))
            .order_by('month')
        )

        since_week = timezone.now() - timedelta(days=7)
        weekly_activity = {
            'communication_sessions': CommunicationSession.objects.filter(student=student, completed_at__gte=since_week).count(),
            'interview_sessions': MockInterviewSession.objects.filter(student=student, completed_at__gte=since_week).count(),
            'resume_analyses': ResumeAnalysis.objects.filter(student=student, analyzed_at__gte=since_week).count(),
        }

        since_30 = timezone.now() - timedelta(days=30)
        active_days = set(
            CommunicationSession.objects.filter(student=student, completed_at__gte=since_30)
            .values_list('completed_at__date', flat=True)
        )
        consistency_calendar = [
            {'date': str(since_30.date() + timedelta(days=i)), 'active': (since_30.date() + timedelta(days=i)) in active_days}
            for i in range(31)
        ]

        return Response({
            'resume_score': snapshot.resume_score if snapshot else 0,
            'communication_progress': snapshot.communication_score if snapshot else 0,
            'interview_progress': snapshot.interview_score if snapshot else 0,
            'roadmap_progress': snapshot.roadmap_progress if snapshot else 0,
            'overall_placement_score': snapshot.overall_placement_score if snapshot else 0,
            'monthly_progress': list(monthly_progress),
            'weekly_activity': weekly_activity,
            'consistency_calendar': consistency_calendar,
        })


# ──────────────────────────────────────────────────────────────────────────
# 9. DEPARTMENT ANALYTICS
# ──────────────────────────────────────────────────────────────────────────

class DepartmentAnalyticsView(APIView):
    permission_classes = [IsAdminStaff]

    def get(self, request):
        result = []
        for dept in Department.objects.all():
            students = Student.objects.filter(department=dept).exclude(account_status='deleted')
            agg = students.aggregate(
                avg_resume=Avg('score_snapshot__resume_score'),
                avg_comm=Avg('score_snapshot__communication_score'),
                avg_interview=Avg('score_snapshot__interview_score'),
            )
            total = students.count()
            ready = students.filter(placement_status='placement_ready').count()
            top_performers = students.order_by('-score_snapshot__overall_placement_score')[:5]
            result.append({
                'department': dept.code,
                'average_resume_score': round(agg['avg_resume'] or 0, 2),
                'average_communication_score': round(agg['avg_comm'] or 0, 2),
                'average_interview_score': round(agg['avg_interview'] or 0, 2),
                'placement_ready_percent': round((ready / total * 100) if total else 0, 2),
                'top_performers': StudentSerializer(top_performers, many=True).data,
            })
        return Response(result)


# ──────────────────────────────────────────────────────────────────────────
# 10. TOP PERFORMERS / LEADERBOARD
# ──────────────────────────────────────────────────────────────────────────

class LeaderboardView(APIView):
    permission_classes = [IsAdminStaff]

    SORT_FIELD_MAP = {
        'overall': 'score_snapshot__overall_placement_score',
        'resume': 'score_snapshot__resume_score',
        'communication': 'score_snapshot__communication_score',
        'interviews': 'score_snapshot__interview_score',
    }

    def get(self, request):
        filter_key = request.query_params.get('filter', 'overall')
        sort_field = self.SORT_FIELD_MAP.get(filter_key, self.SORT_FIELD_MAP['overall'])
        department = request.query_params.get('department')

        qs = Student.objects.exclude(account_status='deleted').select_related('user', 'department', 'score_snapshot')
        if department and department != 'All':
            qs = qs.filter(department__code=department)

        qs = qs.order_by(f'-{sort_field}')[:50]

        leaderboard = [
            {
                'rank': idx + 1,
                'student': StudentSerializer(s).data,
                'department': s.department.code if s.department else None,
                'placement_score': getattr(s.score_snapshot, 'overall_placement_score', 0) if hasattr(s, 'score_snapshot') else 0,
            }
            for idx, s in enumerate(qs)
        ]
        return Response(leaderboard)


# ──────────────────────────────────────────────────────────────────────────
# 11. COMPANY MANAGEMENT
# ──────────────────────────────────────────────────────────────────────────

class CompanyViewSet(BaseAdminViewSet):
    queryset = Company.objects.all()
    serializer_class = CompanySerializer
    search_fields = ['name']


class JobRoleViewSet(BaseAdminViewSet):
    queryset = JobRole.objects.select_related('company').all()
    serializer_class = JobRoleSerializer
    search_fields = ['title', 'company__name']

    @action(detail=True, methods=['post'], url_path='upload-pattern')
    def upload_pattern(self, request, pk=None):
        job_role = self.get_object()
        job_role.pattern_file_url = request.data.get('file_url', job_role.pattern_file_url)
        job_role.interview_pattern = request.data.get('interview_pattern', job_role.interview_pattern)
        job_role.save(update_fields=['pattern_file_url', 'interview_pattern'])
        return Response(JobRoleSerializer(job_role).data)

    @action(detail=True, methods=['post'], url_path='add-hiring-process')
    def add_hiring_process(self, request, pk=None):
        job_role = self.get_object()
        stages = request.data.get('stages')
        if not isinstance(stages, list):
            return Response({'detail': 'stages must be a list of stage names.'}, status=status.HTTP_400_BAD_REQUEST)
        job_role.hiring_process_json = stages
        job_role.save(update_fields=['hiring_process_json'])
        return Response(JobRoleSerializer(job_role).data)


class CompanyPreviousQuestionViewSet(BaseAdminViewSet):
    queryset = CompanyPreviousQuestion.objects.select_related('job_role').all()
    serializer_class = CompanyPreviousQuestionSerializer


# ──────────────────────────────────────────────────────────────────────────
# 12. PLACEMENT TRACKER
# ──────────────────────────────────────────────────────────────────────────

class PlacementApplicationViewSet(BaseAdminViewSet):
    queryset = PlacementApplication.objects.select_related('student', 'job_role').all()
    serializer_class = PlacementApplicationSerializer

    def get_queryset(self):
        qs = super().get_queryset()
        if stage := self.request.query_params.get('stage'):
            qs = qs.filter(current_stage=stage)
        return qs

    @action(detail=False, methods=['get'], url_path='funnel')
    def funnel(self, request):
        """Counts per stage — drives the Applied -> Selected funnel view."""
        counts = PlacementApplication.objects.values('current_stage').annotate(count=Count('id'))
        funnel = {stage: 0 for stage, _ in PlacementApplication.STAGES}
        for row in counts:
            funnel[row['current_stage']] = row['count']
        return Response(funnel)

    @action(detail=True, methods=['post'], url_path='advance-stage')
    def advance_stage(self, request, pk=None):
        application = self.get_object()
        new_stage = request.data.get('stage')
        valid_stages = dict(PlacementApplication.STAGES)
        if new_stage not in valid_stages:
            return Response({'detail': 'Invalid stage.'}, status=status.HTTP_400_BAD_REQUEST)
        application.current_stage = new_stage
        application.save(update_fields=['current_stage', 'updated_at'])
        return Response(PlacementApplicationSerializer(application).data)


# ──────────────────────────────────────────────────────────────────────────
# 13. RESOURCES
# ──────────────────────────────────────────────────────────────────────────

class ResourceItemViewSet(BaseAdminViewSet):
    queryset = ResourceItem.objects.all()
    serializer_class = ResourceItemSerializer
    search_fields = ['title']

    def get_queryset(self):
        qs = super().get_queryset()
        if rtype := self.request.query_params.get('resource_type'):
            qs = qs.filter(resource_type=rtype)
        return qs


# ──────────────────────────────────────────────────────────────────────────
# 14. NOTIFICATIONS
# ──────────────────────────────────────────────────────────────────────────

class NotificationViewSet(BaseAdminViewSet):
    queryset = Notification.objects.select_related('target_department', 'target_student', 'sent_by').all()
    serializer_class = NotificationSerializer

    def perform_create(self, serializer):
        notification = serializer.save(sent_by=self.request.user)
        self._dispatch(notification)

    def _dispatch(self, notification):
        """Hook for actual delivery (push/email/SMS). Replace with real integration."""
        # e.g. enqueue a Celery task: send_notification_task.delay(notification.id)
        pass


# ──────────────────────────────────────────────────────────────────────────
# 15. REPORTS
# ──────────────────────────────────────────────────────────────────────────

class GenerateReportView(APIView):
    """
    POST {"report_type": "department", "export_format": "pdf", "filters": {...}}
    Generates the report payload, logs the export, and returns a download URL.
    Actual PDF/Excel rendering should be implemented in a report-generation
    service (e.g. WeasyPrint for PDF, openpyxl for Excel) — stubbed here.
    """
    permission_classes = [IsAdminStaff]

    def post(self, request):
        report_type = request.data.get('report_type')
        export_format = request.data.get('export_format', 'pdf')
        filters = request.data.get('filters', {})

        valid_types = dict(ReportExport.REPORT_TYPES)
        if report_type not in valid_types:
            return Response({'detail': 'Invalid report_type.'}, status=status.HTTP_400_BAD_REQUEST)

        payload = self._build_report_payload(report_type, filters, request)

        # In production: render `payload` to PDF/Excel and store, then set file_url.
        export = ReportExport.objects.create(
            report_type=report_type,
            export_format=export_format,
            filters_json=filters,
            generated_by=request.user,
            file_url='',  # populate once the file is rendered & stored
        )
        return Response({
            'export_id': export.id,
            'report_type': report_type,
            'export_format': export_format,
            'data': payload,
        }, status=status.HTTP_201_CREATED)

    def _build_report_payload(self, report_type, filters, request):
        if report_type == 'student':
            qs = Student.objects.select_related('user', 'department', 'score_snapshot')
            if sid := filters.get('student_id'):
                qs = qs.filter(id=sid)
            return StudentSerializer(qs, many=True).data
        if report_type == 'department':
            return DepartmentAnalyticsView().get(request).data
        if report_type == 'placement':
            return PlacementApplicationSerializer(PlacementApplication.objects.all(), many=True).data
        if report_type == 'communication':
            return CommunicationCoachStatsView().get(request).data
        if report_type == 'resume':
            return ResumeIntelligenceStatsView().get(request).data
        return {}


class ReportExportViewSet(viewsets.ReadOnlyModelViewSet):
    """Audit trail of previously generated reports."""
    queryset = ReportExport.objects.select_related('generated_by').all()
    serializer_class = ReportExportSerializer
    permission_classes = [IsAdminStaff]


# ──────────────────────────────────────────────────────────────────────────
# 16. AI CONFIGURATION
# ──────────────────────────────────────────────────────────────────────────

class AIProviderConfigViewSet(BaseAdminViewSet):
    queryset = AIProviderConfig.objects.all()
    serializer_class = AIProviderConfigSerializer

    @action(detail=True, methods=['post'], url_path='activate')
    def activate(self, request, pk=None):
        config = self.get_object()
        AIProviderConfig.objects.exclude(pk=config.pk).update(is_active=False)
        config.is_active = True
        config.save(update_fields=['is_active'])
        return Response(AIProviderConfigSerializer(config).data)


class PromptTemplateViewSet(BaseAdminViewSet):
    queryset = PromptTemplate.objects.select_related('provider').all()
    serializer_class = PromptTemplateSerializer
    search_fields = ['name', 'use_case']


# ──────────────────────────────────────────────────────────────────────────
# 17. FEEDBACK
# ──────────────────────────────────────────────────────────────────────────

class FeedbackViewSet(BaseAdminViewSet):
    queryset = Feedback.objects.select_related('submitted_by').all()
    serializer_class = FeedbackSerializer

    def get_queryset(self):
        qs = super().get_queryset()
        if ftype := self.request.query_params.get('feedback_type'):
            qs = qs.filter(feedback_type=ftype)
        if fstatus := self.request.query_params.get('status'):
            qs = qs.filter(status=fstatus)
        return qs

    @action(detail=True, methods=['post'], url_path='set-status')
    def set_status(self, request, pk=None):
        feedback = self.get_object()
        new_status = request.data.get('status')
        if new_status not in dict(Feedback.STATUS):
            return Response({'detail': 'Invalid status.'}, status=status.HTTP_400_BAD_REQUEST)
        feedback.status = new_status
        feedback.save(update_fields=['status'])
        return Response(FeedbackSerializer(feedback).data)


# ──────────────────────────────────────────────────────────────────────────
# 18. SYSTEM LOGS (read-only — logs are written by the system, not the admin UI)
# ──────────────────────────────────────────────────────────────────────────

class LoginLogViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = LoginLog.objects.select_related('user').order_by('-timestamp')
    serializer_class = LoginLogSerializer
    permission_classes = [IsAdminStaff]


class AIUsageLogViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = AIUsageLog.objects.select_related('user').order_by('-timestamp')
    serializer_class = AIUsageLogSerializer
    permission_classes = [IsAdminStaff]


class ErrorLogViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = ErrorLog.objects.order_by('-timestamp')
    serializer_class = ErrorLogSerializer
    permission_classes = [IsAdminStaff]


class APICallLogViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = APICallLog.objects.select_related('user').order_by('-timestamp')
    serializer_class = APICallLogSerializer
    permission_classes = [IsAdminStaff]


class SecurityLogViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = SecurityLog.objects.select_related('user').order_by('-timestamp')
    serializer_class = SecurityLogSerializer
    permission_classes = [IsAdminStaff]


# ──────────────────────────────────────────────────────────────────────────
# 19. ROLE MANAGEMENT
# ──────────────────────────────────────────────────────────────────────────

class RoleViewSet(BaseAdminViewSet):
    queryset = Role.objects.all()
    serializer_class = RoleSerializer
    search_fields = ['name']

    @action(detail=True, methods=['post'], url_path='update-permissions')
    def update_permissions(self, request, pk=None):
        role = self.get_object()
        for field in ('can_read', 'can_write', 'can_delete', 'can_export', 'can_manage_ai'):
            if field in request.data:
                setattr(role, field, bool(request.data[field]))
        role.save()
        SecurityLog.objects.create(
            event_type='permission_change',
            user=request.user,
            description=f'Permissions updated for role {role.name} by {request.user}',
        )
        return Response(RoleSerializer(role).data)


# ──────────────────────────────────────────────────────────────────────────
# 20. BULK STUDENT UPLOAD (Excel → login accounts)
# ──────────────────────────────────────────────────────────────────────────

_DEPT_CODE_MAP = {
    '243': 'AD', '105': 'EEE', '244': 'CSBS',
    '104': 'CSE', '103': 'CIVIL', '205': 'IT',
    '106': 'ECE', '114': 'MECH', '321': 'AI&ML',
}

_YEAR_ROMAN = {1: 'I', 2: 'II', 3: 'III', 4: 'IV'}
_YEAR_ROMAN_INV = {'I': 1, 'II': 2, 'III': 3, 'IV': 4, '1': 1, '2': 2, '3': 3, '4': 4}


def _parse_regno(regno: str):
    s = regno.strip()
    dept = None
    join_year = None

    # Primary: fixed-position format (chars 4-5 = year, chars 6-8 = dept)
    if len(s) >= 9:
        yr_token = s[4:6]
        dept_token = s[6:9]
        if yr_token.isdigit():
            y = int(yr_token)
            if 19 <= y <= 35:
                join_year = 2000 + y
        if dept_token in _DEPT_CODE_MAP:
            dept = _DEPT_CODE_MAP[dept_token]

    # Fallback: scan the whole string
    if dept is None:
        for code, name in _DEPT_CODE_MAP.items():
            if code in s:
                dept = name
                break
    if join_year is None:
        for m in re.finditer(r'\d{2}', s):
            y = int(m.group())
            if 19 <= y <= 35:
                join_year = 2000 + y
                break

    return join_year, dept


def _academic_year(join_year, excel_year_raw=None):
    """Return (roman_label, is_graduated)."""
    current = timezone.now().year
    if join_year:
        diff = current - join_year + 1
        if diff > 4:
            return 'IV', True
        return _YEAR_ROMAN.get(max(1, min(diff, 4))), False
    if excel_year_raw:
        token = str(excel_year_raw).strip().upper()
        ordinal = _YEAR_ROMAN_INV.get(token)
        if ordinal:
            return _YEAR_ROMAN[ordinal], False
    return None, False


class BulkStudentUploadView(APIView):
    """
    POST /api/admin/students/bulk-upload/
    Multipart form-data: field name = 'excel_file' (.xlsx/.xls).

    Expected columns (case-insensitive):
        register_number  — college register number (used as username)
        name             — student full name
        batch            — e.g. "23-27"
        section          — e.g. "A", "B"
        title            — e.g. "Mr.", "Ms."
        personal_email   — student personal email (optional)
        mobile_number    — phone number (optional)
        gender           — Male / Female (optional)

    Default password '123' is assigned to every student.
    must_change_password is set to True so students are prompted to
    set a new password on their first login.
    """
    permission_classes = [IsAdminStaff]

    DEFAULT_PASSWORD = '123'

    def post(self, request):
        from apps.accounts.models import StudentProfile

        excel_file = request.FILES.get('excel_file')
        if not excel_file:
            return Response({'detail': 'excel_file is required.'}, status=status.HTTP_400_BAD_REQUEST)

        import csv
        import io

        is_csv = excel_file.name.lower().endswith('.csv')
        rows = []
        excel_file.seek(0)
        if is_csv:
            try:
                # utf-8-sig automatically strips the BOM (\ufeff) that Excel adds to CSV exports
                content = excel_file.read().decode('utf-8-sig', errors='ignore')
                reader = csv.reader(io.StringIO(content))
                rows = list(reader)
            except Exception as exc:
                return Response({'detail': f'Cannot open CSV file: {exc}'}, status=status.HTTP_400_BAD_REQUEST)
        else:
            try:
                import openpyxl
            except ImportError:
                return Response({'detail': 'openpyxl not installed on server.'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

            try:
                wb = openpyxl.load_workbook(io.BytesIO(excel_file.read()), read_only=True, data_only=True)
                ws = wb.active
                rows = list(ws.iter_rows(values_only=True))
            except Exception as exc:
                return Response({'detail': f'Cannot open Excel file: {exc}'}, status=status.HTTP_400_BAD_REQUEST)

        if not rows:
            return Response({'detail': 'Uploaded file is empty.'}, status=status.HTTP_400_BAD_REQUEST)

        created_list, skipped_list = [], []

        from django.db import transaction

        # Strip BOM (\ufeff) that Excel-exported UTF-8 CSVs prepend to the first header cell
        header = [str(h).strip().lstrip('\ufeff').lower().replace(' ', '_') if h else '' for h in rows[0]]
        col = {name: idx for idx, name in enumerate(header)}

        if 'register_number' not in col and 'regno' in col:
            col['register_number'] = col['regno']

        missing_cols = {'name', 'register_number'} - set(col)
        if missing_cols:
            return Response(
                {'detail': f"Missing required columns: {', '.join(missing_cols)}. "
                           f"Expected: register_number, name, batch, section, title, personal_email, mobile_number, gender"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        total_rows = len(rows) - 1
        upload_id = request.data.get('upload_id') if hasattr(request.data, 'get') else request.POST.get('upload_id')

        from django.core.cache import cache
        from django.contrib.auth.hashers import make_password

        if upload_id:
            cache.set(f"upload_progress_{upload_id}", {"current": 0, "total": total_rows, "status": "processing"}, 600)

        # ── 1. Pre-compute the password hash ONCE (biggest perf win) ──────
        hashed_password = make_password(self.DEFAULT_PASSWORD)

        # ── 2. Parse all rows into dicts first ───────────────────────────
        parsed_rows = []
        for row_num, row in enumerate(rows[1:], start=2):
            def cell(key, default=''):
                idx = col.get(key)
                val = row[idx] if idx is not None and idx < len(row) else None
                return str(val).strip() if val is not None else default

            regno = cell('register_number')
            name = cell('name')

            if not (name and regno):
                skipped_list.append({'row': row_num, 'regno': regno or '—', 'reason': 'Missing name or register_number'})
                continue

            parsed_rows.append({
                'row_num': row_num,
                'regno': regno,
                'name': name,
                'batch': cell('batch')[:20],
                'section': cell('section')[:10],
                'title': cell('title')[:20],
                'personal_email': cell('personal_email'),
                'mobile_number': cell('mobile_number')[:20],
                'gender': cell('gender')[:20],
            })

        # ── 3. Pre-fetch existing usernames & register numbers in bulk ───
        all_regnos = [r['regno'] for r in parsed_rows]
        existing_profiles = set(
            StudentProfile.objects.filter(register_number__in=all_regnos)
            .values_list('register_number', flat=True)
        )
        existing_usernames = set(
            DjangoUser.objects.filter(username__in=all_regnos)
            .values_list('username', flat=True)
        )

        # ── 4. Build user & profile objects in memory ────────────────────
        users_to_create = []
        profiles_pending = []  # (index_in_users_to_create, profile_data)

        for idx, r in enumerate(parsed_rows):
            if upload_id and idx % 50 == 0:
                cache.set(f"upload_progress_{upload_id}", {"current": idx, "total": len(parsed_rows), "status": "processing"}, 600)

            regno = r['regno']
            if regno in existing_profiles:
                skipped_list.append({'row': r['row_num'], 'regno': regno, 'reason': 'Already exists'})
                continue
            if regno in existing_usernames:
                skipped_list.append({'row': r['row_num'], 'regno': regno, 'reason': 'Username conflict'})
                continue

            # Mark as seen so duplicates within the file are caught
            existing_profiles.add(regno)
            existing_usernames.add(regno)

            join_year, dept = _parse_regno(regno)
            year_label, is_graduated = _academic_year(join_year, None)
            graduation_year = (join_year + 4) if join_year else None

            user = DjangoUser(
                username=regno,
                password=hashed_password,
                first_name=r['name'],
                email=r['personal_email'] or '',
                is_active=not is_graduated,
            )
            users_to_create.append(user)
            profiles_pending.append((r, dept, graduation_year, year_label, is_graduated))

        # ── 5. Bulk-create users in batches ──────────────────────────────
        BATCH = 500
        for i in range(0, len(users_to_create), BATCH):
            DjangoUser.objects.bulk_create(users_to_create[i:i + BATCH], ignore_conflicts=False)
            if upload_id:
                done = min(i + BATCH, len(users_to_create))
                cache.set(f"upload_progress_{upload_id}", {
                    "current": done,
                    "total": len(users_to_create),
                    "status": "processing"
                }, 600)

        # ── 6. Build profiles (need user PKs from bulk_create) ───────────
        # Re-fetch the created users by username to get their PKs
        created_usernames = [u.username for u in users_to_create]
        user_map = {u.username: u for u in DjangoUser.objects.filter(username__in=created_usernames)}

        profiles_to_create = []
        for r, dept, graduation_year, year_label, is_graduated in profiles_pending:
            user = user_map.get(r['regno'])
            if not user:
                skipped_list.append({'row': r['row_num'], 'regno': r['regno'], 'reason': 'User creation failed'})
                continue

            profiles_to_create.append(StudentProfile(
                user=user,
                register_number=r['regno'],
                full_name=r['name'],
                department=dept or '',
                graduation_year=graduation_year,
                batch=r['batch'],
                section=r['section'],
                title=r['title'],
                personal_email=r['personal_email'],
                mobile_number=r['mobile_number'],
                gender=r['gender'],
                must_change_password=True,
            ))
            created_list.append({
                'row': r['row_num'],
                'name': r['name'],
                'regno': r['regno'],
                'batch': r['batch'],
                'section': r['section'],
                'dept': dept or 'Unknown',
                'year': year_label or '?',
                'graduation_year': graduation_year,
                'active': not is_graduated,
            })

        for i in range(0, len(profiles_to_create), BATCH):
            StudentProfile.objects.bulk_create(profiles_to_create[i:i + BATCH], ignore_conflicts=False)

        if upload_id:
            cache.set(f"upload_progress_{upload_id}", {"current": len(users_to_create), "total": len(users_to_create), "status": "done"}, 600)

        return Response({
            'created': len(created_list),
            'skipped': len(skipped_list),
            'created_records': created_list,
            'skipped_records': skipped_list,
        }, status=status.HTTP_201_CREATED)


class BulkStudentUploadProgressView(APIView):
    permission_classes = [IsAdminStaff]

    def get(self, request):
        from django.core.cache import cache
        upload_id = request.query_params.get('upload_id')
        if not upload_id:
            return Response({'error': 'upload_id is required'}, status=400)
        
        progress = cache.get(f"upload_progress_{upload_id}")
        if not progress:
            return Response({'current': 0, 'total': 0, 'status': 'not_found'})
        return Response(progress)



# ──────────────────────────────────────────────────────────────────────────
# 21. SESSION DELETION REQUESTS
# ──────────────────────────────────────────────────────────────────────────

class SessionDeletionRequestListView(APIView):
    """
    GET  /api/admin/deletion-requests/         — list all requests (default: pending)
    """
    permission_classes = [IsAdminStaff]

    def get(self, request):
        from apps.interview.models import SessionDeletionRequest
        status_filter = request.query_params.get('status', 'pending')
        qs = SessionDeletionRequest.objects.select_related('user').order_by('-requested_at')
        if status_filter != 'all':
            qs = qs.filter(status=status_filter)
        data = [
            {
                'id': r.id,
                'user': r.user.username,
                'user_full_name': getattr(r.user, 'student_profile', None) and r.user.student_profile.full_name or r.user.first_name or r.user.username,
                'session_type': r.session_type,
                'session_id': r.session_id,
                'session_info': r.session_info,
                'status': r.status,
                'requested_at': r.requested_at.strftime('%Y-%m-%d %H:%M'),
                'reviewed_at': r.reviewed_at.strftime('%Y-%m-%d %H:%M') if r.reviewed_at else None,
                'admin_note': r.admin_note,
            }
            for r in qs
        ]
        return Response(data)


class SessionDeletionRequestActionView(APIView):
    """
    POST /api/admin/deletion-requests/<id>/approve/  — approve and delete the session
    POST /api/admin/deletion-requests/<id>/reject/   — reject the request
    POST /api/admin/deletion-requests/bulk-action/   — bulk approve/reject
    """
    permission_classes = [IsAdminStaff]

    def post(self, request, pk=None, action=None):
        from apps.interview.models import SessionDeletionRequest, InterviewSession
        from apps.communication_hub.models import SpeakingSession

        if action == 'bulk':
            ids = request.data.get('ids', [])
            bulk_action = request.data.get('action')
            note = request.data.get('admin_note', '')
            requests_qs = SessionDeletionRequest.objects.filter(id__in=ids, status='pending')
            updated = 0
            for r in requests_qs:
                if bulk_action == 'approve':
                    self._delete_session(r)
                    r.status = 'approved'
                else:
                    r.status = 'rejected'
                r.admin_note = note
                r.reviewed_at = timezone.now()
                r.save()
                
                # Notify the student
                from apps.accounts.models import Notification
                action_label = "approved" if bulk_action == "approve" else "rejected"
                note_suffix = f" Admin note: {note}" if note else ""
                Notification.objects.create(
                    user=r.user,
                    title=f"Deletion Request {action_label.capitalize()}",
                    message=f"Your request to delete the {r.session_type} session has been {action_label}.{note_suffix}"
                )

                updated += 1
            return Response({'detail': f'{updated} requests {bulk_action}d.'})

        try:
            del_request = SessionDeletionRequest.objects.get(pk=pk)
        except SessionDeletionRequest.DoesNotExist:
            return Response({'detail': 'Request not found.'}, status=status.HTTP_404_NOT_FOUND)

        note = request.data.get('admin_note', '')
        if action == 'approve':
            self._delete_session(del_request)
            del_request.status = 'approved'
        elif action == 'reject':
            del_request.status = 'rejected'
        else:
            return Response({'detail': 'Invalid action.'}, status=status.HTTP_400_BAD_REQUEST)

        del_request.admin_note = note
        del_request.reviewed_at = timezone.now()
        del_request.save()

        # Notify the student
        from apps.accounts.models import Notification
        action_label = "approved" if action == "approve" else "rejected"
        note_suffix = f" Admin note: {note}" if note else ""
        Notification.objects.create(
            user=del_request.user,
            title=f"Deletion Request {action_label.capitalize()}",
            message=f"Your request to delete the {del_request.session_type} session has been {action_label}.{note_suffix}"
        )

        return Response({'detail': f'Request {action}d successfully.'})

    def _delete_session(self, del_request):
        from apps.interview.models import InterviewSession
        from apps.communication_hub.models import SpeakingSession
        try:
            if del_request.session_type == 'interview':
                InterviewSession.objects.filter(pk=del_request.session_id, user=del_request.user).delete()
            else:
                SpeakingSession.objects.filter(pk=del_request.session_id, user=del_request.user).delete()
        except Exception:
            pass