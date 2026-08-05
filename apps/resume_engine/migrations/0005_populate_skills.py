from django.db import migrations

def populate_skills(apps, schema_editor):
    SkillMaster = apps.get_model('resume_engine', 'SkillMaster')
    SkillAlias = apps.get_model('resume_engine', 'SkillAlias')

    # Define the hierarchical skill tree. Grouping by level: roots first, then children, then grandchildren.
    roots = [
        # (name, category, difficulty, display_name, weight, aliases)
        ("Artificial Intelligence", "AI/ML", "Hard", "Artificial Intelligence", 20, ["AI", "artificial intelligence", "Artificial-Intelligence"]),
        ("Web Development", "Web Development", "Medium", "Web Development", 15, []),
        ("Spring Boot", "Backend Development", "Hard", "Spring Boot", 15, []),
        ("SQL", "Database", "Easy", "SQL", 10, ["sql database", "relational database"]),
        ("NoSQL", "Database", "Medium", "NoSQL", 15, ["nosql database", "non-relational database"]),
        ("Cloud Computing", "Cloud Computing", "Medium", "Cloud Computing", 15, []),
        ("Python", "Programming", "Easy", "Python", 10, []),
        ("Rust", "Programming", "Hard", "Rust", 20, [])
    ]

    children = [
        # (name, category, difficulty, display_name, weight, parent_name, aliases)
        ("Machine Learning", "AI/ML", "Hard", "Machine Learning", 20, "Artificial Intelligence", ["ML", "machine learning", "Machine-Learning"]),
        ("Generative AI", "AI/ML", "Hard", "Generative AI", 20, "Artificial Intelligence", ["GenAI", "generative ai", "Generative-AI"]),
        ("HTML", "Web Development", "Easy", "HTML", 10, "Web Development", []),
        ("CSS", "Web Development", "Easy", "CSS", 10, "Web Development", []),
        ("JavaScript", "Web Development", "Medium", "JavaScript", 15, "Web Development", ["JS", "javascript"]),
        ("React", "Web Development", "Medium", "React", 15, "Web Development", ["reactjs", "ReactJS"]),
        ("Node.js", "Web Development", "Medium", "Node.js", 15, "Web Development", ["Node", "nodejs"]),
        ("Docker", "Cloud Computing", "Medium", "Docker", 15, "Cloud Computing", ["docker containers"]),
        ("Kubernetes", "Cloud Computing", "Hard", "Kubernetes", 20, "Cloud Computing", ["k8s", "k8"]),
        ("AWS", "Cloud Computing", "Medium", "AWS", 15, "Cloud Computing", ["Amazon Web Services"]),
        ("Azure", "Cloud Computing", "Medium", "Azure", 15, "Cloud Computing", [])
    ]

    grandchildren = [
        # (name, category, difficulty, display_name, weight, parent_name, aliases)
        ("Deep Learning", "AI/ML", "Hard", "Deep Learning", 20, "Machine Learning", ["DL", "deep learning", "Deep-Learning"]),
        ("Natural Language Processing", "AI/ML", "Medium", "Natural Language Processing", 15, "Machine Learning", ["NLP", "natural language processing"]),
        ("Computer Vision", "AI/ML", "Medium", "Computer Vision", 15, "Machine Learning", ["CV", "computer vision"]),
        ("TensorFlow", "AI/ML", "Medium", "TensorFlow", 15, "Machine Learning", []),
        ("PyTorch", "AI/ML", "Medium", "PyTorch", 15, "Machine Learning", [])
    ]

    grandgrandchildren = [
        # (name, category, difficulty, display_name, weight, parent_name, aliases)
        ("Large Language Models", "AI/ML", "Hard", "Large Language Models", 20, "Deep Learning", ["LLM", "LLMs", "large language models", "Large Language Model"])
    ]

    # Create root skills
    created_skills = {}
    for name, cat, diff, disp, weight, aliases in roots:
        sm = SkillMaster.objects.create(
            name=name,
            category=cat,
            difficulty=diff,
            display_name=disp,
            weight=weight
        )
        created_skills[name] = sm
        for alias in aliases:
            SkillAlias.objects.create(skill=sm, alias=alias)

    # Helper function to create dependent skills
    def create_subskills(subskill_list):
        for name, cat, diff, disp, weight, parent_name, aliases in subskill_list:
            parent_obj = created_skills.get(parent_name)
            sm = SkillMaster.objects.create(
                name=name,
                category=cat,
                difficulty=diff,
                display_name=disp,
                weight=weight,
                parent=parent_obj
            )
            created_skills[name] = sm
            for alias in aliases:
                SkillAlias.objects.create(skill=sm, alias=alias)

    create_subskills(children)
    create_subskills(grandchildren)
    create_subskills(grandgrandchildren)

def rollback_skills(apps, schema_editor):
    SkillMaster = apps.get_model('resume_engine', 'SkillMaster')
    SkillMaster.objects.all().delete()

class Migration(migrations.Migration):

    dependencies = [
        ('resume_engine', '0004_skillmaster_skillalias'),
    ]

    operations = [
        migrations.RunPython(populate_skills, rollback_skills),
    ]
