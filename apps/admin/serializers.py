"""serializers.py — DRF serializers for every model used by views.py."""

from django.contrib.auth import get_user_model
from rest_framework import serializers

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

User = get_user_model()


class UserMiniSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'username', 'first_name', 'last_name', 'email', 'phone', 'avatar_url']


class RoleSerializer(serializers.ModelSerializer):
    class Meta:
        model = Role
        fields = '__all__'


class DepartmentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Department
        fields = '__all__'


class StudentScoreSnapshotSerializer(serializers.ModelSerializer):
    class Meta:
        model = StudentScoreSnapshot
        fields = '__all__'


class StudentSerializer(serializers.ModelSerializer):
    user = UserMiniSerializer(read_only=True)
    department_code = serializers.CharField(source='department.code', read_only=True)
    score_snapshot = StudentScoreSnapshotSerializer(read_only=True)

    class Meta:
        model = Student
        fields = [
            'id', 'user', 'register_number', 'department', 'department_code', 'year', 'section',
            'cgpa', 'career_goal', 'placement_status', 'account_status', 'total_exp',
            'score_snapshot', 'created_at', 'updated_at',
        ]


class ResumeTemplateSerializer(serializers.ModelSerializer):
    class Meta:
        model = ResumeTemplate
        fields = '__all__'


class ATSRuleSerializer(serializers.ModelSerializer):
    class Meta:
        model = ATSRule
        fields = '__all__'


class AISuggestionRuleSerializer(serializers.ModelSerializer):
    class Meta:
        model = AISuggestionRule
        fields = '__all__'


class ResumeAnalysisSerializer(serializers.ModelSerializer):
    class Meta:
        model = ResumeAnalysis
        fields = '__all__'


class DailyChallengeSerializer(serializers.ModelSerializer):
    class Meta:
        model = DailyChallenge
        fields = '__all__'


class ReadingPassageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ReadingPassage
        fields = '__all__'


class VocabularyListSerializer(serializers.ModelSerializer):
    class Meta:
        model = VocabularyList
        fields = '__all__'


class CommunicationActivitySerializer(serializers.ModelSerializer):
    class Meta:
        model = CommunicationActivity
        fields = '__all__'


class CommunicationSessionSerializer(serializers.ModelSerializer):
    class Meta:
        model = CommunicationSession
        fields = '__all__'


class InterviewCategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = InterviewCategory
        fields = '__all__'


class InterviewQuestionSerializer(serializers.ModelSerializer):
    class Meta:
        model = InterviewQuestion
        fields = '__all__'


class InterviewSetSerializer(serializers.ModelSerializer):
    class Meta:
        model = InterviewSet
        fields = '__all__'


class MockInterviewSessionSerializer(serializers.ModelSerializer):
    class Meta:
        model = MockInterviewSession
        fields = '__all__'


class SkillSerializer(serializers.ModelSerializer):
    class Meta:
        model = Skill
        fields = '__all__'


class SkillPrerequisiteSerializer(serializers.ModelSerializer):
    class Meta:
        model = SkillPrerequisite
        fields = '__all__'


class CareerRoleSerializer(serializers.ModelSerializer):
    class Meta:
        model = CareerRole
        fields = '__all__'


class RoleSkillMapSerializer(serializers.ModelSerializer):
    class Meta:
        model = RoleSkillMap
        fields = '__all__'


class LearningResourceSerializer(serializers.ModelSerializer):
    class Meta:
        model = LearningResource
        fields = '__all__'


class ProjectTaskSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProjectTask
        fields = '__all__'


class AssessmentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Assessment
        fields = '__all__'


class RoadmapStepSerializer(serializers.ModelSerializer):
    class Meta:
        model = RoadmapStep
        fields = '__all__'


class RoadmapTemplateSerializer(serializers.ModelSerializer):
    steps = RoadmapStepSerializer(many=True, read_only=True)

    class Meta:
        model = RoadmapTemplate
        fields = ['id', 'title', 'target_role', 'steps_count', 'description', 'steps']


class UserRoadmapSerializer(serializers.ModelSerializer):
    class Meta:
        model = UserRoadmap
        fields = '__all__'


class UserSkillProgressSerializer(serializers.ModelSerializer):
    class Meta:
        model = UserSkillProgress
        fields = '__all__'


class RecommendationLogSerializer(serializers.ModelSerializer):
    class Meta:
        model = RecommendationLog
        fields = '__all__'


class AIContentItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = AIContentItem
        fields = '__all__'


class CompanySerializer(serializers.ModelSerializer):
    class Meta:
        model = Company
        fields = '__all__'


class JobRoleSerializer(serializers.ModelSerializer):
    class Meta:
        model = JobRole
        fields = '__all__'


class CompanyPreviousQuestionSerializer(serializers.ModelSerializer):
    class Meta:
        model = CompanyPreviousQuestion
        fields = '__all__'


class PlacementApplicationSerializer(serializers.ModelSerializer):
    class Meta:
        model = PlacementApplication
        fields = '__all__'


class ResourceItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = ResourceItem
        fields = '__all__'


class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = '__all__'
        read_only_fields = ['sent_by', 'sent_at']


class ReportExportSerializer(serializers.ModelSerializer):
    class Meta:
        model = ReportExport
        fields = '__all__'


class AIProviderConfigSerializer(serializers.ModelSerializer):
    class Meta:
        model = AIProviderConfig
        fields = '__all__'
        extra_kwargs = {'api_key': {'write_only': True}}


class PromptTemplateSerializer(serializers.ModelSerializer):
    class Meta:
        model = PromptTemplate
        fields = '__all__'


class FeedbackSerializer(serializers.ModelSerializer):
    class Meta:
        model = Feedback
        fields = '__all__'
        read_only_fields = ['submitted_by', 'created_at']


class LoginLogSerializer(serializers.ModelSerializer):
    class Meta:
        model = LoginLog
        fields = '__all__'


class AIUsageLogSerializer(serializers.ModelSerializer):
    class Meta:
        model = AIUsageLog
        fields = '__all__'


class ErrorLogSerializer(serializers.ModelSerializer):
    class Meta:
        model = ErrorLog
        fields = '__all__'


class APICallLogSerializer(serializers.ModelSerializer):
    class Meta:
        model = APICallLog
        fields = '__all__'


class SecurityLogSerializer(serializers.ModelSerializer):
    class Meta:
        model = SecurityLog
        fields = '__all__'