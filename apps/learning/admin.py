from django.contrib import admin
from .models import LearningPlan, LearningTask


class LearningTaskInline(admin.TabularInline):
    model = LearningTask
    extra = 0
    fields = ["task_name", "category", "duration", "completed", "completed_at"]
    readonly_fields = ["completed_at"]


@admin.register(LearningPlan)
class LearningPlanAdmin(admin.ModelAdmin):
    list_display = ["id", "user", "title", "target_role", "status", "start_date", "task_count"]
    list_filter = ["status", "target_role"]
    search_fields = ["user__username", "title", "target_role"]
    inlines = [LearningTaskInline]

    def task_count(self, obj):
        return obj.tasks.count()
    task_count.short_description = "Tasks"


@admin.register(LearningTask)
class LearningTaskAdmin(admin.ModelAdmin):
    list_display = ["id", "plan", "task_name", "category", "duration", "completed", "completed_at"]
    list_filter = ["completed", "category"]
    search_fields = ["task_name", "plan__user__username"]
