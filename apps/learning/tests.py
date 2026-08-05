from django.contrib.auth.models import User
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase
from apps.accounts.models import StudentProfile
from .models import LearningPlan, LearningTask

class LearningRoadmapTests(APITestCase):
    def setUp(self):
        self.username = "teststudent_roadmap"
        self.password = "Secr3tP@ssword"
        self.user = User.objects.create_user(
            username=self.username,
            password=self.password,
            email="test_roadmap@student.com"
        )
        self.profile = StudentProfile.objects.create(
            user=self.user,
            register_number="9536-23-243-999",
            full_name="Roadmap Test Student",
            target_role="Software Engineer",
            xp=200
        )
        self.advisor_url = reverse("get_advisor_data")
        
        login_url = reverse("auth-login")
        response = self.client.post(login_url, {
            "register_number": "9536-23-243-999",
            "password": self.password
        }, format="json")
        self.token = response.data["access"]
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {self.token}")

    def test_get_advisor_default(self):
        """Test getting company-based advisor data."""
        response = self.client.get(self.advisor_url, {"target_company": "Zoho"})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn("readiness_scores", response.data)
        self.assertIn("milestones", response.data)
        self.assertEqual(len(response.data["milestones"]), 5)

    def test_get_advisor_custom_skill(self):
        """Test getting custom skill-based roadmap (e.g. Rust)."""
        response = self.client.get(self.advisor_url, {"learn_skill": "Rust"})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn("milestones", response.data)
        
        # Confirm that a custom plan was created
        plan = LearningPlan.objects.filter(user=self.user, status="active").first()
        self.assertIsNotNone(plan)
        self.assertEqual(plan.target_role, "Learn Rust")
        self.assertIn("Rust Custom Study Roadmap", plan.title)
        
        # Check that tasks were populated
        tasks = LearningTask.objects.filter(plan=plan)
        self.assertEqual(tasks.count(), 5)
