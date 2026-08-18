from django.db import models
from django.contrib.auth.models import User

class Resume(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="resumes")
    file = models.FileField(upload_to="resumes/")
    extracted_text = models.TextField(blank=True, null=True)
    uploaded_at = models.DateTimeField(auto_now_add=True)
    is_active = models.BooleanField(default=False)

    class Meta:
        ordering = ["-uploaded_at"]

    def __str__(self):
        return f"Resume of {self.user.username} (Uploaded: {self.uploaded_at})"

class ResumeAnalysis(models.Model):
    resume = models.OneToOneField(Resume, on_delete=models.CASCADE, related_name="analysis")
    ats_score = models.IntegerField()
    resume_score = models.IntegerField()
    jd_match_score = models.IntegerField(default=0)
    detected_skills = models.JSONField(default=list)
    strengths = models.JSONField(default=list)
    weaknesses = models.JSONField(default=list)
    recommendations = models.JSONField(default=list)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"Analysis of Resume {self.resume.id} (Score: {self.resume_score})"

class SkillMaster(models.Model):
    name = models.CharField(max_length=100, unique=True)
    category = models.CharField(max_length=100)
    description = models.TextField(blank=True)
    difficulty = models.CharField(max_length=20, default='Medium') # Easy, Medium, Hard
    parent = models.ForeignKey('self', on_delete=models.SET_NULL, null=True, blank=True, related_name='subskills')
    display_name = models.CharField(max_length=100)
    weight = models.IntegerField(default=10)

    def __str__(self):
        return self.name

class SkillAlias(models.Model):
    skill = models.ForeignKey(SkillMaster, on_delete=models.CASCADE, related_name='aliases')
    alias = models.CharField(max_length=100, unique=True)

    def __str__(self):
        return f"{self.alias} -> {self.skill.name}"

class SkillGap(models.Model):
    analysis = models.OneToOneField(ResumeAnalysis, on_delete=models.CASCADE, related_name="skill_gap")
    missing_skills = models.JSONField(default=list)
    recommended_skills = models.JSONField(default=list)

    def __str__(self):
        return f"Skill Gaps for Analysis {self.analysis.id}"

from django.db.models.signals import post_delete, pre_save
from django.dispatch import receiver
import os

@receiver(post_delete, sender=Resume)
def auto_delete_file_on_delete(sender, instance, **kwargs):
    """
    Deletes file from filesystem when corresponding Resume object is deleted.
    """
    if instance.file:
        try:
            if os.path.isfile(instance.file.path):
                os.remove(instance.file.path)
        except Exception:
            pass

@receiver(pre_save, sender=Resume)
def auto_delete_file_on_change(sender, instance, **kwargs):
    """
    Deletes old file from filesystem when corresponding Resume object is updated with a new file.
    """
    if not instance.pk:
        return False

    try:
        old_file = Resume.objects.get(pk=instance.pk).file
    except Resume.DoesNotExist:
        return False

    new_file = instance.file
    if not old_file == new_file:
        try:
            if old_file and os.path.isfile(old_file.path):
                os.remove(old_file.path)
        except Exception:
            pass
