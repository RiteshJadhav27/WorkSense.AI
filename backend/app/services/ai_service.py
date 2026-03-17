"""
AI Analytics Service — uses Pandas + Scikit-learn to analyze employee data.

Features:
  - Productivity score calculation
  - Smart task assignment (best employee suggestion)
  - Skill gap analysis
  - Optimal team builder
  - Performance insights
"""
import pandas as pd
import numpy as np
from sklearn.preprocessing import MinMaxScaler
from sklearn.metrics.pairwise import cosine_similarity
from typing import List, Dict, Optional, Any
from datetime import date, datetime, timedelta
from sqlalchemy.orm import Session
from app.models.employee import Employee
from app.models.task import Task
from app.models.attendance import Attendance


# ── Productivity Score ────────────────────────────────────────────────────────

def calculate_productivity_score(employee_id: str, db: Session) -> Dict[str, float]:
    """
    Compute a composite productivity score (0–100) from:
      - Task completion rate (40%)
      - On-time delivery rate (30%)
      - Attendance consistency (20%)
      - Workload (10%)
    """
    # ── Task metrics ──────────────────────────────────────────────────────────
    tasks = db.query(Task).filter(Task.assigned_to == employee_id).all()

    total_tasks = len(tasks)
    completed = [t for t in tasks if t.status == "completed"]
    completion_rate = len(completed) / total_tasks if total_tasks else 0

    # On-time delivery: completed before or on deadline
    tasks_with_deadline = [t for t in completed if t.deadline]
    on_time = sum(
        1 for t in tasks_with_deadline
        if t.completed_at and t.completed_at <= t.deadline
    )
    on_time_rate = on_time / len(tasks_with_deadline) if tasks_with_deadline else 0.5

    # ── Attendance metrics ────────────────────────────────────────────────────
    thirty_days_ago = date.today() - timedelta(days=30)
    attendance = db.query(Attendance).filter(
        Attendance.employee_id == employee_id,
        Attendance.date >= thirty_days_ago,
    ).all()

    working_days = 22  # approximate working days in 30 days
    attendance_rate = min(len(attendance) / working_days, 1.0)
    avg_hours = np.mean([a.total_work_hours for a in attendance]) if attendance else 0
    hours_score = min(avg_hours / 8.0, 1.0)  # normalized to 8h standard day

    # ── Workload score ────────────────────────────────────────────────────────
    active_tasks = sum(1 for t in tasks if t.status in ("in_progress", "todo"))
    workload_score = min(active_tasks / 5, 1.0)  # assume 5 concurrent tasks is max

    # ── Composite score ───────────────────────────────────────────────────────
    productivity = (
        completion_rate * 0.40 +
        on_time_rate * 0.30 +
        (attendance_rate * 0.5 + hours_score * 0.5) * 0.20 +
        (1 - workload_score) * 0.10  # fewer tasks overdue = better
    ) * 100

    return {
        "productivity_score": round(productivity, 2),
        "task_completion_rate": round(completion_rate * 100, 2),
        "on_time_rate": round(on_time_rate * 100, 2),
        "attendance_rate": round(attendance_rate * 100, 2),
        "avg_daily_hours": round(avg_hours, 2),
        "active_tasks": active_tasks,
        "total_tasks": total_tasks,
        "completed_tasks": len(completed),
    }


def update_all_scores(db: Session):
    """Batch-update productivity and performance scores for all active employees."""
    employees = db.query(Employee).filter(Employee.is_active == True).all()
    for emp in employees:
        scores = calculate_productivity_score(emp.id, db)
        emp.productivity_score = scores["productivity_score"]
        emp.task_completion_rate = scores["task_completion_rate"]
        # Performance score is a weighted blend over time
        emp.performance_score = round(
            emp.performance_score * 0.3 + scores["productivity_score"] * 0.7, 2
        )
    db.commit()


# ── Smart Task Assignment ─────────────────────────────────────────────────────

