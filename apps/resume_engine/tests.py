from django.contrib.auth.models import User
from django.core.files.uploadedfile import SimpleUploadedFile
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase
from .models import Resume, ResumeAnalysis, SkillGap
from apps.accounts.models import StudentProfile

class ResumeEngineTests(APITestCase):
    def setUp(self):
        # Create a test student user
        self.username = "teststudent"
        self.password = "Secr3tP@ssword"
        self.user = User.objects.create_user(
            username=self.username,
            password=self.password,
            email="test@student.com"
        )
        
        # Create matching student profile
        self.profile = StudentProfile.objects.create(
            user=self.user,
            register_number="9536-23-243-090",
            full_name="Test Student",
            target_role="Software Engineer"
        )
        
        # API Endpoints
        self.upload_url = reverse("resume-upload")
        self.analyze_url = reverse("resume-analyze")
        self.jd_match_url = reverse("resume-jd-match")
        self.analytics_url = reverse("resume-analytics")
        self.delete_url = reverse("resume-delete-version")


        # Login to retrieve simple JWT access token
        login_url = reverse("auth-login")
        response = self.client.post(login_url, {
            "register_number": "9536-23-243-090",
            "password": self.password
        }, format="json")
        
        self.token = response.data["access"]
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {self.token}")

    def test_upload_resume_success(self):
        """Test successful upload of plain text resume file."""
        resume_file = SimpleUploadedFile(
            "resume.txt", 
            b"React, JavaScript, HTML, CSS developer with Django and Python experience.", 
            content_type="text/plain"
        )
        response = self.client.post(self.upload_url, {"file": resume_file}, format="multipart")
        
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Resume.objects.filter(user=self.user).count(), 1)
        self.assertIn("file", response.data)

        # Test upload replacement behavior (new file deactivates old and adds to history)
        new_file = SimpleUploadedFile("resume2.txt", b"Overwritten content", content_type="text/plain")
        self.client.post(self.upload_url, {"file": new_file}, format="multipart")
        self.assertEqual(Resume.objects.filter(user=self.user).count(), 2)


    def test_upload_unsupported_extension(self):
        """Test upload fails when file format is unsupported (e.g. .exe)."""
        invalid_file = SimpleUploadedFile("malicious.exe", b"Executable binary data", content_type="application/octet-stream")
        response = self.client.post(self.upload_url, {"file": invalid_file}, format="multipart")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(Resume.objects.filter(user=self.user).count(), 0)

    def test_analyze_without_upload(self):
        """Test that analysis fails if no resume has been uploaded yet."""
        response = self.client.post(self.analyze_url, {}, format="json")
        self.assertEqual(response.status_code, status.HTTP_422_UNPROCESSABLE_ENTITY)

    def test_analyze_resume_success(self):
        """Test parsing and analyzing an uploaded resume."""
        # 1. Upload
        resume_file = SimpleUploadedFile(
            "resume.txt", 
            b"React, JavaScript, HTML, CSS developer with Django and Python experience.", 
            content_type="text/plain"
        )
        self.client.post(self.upload_url, {"file": resume_file}, format="multipart")

        # 2. Analyze
        response = self.client.post(self.analyze_url, {"target_role": "Software Engineer"}, format="json")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        
        self.assertIn("ats_score", response.data)
        self.assertIn("resume_score", response.data)
        self.assertIn("strengths", response.data)
        self.assertIn("weaknesses", response.data)
        self.assertIn("recommendations", response.data)
        self.assertIn("skill_gap", response.data)

        # Check database
        analysis = ResumeAnalysis.objects.get(resume__user=self.user)
        self.assertGreater(analysis.ats_score, 0)
        self.assertTrue(SkillGap.objects.filter(analysis=analysis).exists())

    def test_jd_match_success(self):
        """Test comparing resume with a job description."""
        # 1. Upload & Analyze
        resume_file = SimpleUploadedFile(
            "resume.txt", 
            b"React, JavaScript, HTML, CSS developer with Django and Python experience.", 
            content_type="text/plain"
        )
        self.client.post(self.upload_url, {"file": resume_file}, format="multipart")
        self.client.post(self.analyze_url, {"target_role": "Software Engineer"}, format="json")

        # 2. Match JD
        jd = "Looking for a React developer with Python, Django, and TypeScript expertise."
        response = self.client.post(self.jd_match_url, {"job_description": jd}, format="json")
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn("jd_match_score", response.data)
        self.assertIn("matching_keywords", response.data)
        self.assertIn("missing_keywords", response.data)

        # Confirm database contains matching score
        analysis = ResumeAnalysis.objects.get(resume__user=self.user)
        self.assertEqual(analysis.jd_match_score, response.data["jd_match_score"])

    def test_get_analytics_history(self):
        """Test analytics retrieval, checking both latest details and score history."""
        # 1. Upload & Analyze
        resume_file = SimpleUploadedFile(
            "resume.txt", 
            b"React, JavaScript, HTML, CSS developer with Django and Python experience.", 
            content_type="text/plain"
        )
        self.client.post(self.upload_url, {"file": resume_file}, format="multipart")
        self.client.post(self.analyze_url, {"target_role": "Software Engineer"}, format="json")

        # 2. Query Analytics
        response = self.client.get(self.analytics_url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn("latest_analysis", response.data)
        self.assertIn("history", response.data)
        self.assertEqual(len(response.data["history"]), 1)
        self.assertEqual(response.data["history"][0]["ats_score"], response.data["latest_analysis"]["ats_score"])

    def test_semantic_skill_matching(self):
        """Test intelligent semantic skill recognition, alias normalization, and hierarchy graph."""
        from apps.resume_engine.services.semantic_matcher import normalize_skill, is_descendant_skill, match_skills_pipeline
        
        # Test alias normalization
        norm_ml = normalize_skill("ML")
        self.assertEqual(norm_ml, "Machine Learning")
        
        norm_dl = normalize_skill("DL")
        self.assertEqual(norm_dl, "Deep Learning")

        # Test graph relationship lookup
        self.assertTrue(is_descendant_skill("Deep Learning", "Machine Learning"))
        self.assertTrue(is_descendant_skill("Deep Learning", "Artificial Intelligence"))
        self.assertFalse(is_descendant_skill("Machine Learning", "Deep Learning"))

        # Test match pipeline
        required = ["Artificial Intelligence", "Deep Learning", "Docker"]
        student = ["ML", "DL", "docker containers"]
        
        results = match_skills_pipeline(required, student)
        self.assertGreater(results["compatibility_score"], 70)
        self.assertTrue(len(results["matched_skills"]) > 0 or len(results["semantic_matches"]) > 0)

    def test_delete_version_success(self):
        """Test deleting a specific resume version."""
        # 1. Upload two versions
        resume_file1 = SimpleUploadedFile("resume1.txt", b"React and Python developer.", content_type="text/plain")
        self.client.post(self.upload_url, {"file": resume_file1}, format="multipart")
        
        resume_file2 = SimpleUploadedFile("resume2.txt", b"Django and JS developer.", content_type="text/plain")
        upload_resp = self.client.post(self.upload_url, {"file": resume_file2}, format="multipart")
        
        # Get resume objects
        resumes = list(Resume.objects.filter(user=self.user).order_by("-uploaded_at"))
        self.assertEqual(len(resumes), 2)
        r2 = resumes[0] # most recent (active)
        r1 = resumes[1] # oldest (inactive)
        
        self.assertTrue(r2.is_active)
        self.assertFalse(r1.is_active)
        
        # Delete active resume
        response = self.client.post(self.delete_url, {"resume_id": r2.id}, format="json")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        
        # Check that r2 is deleted, and r1 is now active
        self.assertEqual(Resume.objects.filter(user=self.user).count(), 1)
        r1.refresh_from_db()
        self.assertTrue(r1.is_active)

    def test_bulk_delete_version_success(self):
        """Test bulk deleting multiple resume versions."""
        # 1. Upload three versions
        resume_file1 = SimpleUploadedFile("resume1.txt", b"V1", content_type="text/plain")
        self.client.post(self.upload_url, {"file": resume_file1}, format="multipart")
        
        resume_file2 = SimpleUploadedFile("resume2.txt", b"V2", content_type="text/plain")
        self.client.post(self.upload_url, {"file": resume_file2}, format="multipart")
        
        resume_file3 = SimpleUploadedFile("resume3.txt", b"V3", content_type="text/plain")
        self.client.post(self.upload_url, {"file": resume_file3}, format="multipart")
        
        resumes = list(Resume.objects.filter(user=self.user).order_by("-uploaded_at"))
        self.assertEqual(len(resumes), 3)
        
        # Delete active version (V3) and another version (V2) in bulk
        ids_to_delete = [resumes[0].id, resumes[1].id]
        response = self.client.post(self.delete_url, {"resume_ids": ids_to_delete}, format="json")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        
        # V3 and V2 should be deleted, leaving only V1, and V1 should become active
        remaining = list(Resume.objects.filter(user=self.user))
        self.assertEqual(len(remaining), 1)
        self.assertEqual(remaining[0].id, resumes[2].id)
        self.assertTrue(remaining[0].is_active)



