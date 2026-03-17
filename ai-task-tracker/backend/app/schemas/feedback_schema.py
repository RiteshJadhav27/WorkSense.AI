"""Pydantic schemas for Feedback and SkillExperience."""
from pydantic import BaseModel, field_validator
from typing import Optional, List
from datetime import datetime


# ── Feedback ────────────────────────────────────────────────────────────────

class FeedbackCreate(BaseModel):
    employee_id: str
    rating: float
    comment: str
    category: str = "general"
    period: Optional[str] = None
    is_visible_to_employee: bool = True

    @field_validator("rating")
    @classmethod
    def validate_rating(cls, v):
        if not (1.0 <= v <= 5.0):
            raise ValueError("Rating must be between 1.0 and 5.0")
        return round(v, 1)

    @field_validator("category")
    @classmethod
    def validate_category(cls, v):
        allowed = {"general", "performance", "skills", "attitude"}
        if v not in allowed:
            raise ValueError(f"Category must be one of: {allowed}")
        return v


class FeedbackUpdate(BaseModel):
    rating: Optional[float] = None
    comment: Optional[str] = None
    category: Optional[str] = None
    is_visible_to_employee: Optional[bool] = None


class FeedbackResponse(BaseModel):
    id: str
    employee_id: str
    given_by: str
    rating: float
    comment: str
    category: str
    period: Optional[str] = None
    is_visible_to_employee: bool
    created_at: datetime
    reviewer_name: Optional[str] = None
    employee_name: Optional[str] = None

    model_config = {"from_attributes": True}


# ── Skill Experience ─────────────────────────────────────────────────────────

STRENGTH_LABELS = {1: "Beginner", 2: "Intermediate", 3: "Advanced", 4: "Expert"}


class SkillExperienceCreate(BaseModel):
    skill_name: str
    years_experience: float = 0.0
    strength_level: int = 1

    @field_validator("strength_level")
    @classmethod
    def validate_strength(cls, v):
        if v not in (1, 2, 3, 4):
            raise ValueError("Strength level must be 1 (Beginner), 2 (Intermediate), 3 (Advanced), or 4 (Expert)")
        return v


class SkillExperienceUpdate(BaseModel):
    years_experience: Optional[float] = None
    strength_level: Optional[int] = None


class SkillExperienceResponse(BaseModel):
    id: str
    employee_id: str
    skill_name: str
    years_experience: float
    strength_level: int
    strength_label: str

    model_config = {"from_attributes": True}