def suggest_best_employee(
    task_skills_required: List[str],
    priority: str,
    db: Session,
    department: Optional[str] = None,
) -> List[Dict[str, Any]]:
    """
    Suggest the top 3 best employees for a task based on:
      - Skill match (cosine similarity on skill vectors)
      - Current workload
      - Productivity score
      - Availability (attendance)
    """
    query = db.query(Employee).filter(Employee.is_active == True)
    if department:
        query = query.filter(Employee.department == department)
    employees = query.all()

    if not employees:
        return []

    # Build skill universe
    all_skills = set()
    for emp in employees:
        if emp.skills:
            all_skills.update([s.lower() for s in emp.skills])
    all_skills.update([s.lower() for s in (task_skills_required or [])])
    skill_list = sorted(all_skills)

    if not skill_list:
        return []

    # Encode each employee's skills as a binary vector
    def skill_vector(skills):
        return [1 if s in [x.lower() for x in (skills or [])] else 0 for s in skill_list]

    task_vec = np.array(skill_vector(task_skills_required)).reshape(1, -1)

    results = []
    for emp in employees:
        emp_vec = np.array(skill_vector(emp.skills or [])).reshape(1, -1)

        # Cosine similarity (skill match)
        if task_vec.sum() == 0:
            skill_match = 0.5
        else:
            skill_match = float(cosine_similarity(task_vec, emp_vec)[0][0])

        # Active task load (lower = more available)
        active_tasks = db.query(Task).filter(
            Task.assigned_to == emp.id,
            Task.status.in_(["todo", "in_progress"])
        ).count()
        workload_penalty = min(active_tasks / 10, 1.0)

        # Score = skill_match * productivity * availability
        score = (
            skill_match * 0.50 +
            (emp.productivity_score / 100) * 0.30 +
            (1 - workload_penalty) * 0.20
        ) * 100

        results.append({
            "employee_id": emp.id,
            "name": emp.name,
            "department": emp.department,
            "job_title": emp.job_title,
            "skills": emp.skills or [],
            "productivity_score": emp.productivity_score,
            "active_tasks": active_tasks,
            "skill_match_pct": round(skill_match * 100, 1),
            "recommendation_score": round(score, 2),
        })

    # Sort by recommendation score descending
    results.sort(key=lambda x: x["recommendation_score"], reverse=True)
    return results[:5]


# ── Skill Gap Analysis ────────────────────────────────────────────────────────

def skill_gap_analysis(employee_id: str, db: Session) -> Dict[str, Any]:
    """
    Identify which skills an employee lacks compared to:
      - Their department peers
      - The skills required by their assigned tasks
    """
    employee = db.query(Employee).filter(Employee.id == employee_id).first()
    if not employee:
        return {}

    emp_skills = set(s.lower() for s in (employee.skills or []))

    # Skills peers in same department have
    peers = db.query(Employee).filter(
        Employee.department == employee.department,
        Employee.id != employee_id,
        Employee.is_active == True,
    ).all()

    peer_skill_counts: Dict[str, int] = {}
    for peer in peers:
        for skill in (peer.skills or []):
            s = skill.lower()
            peer_skill_counts[s] = peer_skill_counts.get(s, 0) + 1

    # Skills required by tasks the employee has been assigned
    tasks = db.query(Task).filter(Task.assigned_to == employee_id).all()
    task_required_skills = set()
    for task in tasks:
        if task.tags:
            task_required_skills.update([t.strip().lower() for t in task.tags.split(",")])

    # Common peer skills the employee doesn't have
    peer_gaps = [
        {"skill": skill, "peers_with_skill": count}
        for skill, count in sorted(peer_skill_counts.items(), key=lambda x: -x[1])
        if skill not in emp_skills
    ][:10]

    # Task skills gaps
    task_gaps = list(task_required_skills - emp_skills)

    return {
        "employee_id": employee_id,
        "employee_name": employee.name,
        "current_skills": list(emp_skills),
        "peer_skill_gaps": peer_gaps,
        "task_skill_gaps": task_gaps,
        "total_peer_skills": len(peer_skill_counts),
        "skill_coverage_pct": round(
            len(emp_skills & set(peer_skill_counts.keys())) / len(peer_skill_counts) * 100, 1
        ) if peer_skill_counts else 100,
    }


# ── Team Builder ──────────────────────────────────────────────────────────────

def build_optimal_team(
    project_name: str,
    required_skills: List[str],
    team_size: int,
    db: Session,
) -> Dict[str, Any]:
    """
    Build an optimal team for a project using a greedy coverage algorithm:
    1. Build a skill × employee coverage matrix.
    2. Iteratively select the employee who covers the most uncovered skills.
    3. Factor in productivity scores to break ties.
    """
    employees = db.query(Employee).filter(Employee.is_active == True).all()

    req_skills_lower = [s.lower() for s in required_skills]

    candidates = []
    for emp in employees:
        emp_skills = set(s.lower() for s in (emp.skills or []))
        covered = [s for s in req_skills_lower if s in emp_skills]
        active_tasks = db.query(Task).filter(
            Task.assigned_to == emp.id,
            Task.status.in_(["todo", "in_progress"])
        ).count()

        candidates.append({
            "employee": emp,
            "covered_skills": set(covered),
            "active_tasks": active_tasks,
        })

    selected_team = []
    covered_skills = set()
    uncovered = set(req_skills_lower)

    for _ in range(min(team_size, len(candidates))):
        if not candidates:
            break

        # Score each remaining candidate
        best = max(candidates, key=lambda c: (
            len(c["covered_skills"] - covered_skills),  # new skills contributed
            c["employee"].productivity_score,
            -c["active_tasks"],
        ))

        emp = best["employee"]
        selected_team.append({
            "employee_id": emp.id,
            "name": emp.name,
            "department": emp.department,
            "job_title": emp.job_title,
            "skills": emp.skills or [],
            "productivity_score": emp.productivity_score,
            "skills_contributed": list(best["covered_skills"] - covered_skills),
            "active_tasks": best["active_tasks"],
        })

        covered_skills |= best["covered_skills"]
        candidates.remove(best)

        if covered_skills >= set(req_skills_lower):
            break  # All skills covered

    skill_coverage = len(covered_skills & set(req_skills_lower))
    return {
        "project_name": project_name,
        "required_skills": required_skills,
        "team": selected_team,
        "skills_covered": list(covered_skills & set(req_skills_lower)),
        "skills_missing": list(set(req_skills_lower) - covered_skills),
        "coverage_percentage": round(skill_coverage / len(req_skills_lower) * 100, 1) if req_skills_lower else 100,
    }


