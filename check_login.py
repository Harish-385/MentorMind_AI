import os
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'main.settings')
import django
django.setup()

from apps.accounts.models import StudentProfile
from django.contrib.auth import authenticate

total = StudentProfile.objects.count()
print(f'Total profiles: {total}')

p = StudentProfile.objects.get(register_number='953623243090')
print(f'Harish profile: {p.full_name}, reg: {p.register_number}')

result = authenticate(username=p.user.username, password='123456')
print(f'Login test 953623243090/123456: {"PASS" if result else "FAIL"}')
