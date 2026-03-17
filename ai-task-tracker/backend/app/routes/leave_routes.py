"""
Leave management routes — apply for leave, approve/reject, track leave history.
"""
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import Optional
from datetime import datetime, timezone, date
from app.database import get_db
from app.models.leave import LeaveRequest
from app.models.employee import Employee
from app.schemas.leave_schema import (
    LeaveRequestCreate, LeaveRequestUpdate,
    LeaveReviewRequest, LeaveRequestResponse, LeaveListResponse,
)
from app.utils.auth_utils import get_current_employee, require_role
from app.services.notification_service import notify_leave_decision, notify_manager_leave_request

router = APIRouter(prefix="/leaves", tags=["Leave Management"])


def _enrich_leave(leave: LeaveRequest, db: Session) -> dict:
    data = {c.name: getattr(leave, c.name) for c in leave.__table__.columns}
    emp = db.query(Employee).filter(Employee.id == leave.employee_id).first()
    data["employee_name"] = emp.name if emp else None
    if leave.reviewed_by:
        reviewer = db.query(Employee).filter(Employee.id == leave.reviewed_by).first()
        data["reviewer_name"] = reviewer.name if reviewer else None
    else:
        data["reviewer_name"] = None
    return data


@router.post("", response_model=LeaveRequestResponse, status_code=201)
def apply_leave(
    payload: LeaveRequestCreate,
    db: Session = Depends(get_db),
    current_user: Employee = Depends(get_current_employee),
):
    """Employee applies for leave."""
    # Check for overlapping approved/pending leaves
    conflict = db.query(LeaveRequest).filter(
        LeaveRequest.employee_id == current_user.id,
        LeaveRequest.status.in_(["pending", "approved"]),
        LeaveRequest.start_date <= payload.end_date,
        LeaveRequest.end_date >= payload.start_date,
    ).first()
    if conflict:
        raise HTTPException(status_code=400, detail="You already have a leave request for overlapping dates")

    leave = LeaveRequest(
        employee_id=current_user.id,
        leave_type=payload.leave_type,
        start_date=payload.start_date,
        end_date=payload.end_date,
        is_half_day=payload.is_half_day,
        half_day_period=payload.half_day_period,
        reason=payload.reason,
        status="pending",
    )
    db.add(leave)
    db.flush()

    # Notify manager if the employee has one
    if current_user.manager_id:
        notify_manager_leave_request(db, leave, current_user.name, current_user.manager_id)

    db.commit()
    db.refresh(leave)
    return _enrich_leave(leave, db)


@router.get("", response_model=LeaveListResponse)
def list_leaves(
    employee_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    leave_type: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: Employee = Depends(get_current_employee),
):
    """List leave requests. Employees see only their own."""
    query = db.query(LeaveRequest)

    if current_user.role == "employee":
        query = query.filter(LeaveRequest.employee_id == current_user.id)
    elif employee_id:
        query = query.filter(LeaveRequest.employee_id == employee_id)

    if status:
        query = query.filter(LeaveRequest.status == status)
    if leave_type:
        query = query.filter(LeaveRequest.leave_type == leave_type)

    total = query.count()
    pending_count = db.query(LeaveRequest).filter(LeaveRequest.status == "pending").count()

    if current_user.role == "employee":
        pending_count = db.query(LeaveRequest).filter(
            LeaveRequest.employee_id == current_user.id,
            LeaveRequest.status == "pending",
        ).count()

    leaves = query.order_by(LeaveRequest.created_at.desc()).offset(
        (page - 1) * page_size
    ).limit(page_size).all()

    return LeaveListResponse(
        leaves=[_enrich_leave(l, db) for l in leaves],
        total=total,
        pending_count=pending_count,
    )


@router.get("/pending", response_model=list)
def get_pending_leaves(
    db: Session = Depends(get_db),
    _=Depends(require_role("admin", "manager")),
):
    """Get all pending leave requests for manager review."""
    leaves = db.query(LeaveRequest).filter(
        LeaveRequest.status == "pending"
    ).order_by(LeaveRequest.created_at.asc()).all()
    return [_enrich_leave(l, db) for l in leaves]


@router.put("/{leave_id}/review", response_model=LeaveRequestResponse)
def review_leave(
    leave_id: str,
    payload: LeaveReviewRequest,
    db: Session = Depends(get_db),
    current_user: Employee = Depends(require_role("admin", "manager")),
):
    """Manager or admin approves or rejects a leave request."""
    leave = db.query(LeaveRequest).filter(LeaveRequest.id == leave_id).first()
    if not leave:
        raise HTTPException(status_code=404, detail="Leave request not found")
    if leave.status != "pending":
        raise HTTPException(status_code=400, detail=f"Leave is already {leave.status}")

    leave.status = payload.status
    leave.reviewed_by = current_user.id
    leave.reviewed_at = datetime.now(timezone.utc)
    leave.review_comment = payload.review_comment

    db.flush()

    # Notify the employee
    notify_leave_decision(
        db, leave,
        approved=(payload.status == "approved"),
        comment=payload.review_comment,
    )

    db.commit()
    db.refresh(leave)
    return _enrich_leave(leave, db)


@router.put("/{leave_id}/cancel", response_model=LeaveRequestResponse)
def cancel_leave(
    leave_id: str,
    db: Session = Depends(get_db),
    current_user: Employee = Depends(get_current_employee),
):
    """Employee cancels their own pending leave request."""
    leave = db.query(LeaveRequest).filter(LeaveRequest.id == leave_id).first()
    if not leave:
        raise HTTPException(status_code=404, detail="Leave request not found")
    if leave.employee_id != current_user.id and current_user.role not in ("admin", "manager"):
        raise HTTPException(status_code=403, detail="Access denied")
    if leave.status not in ("pending",):
        raise HTTPException(status_code=400, detail="Only pending leaves can be cancelled")

    leave.status = "cancelled"
    db.commit()
    db.refresh(leave)
    return _enrich_leave(leave, db)


@router.get("/{leave_id}", response_model=LeaveRequestResponse)
def get_leave(
    leave_id: str,
    db: Session = Depends(get_db),
    current_user: Employee = Depends(get_current_employee),
):
    leave = db.query(LeaveRequest).filter(LeaveRequest.id == leave_id).first()
    if not leave:
        raise HTTPException(status_code=404, detail="Leave request not found")
    if leave.employee_id != current_user.id and current_user.role not in ("admin", "manager"):
        raise HTTPException(status_code=403, detail="Access denied")
    return _enrich_leave(leave, db)
