from django.db import models
from django.contrib.auth.models import User


class StudentProfile(models.Model):
    """Extended profile for a student user."""

    user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        related_name="student_profile",
    )
    # Unique college register number used for login
    register_number = models.CharField(max_length=50, unique=True)

    # Academic details
    full_name = models.CharField(max_length=255, blank=True)
    college = models.CharField(max_length=255, blank=True)
    department = models.CharField(max_length=255, blank=True)
    cgpa = models.FloatField(null=True, blank=True)
    graduation_year = models.IntegerField(null=True, blank=True)
    career_goal = models.CharField(max_length=255, blank=True)

    # Career coaching fields
    target_role = models.CharField(max_length=200, blank=True)
    current_skills = models.JSONField(default=list)
    education_level = models.CharField(max_length=100, blank=True)
    years_of_experience = models.PositiveSmallIntegerField(default=0)

    # Additional profile fields (from bulk upload)
    batch = models.CharField(max_length=20, blank=True)        # e.g. "23-27"
    section = models.CharField(max_length=10, blank=True)      # e.g. "A", "B"
    title = models.CharField(max_length=20, blank=True)        # e.g. "Mr.", "Ms."
    personal_email = models.EmailField(blank=True)
    mobile_number = models.CharField(max_length=20, blank=True)
    gender = models.CharField(max_length=20, blank=True)

    # Force password change on first login
    must_change_password = models.BooleanField(default=False)

    # XP & Streak tracking
    xp = models.IntegerField(default=0)
    streak = models.IntegerField(default=0)
    last_challenge_date = models.DateField(null=True, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.register_number} — {self.user.username}"

    class Meta:
        verbose_name = "Student Profile"
        verbose_name_plural = "Student Profiles"


class Notification(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='user_notifications')
    title = models.CharField(max_length=255)
    message = models.TextField()
    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.title} — {self.user.username}"

    class Meta:
        ordering = ['-created_at']


class StaffProfile(models.Model):
    """Profile for faculty and administrative staff (HOD, Junior Assistant)."""
    ROLE_CHOICES = [
        ('HOD', 'Head of Department'),
        ('JA', 'Junior Assistant'),
    ]

    user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        related_name="staff_profile",
    )
    role_type = models.CharField(max_length=10, choices=ROLE_CHOICES)
    department = models.CharField(max_length=50) # e.g. "CSE", "IT"
    must_change_password = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.user.username} — {self.get_role_type_display()} ({self.department})"

    class Meta:
        verbose_name = "Staff Profile"
        verbose_name_plural = "Staff Profiles"


