from django.utils import timezone
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from .models import LearningPlan, LearningTask
from .serializers import LearningPlanSerializer, LearningTaskSerializer
from .services.learning_agent import LearningAgent
from apps.accounts.models import StudentProfile
from apps.resume_engine.models import Resume, ResumeAnalysis

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def get_learning_plan(request):
    """
    GET /api/learning/plan/
    Fetches the user's current learning plan, if any.
    """
    plan = LearningPlan.objects.filter(user=request.user, status="active").order_by("-id").first()
    if not plan:
        return Response({"detail": "No active learning plan found."}, status=status.HTTP_404_NOT_FOUND)
        
    serializer = LearningPlanSerializer(plan)
    return Response(serializer.data, status=status.HTTP_200_OK)

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def generate_learning_plan(request):
    """
    POST /api/learning/generate/
    Generates a personalized learning plan using user profile and resume data, saving it.
    """
    # 1. Fetch profile and resume info
    student_profile = None
    try:
        student_profile = request.user.student_profile
    except StudentProfile.DoesNotExist:
        pass
        
    resume_analysis = None
    try:
        latest_resume = Resume.objects.filter(user=request.user).latest("uploaded_at")
        resume_analysis = latest_resume.analysis
    except (Resume.DoesNotExist, ResumeAnalysis.DoesNotExist):
        pass

    # 2. Call LearningAgent to compile roadmap tasks
    agent = LearningAgent()
    tasks_data, is_fallback = agent.generate_personalized_roadmap(
        user=request.user,
        student_profile=student_profile,
        resume_analysis=resume_analysis
    )

    # 3. Find or create the active plan
    plan = LearningPlan.objects.filter(user=request.user, status="active").order_by("-id").first()
    
    # Determine target role name
    target_role = "Software Developer"
    if student_profile and student_profile.target_role:
        target_role = student_profile.target_role

    if not plan:
        plan = LearningPlan.objects.create(
            user=request.user,
            title=f"{target_role} Placement Roadmap",
            target_role=target_role,
            status="active"
        )
    else:
        plan.title = f"{target_role} Placement Roadmap"
        plan.target_role = target_role
        plan.save()

    # 4. Perform delta update on tasks
    existing_tasks = {t.task_name: t for t in LearningTask.objects.filter(plan=plan)}
    new_task_names = [t.get("task_name", "Milestone Task") for t in tasks_data]
    
    for t in tasks_data:
        name = t.get("task_name", "Milestone Task")
        desc = t.get("description", "")
        dur = t.get("duration", "1 week")
        cat = t.get("category", "Technical Skills")
        res = t.get("resource_link", "")
        
        if name in existing_tasks:
            task_obj = existing_tasks[name]
            task_obj.description = desc
            task_obj.duration = dur
            task_obj.category = cat
            task_obj.resource_link = res
            task_obj.save()
        else:
            LearningTask.objects.create(
                plan=plan,
                task_name=name,
                description=desc,
                duration=dur,
                category=cat,
                resource_link=res,
                completed=False
            )
            
    for name, task_obj in list(existing_tasks.items()):
        if name not in new_task_names:
            task_obj.delete()

    serializer = LearningPlanSerializer(plan)
    res_data = serializer.data
    res_data["is_fallback"] = is_fallback
    return Response(res_data, status=status.HTTP_201_CREATED)


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def toggle_learning_task(request, pk):
    """
    POST /api/learning/tasks/<pk>/toggle/
    Toggles a task's completion status. Returns the updated overall plan.
    """
    try:
        task = LearningTask.objects.get(pk=pk, plan__user=request.user)
    except LearningTask.DoesNotExist:
        return Response({"detail": "Task not found."}, status=status.HTTP_404_NOT_FOUND)

    task.completed = not task.completed
    task.completed_at = timezone.now() if task.completed else None
    task.save()

    # Award +50 XP or deduct 50 XP based on status
    try:
        profile = request.user.student_profile
        if task.completed:
            profile.xp += 50
        else:
            profile.xp = max(0, profile.xp - 50)
        profile.save()
    except StudentProfile.DoesNotExist:
        pass

    # Return the updated overall plan so the progress updates immediately in frontend
    serializer = LearningPlanSerializer(task.plan)
    return Response(serializer.data, status=status.HTTP_200_OK)
