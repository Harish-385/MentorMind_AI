from django.contrib.auth import authenticate
from django.contrib.auth.models import User
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework_simplejwt.tokens import RefreshToken

from .models import StudentProfile, Notification
from .serializers import (
    RegisterSerializer, LoginSerializer, UserSerializer,
    StudentProfileSerializer, NotificationSerializer
)


def _token_pair(user):
    """Generate JWT access + refresh tokens for a user."""
    refresh = RefreshToken.for_user(user)
    return {
        "refresh": str(refresh),
        "access": str(refresh.access_token),
    }


@api_view(["POST"])
@permission_classes([AllowAny])
def register(request):
    """
    POST /api/auth/register/
    Body: { username, email, register_number, password, confirm_password }
    Returns: { user, access, refresh }
    """
    serializer = RegisterSerializer(data=request.data)
    if not serializer.is_valid():
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    user = serializer.save()
    tokens = _token_pair(user)

    return Response(
        {"user": UserSerializer(user).data, **tokens},
        status=status.HTTP_201_CREATED,
    )


@api_view(["POST"])
@permission_classes([AllowAny])
def login(request):
    """
    POST /api/auth/login/
    Body: { register_number, password }
    Returns: { user, access, refresh }
    """
    serializer = LoginSerializer(data=request.data)
    if not serializer.is_valid():
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    register_number = serializer.validated_data["register_number"]
    password = serializer.validated_data["password"]

    # Look up user by register_number via StudentProfile
    try:
        profile = StudentProfile.objects.select_related("user").get(register_number=register_number)
    except StudentProfile.DoesNotExist:
        return Response(
            {"detail": "Invalid register number or password."},
            status=status.HTTP_401_UNAUTHORIZED,
        )

    user = authenticate(request, username=profile.user.username, password=password)
    if user is None:
        return Response(
            {"detail": "Invalid register number or password."},
            status=status.HTTP_401_UNAUTHORIZED,
        )

    tokens = _token_pair(user)
    must_change = getattr(profile, 'must_change_password', False)
    return Response(
        {"user": UserSerializer(user).data, **tokens, "must_change_password": must_change},
        status=status.HTTP_200_OK,
    )


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def change_password(request):
    """
    POST /api/auth/change-password/
    Body: { new_password, confirm_password }
    Clears must_change_password flag after success.
    """
    new_password = request.data.get("new_password", "").strip()
    confirm_password = request.data.get("confirm_password", "").strip()

    if not new_password:
        return Response({"detail": "new_password is required."}, status=status.HTTP_400_BAD_REQUEST)
    if new_password != confirm_password:
        return Response({"detail": "Passwords do not match."}, status=status.HTTP_400_BAD_REQUEST)
    if len(new_password) < 6:
        return Response({"detail": "Password must be at least 6 characters."}, status=status.HTTP_400_BAD_REQUEST)

    user = request.user
    user.set_password(new_password)
    user.save()

    try:
        profile = user.student_profile
        profile.must_change_password = False
        profile.save(update_fields=["must_change_password"])
    except StudentProfile.DoesNotExist:
        pass

    # Re-issue tokens so client stays logged in
    tokens = _token_pair(user)
    return Response({"detail": "Password changed successfully.", **tokens}, status=status.HTTP_200_OK)


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def logout(request):
    """
    POST /api/auth/logout/
    Body: { refresh }
    Blacklists the refresh token (soft logout).
    """
    refresh_token = request.data.get("refresh")
    if not refresh_token:
        return Response({"detail": "Refresh token required."}, status=status.HTTP_400_BAD_REQUEST)
    try:
        token = RefreshToken(refresh_token)
        token.blacklist()
    except Exception:
        pass  # Token already invalid — still a success from client perspective
    return Response({"detail": "Logged out successfully."}, status=status.HTTP_200_OK)


@api_view(["GET", "PUT", "PATCH"])
@permission_classes([IsAuthenticated])
def profile(request):
    """
    GET   /api/auth/profile/  — return current user + profile
    PUT / PATCH               — update student profile fields
    """
    if request.method == "GET":
        return Response(UserSerializer(request.user).data)

    serializer = StudentProfileSerializer(
        request.user.student_profile,
        data=request.data,
        partial=True,
    )
    if not serializer.is_valid():
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
    serializer.save()
    return Response(UserSerializer(request.user).data)


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def list_notifications(request):
    """
    GET /api/auth/notifications/
    Retrieve notifications for the authenticated user.
    """
    notifications = Notification.objects.filter(user=request.user)
    serializer = NotificationSerializer(notifications, many=True)
    return Response(serializer.data, status=status.HTTP_200_OK)


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def mark_all_notifications_read(request):
    """
    POST /api/auth/notifications/mark-read/
    Mark all notifications for the authenticated user as read.
    """
    Notification.objects.filter(user=request.user, is_read=False).update(is_read=True)
    return Response({"detail": "All notifications marked as read."}, status=status.HTTP_200_OK)


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def mark_notification_read(request, pk):
    """
    POST /api/auth/notifications/<pk>/mark-read/
    Mark a specific notification as read.
    """
    try:
        notification = Notification.objects.get(pk=pk, user=request.user)
    except Notification.DoesNotExist:
        return Response({"detail": "Notification not found."}, status=status.HTTP_404_NOT_FOUND)

    notification.is_read = True
    notification.save()
    return Response({"detail": "Notification marked as read."}, status=status.HTTP_200_OK)

