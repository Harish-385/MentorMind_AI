from django.contrib import admin
from django.conf import settings
from django.conf.urls.static import static
from django.urls import path, include

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/auth/", include("apps.accounts.urls")),
    path("api/resume/", include("apps.resume_engine.urls")),
    path("api/communication/", include("apps.communication_hub.urls")),
    path("api/load-balancer/", include("apps.load_balancer.urls")),
    path("api/interview/", include("apps.interview.urls")),
    path("api/learning/", include("apps.learning.urls")),
    path("api/knowledge-base/", include("apps.knowledge_base_app.urls")),
    path("api/admin/", include("apps.admin.urls")),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
