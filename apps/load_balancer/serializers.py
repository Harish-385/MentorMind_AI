from rest_framework import serializers
from .models import RoutingRequest

class RoutingRequestSerializer(serializers.ModelSerializer):
    class Meta:
        model = RoutingRequest
        fields = [
            "id",
            "user",
            "query",
            "classified_intent",
            "routed_agent",
            "confidence_score",
            "response_time_ms",
            "created_at",
        ]
        read_only_fields = ["id", "user", "created_at"]
