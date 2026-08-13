from rest_framework import serializers
from .models import CommunicationAssessment, SpeakingSession, LanguageProgress

class CommunicationAssessmentSerializer(serializers.ModelSerializer):
    class Meta:
        model = CommunicationAssessment
        fields = [
            "id",
            "user",
            "grammar_score",
            "fluency_score",
            "confidence_score",
            "vocabulary_score",
            "overall_score",
            "strengths",
            "weaknesses",
            "recommendations",
            "reasoning",
            "assessment_type",
            "assessment_date",
        ]
        read_only_fields = ["id", "user", "assessment_date"]

class SpeakingSessionSerializer(serializers.ModelSerializer):
    class Meta:
        model = SpeakingSession
        fields = [
            "id",
            "user",
            "audio_file",
            "transcript",
            "score",
            "feedback",
            "reasoning",
            "created_at",
        ]
        read_only_fields = ["id", "user", "created_at"]

class LanguageProgressSerializer(serializers.ModelSerializer):
    class Meta:
        model = LanguageProgress
        fields = [
            "id",
            "user",
            "language",
            "level",
            "score",
            "lessons_completed",
        ]
        read_only_fields = ["id", "user"]
