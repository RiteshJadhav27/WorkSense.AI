"""
Feedback model — manager gives structured feedback + rating to employees.
Also stores skill experience levels per employee.
"""
from sqlalchemy import Column, String, Float, Integer, Text, DateTime, ForeignKey, Boolean
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
import uuid
from app.database import Base


class Feedback(Base):
    __tablename__ = "feedback"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    employee_id = Column(String, ForeignKey("employees.id"), nullable=False, index=True)
    given_by = Column(String, ForeignKey("employees.id"), nullable=False)  # manager

    # Rating 1–5
    rating = Column(Float, nullable=False)

    # Categories
    comment = Column(Text, nullable=False)
    category = Column(String(50), default="general")  # general | performance | skills | attitude

    # Period
    period = Column(String(50), nullable=True)  # e.g. "Q3 2025"

    is_visible_to_employee = Column(Boolean, default=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Relationships
    employee = relationship("Employee", foreign_keys=[employee_id], backref="received_feedback")
    reviewer = relationship("Employee", foreign_keys=[given_by], backref="given_feedback")


class SkillExperience(Base):
    """Tracks per-employee skill with years of experience and self-assessed strength."""
    __tablename__ = "skill_experience"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    employee_id = Column(String, ForeignKey("employees.id"), nullable=False, index=True)

    skill_name = Column(String(100), nullable=False)
    years_experience = Column(Float, default=0.0)
    # Strength: 1=Beginner, 2=Intermediate, 3=Advanced, 4=Expert
    strength_level = Column(Integer, default=1)
    strength_label = Column(String(20), default="Beginner")  # Beginner|Intermediate|Advanced|Expert

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    employee = relationship("Employee", backref="skill_experiences")
