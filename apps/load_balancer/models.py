from django.db import models
from django.contrib.auth.models import User

class RoutingRequest(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, null=True, blank=True)
    query = models.TextField()
    classified_intent = models.CharField(max_length=100)
    routed_agent = models.CharField(max_length=100) # e.g. "ResumeAgent", "CommunicationAgent", "InterviewAgent", "SmartRoadmap"
    confidence_score = models.FloatField(default=0.0)
    response_time_ms = models.IntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Query: {self.query[:30]} -> Routed to: {self.routed_agent} ({self.created_at})"
