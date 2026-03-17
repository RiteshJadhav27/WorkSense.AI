"""
Pydantic schemas for Attendance tracking.
"""
from pydantic import BaseModel
from typing import Optional, List
from datetime import date, datetime


class AttendanceCheckIn(BaseModel):
    notes: Optional[str] = None


class AttendanceCheckOut(BaseModel):
    notes: Optional[str] = None


class AttendanceResponse(BaseModel):
    id: str
    employee_id: str
    date: date
    check_in_time: Optional[datetime] = None
    check_out_time: Optional[datetime] = None
    total_work_hours: float
    status: str
    notes: Optional[str] = None
    employee_name: Optional[str] = None

    model_config = {"from_attributes": True}


class MonthlyAttendanceReport(BaseModel):
    employee_id: str
    employee_name: str
    month: int
    year: int
    total_days: int
    present_days: int
    absent_days: int
    average_work_hours: float
    total_work_hours: float
    attendance_percentage: float
    records: List[AttendanceResponse]
