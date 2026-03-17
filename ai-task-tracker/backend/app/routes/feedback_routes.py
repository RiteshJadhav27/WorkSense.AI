"""
Feedback routes — manager gives ratings/comments; employees view their feedback.
Also handles SkillExperience CRUD.
"""
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import Optional, List
from app.database import get_db
from app.models.feedback import Feedback, SkillExperience
from app.models.employee import Employee
from app.schemas.feedback_schema import (
    FeedbackCreate, FeedbackUpdate, FeedbackResponse,
    SkillExperienceCreate, SkillExperienceUpdate, SkillExperienceResponse,
    STRENGTH_LABELS,
)
from app.utils.auth_utils import get_current_employee, require_role
from app.services.notification_service import notify_feedback_received

router = APIRouter(prefix="/feedback", tags=["Feedback"])


def _enrich_feedback(fb: Feedback, db: Session) -> dict:
    data = {c.name: getattr(fb, c.name) for c in fb.__table__.columns}
    emp = db.query(Employee).filter(Employee.id == fb.employee_id).first()
    reviewer = db.query(Employee).filter(Employee.id == fb.given_by).first()
    data["employee_name"] = emp.name if emp else None
    data["reviewer_name"] = reviewer.name if reviewer else None
    return data


# ── Feedback endpoints ───────────────────────────────────────────────────────

@router.post("", response_model=FeedbackResponse, status_code=201)
def create_feedback(
    payload: FeedbackCreate,
    db: Session = Depends(get_db),
    current_user: Employee = Depends(require_role("admin", "manager")),
):
    """Manager or admin submits feedback for an employee."""
    employee = db.query(Employee).filter(Employee.id == payload.employee_id).first()
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")

    fb = Feedback(
        employee_id=payload.employee_id,
        given_by=current_user.id,
        rating=payload.rating,
        comment=payload.comment,
        category=payload.category,
        period=payload.period,
        is_visible_to_employee=payload.is_visible_to_employee,
    )
    db.add(fb)
    db.flush()

    # Notify the employee
    if payload.is_visible_to_employee:
        notify_feedback_received(db, payload.employee_id, current_user.name, payload.rating)

    db.commit()
    db.refresh(fb)
    return _enrich_feedback(fb, db)


@router.get("", response_model=List[FeedbackResponse])
def list_feedback(
    employee_id: Optional[str] = Query(None),
    category: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    current_user: Employee = Depends(get_current_employee),
):
    """
    List feedback. Employees see only their own visible feedback.
    Managers/admins can filter by any employee.
    """
    query = db.query(Feedback)

    if current_user.role == "employee":
        query = query.filter(
            Feedback.employee_id == current_user.id,
            Feedback.is_visible_to_employee == True,
        )
    elif employee_id:
        query = query.filter(Feedback.employee_id == employee_id)

    if category:
        query = query.filter(Feedback.category == category)

    feedbacks = query.order_by(Feedback.created_at.desc()).all()
    return [_enrich_feedback(fb, db) for fb in feedbacks]


@router.get("/employee/{employee_id}/summary")
def feedback_summary(
    employee_id: str,
    db: Session = Depends(get_db),
    current_user: Employee = Depends(get_current_employee),
):
    """Average ratings per category for an employee."""
    if current_user.role == "employee" and current_user.id != employee_id:
        raise HTTPException(status_code=403, detail="Cannot view another employee's feedback")

    feedbacks = db.query(Feedback).filter(
        Feedback.employee_id == employee_id,
        Feedback.is_visible_to_employee == True,
    ).all()

    if not feedbacks:
        return {"average_rating": 0, "total_count": 0, "by_category": {}}

    by_category: dict = {}
    for fb in feedbacks:
        cat = fb.category
        if cat not in by_category:
            by_category[cat] = {"total": 0, "count": 0}
        by_category[cat]["total"] += fb.rating
        by_category[cat]["count"] += 1

    return {
        "average_rating": round(sum(f.rating for f in feedbacks) / len(feedbacks), 2),
        "total_count": len(feedbacks),
        "by_category": {
            cat: {"avg": round(v["total"] / v["count"], 2), "count": v["count"]}
            for cat, v in by_category.items()
        },
    }


