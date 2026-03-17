"""
Pydantic schemas for Task, Comment, and Project.
"""
from pydantic import BaseModel, field_validator
from typing import Optional, List
from datetime import datetime


class TaskBase(BaseModel):
    title: str
    description: Optional[str] = None
    assigned_to: Optional[str] = None
    project_id: Optional[str] = None
    priority: str = "medium"
    status: str = "todo"
    deadline: Optional[datetime] = None
    estimated_hours: Optional[float] = None
    tags: Optional[str] = None

    @field_validator("priority")
    @classmethod
    def validate_priority(cls, v):
        allowed = {"low", "medium", "high", "critical"}
        if v not in allowed:
            raise ValueError(f"Priority must be one of: {allowed}")
        return v

    @field_validator("status")
    @classmethod
    def validate_status(cls, v):
        allowed = {"todo", "in_progress", "review", "completed", "cancelled"}
        if v not in allowed:
            raise ValueError(f"Status must be one of: {allowed}")
        return v


class TaskCreate(TaskBase):
    pass


class TaskUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    assigned_to: Optional[str] = None
    priority: Optional[str] = None
    status: Optional[str] = None
    progress_percentage: Optional[int] = None
    deadline: Optional[datetime] = None
    estimated_hours: Optional[float] = None
    actual_hours: Optional[float] = None
    tags: Optional[str] = None


class TaskCommentCreate(BaseModel):
    content: str


class TaskCommentResponse(BaseModel):
    id: str
    task_id: str
    author_id: str
    content: str
    created_at: datetime
    author_name: Optional[str] = None

    model_config = {"from_attributes": True}


class TaskResponse(TaskBase):
    id: str
    created_by: str
    progress_percentage: int
    actual_hours: float
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: Optional[datetime] = None
    assignee_name: Optional[str] = None
    creator_name: Optional[str] = None
    comments: List[TaskCommentResponse] = []

    model_config = {"from_attributes": True}


class TaskListResponse(BaseModel):
    tasks: List[TaskResponse]
    total: int


# ── Project Schemas ─────────────────────────────────────────────────────────

class ProjectCreate(BaseModel):
    name: str
    description: Optional[str] = None
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None
    required_skills: Optional[str] = None


class ProjectResponse(ProjectCreate):
    id: str
    status: str
    created_by: str
    created_at: datetime

    model_config = {"from_attributes": True}
