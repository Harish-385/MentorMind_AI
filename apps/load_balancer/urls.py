from django.urls import path
from . import views

urlpatterns = [
    path("route/", views.route_query, name="route-query"),
    path("history/", views.get_routing_history, name="routing-history"),
]