@router.put("/{feedback_id}", response_model=FeedbackResponse)
def update_feedback(
    feedback_id: str,
    payload: FeedbackUpdate,
    db: Session = Depends(get_db),
    current_user: Employee = Depends(require_role("admin", "manager")),
):
    fb = db.query(Feedback).filter(Feedback.id == feedback_id).first()
    if not fb:
        raise HTTPException(status_code=404, detail="Feedback not found")
    if fb.given_by != current_user.id and current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Cannot edit another manager's feedback")

    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(fb, field, value)

    db.commit()
    db.refresh(fb)
    return _enrich_feedback(fb, db)


@router.delete("/{feedback_id}", status_code=204)
def delete_feedback(
    feedback_id: str,
    db: Session = Depends(get_db),
    _=Depends(require_role("admin")),
):
    fb = db.query(Feedback).filter(Feedback.id == feedback_id).first()
    if not fb:
        raise HTTPException(status_code=404, detail="Feedback not found")
    db.delete(fb)
    db.commit()


# ── Skill Experience endpoints ────────────────────────────────────────────────

skill_router = APIRouter(prefix="/skills", tags=["Skills & Experience"])


@skill_router.get("/employee/{employee_id}", response_model=List[SkillExperienceResponse])
def get_skills(
    employee_id: str,
    db: Session = Depends(get_db),
    _=Depends(get_current_employee),
):
    return db.query(SkillExperience).filter(SkillExperience.employee_id == employee_id).all()


@skill_router.post("/employee/{employee_id}", response_model=SkillExperienceResponse, status_code=201)
def add_skill(
    employee_id: str,
    payload: SkillExperienceCreate,
    db: Session = Depends(get_db),
    current_user: Employee = Depends(get_current_employee),
):
    """Employees add their own skills; managers/admins can add for anyone."""
    if current_user.role == "employee" and current_user.id != employee_id:
        raise HTTPException(status_code=403, detail="Can only add skills to your own profile")

    existing = db.query(SkillExperience).filter(
        SkillExperience.employee_id == employee_id,
        SkillExperience.skill_name == payload.skill_name,
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="Skill already exists for this employee")

    skill = SkillExperience(
        employee_id=employee_id,
        skill_name=payload.skill_name,
        years_experience=payload.years_experience,
        strength_level=payload.strength_level,
        strength_label=STRENGTH_LABELS.get(payload.strength_level, "Beginner"),
    )
    db.add(skill)
    db.commit()
    db.refresh(skill)
    return skill


@skill_router.put("/{skill_id}", response_model=SkillExperienceResponse)
def update_skill(
    skill_id: str,
    payload: SkillExperienceUpdate,
    db: Session = Depends(get_db),
    current_user: Employee = Depends(get_current_employee),
):
    skill = db.query(SkillExperience).filter(SkillExperience.id == skill_id).first()
    if not skill:
        raise HTTPException(status_code=404, detail="Skill not found")
    if current_user.role == "employee" and skill.employee_id != current_user.id:
        raise HTTPException(status_code=403, detail="Access denied")

    if payload.years_experience is not None:
        skill.years_experience = payload.years_experience
    if payload.strength_level is not None:
        skill.strength_level = payload.strength_level
        skill.strength_label = STRENGTH_LABELS.get(payload.strength_level, "Beginner")

    db.commit()
    db.refresh(skill)
    return skill


@skill_router.delete("/{skill_id}", status_code=204)
def delete_skill(
    skill_id: str,
    db: Session = Depends(get_db),
    current_user: Employee = Depends(get_current_employee),
):
    skill = db.query(SkillExperience).filter(SkillExperience.id == skill_id).first()
    if not skill:
        raise HTTPException(status_code=404, detail="Skill not found")
    if current_user.role == "employee" and skill.employee_id != current_user.id:
        raise HTTPException(status_code=403, detail="Access denied")
    db.delete(skill)
    db.commit()
