"""
Seed script — populates the database with realistic demo data.
Run: python seed.py
"""
import sys
import os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from datetime import date, datetime, timedelta, timezone
import random
from app.database import SessionLocal, create_tables
from app.models.employee import Employee, Department
from app.models.task import Task, Project, TeamMember
from app.models.attendance import Attendance
from app.utils.auth_utils import hash_password

DEPARTMENTS = ["Engineering", "Design", "Product", "Marketing", "DevOps", "QA", "Data Science"]

SKILLS_POOL = {
    "Engineering": ["Python", "FastAPI", "PostgreSQL", "React", "TypeScript", "Docker", "AWS", "Redis", "GraphQL"],
    "Design": ["Figma", "UI/UX", "Sketch", "Prototyping", "Branding", "CSS", "Illustration"],
    "Product": ["Roadmapping", "Agile", "Scrum", "JIRA", "User Research", "Analytics", "SQL"],
    "Marketing": ["SEO", "Content Writing", "Google Ads", "Analytics", "Social Media", "Email Marketing"],
    "DevOps": ["Docker", "Kubernetes", "AWS", "CI/CD", "Terraform", "Linux", "Monitoring"],
    "QA": ["Selenium", "Pytest", "Test Planning", "API Testing", "Automation", "Performance Testing"],
    "Data Science": ["Python", "Pandas", "Scikit-learn", "TensorFlow", "SQL", "Tableau", "Statistics"],
}

EMPLOYEES = [
    {"name": "Alice Chen", "email": "alice@company.com", "role": "admin", "dept": "Engineering", "title": "CTO"},
    {"name": "Bob Patel", "email": "bob@company.com", "role": "manager", "dept": "Engineering", "title": "Engineering Manager"},
    {"name": "Carol Kim", "email": "carol@company.com", "role": "manager", "dept": "Design", "title": "Design Lead"},
    {"name": "David Okafor", "email": "david@company.com", "role": "employee", "dept": "Engineering", "title": "Senior Backend Developer"},
    {"name": "Emma Walsh", "email": "emma@company.com", "role": "employee", "dept": "Engineering", "title": "Frontend Developer"},
    {"name": "Frank Liu", "email": "frank@company.com", "role": "employee", "dept": "DevOps", "title": "DevOps Engineer"},
    {"name": "Grace Müller", "email": "grace@company.com", "role": "employee", "dept": "Design", "title": "UI/UX Designer"},
    {"name": "Hina Tanaka", "email": "hina@company.com", "role": "employee", "dept": "QA", "title": "QA Engineer"},
    {"name": "Ivan Petrov", "email": "ivan@company.com", "role": "employee", "dept": "Data Science", "title": "Data Scientist"},
    {"name": "Julia Santos", "email": "julia@company.com", "role": "manager", "dept": "Product", "title": "Product Manager"},
    {"name": "Kevin Brown", "email": "kevin@company.com", "role": "employee", "dept": "Engineering", "title": "Full Stack Developer"},
    {"name": "Laura Nguyen", "email": "laura@company.com", "role": "employee", "dept": "Marketing", "title": "Marketing Specialist"},
]

TASK_TEMPLATES = [
    {"title": "Implement JWT authentication", "priority": "high", "dept": "Engineering"},
    {"title": "Design new onboarding flow", "priority": "medium", "dept": "Design"},
    {"title": "Set up CI/CD pipeline", "priority": "high", "dept": "DevOps"},
    {"title": "Write API documentation", "priority": "low", "dept": "Engineering"},
    {"title": "Conduct user interviews", "priority": "medium", "dept": "Product"},
    {"title": "Fix login page responsiveness", "priority": "high", "dept": "Engineering"},
    {"title": "Create Q3 marketing campaign", "priority": "medium", "dept": "Marketing"},
    {"title": "Performance test the dashboard", "priority": "high", "dept": "QA"},
    {"title": "Build recommendation engine", "priority": "critical", "dept": "Data Science"},
    {"title": "Redesign the navigation bar", "priority": "low", "dept": "Design"},
    {"title": "Migrate database to PostgreSQL 16", "priority": "high", "dept": "DevOps"},
    {"title": "Add dark mode support", "priority": "medium", "dept": "Engineering"},
    {"title": "Create product roadmap Q4", "priority": "high", "dept": "Product"},
    {"title": "Optimize slow SQL queries", "priority": "critical", "dept": "Engineering"},
    {"title": "Set up monitoring dashboards", "priority": "medium", "dept": "DevOps"},
]


