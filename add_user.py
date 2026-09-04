import os
import sys
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'main.settings')
django.setup()

from django.contrib.auth.models import User
from apps.accounts.models import StudentProfile

reg_num = '5555'
name = 'Saravanan'
username_pref = 'saravanan'
password = '123456'

# Check if profile already exists for register_number 5555
try:
    profile = StudentProfile.objects.select_related("user").get(register_number=reg_num)
    user = profile.user
    user.username = username_pref
    user.set_password(password)
    user.save()
    profile.full_name = name
    profile.save()
    print(f"Updated existing profile for register_number={reg_num}, username={user.username}")
except StudentProfile.DoesNotExist:
    # Check if user with username 'saravanan' exists
    user, created = User.objects.get_or_create(username=username_pref, defaults={'email': f'{username_pref}@example.com'})
    user.set_password(password)
    user.save()
    
    profile, p_created = StudentProfile.objects.get_or_create(
        register_number=reg_num,
        defaults={
            'user': user,
            'full_name': name,
            'department': 'GENERAL',
        }
    )
    if not p_created:
        profile.user = user
        profile.full_name = name
        profile.save()
        
    print(f"Created/Updated profile for register_number={reg_num}, username={user.username}")

# Test login authentication
from django.contrib.auth import authenticate
test_auth = authenticate(username=username_pref, password=password)
print(f"Auth test ({username_pref} / {password}): {'SUCCESS' if test_auth else 'FAILED'}")
