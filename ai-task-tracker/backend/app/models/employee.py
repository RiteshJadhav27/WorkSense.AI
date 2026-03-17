"""
Employee model — represents company employees.
Includes profile data, skills, department, and performance metrics.
"""
from sqlalchemy import Column, String, Float, Date, Integer, ForeignKey, Text, DateTime, Boolean
from sqlalchemy.dialects.postgresql import ARRAY
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
import uuid
from app.database import Base


class Department(Base):
    __tablename__ = "departments"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    name = Column(String(100), unique=True, nullable=False)
    description = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    employees = relationship("Employee", back_populates="department_rel")


class Employee(Base):
    __tablename__ = "employees"

    # Primary key
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))

    # Authentication
    email = Column(String(255), unique=True, nullable=False, index=True)
    hashed_password = Column(String(255), nullable=False)

    # Profile
    name = Column(String(255), nullable=False)
    phone = Column(String(20), nullable=True)
    profile_photo = Column(String(500), nullable=True)
    bio = Column(Text, nullable=True)

    # Role & Department
    role = Column(String(50), nullable=False, default="employee")  # admin | manager | employee
    department = Column(String(100), nullable=True)
    department_id = Column(String, ForeignKey("departments.id"), nullable=True)
    job_title = Column(String(150), nullable=True)

    # Hierarchy
    manager_id = Column(String, ForeignKey("employees.id"), nullable=True)

    # Skills stored as PostgreSQL array
    skills = Column(ARRAY(String), nullable=True, default=[])

    # Employment
    joining_date = Column(Date, nullable=True)
    employment_type = Column(String(50), default="full_time")  # full_time | part_time | contractor
    is_active = Column(Boolean, default=True)

    # Performance (computed/updated by AI module)
    performance_score = Column(Float, default=0.0)
    productivity_score = Column(Float, default=0.0)
    task_completion_rate = Column(Float, default=0.0)

    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Relationships
    department_rel = relationship("Department", back_populates="employees")
    manager = relationship("Employee", remote_side=[id], foreign_keys=[manager_id])
    assigned_tasks = relationship("Task", back_populates="assignee", foreign_keys="Task.assigned_to")
    created_tasks = relationship("Task", back_populates="creator", foreign_keys="Task.created_by")
    attendance_records = relationship("Attendance", back_populates="employee")
    team_memberships = relationship("TeamMember", back_populates="employee")
