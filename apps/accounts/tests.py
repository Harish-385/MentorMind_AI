from django.contrib.auth.models import User
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase
from apps.accounts.models import StudentProfile


class AccountsAuthTests(APITestCase):
    def setUp(self):
        # Create a test student user
        self.username = "teststudent"
        self.email = "test@student.com"
        self.register_number = "REG12345"
        self.password = "Secr3tP@ssword"

        self.user = User.objects.create_user(
            username=self.username,
            email=self.email,
            password=self.password
        )
        self.profile = StudentProfile.objects.create(
            user=self.user,
            register_number=self.register_number,
            full_name="Test Student",
            college="Test College",
            department="Computer Science"
        )

        self.register_url = reverse("auth-register")
        self.login_url = reverse("auth-login")
        self.logout_url = reverse("auth-logout")
        self.profile_url = reverse("auth-profile")

    def test_register_success(self):
        """Test successful registration creating User + StudentProfile."""
        data = {
            "username": "newstudent",
            "email": "new@student.com",
            "register_number": "REG99999",
            "password": "NewP@ssword123",
            "confirm_password": "NewP@ssword123"
        }
        response = self.client.post(self.register_url, data, format="json")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertIn("access", response.data)
        self.assertIn("refresh", response.data)
        self.assertEqual(response.data["user"]["username"], "newstudent")
        self.assertEqual(response.data["user"]["profile"]["register_number"], "REG99999")

        # Verify database
        self.assertTrue(User.objects.filter(username="newstudent").exists())
        self.assertTrue(StudentProfile.objects.filter(register_number="REG99999").exists())

    def test_register_simple_password(self):
        """Test registration succeeds with a simple password (e.g. '123') when restrictions are removed."""
        data = {
            "username": "simplestudent",
            "email": "simple@student.com",
            "register_number": "REG11111",
            "password": "123",
            "confirm_password": "123"
        }
        response = self.client.post(self.register_url, data, format="json")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertIn("access", response.data)
        self.assertTrue(User.objects.filter(username="simplestudent").exists())

    def test_register_duplicate_username(self):
        """Test registration fails with a duplicate username."""
        data = {
            "username": self.username,  # Duplicate
            "email": "another@student.com",
            "register_number": "REG88888",
            "password": "Password123",
            "confirm_password": "Password123"
        }
        response = self.client.post(self.register_url, data, format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("username", response.data)

    def test_register_duplicate_register_number(self):
        """Test registration fails with a duplicate register number."""
        data = {
            "username": "newstudent",
            "email": "another@student.com",
            "register_number": self.register_number,  # Duplicate
            "password": "Password123",
            "confirm_password": "Password123"
        }
        response = self.client.post(self.register_url, data, format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("register_number", response.data)

    def test_register_password_mismatch(self):
        """Test registration fails when passwords don't match."""
        data = {
            "username": "newstudent",
            "email": "new@student.com",
            "register_number": "REG88888",
            "password": "Password123",
            "confirm_password": "DifferentPassword"
        }
        response = self.client.post(self.register_url, data, format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("confirm_password", response.data)

    def test_login_success(self):
        """Test login via register_number + password returning JWT tokens."""
        data = {
            "register_number": self.register_number,
            "password": self.password
        }
        response = self.client.post(self.login_url, data, format="json")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn("access", response.data)
        self.assertIn("refresh", response.data)
        self.assertEqual(response.data["user"]["username"], self.username)

    def test_login_invalid_register_number(self):
        """Test login fails with non-existent register number."""
        data = {
            "register_number": "NON_EXISTENT",
            "password": self.password
        }
        response = self.client.post(self.login_url, data, format="json")
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertIn("detail", response.data)

    def test_login_invalid_password(self):
        """Test login fails with invalid password."""
        data = {
            "register_number": self.register_number,
            "password": "WrongPassword"
        }
        response = self.client.post(self.login_url, data, format="json")
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertIn("detail", response.data)

    def test_profile_retrieval(self):
        """Test authenticated user profile retrieval."""
        # Authenticate first
        login_data = {
            "register_number": self.register_number,
            "password": self.password
        }
        login_res = self.client.post(self.login_url, login_data, format="json")
        token = login_res.data["access"]

        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")
        response = self.client.get(self.profile_url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["username"], self.username)
        self.assertEqual(response.data["profile"]["register_number"], self.register_number)

    def test_profile_update(self):
        """Test authenticated user profile update."""
        login_data = {
            "register_number": self.register_number,
            "password": self.password
        }
        login_res = self.client.post(self.login_url, login_data, format="json")
        token = login_res.data["access"]

        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")
        update_data = {
            "full_name": "Updated Name",
            "cgpa": 9.5
        }
        response = self.client.patch(self.profile_url, update_data, format="json")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["profile"]["full_name"], "Updated Name")
        self.assertEqual(response.data["profile"]["cgpa"], 9.5)

    def test_logout(self):
        """Test logging out by blacklisting the refresh token."""
        login_data = {
            "register_number": self.register_number,
            "password": self.password
        }
        login_res = self.client.post(self.login_url, login_data, format="json")
        access_token = login_res.data["access"]
        refresh_token = login_res.data["refresh"]

        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {access_token}")
        logout_data = {"refresh": refresh_token}
        response = self.client.post(self.logout_url, logout_data, format="json")
        self.assertEqual(response.status_code, status.HTTP_200_OK)

        # Try to use refresh token again to ensure blacklist worked
        refresh_url = reverse("auth-token-refresh")
        refresh_res = self.client.post(refresh_url, {"refresh": refresh_token}, format="json")
        self.assertEqual(refresh_res.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_notifications_flow(self):
        """Test listing and marking notifications as read."""
        from apps.accounts.models import Notification
        
        # Create some notifications
        Notification.objects.create(
            user=self.user,
            title="Test Alert",
            message="This is a test notification."
        )
        Notification.objects.create(
            user=self.user,
            title="Another Alert",
            message="This is another test notification."
        )

        # Login
        login_data = {
            "register_number": self.register_number,
            "password": self.password
        }
        login_res = self.client.post(self.login_url, login_data, format="json")
        token = login_res.data["access"]
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")

        # List notifications
        notifications_url = reverse("user-notifications")
        res = self.client.get(notifications_url)
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(len(res.data), 2)
        self.assertEqual(res.data[0]["title"], "Another Alert")
        self.assertFalse(res.data[0]["is_read"])

        # Mark single as read
        notif_id = res.data[1]["id"]
        mark_read_url = reverse("user-notifications-mark-read", kwargs={"pk": notif_id})
        res_mark = self.client.post(mark_read_url)
        self.assertEqual(res_mark.status_code, status.HTTP_200_OK)
        self.assertTrue(Notification.objects.get(id=notif_id).is_read)

        # Mark all as read
        mark_all_url = reverse("user-notifications-mark-all-read")
        res_mark_all = self.client.post(mark_all_url)
        self.assertEqual(res_mark_all.status_code, status.HTTP_200_OK)
        self.assertEqual(Notification.objects.filter(user=self.user, is_read=False).count(), 0)

