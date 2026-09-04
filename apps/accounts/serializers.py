from django.contrib.auth.models import User
from rest_framework import serializers
from .models import StudentProfile, Notification


class StudentProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = StudentProfile
        fields = [
            "register_number",
            "full_name",
            "college",
            "department",
            "cgpa",
            "graduation_year",
            "career_goal",
            "target_role",
            "current_skills",
            "education_level",
            "years_of_experience",
            "xp",
            "streak",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["created_at", "updated_at"]


class StaffProfileSerializer(serializers.ModelSerializer):
    class Meta:
        from apps.accounts.models import StaffProfile
        model = StaffProfile
        fields = ["id", "role_type", "department"]


class UserSerializer(serializers.ModelSerializer):
    """User info + nested profile returned after login / register."""
    profile = StudentProfileSerializer(source="student_profile", read_only=True)
    staff_profile = StaffProfileSerializer(read_only=True)

    class Meta:
        model = User
        fields = ["id", "username", "email", "first_name", "last_name", "profile", "staff_profile"]


class RegisterSerializer(serializers.Serializer):
    """Validate + create a new student account."""
    username = serializers.CharField(max_length=150)
    email = serializers.EmailField()
    first_name = serializers.CharField(max_length=150, required=False, allow_blank=True)
    last_name = serializers.CharField(max_length=150, required=False, allow_blank=True)
    register_number = serializers.CharField(max_length=50)
    password = serializers.CharField(write_only=True)
    confirm_password = serializers.CharField(write_only=True)

    def validate_username(self, value):
        if User.objects.filter(username=value).exists():
            raise serializers.ValidationError("This username is already taken.")
        return value

    def validate_email(self, value):
        if User.objects.filter(email=value).exists():
            raise serializers.ValidationError("A user with this email already exists.")
        return value

    def validate_register_number(self, value):
        if StudentProfile.objects.filter(register_number=value).exists():
            raise serializers.ValidationError("This register number is already registered.")
        return value

    def validate(self, attrs):
        if attrs["password"] != attrs["confirm_password"]:
            raise serializers.ValidationError({"confirm_password": "Passwords do not match."})
        return attrs

    def create(self, validated_data):
        import string
        import random
        from django.contrib.auth.hashers import make_password

        validated_data.pop("confirm_password")
        register_number = validated_data.pop("register_number")

        raw_code = '-'.join(''.join(random.choices(string.ascii_uppercase + string.digits, k=4)) for _ in range(3))

        user = User.objects.create_user(
            username=validated_data["username"],
            email=validated_data["email"],
            password=validated_data["password"],
            first_name=validated_data.get("first_name", ""),
            last_name=validated_data.get("last_name", ""),
        )
        StudentProfile.objects.create(
            user=user,
            register_number=register_number,
            full_name=f'{validated_data.get("first_name", "")} {validated_data.get("last_name", "")}'.strip(),
            recovery_code_hash=make_password(raw_code)
        )
        user._raw_recovery_code = raw_code
        return user


class LoginSerializer(serializers.Serializer):
    """Login using register_number + password."""
    register_number = serializers.CharField(max_length=50)
    password = serializers.CharField(write_only=True)


class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = ["id", "title", "message", "is_read", "created_at"]

