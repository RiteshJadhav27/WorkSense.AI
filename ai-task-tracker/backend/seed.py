"""
Seed script — populates the database with complete demo data including
feedback, leave requests, skill experience, and notifications.
Run: python seed.py
"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from datetime import date, datetime, timedelta, timezone
import random
from app.database import SessionLocal, create_tables
from app.models.employee import Employee, Department
from app.models.task import Task, Project, TeamMember
from app.models.attendance import Attendance
from app.models.feedback import Feedback, SkillExperience
from app.models.leave import LeaveRequest
from app.models.notification import Notification
from app.utils.auth_utils import hash_password

DEPARTMENTS = ["Engineering","Design","Product","Marketing","DevOps","QA","Data Science"]

SKILLS_POOL = {
    "Engineering":  ["Python","FastAPI","PostgreSQL","React","TypeScript","Docker","AWS","Redis","GraphQL"],
    "Design":       ["Figma","UI/UX","Sketch","Prototyping","Branding","CSS","Illustration"],
    "Product":      ["Roadmapping","Agile","Scrum","JIRA","User Research","Analytics","SQL"],
    "Marketing":    ["SEO","Content Writing","Google Ads","Analytics","Social Media","Email Marketing"],
    "DevOps":       ["Docker","Kubernetes","AWS","CI/CD","Terraform","Linux","Monitoring"],
    "QA":           ["Selenium","Pytest","Test Planning","API Testing","Automation","Performance Testing"],
    "Data Science": ["Python","Pandas","Scikit-learn","TensorFlow","SQL","Tableau","Statistics"],
}

EMPLOYEES = [
    {"name":"Alice Chen",    "email":"alice@company.com",  "role":"admin",    "dept":"Engineering",  "title":"CTO"},
    {"name":"Bob Patel",     "email":"bob@company.com",    "role":"manager",  "dept":"Engineering",  "title":"Engineering Manager"},
    {"name":"Carol Kim",     "email":"carol@company.com",  "role":"manager",  "dept":"Design",       "title":"Design Lead"},
    {"name":"David Okafor",  "email":"david@company.com",  "role":"employee", "dept":"Engineering",  "title":"Senior Backend Developer"},
    {"name":"Emma Walsh",    "email":"emma@company.com",   "role":"employee", "dept":"Engineering",  "title":"Frontend Developer"},
    {"name":"Frank Liu",     "email":"frank@company.com",  "role":"employee", "dept":"DevOps",       "title":"DevOps Engineer"},
    {"name":"Grace Müller",  "email":"grace@company.com",  "role":"employee", "dept":"Design",       "title":"UI/UX Designer"},
    {"name":"Hina Tanaka",   "email":"hina@company.com",   "role":"employee", "dept":"QA",           "title":"QA Engineer"},
    {"name":"Ivan Petrov",   "email":"ivan@company.com",   "role":"employee", "dept":"Data Science", "title":"Data Scientist"},
    {"name":"Julia Santos",  "email":"julia@company.com",  "role":"manager",  "dept":"Product",      "title":"Product Manager"},
    {"name":"Kevin Brown",   "email":"kevin@company.com",  "role":"employee", "dept":"Engineering",  "title":"Full Stack Developer"},
    {"name":"Laura Nguyen",  "email":"laura@company.com",  "role":"employee", "dept":"Marketing",    "title":"Marketing Specialist"},
]

TASK_TEMPLATES = [
    {"title":"Implement JWT authentication",       "priority":"high",     "dept":"Engineering"},
    {"title":"Design new onboarding flow",         "priority":"medium",   "dept":"Design"},
    {"title":"Set up CI/CD pipeline",              "priority":"high",     "dept":"DevOps"},
    {"title":"Write API documentation",            "priority":"low",      "dept":"Engineering"},
    {"title":"Conduct user interviews",            "priority":"medium",   "dept":"Product"},
    {"title":"Fix login page responsiveness",      "priority":"high",     "dept":"Engineering"},
    {"title":"Create Q3 marketing campaign",       "priority":"medium",   "dept":"Marketing"},
    {"title":"Performance test the dashboard",     "priority":"high",     "dept":"QA"},
    {"title":"Build recommendation engine",        "priority":"critical", "dept":"Data Science"},
    {"title":"Redesign the navigation bar",        "priority":"low",      "dept":"Design"},
    {"title":"Migrate database to PostgreSQL 16",  "priority":"high",     "dept":"DevOps"},
    {"title":"Add dark mode support",              "priority":"medium",   "dept":"Engineering"},
    {"title":"Create product roadmap Q4",          "priority":"high",     "dept":"Product"},
    {"title":"Optimize slow SQL queries",          "priority":"critical", "dept":"Engineering"},
    {"title":"Set up monitoring dashboards",       "priority":"medium",   "dept":"DevOps"},
]

FEEDBACK_TEMPLATES = [
    {"comment":"Consistently delivers high-quality work and meets all deadlines.", "rating":4.5, "category":"performance"},
    {"comment":"Excellent communication skills and always keeps the team informed.", "rating":4.0, "category":"attitude"},
    {"comment":"Strong technical skills but should work on documentation practices.", "rating":3.5, "category":"skills"},
    {"comment":"Great team player, always willing to help others.", "rating":5.0, "category":"attitude"},
    {"comment":"Needs to improve time management. Tasks are often submitted last minute.", "rating":3.0, "category":"performance"},
    {"comment":"Exceptional problem-solving abilities, handles complex challenges well.", "rating":4.8, "category":"skills"},
    {"comment":"Good performance overall this quarter, keep it up.", "rating":4.0, "category":"general"},
    {"comment":"Proactive in suggesting improvements to workflows.", "rating":4.3, "category":"performance"},
]


def seed():
    print("Creating tables...")
    create_tables()
    db = SessionLocal()

    try:
        # Clear existing data in safe order
        for model in [Notification, LeaveRequest, Feedback, SkillExperience,
                      Attendance, TeamMember, Task, Project, Employee, Department]:
            db.query(model).delete()
        db.commit()
        print("Cleared existing data.")

        # ── Departments ────────────────────────────────────────────────────────
        dept_objects = {}
        for dept_name in DEPARTMENTS:
            dept = Department(name=dept_name, description=f"{dept_name} department")
            db.add(dept)
            db.flush()
            dept_objects[dept_name] = dept

        # ── Employees ──────────────────────────────────────────────────────────
        emp_objects = {}
        admin_emp = None
        for emp_data in EMPLOYEES:
            dept = dept_objects.get(emp_data["dept"])
            pool = SKILLS_POOL.get(emp_data["dept"], [])
            skills = random.sample(pool, k=min(5, len(pool)))
            emp = Employee(
                name=emp_data["name"],
                email=emp_data["email"],
                hashed_password=hash_password("password123"),
                role=emp_data["role"],
                department=emp_data["dept"],
                department_id=dept.id if dept else None,
                job_title=emp_data["title"],
                skills=skills,
                joining_date=date.today() - timedelta(days=random.randint(30, 730)),
                performance_score=round(random.uniform(55, 95), 1),
                productivity_score=round(random.uniform(50, 95), 1),
                task_completion_rate=round(random.uniform(60, 98), 1),
                is_active=True,
                bio=f"Experienced {emp_data['title']} with a passion for technology and collaboration.",
                phone=f"+1-555-{random.randint(1000,9999)}",
            )
            db.add(emp)
            db.flush()
            emp_objects[emp_data["email"]] = emp
            if emp_data["role"] == "admin":
                admin_emp = emp

        # Manager relationships
        manager_bob = emp_objects.get("bob@company.com")
        if manager_bob:
            for emp in emp_objects.values():
                if emp.department == "Engineering" and emp.role == "employee":
                    emp.manager_id = manager_bob.id

        db.flush()

        # ── Skill Experience ────────────────────────────────────────────────────
        strength_map = {1:"Beginner",2:"Intermediate",3:"Advanced",4:"Expert"}
        for emp in emp_objects.values():
            for skill_name in (emp.skills or []):
                level = random.randint(1, 4)
                years = round(random.uniform(0.5, 7), 1)
                se = SkillExperience(
                    employee_id=emp.id,
                    skill_name=skill_name,
                    years_experience=years,
                    strength_level=level,
                    strength_label=strength_map[level],
                )
                db.add(se)

        # ── Project ────────────────────────────────────────────────────────────
        project = Project(
            name="Platform Redesign v2.0",
            description="Complete redesign of the core platform with new tech stack",
            status="active",
            start_date=datetime.now(timezone.utc) - timedelta(days=30),
            end_date=datetime.now(timezone.utc) + timedelta(days=60),
            required_skills="Python,React,PostgreSQL,Docker",
            created_by=admin_emp.id,
        )
        db.add(project)
        db.flush()

        # ── Tasks ──────────────────────────────────────────────────────────────
        statuses = ["todo","in_progress","in_progress","review","completed","completed"]
        all_employees = list(emp_objects.values())

        for template in TASK_TEMPLATES:
            assignee = random.choice(all_employees)
            status   = random.choice(statuses)
            deadline_offset = random.randint(-5, 30)
            task = Task(
                title=template["title"],
                description=f"Detailed description for: {template['title']}.",
                assigned_to=assignee.id,
                created_by=admin_emp.id,
                project_id=project.id,
                priority=template["priority"],
                status=status,
                progress_percentage=100 if status == "completed" else random.randint(0, 80),
                deadline=datetime.now(timezone.utc) + timedelta(days=deadline_offset),
                estimated_hours=random.uniform(4, 40),
                actual_hours=random.uniform(2, 35) if status in ("in_progress","completed") else 0,
                started_at=datetime.now(timezone.utc) - timedelta(days=5) if status != "todo" else None,
                completed_at=datetime.now(timezone.utc) - timedelta(days=random.randint(1,10)) if status == "completed" else None,
                tags=",".join(random.sample(["backend","frontend","api","database","ui","testing"], k=2)),
            )
            db.add(task)

        # ── Attendance (last 30 days) ───────────────────────────────────────────
        today = date.today()
        for emp in all_employees:
            for days_ago in range(30, 0, -1):
                record_date = today - timedelta(days=days_ago)
                if record_date.weekday() >= 5:
                    continue
                if random.random() > 0.85:
                    continue
                check_in_hour = random.randint(8, 10)
                check_in = datetime(record_date.year, record_date.month, record_date.day,
                                    check_in_hour, random.randint(0,59), tzinfo=timezone.utc)
                work_hours = random.uniform(6.5, 9.5)
                check_out = check_in + timedelta(hours=work_hours)
                db.add(Attendance(
                    employee_id=emp.id,
                    date=record_date,
                    check_in_time=check_in,
                    check_out_time=check_out,
                    total_work_hours=round(work_hours, 2),
                    status="present" if work_hours >= 4 else "half_day",
                ))

        # ── Feedback ────────────────────────────────────────────────────────────
        managers = [e for e in all_employees if e.role in ("manager","admin")]
        regular_employees = [e for e in all_employees if e.role == "employee"]

        for emp in regular_employees:
            reviewer = random.choice(managers)
            tmpl = random.choice(FEEDBACK_TEMPLATES)
            db.add(Feedback(
                employee_id=emp.id,
                given_by=reviewer.id,
                rating=tmpl["rating"],
                comment=tmpl["comment"],
                category=tmpl["category"],
                period="Q3 2025",
                is_visible_to_employee=True,
            ))
            # Give a second feedback to some employees
            if random.random() > 0.5:
                tmpl2 = random.choice(FEEDBACK_TEMPLATES)
                db.add(Feedback(
                    employee_id=emp.id,
                    given_by=reviewer.id,
                    rating=tmpl2["rating"],
                    comment=tmpl2["comment"],
                    category=tmpl2["category"],
                    period="Q2 2025",
                    is_visible_to_employee=True,
                ))

        # ── Leave Requests ─────────────────────────────────────────────────────
        leave_types = ["sick","casual","annual"]
        leave_statuses = [("approved",True),("approved",True),("pending",False),("rejected",False)]

        for emp in random.sample(regular_employees, k=min(6, len(regular_employees))):
            reviewer = emp_objects.get("bob@company.com") or managers[0]
            start = date.today() + timedelta(days=random.randint(1,20))
            end   = start + timedelta(days=random.randint(1,3))
            status_pair = random.choice(leave_statuses)
            status_val  = status_pair[0]
            leave = LeaveRequest(
                employee_id=emp.id,
                leave_type=random.choice(leave_types),
                start_date=start,
                end_date=end,
                is_half_day=False,
                reason="Personal reasons requiring time away from work.",
                status=status_val,
                reviewed_by=reviewer.id if status_val != "pending" else None,
                reviewed_at=datetime.now(timezone.utc) if status_val != "pending" else None,
                review_comment="Approved — enjoy your time off." if status_val == "approved" else None,
            )
            db.add(leave)

        # ── Notifications ──────────────────────────────────────────────────────
        sample_notifs = [
            {"title":"Welcome to WorkSense.AI!",
             "message":"Your account has been set up. Explore the dashboard to get started.",
             "notification_type":"system"},
            {"title":"New Task Assigned",
             "message":"You have been assigned: 'Build recommendation engine'. Priority: critical.",
             "notification_type":"task_assigned"},
            {"title":"New Feedback Received",
             "message":"Your manager gave you a 4.5/5 performance review. Check your profile to read it.",
             "notification_type":"feedback"},
            {"title":"⏰ Task Due Tomorrow",
             "message":"'Optimize slow SQL queries' is due tomorrow. Current status: in_progress.",
             "notification_type":"deadline_reminder"},
            {"title":"Leave Request Approved",
             "message":"Your casual leave request has been approved. Enjoy your time off.",
             "notification_type":"leave_update"},
        ]
        for emp in random.sample(all_employees, k=min(8, len(all_employees))):
            notif = random.choice(sample_notifs)
            db.add(Notification(
                recipient_id=emp.id,
                title=notif["title"],
                message=notif["message"],
                notification_type=notif["notification_type"],
                is_read=random.random() > 0.5,
            ))

        db.commit()
        print(f"✅ Seeded {len(EMPLOYEES)} employees, {len(TASK_TEMPLATES)} tasks, feedback, leaves, notifications.")
        print("\n📋 Login credentials:")
        print("  Admin:    alice@company.com  / password123")
        print("  Manager:  bob@company.com    / password123")
        print("  Employee: david@company.com  / password123")

    except Exception as e:
        db.rollback()
        print(f"❌ Seed failed: {e}")
        raise
    finally:
        db.close()


if __name__ == "__main__":
    seed()
