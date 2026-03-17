"""Pydantic schemas for Leave Requests."""
from pydantic import BaseModel, field_validator
from typing import Optional, List
from datetime import date, datetime


LEAVE_TYPES = {"sick", "casual", "annual", "maternity", "paternity", "unpaid", "other"}
LEAVE_STATUSES = {"pending", "approved", "rejected", "cancelled"}


class LeaveRequestCreate(BaseModel):
    leave_type: str
    start_date: date
    end_date: date
    is_half_day: bool = False
    half_day_period: Optional[str] = None  # morning | afternoon
    reason: str

    @field_validator("leave_type")
    @classmethod
    def validate_type(cls, v):
        if v not in LEAVE_TYPES:
            raise ValueError(f"Leave type must be one of: {LEAVE_TYPES}")
        return v

    @field_validator("end_date")
    @classmethod
    def validate_dates(cls, v, info):
        if "start_date" in info.data and v < info.data["start_date"]:
            raise ValueError("end_date must be >= start_date")
        return v


class LeaveRequestUpdate(BaseModel):
    leave_type: Optional[str] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    is_half_day: Optional[bool] = None
    half_day_period: Optional[str] = None
    reason: Optional[str] = None


class LeaveReviewRequest(BaseModel):
    status: str  # approved | rejected
    review_comment: Optional[str] = None

    @field_validator("status")
    @classmethod
    def validate_status(cls, v):
        if v not in {"approved", "rejected"}:
            raise ValueError("Status must be 'approved' or 'rejected'")
        return v


class LeaveRequestResponse(BaseModel):
    id: str
    employee_id: str
    leave_type: str
    start_date: date
    end_date: date
    is_half_day: bool
    half_day_period: Optional[str] = None
    reason: str
    status: str
    reviewed_by: Optional[str] = None
    reviewed_at: Optional[datetime] = None
    review_comment: Optional[str] = None
    created_at: datetime
    employee_name: Optional[str] = None
    reviewer_name: Optional[str] = None

    model_config = {"from_attributes": True}


class LeaveListResponse(BaseModel):
    leaves: List[LeaveRequestResponse]
    total: int
    pending_count: int
