import io
import re

from django.contrib import admin, messages
from django.contrib.auth.models import User
from django.shortcuts import render, redirect
from django.urls import path
from django.utils import timezone

from .models import StudentProfile, Notification


# ── Register-number parsing ────────────────────────────────────────────────

DEPT_CODE_MAP = {
    '243': 'AD', '105': 'EEE', '244': 'CSBS',
    '104': 'CSE', '103': 'CIVIL', '205': 'IT',
    '106': 'ECE', '114': 'MECH', '321': 'AI&ML',
}

YEAR_ROMAN = {1: 'I', 2: 'II', 3: 'III', 4: 'IV'}
YEAR_ROMAN_INV = {'I': 1, 'II': 2, 'III': 3, 'IV': 4, '1': 1, '2': 2, '3': 3, '4': 4}


def _parse_regno(regno: str):
    """
    Extract (join_year: int|None, dept: str|None) from a register number.

    Primary format (college standard): chars 4-5 = 2-digit join year,
    chars 6-8 = 3-digit dept code (e.g. '211423104001' → 2023, 'CSE').
    Fallback: scan the whole string for the first 3-digit dept code and
    the nearest 2-digit year token.
    """
    s = regno.strip()
    dept = None
    join_year = None

    # Primary: fixed-position extraction
    if len(s) >= 9:
        yr_token = s[4:6]
        dept_token = s[6:9]
        if yr_token.isdigit():
            y = int(yr_token)
            if 19 <= y <= 35:
                join_year = 2000 + y
        if dept_token in DEPT_CODE_MAP:
            dept = DEPT_CODE_MAP[dept_token]

    # Fallback: scan anywhere in the string
    if dept is None:
        for code, name in DEPT_CODE_MAP.items():
            if code in s:
                dept = name
                break

    if join_year is None:
        for m in re.finditer(r'\d{2}', s):
            y = int(m.group())
            if 19 <= y <= 35:
                join_year = 2000 + y
                break

    return join_year, dept


def _academic_year(join_year: int | None, excel_year_raw=None):
    """
    Return (roman_label: str|None, is_graduated: bool).
    Uses join_year if available; falls back to excel_year_raw string ('I'-'IV').
    """
    current = timezone.now().year

    if join_year:
        diff = current - join_year + 1          # 1 = first year
        if diff > 4:
            return 'IV', True                   # graduated → lock
        label = YEAR_ROMAN.get(max(1, min(diff, 4)))
        return label, False

    # Fallback: trust the Excel column
    if excel_year_raw:
        token = str(excel_year_raw).strip().upper()
        ordinal = YEAR_ROMAN_INV.get(token)
        if ordinal:
            return YEAR_ROMAN[ordinal], False

    return None, False


# ── Django Admin view ──────────────────────────────────────────────────────

UPLOAD_TEMPLATE = """
<!DOCTYPE html>
<html>
<head>
  {% load i18n %}
  <title>Bulk Student Upload</title>
  <link rel="stylesheet" href="/static/admin/css/base.css">
  <style>
    .upload-box{max-width:600px;margin:30px auto;padding:20px;background:#fff;border:1px solid #ddd;border-radius:4px}
    .upload-box h2{color:#417690;margin-bottom:16px}
    .upload-box p{color:#666;font-size:13px}
    .upload-box input[type=file]{margin:12px 0}
    .upload-box .submit-row{margin-top:16px}
    .result-table{width:100%;border-collapse:collapse;font-size:13px;margin-top:20px}
    .result-table th,.result-table td{border:1px solid #ccc;padding:6px 10px;text-align:left}
    .result-table th{background:#417690;color:#fff}
    .ok{color:green}.err{color:red}
    .info-box{background:#f8f8f8;border:1px solid #e0e0e0;border-radius:4px;padding:12px;margin-bottom:16px;font-size:12px}
    .info-box code{background:#e8f0f8;padding:2px 4px;border-radius:2px}
  </style>
</head>
<body>
<div id="content-main">
<div class="upload-box">
  <h2>Bulk Student Upload</h2>

  <div class="info-box">
    <strong>Expected formats:</strong><br>
    - Excel (.xlsx/.xls): Columns <code>name</code>, <code>regno</code>, <code>pass</code>, <code>year</code> (optional)<br>
    - CSV (.csv): Column P (16th column) must be Register Number, default password is 123.<br><br>
    <strong>Auto-extracted:</strong> department &amp; academic year.
  </div>

  {% if results %}
    <p><strong>{{ created }} created &nbsp;|&nbsp; {{ skipped }} skipped / errors</strong></p>
    <table class="result-table">
      <tr><th>#</th><th>Name</th><th>RegNo</th><th>Dept</th><th>Year</th><th>Status</th></tr>
      {% for r in results %}
      <tr>
        <td>{{ forloop.counter }}</td>
        <td>{{ r.name }}</td>
        <td>{{ r.regno }}</td>
        <td>{{ r.dept }}</td>
        <td>{{ r.year }}</td>
        <td class="{% if r.ok %}ok{% else %}err{% endif %}">{{ r.status }}</td>
      </tr>
      {% endfor %}
    </table>
  {% endif %}

  <form method="post" enctype="multipart/form-data">
    {% csrf_token %}
    <label><strong>Select Excel or CSV file (.xlsx / .xls / .csv):</strong></label><br>
    <input type="file" name="excel_file" accept=".xlsx,.xls,.csv" required><br>
    <div class="submit-row">
      <input type="submit" value="Upload &amp; Create Accounts" class="default">
      &nbsp;<a href="../">Cancel</a>
    </div>
  </form>
</div>
</div>
</body>
</html>
"""

