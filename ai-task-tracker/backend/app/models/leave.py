"""
Leave model — employee leave requests with manager approval workflow.
Supports full-day, half-day, and various leave types.
"""
from sqlalchemy import Column, String, Date, DateTime, Text, Boolean, ForeignKey
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
import uuid
from app.database import Base


class LeaveRequest(Base):
    __tablename__ = "leave_requests"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    employee_id = Column(String, ForeignKey("employees.id"), nullable=False, index=True)

    # Leave details
    leave_type = Column(String(50), nullable=False)
    # Types: sick | casual | annual | maternity | paternity | unpaid | other
    start_date = Column(Date, nullable=False)
    end_date = Column(Date, nullable=False)
    is_half_day = Column(Boolean, default=False)
    half_day_period = Column(String(10), nullable=True)  # morning | afternoon

    reason = Column(Text, nullable=False)

    # Approval workflow
    status = Column(String(20), default="pending")
    # pending | approved | rejected | cancelled

    reviewed_by = Column(String, ForeignKey("employees.id"), nullable=True)
    reviewed_at = Column(DateTime(timezone=True), nullable=True)
    review_comment = Column(Text, nullable=True)

    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Relationships
    employee = relationship("Employee", foreign_keys=[employee_id], backref="leave_requests")
    reviewer = relationship("Employee", foreign_keys=[reviewed_by], backref="reviewed_leaves")
