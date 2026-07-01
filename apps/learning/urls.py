from django.urls import path
from . import views
from . import advisor_views

urlpatterns = [
    path("plan/", views.get_learning_plan, name="get_learning_plan"),
    path("generate/", views.generate_learning_plan, name="generate_learning_plan"),
    path("tasks/<int:pk>/toggle/", views.toggle_learning_task, name="toggle_learning_task"),
    
    # Advisor & AI Career Coach endpoints
    path("advisor/", advisor_views.get_advisor_data, name="get_advisor_data"),
    path("tasks/<int:pk>/complete/", advisor_views.complete_advisor_task, name="complete_advisor_task"),
    path("company/", advisor_views.select_target_company, name="select_target_company"),
]