import csv

def _process_csv(file_obj):
    """Parse CSV rows → list of result dicts."""
    file_obj.seek(0)
    content = file_obj.read().decode('utf-8', errors='ignore')
    reader = csv.reader(io.StringIO(content))
    rows = list(reader)
    if not rows:
        return []

    results = []
    for row in rows:
        if not row or len(row) <= 15:
            continue
        
        regno = row[15].strip()
        if not regno or not regno.isdigit():
            # Skip header or invalid rows
            continue
            
        name = row[1].strip() if len(row) > 1 else ''
        password = "123"
        personal_email = row[14].strip() if len(row) > 14 else ''
        mobile_number = row[12].strip() if len(row) > 12 else ''
        gender = row[9].strip() if len(row) > 9 else ''
        batch = row[19].strip() if len(row) > 19 else ''
        
        streak = 0
        try:
            streak = int(row[20].strip()) if len(row) > 20 and row[20].strip().isdigit() else 0
        except ValueError:
            pass
            
        xp = 0
        try:
            xp = int(row[6].strip()) if len(row) > 6 and row[6].strip().isdigit() else 0
        except ValueError:
            pass
            
        section = row[23].strip() if len(row) > 23 else ''
        
        join_year, dept = _parse_regno(regno)
        year_label, is_graduated = _academic_year(join_year, None)
        graduation_year = (join_year + 4) if join_year else None
        
        if StudentProfile.objects.filter(register_number=regno).exists():
            results.append({'name': name, 'regno': regno, 'dept': dept or '?', 'year': year_label or '?',
                            'ok': False, 'status': 'Skipped — already exists'})
            continue
            
        # Ensure unique username
        username = regno
        if User.objects.filter(username=username).exists():
            results.append({'name': name, 'regno': regno, 'dept': dept or '?', 'year': year_label or '?',
                            'ok': False, 'status': 'Skipped — username conflict'})
            continue
            
        try:
            user = User.objects.create_user(
                username=username,
                password=password,
                first_name=name,
                is_active=not is_graduated,
            )
            StudentProfile.objects.create(
                user=user,
                register_number=regno,
                full_name=name,
                department=dept or '',
                graduation_year=graduation_year,
                personal_email=personal_email,
                mobile_number=mobile_number,
                gender=gender,
                batch=batch,
                section=section,
                xp=xp,
                streak=streak,
            )
            status_msg = 'Created'
            if is_graduated:
                status_msg = 'Created (locked — graduated)'
            results.append({'name': name, 'regno': regno,
                            'dept': dept or 'Unknown', 'year': year_label or '?',
                            'ok': True, 'status': status_msg})
        except Exception as exc:
            results.append({'name': name, 'regno': regno, 'dept': dept or '?', 'year': year_label or '?',
                            'ok': False, 'status': f'Error — {exc}'})
                            
    return results

