import os
import sys
import django
import csv
import re

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'main.settings')
django.setup()

from django.contrib.auth.models import User
from apps.accounts.models import StudentProfile
from django.db import transaction

def run():
    print('Deleting all StudentProfiles and their Users...')
    profiles = StudentProfile.objects.all()
    users_to_delete = [p.user.id for p in profiles]
    User.objects.filter(id__in=users_to_delete).delete()
    print('Deleted.')

    print('Uploading from student_upload_converted.csv...')
    with open('student_upload_converted.csv', 'r', encoding='utf-8-sig') as f:
        reader = csv.DictReader(f)
        count = 0
        for row in reader:
            raw_reg_num = row.get('register_number', '').strip()
            name = row.get('name', '').strip()
            batch = row.get('batch', '').strip()
            section = row.get('section', '').strip()
            raw_title = row.get('title', '').strip()
            email = row.get('personal_email', '').strip()
            mobile = row.get('mobile_number', '').strip()
            gender = row.get('gender', '').strip()
            
            if not raw_reg_num and not name:
                continue

            # 1) Fix register number - extract from email if it's a 11 or 12 digit number
            email_prefix = email.split('@')[0] if '@' in email else email
            if re.match(r'^\d{11,12}$', email_prefix):
                reg_num = email_prefix
            else:
                reg_num = raw_reg_num

            # 2) Fix batch - infer from register number if missing (e.g., 953623... -> 23-27)
            if not batch and re.match(r'^\d{12}$', reg_num):
                year_part = reg_num[4:6]
                if year_part.isdigit():
                    yr = int(year_part)
                    batch = f"{yr}-{yr+4}"

            # 3) Fix title - extract Mr./Ms. from the raw title or use gender
            title = ""
            if "Mr." in raw_title:
                title = "Mr."
            elif "Ms." in raw_title:
                title = "Ms."
            else:
                if gender.lower() == "male":
                    title = "Mr."
                elif gender.lower() == "female":
                    title = "Ms."
                else:
                    title = "-"
            
            if not section:
                section = "-"

            # Create user
            username = name.lower().replace(' ', '')
            if not username:
                username = 'user' + reg_num
                
            # append reg_num to username to ensure uniqueness
            username = f'{username}_{reg_num}'

            try:
                with transaction.atomic():
                    user, created = User.objects.get_or_create(username=username, defaults={'email': email})
                    if created:
                        user.set_password('password123')
                        user.save()

                    StudentProfile.objects.update_or_create(
                        user=user,
                        defaults={
                            'register_number': reg_num,
                            'full_name': name,
                            'batch': batch,
                            'section': section,
                            'title': title,
                            'personal_email': email,
                            'mobile_number': mobile,
                            'gender': gender,
                        }
                    )
                    count += 1
            except Exception as e:
                print(f"Error processing {name} (reg: {reg_num}): {e}")
            
    print(f'Uploaded {count} students successfully.')

if __name__ == '__main__':
    run()
