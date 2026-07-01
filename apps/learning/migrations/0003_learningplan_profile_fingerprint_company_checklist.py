from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('learning', '0002_learningtask_extended_metadata'),
    ]

    operations = [
        migrations.AddField(
            model_name='learningplan',
            name='profile_fingerprint',
            field=models.CharField(blank=True, default='', max_length=64),
        ),
        migrations.AddField(
            model_name='learningplan',
            name='company_checklist',
            field=models.JSONField(default=list),
        ),
    ]
