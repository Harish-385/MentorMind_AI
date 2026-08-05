from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView
from . import views

urlpatterns = [
    path("register/", views.register, name="auth-register"),
    path("login/", views.login, name="auth-login"),
    path("logout/", views.logout, name="auth-logout"),
    path("token/refresh/", TokenRefreshView.as_view(), name="auth-token-refresh"),
    path("profile/", views.profile, name="auth-profile"),
    path("change-password/", views.change_password, name="auth-change-password"),
    path("notifications/", views.list_notifications, name="user-notifications"),
    path("notifications/mark-read/", views.mark_all_notifications_read, name="user-notifications-mark-all-read"),
    path("notifications/<int:pk>/mark-read/", views.mark_notification_read, name="user-notifications-mark-read"),
]
