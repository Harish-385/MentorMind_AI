from django.contrib.auth.models import User
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase
from apps.accounts.models import StudentProfile
from .models import RoutingRequest

class LoadBalancerTests(APITestCase):
    def setUp(self):
        # Create a test student user
        self.username = "testbalancerstudent"
        self.password = "Secr3tBalP@ssword"
        self.user = User.objects.create_user(
            username=self.username,
            password=self.password,
            email="testbal@student.com"
        )
        
        # Create matching student profile
        self.profile = StudentProfile.objects.create(
            user=self.user,
            register_number="9536-23-243-097",
            full_name="Test Balancer Student",
            target_role="Software Engineer"
        )
        
        # API Endpoints
        self.route_url = reverse("route-query")
        self.history_url = reverse("routing-history")

        # Login to retrieve simple JWT access token
        login_url = reverse("auth-login")
        response = self.client.post(login_url, {
            "register_number": "9536-23-243-097",
            "password": self.password
        }, format="json")
        
        self.token = response.data["access"]
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {self.token}")

    def test_route_query_empty(self):
        """Test routing with missing query parameter returns 400."""
        response = self.client.post(self.route_url, {}, format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_route_query_resume(self):
        """Test routing a resume-related query."""
        response = self.client.post(self.route_url, {"query": "How do I optimize my resume for ATS?"}, format="json")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["intent"], "resume")
        self.assertEqual(response.data["routed_agent"], "ResumeAgent")
        self.assertIn("confidence_score", response.data)
        
        # Check audit log in DB
        self.assertEqual(RoutingRequest.objects.filter(user=self.user).count(), 1)
        log = RoutingRequest.objects.first()
        self.assertEqual(log.classified_intent, "resume")

    def test_route_query_communication(self):
        """Test routing a communication-related query."""
        response = self.client.post(self.route_url, {"query": "I want to practice my English speaking skills"}, format="json")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["intent"], "communication")
        self.assertEqual(response.data["routed_agent"], "CommunicationAgent")

    def test_route_query_interview(self):
        """Test routing an interview-related query."""
        response = self.client.post(self.route_url, {"query": "Can we do a mock interview preparation?"}, format="json")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["intent"], "interview")
        self.assertEqual(response.data["routed_agent"], "InterviewAgent")

    def test_route_query_career_default(self):
        """Test routing an general query defaults to career/SmartRoadmap."""
        response = self.client.post(self.route_url, {"query": "What are my upcoming goals?"}, format="json")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["intent"], "career")
        self.assertEqual(response.data["routed_agent"], "SmartRoadmap")

    def test_get_history_success(self):
        """Test retrieving routing logs history."""
        # Create some logs
        RoutingRequest.objects.create(
            user=self.user,
            query="Resume help",
            classified_intent="resume",
            routed_agent="ResumeAgent",
            confidence_score=0.9,
            response_time_ms=120
        )
        RoutingRequest.objects.create(
            user=self.user,
            query="Interview tips",
            classified_intent="interview",
            routed_agent="InterviewAgent",
            confidence_score=0.85,
            response_time_ms=80
        )
        
        response = self.client.get(self.history_url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 2)
        self.assertEqual(response.data[0]["query"], "Interview tips")
        self.assertEqual(response.data[1]["query"], "Resume help")
