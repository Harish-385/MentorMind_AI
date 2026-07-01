from rest_framework import serializers
from .models import Resume, ResumeAnalysis, SkillGap

class ResumeSerializer(serializers.ModelSerializer):
    class Meta:
        model = Resume
        fields = ["id", "user", "file", "uploaded_at"]
        read_only_fields = ["id", "user", "uploaded_at"]

class SkillGapSerializer(serializers.ModelSerializer):
    class Meta:
        model = SkillGap
        fields = ["id", "missing_skills", "recommended_skills"]

class ResumeAnalysisSerializer(serializers.ModelSerializer):
    skill_gap = SkillGapSerializer(read_only=True)

    class Meta:
        model = ResumeAnalysis
        fields = [
            "id",
            "resume",
            "ats_score",
            "resume_score",
            "jd_match_score",
            "detected_skills",
            "strengths",
            "weaknesses",
            "recommendations",
            "skill_gap",
            "created_at",
        ]
        read_only_fields = fields
