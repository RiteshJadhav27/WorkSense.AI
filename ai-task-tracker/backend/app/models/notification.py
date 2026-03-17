"""
Notification model — in-app notification system.
Covers: task assigned, deadline reminders, leave approved/rejected,
        feedback received, overdue task alerts, pending approvals.
"""
from sqlalchemy import Column, String, Text, DateTime, Boolean, ForeignKey
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
import uuid
from app.database import Base


class Notification(Base):
    __tablename__ = "notifications"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    recipient_id = Column(String, ForeignKey("employees.id"), nullable=False, index=True)

    # Content
    title = Column(String(200), nullable=False)
    message = Column(Text, nullable=False)

    # Type: task_assigned | deadline_reminder | leave_update | feedback |
    #        overdue_alert | approval_needed | system
    notification_type = Column(String(50), nullable=False, default="system")

    # Optional link to related entity
    entity_type = Column(String(50), nullable=True)   # task | leave | feedback | employee
    entity_id = Column(String, nullable=True)

    # State
    is_read = Column(Boolean, default=False)
    read_at = Column(DateTime(timezone=True), nullable=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationship
    recipient = relationship("Employee", foreign_keys=[recipient_id], backref="notifications")