# ── Performance Insights ──────────────────────────────────────────────────────

def generate_performance_insights(employee_id: str, db: Session) -> Dict[str, Any]:
    """
    Generate human-readable performance insights and trend data
    for display on the AI Insights page.
    """
    scores = calculate_productivity_score(employee_id, db)
    skill_gaps = skill_gap_analysis(employee_id, db)
    employee = db.query(Employee).filter(Employee.id == employee_id).first()

    insights = []
    recommendations = []

    # Completion rate insight
    cr = scores["task_completion_rate"]
    if cr >= 85:
        insights.append({"type": "positive", "message": f"Excellent task completion rate of {cr}%."})
    elif cr >= 60:
        insights.append({"type": "neutral", "message": f"Task completion rate is {cr}% — room for improvement."})
        recommendations.append("Focus on completing existing tasks before taking new ones.")
    else:
        insights.append({"type": "warning", "message": f"Low task completion rate ({cr}%). Needs attention."})
        recommendations.append("Schedule a 1:1 to identify blockers affecting task completion.")

    # Attendance insight
    ar = scores["attendance_rate"]
    if ar < 75:
        insights.append({"type": "warning", "message": f"Attendance rate is {ar}% over the last 30 days."})
        recommendations.append("Review attendance patterns and check for any issues.")

    # Skill gap insight
    if skill_gaps.get("peer_skill_gaps"):
        top_gap = skill_gaps["peer_skill_gaps"][0]["skill"]
        insights.append({"type": "info", "message": f"Most peers have '{top_gap}' skill — consider upskilling."})
        recommendations.append(f"Enroll in training for '{top_gap}' to align with team skillset.")

    # Workload insight
    if scores["active_tasks"] > 7:
        insights.append({"type": "warning", "message": f"High workload: {scores['active_tasks']} active tasks."})
        recommendations.append("Consider redistributing some tasks to reduce overload.")

    return {
        "employee_id": employee_id,
        "employee_name": employee.name if employee else "",
        "scores": scores,
        "insights": insights,
        "recommendations": recommendations,
        "skill_coverage_pct": skill_gaps.get("skill_coverage_pct", 100),
        "peer_skill_gaps": skill_gaps.get("peer_skill_gaps", [])[:5],
    }


# ── Company-wide Analytics ─────────────────────────────────────────────────────

def company_analytics(db: Session) -> Dict[str, Any]:
    """Aggregate analytics for the manager dashboard."""
    employees = db.query(Employee).filter(Employee.is_active == True).all()
    tasks = db.query(Task).all()

    # Task distribution
    task_by_status = {}
    for t in tasks:
        task_by_status[t.status] = task_by_status.get(t.status, 0) + 1

    # Department breakdown
    dept_stats: Dict[str, Dict] = {}
    for emp in employees:
        dept = emp.department or "Unassigned"
        if dept not in dept_stats:
            dept_stats[dept] = {"count": 0, "avg_productivity": 0, "scores": []}
        dept_stats[dept]["count"] += 1
        dept_stats[dept]["scores"].append(emp.productivity_score)

    for dept, data in dept_stats.items():
        data["avg_productivity"] = round(np.mean(data["scores"]), 1) if data["scores"] else 0
        del data["scores"]

    # Top performers
    top_performers = sorted(employees, key=lambda e: e.productivity_score, reverse=True)[:5]

    # Today's attendance
    today_attendance = db.query(Attendance).filter(
        Attendance.date == date.today()
    ).count()

    return {
        "total_employees": len(employees),
        "task_distribution": task_by_status,
        "total_tasks": len(tasks),
        "department_breakdown": dept_stats,
        "top_performers": [
            {"id": e.id, "name": e.name, "score": e.productivity_score, "dept": e.department}
            for e in top_performers
        ],
        "today_present": today_attendance,
        "attendance_rate_today": round(today_attendance / len(employees) * 100, 1) if employees else 0,
        "avg_company_productivity": round(np.mean([e.productivity_score for e in employees]), 1) if employees else 0,
    }
