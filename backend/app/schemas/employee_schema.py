"""
Pydantic schemas for Employee — request validation and response serialization.
"""
from pydantic import BaseModel, EmailStr, field_validator
from typing import Optional, List
from datetime import date, datetime


class DepartmentBase(BaseModel):
    name: str
    description: Optional[str] = None


class DepartmentCreate(DepartmentBase):
    pass


class DepartmentResponse(DepartmentBase):
    id: str
    created_at: datetime

    model_config = {"from_attributes": True}


# ── Employee Schemas ────────────────────────────────────────────────────────

class EmployeeBase(BaseModel):
    name: str
    email: EmailStr
    phone: Optional[str] = None
    role: str = "employee"
    department: Optional[str] = None
    department_id: Optional[str] = None
    job_title: Optional[str] = None
    manager_id: Optional[str] = None
    skills: Optional[List[str]] = []
    joining_date: Optional[date] = None
    employment_type: str = "full_time"
    bio: Optional[str] = None


class EmployeeCreate(EmployeeBase):
    password: str

    @field_validator("role")
    @classmethod
    def validate_role(cls, v):
        allowed = {"admin", "manager", "employee"}
        if v not in allowed:
            raise ValueError(f"Role must be one of: {allowed}")
        return v

    @field_validator("password")
    @classmethod
    def validate_password(cls, v):
        if len(v) < 8:
            raise ValueError("Password must be at least 8 characters")
        return v


class EmployeeUpdate(BaseModel):
    name: Optional[str] = None
    phone: Optional[str] = None
    department: Optional[str] = None
    department_id: Optional[str] = None
    job_title: Optional[str] = None
    manager_id: Optional[str] = None
    skills: Optional[List[str]] = None
    joining_date: Optional[date] = None
    employment_type: Optional[str] = None
    bio: Optional[str] = None
    is_active: Optional[bool] = None


class EmployeeResponse(EmployeeBase):
    id: str
    profile_photo: Optional[str] = None
    is_active: bool
    performance_score: float
    productivity_score: float
    task_completion_rate: float
    created_at: datetime
    updated_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


class EmployeeListResponse(BaseModel):
    employees: List[EmployeeResponse]
    total: int
    page: int
    page_size: int


# ── Auth Schemas ────────────────────────────────────────────────────────────

class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    employee: EmployeeResponse


class TokenData(BaseModel):
    employee_id: Optional[str] = None
    role: Optional[str] = None