def seed():
    print("Creating tables...")
    create_tables()
    db = SessionLocal()

    try:
        # Clear existing data
        db.query(Attendance).delete()
        db.query(TeamMember).delete()
        db.query(Task).delete()
        db.query(Project).delete()
        db.query(Employee).delete()
        db.query(Department).delete()
        db.commit()
        print("Cleared existing data.")

        # Create departments
        dept_objects = {}
        for dept_name in DEPARTMENTS:
            dept = Department(name=dept_name, description=f"{dept_name} department")
            db.add(dept)
            db.flush()
            dept_objects[dept_name] = dept

        # Create employees
        emp_objects = {}
        admin_id = None
        for emp_data in EMPLOYEES:
            dept = dept_objects.get(emp_data["dept"])
            skills = random.sample(SKILLS_POOL.get(emp_data["dept"], []), k=min(5, len(SKILLS_POOL.get(emp_data["dept"], []))))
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
            )
            db.add(emp)
            db.flush()
            emp_objects[emp_data["email"]] = emp
            if emp_data["role"] == "admin":
                admin_id = emp.id

        # Set manager relationships
        engineers = [e for e in emp_objects.values() if e.department == "Engineering" and e.role == "employee"]
        manager_bob = emp_objects.get("bob@company.com")
        if manager_bob:
            for eng in engineers:
                eng.manager_id = manager_bob.id

        db.flush()

        # Create projects
        project = Project(
            name="Platform Redesign v2.0",
            description="Complete redesign of the core platform with new tech stack",
            status="active",
            start_date=datetime.now(timezone.utc) - timedelta(days=30),
            end_date=datetime.now(timezone.utc) + timedelta(days=60),
            required_skills="Python,React,PostgreSQL,Docker",
            created_by=admin_id or list(emp_objects.values())[0].id,
        )
        db.add(project)
        db.flush()

        # Create tasks
        statuses = ["todo", "in_progress", "in_progress", "review", "completed", "completed"]
        all_employees = list(emp_objects.values())
        admin_emp = emp_objects.get("alice@company.com") or all_employees[0]

        for template in TASK_TEMPLATES:
            assignee = random.choice(all_employees)
            status = random.choice(statuses)
            deadline_offset = random.randint(-5, 30)  # some overdue, some future

            task = Task(
                title=template["title"],
                description=f"Detailed description for: {template['title']}. This requires careful planning and execution.",
                assigned_to=assignee.id,
                created_by=admin_emp.id,
                project_id=project.id,
                priority=template["priority"],
                status=status,
                progress_percentage=100 if status == "completed" else random.randint(0, 80),
                deadline=datetime.now(timezone.utc) + timedelta(days=deadline_offset),
                estimated_hours=random.uniform(4, 40),
                actual_hours=random.uniform(2, 35) if status in ("in_progress", "completed") else 0,
                started_at=datetime.now(timezone.utc) - timedelta(days=5) if status != "todo" else None,
                completed_at=datetime.now(timezone.utc) - timedelta(days=random.randint(1, 10)) if status == "completed" else None,
                tags=",".join(random.sample(["backend", "frontend", "api", "database", "ui", "testing"], k=2)),
            )
            db.add(task)

        # Generate attendance records (last 30 days)
        today = date.today()
        for emp in all_employees:
            for days_ago in range(30, 0, -1):
                record_date = today - timedelta(days=days_ago)
                # Skip weekends
                if record_date.weekday() >= 5:
                    continue
                # 85% attendance rate
                if random.random() > 0.85:
                    continue

                check_in_hour = random.randint(8, 10)
                check_in = datetime(record_date.year, record_date.month, record_date.day,
                                    check_in_hour, random.randint(0, 59), tzinfo=timezone.utc)
                work_hours = random.uniform(6.5, 9.5)
                check_out = check_in + timedelta(hours=work_hours)

                attendance = Attendance(
                    employee_id=emp.id,
                    date=record_date,
                    check_in_time=check_in,
                    check_out_time=check_out,
                    total_work_hours=round(work_hours, 2),
                    status="present" if work_hours >= 4 else "half_day",
                )
                db.add(attendance)

        db.commit()
        print(f"✅ Seeded {len(EMPLOYEES)} employees, {len(TASK_TEMPLATES)} tasks, 30 days of attendance records.")
        print("\n📋 Login credentials:")
        print("  Admin:   alice@company.com / password123")
        print("  Manager: bob@company.com   / password123")
        print("  Employee: david@company.com / password123")

    except Exception as e:
        db.rollback()
        print(f"❌ Seed failed: {e}")
        raise
    finally:
        db.close()


if __name__ == "__main__":
    seed()
