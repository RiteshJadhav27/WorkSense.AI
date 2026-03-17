"""Pydantic schemas for Notifications."""
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime


class NotificationCreate(BaseModel):
    recipient_id: str
    title: str
    message: str
    notification_type: str = "system"
    entity_type: Optional[str] = None
    entity_id: Optional[str] = None


class NotificationResponse(BaseModel):
    id: str
    recipient_id: str
    title: str
    message: str
    notification_type: str
    entity_type: Optional[str] = None
    entity_id: Optional[str] = None
    is_read: bool
    read_at: Optional[datetime] = None
    created_at: datetime

    model_config = {"from_attributes": True}


class NotificationListResponse(BaseModel):
    notifications: List[NotificationResponse]
    total: int
    unread_count: int
