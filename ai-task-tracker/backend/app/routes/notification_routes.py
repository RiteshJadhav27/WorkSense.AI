"""
Notification routes — retrieve and manage in-app notifications.
"""
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from datetime import datetime, timezone
from app.database import get_db
from app.models.notification import Notification
from app.schemas.notification_schema import NotificationResponse, NotificationListResponse
from app.utils.auth_utils import get_current_employee, require_role
from app.services.notification_service import generate_deadline_reminders

router = APIRouter(prefix="/notifications", tags=["Notifications"])


@router.get("", response_model=NotificationListResponse)
def list_notifications(
    unread_only: bool = Query(False),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_employee),
):
    """Get notifications for the current user."""
    query = db.query(Notification).filter(
        Notification.recipient_id == current_user.id
    )
    if unread_only:
        query = query.filter(Notification.is_read == False)

    total = query.count()
    unread_count = db.query(Notification).filter(
        Notification.recipient_id == current_user.id,
        Notification.is_read == False,
    ).count()

    notifications = query.order_by(
        Notification.created_at.desc()
    ).offset((page - 1) * page_size).limit(page_size).all()

    return NotificationListResponse(
        notifications=notifications,
        total=total,
        unread_count=unread_count,
    )


@router.put("/{notification_id}/read", response_model=NotificationResponse)
def mark_read(
    notification_id: str,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_employee),
):
    """Mark a single notification as read."""
    n = db.query(Notification).filter(
        Notification.id == notification_id,
        Notification.recipient_id == current_user.id,
    ).first()
    if not n:
        raise HTTPException(status_code=404, detail="Notification not found")

    n.is_read = True
    n.read_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(n)
    return n


@router.put("/read-all", status_code=200)
def mark_all_read(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_employee),
):
    """Mark all notifications as read for the current user."""
    db.query(Notification).filter(
        Notification.recipient_id == current_user.id,
        Notification.is_read == False,
    ).update({
        "is_read": True,
        "read_at": datetime.now(timezone.utc),
    })
    db.commit()
    return {"message": "All notifications marked as read"}


@router.delete("/{notification_id}", status_code=204)
def delete_notification(
    notification_id: str,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_employee),
):
    n = db.query(Notification).filter(
        Notification.id == notification_id,
        Notification.recipient_id == current_user.id,
    ).first()
    if not n:
        raise HTTPException(status_code=404, detail="Notification not found")
    db.delete(n)
    db.commit()


@router.post("/trigger-reminders", status_code=200)
def trigger_reminders(
    db: Session = Depends(get_db),
    _=Depends(require_role("admin")),
):
    """
    Admin-only: Manually trigger deadline reminders for all tasks.
    In production this would be called by a cron job.
    """
    result = generate_deadline_reminders(db)
    return result
