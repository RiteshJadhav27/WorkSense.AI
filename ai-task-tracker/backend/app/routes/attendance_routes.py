"""
Attendance routes: check-in, check-out, history, and monthly reports.
"""
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import Optional
from datetime import date, datetime, timezone
from calendar import monthrange
from app.database import get_db
from app.models.attendance import Attendance
from app.models.employee import Employee
from app.schemas.attendance_schema import (
    AttendanceCheckIn, AttendanceCheckOut,
    AttendanceResponse, MonthlyAttendanceReport
)
from app.utils.auth_utils import get_current_employee, require_role

router = APIRouter(prefix="/attendance", tags=["Attendance"])


@router.post("/check-in", response_model=AttendanceResponse, status_code=201)
def check_in(
    payload: AttendanceCheckIn,
    db: Session = Depends(get_db),
    current_user: Employee = Depends(get_current_employee),
):
    """Mark employee as checked in for today."""
    today = date.today()

    # Prevent duplicate check-in
    existing = db.query(Attendance).filter(
        Attendance.employee_id == current_user.id,
        Attendance.date == today,
    ).first()

    if existing:
        if existing.check_in_time:
            raise HTTPException(status_code=400, detail="Already checked in today")
        # Update if record exists but no check-in time
        existing.check_in_time = datetime.now(timezone.utc)
        existing.notes = payload.notes
        db.commit()
        db.refresh(existing)
        return {**{c.name: getattr(existing, c.name) for c in existing.__table__.columns}, "employee_name": current_user.name}

    record = Attendance(
        employee_id=current_user.id,
        date=today,
        check_in_time=datetime.now(timezone.utc),
        status="present",
        notes=payload.notes,
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return {**{c.name: getattr(record, c.name) for c in record.__table__.columns}, "employee_name": current_user.name}


@router.post("/check-out", response_model=AttendanceResponse)
def check_out(
    payload: AttendanceCheckOut,
    db: Session = Depends(get_db),
    current_user: Employee = Depends(get_current_employee),
):
    """Mark employee as checked out and compute total work hours."""
    today = date.today()
    record = db.query(Attendance).filter(
        Attendance.employee_id == current_user.id,
        Attendance.date == today,
    ).first()

    if not record or not record.check_in_time:
        raise HTTPException(status_code=400, detail="No check-in found for today")
    if record.check_out_time:
        raise HTTPException(status_code=400, detail="Already checked out today")

    now = datetime.now(timezone.utc)
    record.check_out_time = now

    # Calculate total hours
    delta = now - record.check_in_time.replace(tzinfo=timezone.utc) if record.check_in_time.tzinfo is None else now - record.check_in_time
    record.total_work_hours = round(delta.total_seconds() / 3600, 2)

    # Mark as half-day if under 4 hours
    if record.total_work_hours < 4:
        record.status = "half_day"

    if payload.notes:
        record.notes = payload.notes

    db.commit()
    db.refresh(record)
    return {**{c.name: getattr(record, c.name) for c in record.__table__.columns}, "employee_name": current_user.name}


@router.get("/today", response_model=Optional[AttendanceResponse])
def get_today_attendance(
    db: Session = Depends(get_db),
    current_user: Employee = Depends(get_current_employee),
):
    """Get today's attendance record for the current user."""
    record = db.query(Attendance).filter(
        Attendance.employee_id == current_user.id,
        Attendance.date == date.today(),
    ).first()

    if not record:
        return None
    return {**{c.name: getattr(record, c.name) for c in record.__table__.columns}, "employee_name": current_user.name}


@router.get("/history", response_model=list)
def get_attendance_history(
    employee_id: Optional[str] = Query(None),
    start_date: Optional[date] = Query(None),
    end_date: Optional[date] = Query(None),
    db: Session = Depends(get_db),
    current_user: Employee = Depends(get_current_employee),
):
    """
    Get attendance history. Employees see their own records only.
    Managers/admins can view any employee's records.
    """
    target_id = employee_id if (current_user.role in ("admin", "manager") and employee_id) else current_user.id

    query = db.query(Attendance).filter(Attendance.employee_id == target_id)
    if start_date:
        query = query.filter(Attendance.date >= start_date)
    if end_date:
        query = query.filter(Attendance.date <= end_date)

    records = query.order_by(Attendance.date.desc()).all()
    emp = db.query(Employee).filter(Employee.id == target_id).first()
    emp_name = emp.name if emp else None

    return [{**{c.name: getattr(r, c.name) for c in r.__table__.columns}, "employee_name": emp_name} for r in records]


@router.get("/monthly-report", response_model=MonthlyAttendanceReport)
def monthly_report(
    month: int = Query(..., ge=1, le=12),
    year: int = Query(..., ge=2020),
    employee_id: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    current_user: Employee = Depends(get_current_employee),
):
    """Generate a monthly attendance summary for an employee."""
    target_id = employee_id if (current_user.role in ("admin", "manager") and employee_id) else current_user.id

    emp = db.query(Employee).filter(Employee.id == target_id).first()
    if not emp:
        raise HTTPException(status_code=404, detail="Employee not found")

    # Build date range for the month
    _, days_in_month = monthrange(year, month)
    start = date(year, month, 1)
    end = date(year, month, days_in_month)

    records = db.query(Attendance).filter(
        Attendance.employee_id == target_id,
        Attendance.date >= start,
        Attendance.date <= end,
    ).order_by(Attendance.date).all()

    present_days = sum(1 for r in records if r.status in ("present", "half_day"))
    total_hours = sum(r.total_work_hours for r in records)

    return MonthlyAttendanceReport(
        employee_id=target_id,
        employee_name=emp.name,
        month=month,
        year=year,
        total_days=days_in_month,
        present_days=present_days,
        absent_days=days_in_month - present_days,
        average_work_hours=round(total_hours / present_days, 2) if present_days else 0,
        total_work_hours=round(total_hours, 2),
        attendance_percentage=round(present_days / days_in_month * 100, 1),
        records=[{**{c.name: getattr(r, c.name) for c in r.__table__.columns}, "employee_name": emp.name} for r in records],
    )


@router.get("/team-summary", response_model=list)
def team_attendance_summary(
    target_date: Optional[date] = Query(None),
    db: Session = Depends(get_db),
    current_user: Employee = Depends(require_role("admin", "manager")),
):
    """Get today's attendance summary for all employees (manager/admin only)."""
    check_date = target_date or date.today()

    employees = db.query(Employee).filter(Employee.is_active == True).all()
    result = []
    for emp in employees:
        record = db.query(Attendance).filter(
            Attendance.employee_id == emp.id,
            Attendance.date == check_date,
        ).first()
        result.append({
            "employee_id": emp.id,
            "employee_name": emp.name,
            "department": emp.department,
            "status": record.status if record else "absent",
            "check_in_time": record.check_in_time if record else None,
            "check_out_time": record.check_out_time if record else None,
            "total_work_hours": record.total_work_hours if record else 0,
        })

    return result