def _process_excel(file_obj):
    """Parse Excel rows → list of result dicts."""
    try:
        import openpyxl
    except ImportError:
        raise ImportError("openpyxl is required: pip install openpyxl")

    wb = openpyxl.load_workbook(file_obj, read_only=True, data_only=True)
    ws = wb.active
    rows = list(ws.iter_rows(values_only=True))
    if not rows:
        return []

    # Normalise header
    header = [str(h).strip().lower() if h else '' for h in rows[0]]
    col = {name: idx for idx, name in enumerate(header)}

    required = {'name', 'regno', 'pass'}
    missing = required - set(col)
    if missing:
        raise ValueError(f"Missing columns in Excel: {', '.join(missing)}")

    results = []
    current_year = timezone.now().year

    for row in rows[1:]:
        def cell(key, default=''):
            idx = col.get(key)
            return str(row[idx]).strip() if idx is not None and row[idx] is not None else default

        name = cell('name')
        regno = cell('regno')
        password = cell('pass')
        excel_year = cell('year') or None

        if not (name and regno and password):
            results.append({'name': name, 'regno': regno, 'dept': '', 'year': '',
                            'ok': False, 'status': 'Skipped — missing required field'})
            continue

        join_year, dept = _parse_regno(regno)
        year_label, is_graduated = _academic_year(join_year, excel_year)
        graduation_year = (join_year + 4) if join_year else None

        if StudentProfile.objects.filter(register_number=regno).exists():
            results.append({'name': name, 'regno': regno, 'dept': dept or '?', 'year': year_label or '?',
                            'ok': False, 'status': 'Skipped — already exists'})
            continue

        # Ensure unique username (use regno as username)
        username = regno
        if User.objects.filter(username=username).exists():
            results.append({'name': name, 'regno': regno, 'dept': dept or '?', 'year': year_label or '?',
                            'ok': False, 'status': 'Skipped — username conflict'})
            continue

        try:
            user = User.objects.create_user(
                username=username,
                password=password,
                first_name=name,
                is_active=not is_graduated,   # lock graduated students
            )
            StudentProfile.objects.create(
                user=user,
                register_number=regno,
                full_name=name,
                department=dept or '',
                graduation_year=graduation_year,
            )
            status_msg = 'Created'
            if is_graduated:
                status_msg = 'Created (locked — graduated)'
            results.append({'name': name, 'regno': regno,
                            'dept': dept or 'Unknown', 'year': year_label or '?',
                            'ok': True, 'status': status_msg})
        except Exception as exc:
            results.append({'name': name, 'regno': regno, 'dept': dept or '?', 'year': year_label or '?',
                            'ok': False, 'status': f'Error — {exc}'})

    return results


@admin.register(StudentProfile)
class StudentProfileAdmin(admin.ModelAdmin):
    list_display = ["register_number", "user", "full_name", "department",
                    "academic_year_display", "graduation_year", "is_active_display", "created_at"]
    search_fields = ["register_number", "user__username", "user__email", "full_name"]
    list_filter = ["department", "graduation_year"]
    actions = ["generate_recovery_code"]

    def generate_recovery_code(self, request, queryset):
        import string
        import random
        from django.contrib.auth.hashers import make_password
        
        for profile in queryset:
            raw_code = '-'.join(''.join(random.choices(string.ascii_uppercase + string.digits, k=4)) for _ in range(3))
            profile.recovery_code_hash = make_password(raw_code)
            profile.save(update_fields=['recovery_code_hash'])
            self.message_user(request, f"Recovery code for {profile.user.username}: {raw_code}", level=messages.SUCCESS)
    generate_recovery_code.short_description = "Generate Recovery Code for selected students"

    def academic_year_display(self, obj):
        """Compute I/II/III/IV from graduation_year at runtime."""
        if not obj.graduation_year:
            return '—'
        join_year = obj.graduation_year - 4
        label, _ = _academic_year(join_year)
        return label or '—'
    academic_year_display.short_description = 'Year'

    def is_active_display(self, obj):
        return obj.user.is_active
    is_active_display.boolean = True
    is_active_display.short_description = 'Active'

    def get_urls(self):
        urls = super().get_urls()
        custom = [
            path('bulk-upload/', self.admin_site.admin_view(self._bulk_upload_view),
                 name='accounts_studentprofile_bulk_upload'),
        ]
        return custom + urls

    def changelist_view(self, request, extra_context=None):
        extra_context = extra_context or {}
        extra_context['bulk_upload_url'] = 'bulk-upload/'
        return super().changelist_view(request, extra_context=extra_context)

    def _bulk_upload_view(self, request):
        from django.template import Template, Context, RequestContext
        from django.middleware.csrf import get_token

        context_data = {
            'results': None,
            'created': 0,
            'skipped': 0,
            'has_permission': True,
            'site_header': self.admin_site.site_header,
        }

        if request.method == 'POST':
            excel_file = request.FILES.get('excel_file')
            if not excel_file:
                messages.error(request, 'No file uploaded.')
            else:
                try:
                    file_bytes = io.BytesIO(excel_file.read())
                    if excel_file.name.lower().endswith('.csv'):
                        results = _process_csv(file_bytes)
                    else:
                        results = _process_excel(file_bytes)
                    context_data['results'] = results
                    context_data['created'] = sum(1 for r in results if r['ok'])
                    context_data['skipped'] = sum(1 for r in results if not r['ok'])
                    if context_data['created']:
                        messages.success(request, f"{context_data['created']} student account(s) created.")
                    if context_data['skipped']:
                        messages.warning(request, f"{context_data['skipped']} row(s) skipped or errored.")
                except (ImportError, ValueError) as exc:
                    messages.error(request, str(exc))
                except Exception as exc:
                    messages.error(request, f'Unexpected error: {exc}')

        tmpl = Template(UPLOAD_TEMPLATE)
        ctx = RequestContext(request, context_data)
        from django.http import HttpResponse
        return HttpResponse(tmpl.render(ctx))


@admin.register(Notification)
class NotificationAdmin(admin.ModelAdmin):
    list_display = ["title", "user", "is_read", "created_at"]
    search_fields = ["title", "user__username", "message"]
    list_filter = ["is_read", "created_at"]

