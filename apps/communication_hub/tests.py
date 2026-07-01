from django.contrib.auth.models import User
from django.core.files.uploadedfile import SimpleUploadedFile
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase
from .models import CommunicationAssessment, SpeakingSession, LanguageProgress
from apps.accounts.models import StudentProfile

class CommunicationHubTests(APITestCase):
    def setUp(self):
        # Create a test student user
        self.username = "testcommstudent"
        self.password = "Secr3tCommP@ssword"
        self.user = User.objects.create_user(
            username=self.username,
            password=self.password,
            email="testcomm@student.com"
        )
        
        # Create matching student profile
        self.profile = StudentProfile.objects.create(
            user=self.user,
            register_number="9536-23-243-099",
            full_name="Test Comm Student",
            target_role="Frontend Developer"
        )
        
        # API Endpoints
        self.speaking_url = reverse("analyze-speaking")
        self.analyze_url = reverse("analyze-communication")
        self.practice_url = reverse("language-practice")
        self.analytics_url = reverse("get-analytics")

        # Login to retrieve simple JWT access token
        login_url = reverse("auth-login")
        response = self.client.post(login_url, {
            "register_number": "9536-23-243-099",
            "password": self.password
        }, format="json")
        
        self.token = response.data["access"]
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {self.token}")

    def test_speaking_analysis_success(self):
        """Test uploading a mock WAV audio file for speaking assessment."""
        # Simple binary dummy wav data
        audio_file = SimpleUploadedFile(
            "speaking.wav", 
            b"RIFF....WAVEfmt ....data....", 
            content_type="audio/wav"
        )
        
        response = self.client.post(self.speaking_url, {"audio_file": audio_file}, format="multipart")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        
        self.assertIn("session_id", response.data)
        self.assertIn("transcript", response.data)
        self.assertIn("assessment", response.data)
        self.assertGreaterEqual(response.data["assessment"]["overall_score"], 0)
        self.assertLessEqual(response.data["assessment"]["overall_score"], 100)
        
        # Check database records
        self.assertEqual(SpeakingSession.objects.filter(user=self.user).count(), 1)
        self.assertEqual(CommunicationAssessment.objects.filter(user=self.user).count(), 1)

    def test_speaking_analysis_unsupported_format(self):
        """Test speaking analysis rejects unsupported formats (e.g. text/pdf)."""
        invalid_file = SimpleUploadedFile("doc.pdf", b"PDF bytes", content_type="application/pdf")
        response = self.client.post(self.speaking_url, {"audio_file": invalid_file}, format="multipart")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_analyze_communication_success(self):
        """Test general writing evaluation for professional emails or interview responses."""
        post_data = {
            "text": "Hi team, I would like to schedule a status meeting to align on current progress.",
            "context": "email"
        }
        response = self.client.post(self.analyze_url, post_data, format="json")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        
        self.assertIn("grammar_score", response.data)
        self.assertIn("overall_score", response.data)
        self.assertIn("strengths", response.data)
        self.assertIn("weaknesses", response.data)
        self.assertIn("recommendations", response.data)
        self.assertIn("feedback_narrative", response.data)
        
        # Verify db assessment record exists
        self.assertEqual(CommunicationAssessment.objects.filter(user=self.user).count(), 1)

    def test_language_practice_generate_tasks(self):
        """Test language exercises tasks generation endpoint."""
        post_data = {
            "action": "generate_tasks",
            "language": "German",
            "level": "Intermediate"
        }
        response = self.client.post(self.practice_url, post_data, format="json")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        
        self.assertIn("tasks", response.data)
        self.assertEqual(len(response.data["tasks"]), 3)
        self.assertIn(response.data["tasks"][0]["type"], ["roleplay", "translation", "grammar", "vocabulary"])

    def test_language_practice_chat_success(self):
        """Test chat conversation practice partner turns and progress tracking."""
        post_data = {
            "action": "chat",
            "language": "Tamil to English",
            "level": "Beginner",
            "message": "I want to practice my English communication skills today."
        }
        response = self.client.post(self.practice_url, post_data, format="json")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        
        self.assertIn("response", response.data)
        self.assertIn("corrections", response.data)
        self.assertIn("language_progress", response.data)
        
        # Verify LanguageProgress database update
        progress = LanguageProgress.objects.get(user=self.user, language="Tamil to English")
        self.assertEqual(progress.lessons_completed, 1)
        self.assertGreater(progress.score, 0)

    def test_get_analytics_success(self):
        """Test analytics retrieval, listing assessment history, sessions, and language progress."""
        # 1. Create a mock assessment
        CommunicationAssessment.objects.create(
            user=self.user,
            grammar_score=80,
            fluency_score=85,
            confidence_score=90,
            vocabulary_score=75,
            overall_score=83,
            strengths=["Vocabulary", "Sentence flow"],
            weaknesses=["Grammar punctuation"],
            recommendations=["Practice punctuation"],
            assessment_type="speaking"
        )
        
        # 2. Create a mock speaking session
        SimpleUploadedFile("dummy.wav", b"", content_type="audio/wav")
        SpeakingSession.objects.create(
            user=self.user,
            audio_file="speaking/dummy.wav",
            transcript="Hello I am practicing.",
            score=83,
            feedback="Good pronunciation."
        )

        # 3. Create language progress
        LanguageProgress.objects.create(
            user=self.user,
            language="German",
            level="Beginner",
            score=75.0,
            lessons_completed=2
        )

        # 4. Fetch analytics
        response = self.client.get(self.analytics_url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        
        self.assertIn("latest_assessment", response.data)
        self.assertIn("history", response.data)
        self.assertIn("speaking_sessions", response.data)
        self.assertIn("language_progress", response.data)
        
        self.assertEqual(len(response.data["history"]), 1)
        self.assertEqual(response.data["latest_assessment"]["overall_score"], 83.0)
        self.assertEqual(len(response.data["speaking_sessions"]), 1)
        self.assertEqual(len(response.data["language_progress"]), 1)
