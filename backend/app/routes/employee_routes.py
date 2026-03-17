"""
Employee management routes: CRUD, search, filter by department.
"""
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_, func
from typing import Optional, List
from app.database import get_db
from app.models.employee import Employee, Department
from app.schemas.employee_schema import (
    EmployeeCreate, EmployeeUpdate, EmployeeResponse,
    EmployeeListResponse, DepartmentCreate, DepartmentResponse
)
from app.utils.auth_utils import get_current_employee, require_role, hash_password

router = APIRouter(prefix="/employees", tags=["Employees"])


# ── Department endpoints ────────────────────────────────────────────────────

@router.get("/departments", response_model=List[DepartmentResponse])
def list_departments(db: Session = Depends(get_db), _=Depends(get_current_employee)):
    return db.query(Department).all()


@router.post("/departments", response_model=DepartmentResponse, status_code=201)
def create_department(
    payload: DepartmentCreate,
    db: Session = Depends(get_db),
    current_user: Employee = Depends(require_role("admin")),
):
    dept = Department(name=payload.name, description=payload.description)
    db.add(dept)
    db.commit()
    db.refresh(dept)
    return dept


# ── Employee CRUD ────────────────────────────────────────────────────────────

@router.get("", response_model=EmployeeListResponse)
def list_employees(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    search: Optional[str] = Query(None, description="Search by name or email"),
    department: Optional[str] = Query(None),
    role: Optional[str] = Query(None),
    is_active: Optional[bool] = Query(None),
    db: Session = Depends(get_db),
    _=Depends(get_current_employee),
):
    """
    List all employees with pagination, search, and filtering.
    """
    query = db.query(Employee)

    if search:
        query = query.filter(
            or_(
                Employee.name.ilike(f"%{search}%"),
                Employee.email.ilike(f"%{search}%"),
                Employee.job_title.ilike(f"%{search}%"),
            )
        )
    if department:
        query = query.filter(Employee.department.ilike(f"%{department}%"))
    if role:
        query = query.filter(Employee.role == role)
    if is_active is not None:
        query = query.filter(Employee.is_active == is_active)

    total = query.count()
    employees = query.offset((page - 1) * page_size).limit(page_size).all()

    return EmployeeListResponse(
        employees=employees, total=total, page=page, page_size=page_size
    )


@router.get("/{employee_id}", response_model=EmployeeResponse)
def get_employee(
    employee_id: str,
    db: Session = Depends(get_db),
    _=Depends(get_current_employee),
):
    employee = db.query(Employee).filter(Employee.id == employee_id).first()
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")
    return employee


@router.post("", response_model=EmployeeResponse, status_code=201)
def create_employee(
    payload: EmployeeCreate,
    db: Session = Depends(get_db),
    current_user: Employee = Depends(require_role("admin", "manager")),
):
    if db.query(Employee).filter(Employee.email == payload.email).first():
        raise HTTPException(status_code=400, detail="Email already registered")

    employee = Employee(
        name=payload.name,
        email=payload.email,
        hashed_password=hash_password(payload.password),
        role=payload.role,
        department=payload.department,
        department_id=payload.department_id,
        job_title=payload.job_title,
        manager_id=payload.manager_id,
        skills=payload.skills or [],
        joining_date=payload.joining_date,
        employment_type=payload.employment_type,
        phone=payload.phone,
        bio=payload.bio,
    )
    db.add(employee)
    db.commit()
    db.refresh(employee)
    return employee


@router.put("/{employee_id}", response_model=EmployeeResponse)
def update_employee(
    employee_id: str,
    payload: EmployeeUpdate,
    db: Session = Depends(get_db),
    current_user: Employee = Depends(get_current_employee),
):
    # Employees can only update themselves; admins/managers can update anyone
    if current_user.role == "employee" and current_user.id != employee_id:
        raise HTTPException(status_code=403, detail="Cannot update another employee's profile")

    employee = db.query(Employee).filter(Employee.id == employee_id).first()
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")

    update_data = payload.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(employee, field, value)

    db.commit()
    db.refresh(employee)
    return employee


@router.delete("/{employee_id}", status_code=204)
def delete_employee(
    employee_id: str,
    db: Session = Depends(get_db),
    current_user: Employee = Depends(require_role("admin")),
):
    employee = db.query(Employee).filter(Employee.id == employee_id).first()
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")

    # Soft delete — preserve data integrity
    employee.is_active = False
    db.commit()


@router.get("/{employee_id}/stats", response_model=dict)
def get_employee_stats(
    employee_id: str,
    db: Session = Depends(get_db),
    _=Depends(get_current_employee),
):
    """Return task stats for an employee — used on the profile page."""
    from app.models.task import Task
    from app.models.attendance import Attendance
    from datetime import date, timedelta

    employee = db.query(Employee).filter(Employee.id == employee_id).first()
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")

    tasks = db.query(Task).filter(Task.assigned_to == employee_id).all()
    total_tasks = len(tasks)
    completed = sum(1 for t in tasks if t.status == "completed")
    in_progress = sum(1 for t in tasks if t.status == "in_progress")
    overdue = sum(
        1 for t in tasks
        if t.deadline and t.deadline.date() < date.today() and t.status not in ("completed", "cancelled")
    )

    # Last 30 days attendance
    thirty_days_ago = date.today() - timedelta(days=30)
    attendance = db.query(Attendance).filter(
        Attendance.employee_id == employee_id,
        Attendance.date >= thirty_days_ago,
    ).all()

    return {
        "total_tasks": total_tasks,
        "completed_tasks": completed,
        "in_progress_tasks": in_progress,
        "overdue_tasks": overdue,
        "completion_rate": round(completed / total_tasks * 100, 1) if total_tasks else 0,
        "attendance_days_last_30": len(attendance),
        "avg_work_hours": round(
            sum(a.total_work_hours for a in attendance) / len(attendance), 2
        ) if attendance else 0,
        "performance_score": employee.performance_score,
        "productivity_score": employee.productivity_score,
    }
