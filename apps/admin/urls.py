from django.urls import path
from . import views
from rest_framework.routers import DefaultRouter

router = DefaultRouter()

# 2. Student management
router.register('students', views.StudentViewSet)
router.register('departments', views.DepartmentViewSet)
router.register('roles', views.RoleViewSet)

# 3. Resume intelligence
router.register('resume-templates', views.ResumeTemplateViewSet)
router.register('ats-rules', views.ATSRuleViewSet)
router.register('ai-suggestion-rules', views.AISuggestionRuleViewSet)
router.register('resume-analyses', views.ResumeAnalysisViewSet)

# 4. Communication coach
router.register('daily-challenges', views.DailyChallengeViewSet)
router.register('reading-passages', views.ReadingPassageViewSet)
router.register('vocabulary-lists', views.VocabularyListViewSet)
router.register('communication-activities', views.CommunicationActivityViewSet)

# 5. Mock interviews
router.register('interview-categories', views.InterviewCategoryViewSet)
router.register('interview-questions', views.InterviewQuestionViewSet)
router.register('interview-sets', views.InterviewSetViewSet)
router.register('mock-interview-sessions', views.MockInterviewSessionViewSet)

# 6. Career roadmap
router.register('skills', views.SkillViewSet)
router.register('skill-prerequisites', views.SkillPrerequisiteViewSet)
router.register('career-roles', views.CareerRoleViewSet)
router.register('role-skill-maps', views.RoleSkillMapViewSet)
router.register('learning-resources', views.LearningResourceViewSet)
router.register('project-tasks', views.ProjectTaskViewSet)
router.register('assessments', views.AssessmentViewSet)
router.register('roadmap-templates', views.RoadmapTemplateViewSet)
router.register('roadmap-steps', views.RoadmapStepViewSet)
router.register('user-roadmaps', views.UserRoadmapViewSet)
router.register('user-skill-progress', views.UserSkillProgressViewSet)
router.register('recommendation-logs', views.RecommendationLogViewSet)

# 7. AI content
router.register('ai-content-items', views.AIContentItemViewSet)

# 11. Company management
router.register('companies', views.CompanyViewSet)
router.register('job-roles', views.JobRoleViewSet)
router.register('company-previous-questions', views.CompanyPreviousQuestionViewSet)

# 12. Placement tracker
router.register('placement-applications', views.PlacementApplicationViewSet)

# 13. Resources
router.register('resource-items', views.ResourceItemViewSet)

# 14. Notifications
router.register('notifications', views.NotificationViewSet)

# 15. Reports (read-only audit trail)
router.register('report-exports', views.ReportExportViewSet)

# 16. AI configuration
router.register('ai-provider-configs', views.AIProviderConfigViewSet)
router.register('prompt-templates', views.PromptTemplateViewSet)

# 17. Feedback
router.register('feedback', views.FeedbackViewSet)

# 18. System logs (read-only)
router.register('login-logs', views.LoginLogViewSet)
router.register('ai-usage-logs', views.AIUsageLogViewSet)
router.register('error-logs', views.ErrorLogViewSet)
router.register('api-call-logs', views.APICallLogViewSet)
router.register('security-logs', views.SecurityLogViewSet)

urlpatterns = [
    path('students/bulk-upload/', views.BulkStudentUploadView.as_view(), name='students-bulk-upload'),
    path('students/bulk-upload-preview/', views.BulkStudentUploadPreviewView.as_view(), name='students-bulk-upload-preview'),
    path('students/bulk-upload-progress/', views.BulkStudentUploadProgressView.as_view(), name='students-bulk-upload-progress'),
    path('students/delete-all/', views.DeleteAllStudentsView.as_view(), name='students-delete-all'),
    path('student-profiles/bulk-action/', views.StudentProfileBulkActionView.as_view(), name='student-profiles-bulk-action'),
    path('student-profiles/', views.StudentProfileListView.as_view(), name='student-profiles-list'),
    path('staff-profiles/', views.StaffProfileListView.as_view(), name='staff-profiles-list'),
    path('staff-profiles/bulk-action/', views.StaffProfileBulkActionView.as_view(), name='staff-profiles-bulk-action'),
    path('staff/bulk-upload/', views.BulkStaffUploadView.as_view(), name='staff-bulk-upload'),
    path('staff/bulk-upload-preview/', views.BulkStaffUploadPreviewView.as_view(), name='staff-bulk-upload-preview'),
    path('dashboard/overview/', views.DashboardOverviewView.as_view()),
    path('analytics/student/<int:student_id>/', views.StudentAnalyticsView.as_view()),
    path('analytics/department/', views.DepartmentAnalyticsView.as_view()),
    path('leaderboard/', views.LeaderboardView.as_view()),
    path('reports/generate/', views.GenerateReportView.as_view()),
    path('deletion-requests/', views.SessionDeletionRequestListView.as_view(), name='deletion-requests-list'),
    path('deletion-requests/<int:pk>/approve/', views.SessionDeletionRequestActionView.as_view(), {'action': 'approve'}, name='deletion-request-approve'),
    path('deletion-requests/<int:pk>/reject/', views.SessionDeletionRequestActionView.as_view(), {'action': 'reject'}, name='deletion-request-reject'),
    path('deletion-requests/bulk-action/', views.SessionDeletionRequestActionView.as_view(), {'action': 'bulk', 'pk': None}, name='deletion-request-bulk'),
] + router.urls
