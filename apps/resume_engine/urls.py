from django.urls import path
from . import views

urlpatterns = [
    path("upload/", views.upload_resume, name="resume-upload"),
    path("analyze/", views.analyze_resume, name="resume-analyze"),
    path("jd-match/", views.jd_match, name="resume-jd-match"),
    path("analytics/", views.get_analytics, name="resume-analytics"),
    path("activate-version/", views.activate_version, name="resume-activate-version"),
    path("delete-version/", views.delete_version, name="resume-delete-version"),
]
