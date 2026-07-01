from rest_framework import serializers
from .models import LearningPlan, LearningTask

class LearningTaskSerializer(serializers.ModelSerializer):
    class Meta:
        model = LearningTask
        fields = [
            "id",
            "task_name",
            "description",
            "duration",
            "category",
            "resource_link",
            "completed",
            "completed_at"
        ]

class LearningPlanSerializer(serializers.ModelSerializer):
    tasks = LearningTaskSerializer(many=True, read_only=True)
    completion_percentage = serializers.SerializerMethodField()

    class Meta:
        model = LearningPlan
        fields = [
            "id",
            "title",
            "target_role",
            "start_date",
            "end_date",
            "status",
            "tasks",
            "completion_percentage"
        ]

    def get_completion_percentage(self, obj):
        total_tasks = obj.tasks.count()
        if total_tasks == 0:
            return 0.0
        completed_tasks = obj.tasks.filter(completed=True).count()
        return round((completed_tasks / total_tasks) * 100, 1)
