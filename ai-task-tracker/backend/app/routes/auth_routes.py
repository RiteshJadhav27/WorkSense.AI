"""
Authentication routes: register, login, get current user.
"""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.employee import Employee
from app.schemas.employee_schema import EmployeeCreate, LoginRequest, TokenResponse, EmployeeResponse
from app.utils.auth_utils import hash_password, verify_password, create_access_token, get_current_employee

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/register", response_model=TokenResponse, status_code=201)
def register(payload: EmployeeCreate, db: Session = Depends(get_db)):
    """
    Register a new employee account.
    Returns a JWT token immediately so the user is logged in after registration.
    """
    # Check email uniqueness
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

    token = create_access_token({"sub": employee.id, "role": employee.role})
    return TokenResponse(access_token=token, employee=employee)


@router.post("/login", response_model=TokenResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    """
    Authenticate with email + password.
    Returns JWT access token on success.
    """
    employee = db.query(Employee).filter(Employee.email == payload.email).first()

    if not employee or not verify_password(payload.password, employee.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )

    if not employee.is_active:
        raise HTTPException(status_code=403, detail="Account is deactivated")

    token = create_access_token({"sub": employee.id, "role": employee.role})
    return TokenResponse(access_token=token, employee=employee)


@router.get("/me", response_model=EmployeeResponse)
def get_me(current_user: Employee = Depends(get_current_employee)):
    """Return the currently authenticated employee's profile."""
    return current_user
