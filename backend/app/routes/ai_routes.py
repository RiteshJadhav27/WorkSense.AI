"""
AI Analytics routes — exposes AI insights via REST API.
"""
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from app.database import get_db
from app.services.ai_service import (
    calculate_productivity_score,
    suggest_best_employee,
    skill_gap_analysis,
    build_optimal_team,
    generate_performance_insights,
    company_analytics,
    update_all_scores,
)

# # NEW (add ai-engines to Python path, then import):
# import sys, os
# sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', '..', '..', '..', 'ai-engines'))
# from ai_service import (
#     calculate_productivity_score, suggest_best_employee,
#     skill_gap_analysis, build_optimal_team,
#     generate_performance_insights, company_analytics, update_all_scores,
# )

from app.utils.auth_utils import get_current_employee, require_role
from app.models.employee import Employee
from pydantic import BaseModel

router = APIRouter(prefix="/ai", tags=["AI Analytics"])


class TaskAssignmentRequest(BaseModel):
    required_skills: List[str]
    priority: str = "medium"
    department: Optional[str] = None


class TeamBuilderRequest(BaseModel):
    project_name: str
    required_skills: List[str]
    team_size: int = 5


@router.get("/productivity/{employee_id}")
def get_productivity_score(
    employee_id: str,
    db: Session = Depends(get_db),
    current_user: Employee = Depends(get_current_employee),
):
    """
    Calculate and return detailed productivity metrics for an employee.
    Employees can only view their own; managers/admins can view any.
    """
    if current_user.role == "employee" and current_user.id != employee_id:
        raise HTTPException(status_code=403, detail="Cannot view another employee's productivity")
    return calculate_productivity_score(employee_id, db)


@router.get("/insights/{employee_id}")
def get_performance_insights(
    employee_id: str,
    db: Session = Depends(get_db),
    current_user: Employee = Depends(get_current_employee),
):
    """Generate AI-powered performance insights and recommendations."""
    if current_user.role == "employee" and current_user.id != employee_id:
        raise HTTPException(status_code=403, detail="Access denied")
    return generate_performance_insights(employee_id, db)


@router.get("/skill-gap/{employee_id}")
def get_skill_gap(
    employee_id: str,
    db: Session = Depends(get_db),
    _=Depends(get_current_employee),
):
    """Identify skill gaps for an employee relative to peers and task requirements."""
    return skill_gap_analysis(employee_id, db)


@router.post("/suggest-employee")
def suggest_employee_for_task(
    payload: TaskAssignmentRequest,
    db: Session = Depends(get_db),
    _=Depends(require_role("admin", "manager")),
):
    """
    Suggest the best employees for a new task based on skills,
    workload, and productivity scores.
    """
    return suggest_best_employee(
        task_skills_required=payload.required_skills,
        priority=payload.priority,
        db=db,
        department=payload.department,
    )


@router.post("/build-team")
def build_team(
    payload: TeamBuilderRequest,
    db: Session = Depends(get_db),
    _=Depends(require_role("admin", "manager")),
):
    """
    Build an optimal team for a project using skill coverage + productivity optimization.
    """
    if payload.team_size < 1 or payload.team_size > 20:
        raise HTTPException(status_code=400, detail="Team size must be between 1 and 20")
    return build_optimal_team(
        project_name=payload.project_name,
        required_skills=payload.required_skills,
        team_size=payload.team_size,
        db=db,
    )


@router.get("/company-analytics")
def get_company_analytics(
    db: Session = Depends(get_db),
    _=Depends(require_role("admin", "manager")),
):
    """Company-wide analytics: task distribution, department stats, top performers."""
    return company_analytics(db)


@router.post("/refresh-scores")
def refresh_scores(
    db: Session = Depends(get_db),
    _=Depends(require_role("admin")),
):
    """Batch-recalculate productivity scores for all active employees."""
    update_all_scores(db)
    return {"message": "Scores updated for all active employees"}
