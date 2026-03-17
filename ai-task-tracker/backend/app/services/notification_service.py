"""
Notification service — creates in-app notifications for all system events.
Called by other route handlers after key actions.
"""
from sqlalchemy.orm import Session
from app.models.notification import Notification
from app.models.employee import Employee
from app.models.task import Task
from app.models.leave import LeaveRequest
from datetime import date, timedelta


def create_notification(
    db: Session,
    recipient_id: str,
    title: str,
    message: str,
    notification_type: str = "system",
    entity_type: str = None,
    entity_id: str = None,
) -> Notification:
    """Create and persist a single notification."""
    n = Notification(
        recipient_id=recipient_id,
        title=title,
        message=message,
        notification_type=notification_type,
        entity_type=entity_type,
        entity_id=entity_id,
    )
    db.add(n)
    db.flush()
    return n


def notify_task_assigned(db: Session, task: Task, assignee_id: str):
    """Notify an employee when a task is assigned to them."""
    create_notification(
        db, assignee_id,
        title="New Task Assigned",
        message=f"You have been assigned: '{task.title}'. Priority: {task.priority}.",
        notification_type="task_assigned",
        entity_type="task",
        entity_id=task.id,
    )


def notify_leave_decision(db: Session, leave: LeaveRequest, approved: bool, comment: str = None):
    """Notify employee when their leave is approved or rejected."""
    status_word = "approved" if approved else "rejected"
    msg = f"Your {leave.leave_type} leave request ({leave.start_date} → {leave.end_date}) has been {status_word}."
    if comment:
        msg += f" Note: {comment}"
    create_notification(
        db, leave.employee_id,
        title=f"Leave Request {status_word.capitalize()}",
        message=msg,
        notification_type="leave_update",
        entity_type="leave",
        entity_id=leave.id,
    )


def notify_feedback_received(db: Session, employee_id: str, reviewer_name: str, rating: float):
    """Notify employee when they receive feedback."""
    create_notification(
        db, employee_id,
        title="New Feedback Received",
        message=f"{reviewer_name} gave you a {rating:.1f}/5 performance review. Check your profile to read it.",
        notification_type="feedback",
        entity_type="feedback",
    )


def notify_manager_leave_request(db: Session, leave: LeaveRequest, employee_name: str, manager_id: str):
    """Notify manager when an employee submits a leave request."""
    create_notification(
        db, manager_id,
        title="Leave Request Pending Approval",
        message=f"{employee_name} has requested {leave.leave_type} leave from {leave.start_date} to {leave.end_date}.",
        notification_type="approval_needed",
        entity_type="leave",
        entity_id=leave.id,
    )


def generate_deadline_reminders(db: Session):
    """
    Called by a scheduled job or manually via admin endpoint.
    Creates deadline reminder notifications for tasks due in 1 and 3 days.
    Also creates overdue task alerts.
    """
    today = date.today()
    in_1_day = today + timedelta(days=1)
    in_3_days = today + timedelta(days=3)

    tasks = db.query(Task).filter(
        Task.status.in_(["todo", "in_progress", "review"]),
        Task.assigned_to.isnot(None),
    ).all()

    notifications_created = 0
    for task in tasks:
        if not task.deadline or not task.assigned_to:
            continue

        deadline_date = task.deadline.date() if hasattr(task.deadline, "date") else task.deadline

        # Overdue alert
        if deadline_date < today:
            # Check if we already created an overdue alert today
            existing = db.query(Notification).filter(
                Notification.recipient_id == task.assigned_to,
                Notification.entity_id == task.id,
                Notification.notification_type == "overdue_alert",
            ).first()
            if not existing:
                create_notification(
                    db, task.assigned_to,
                    title="⚠️ Overdue Task",
                    message=f"'{task.title}' was due on {deadline_date} and is still {task.status}.",
                    notification_type="overdue_alert",
                    entity_type="task",
                    entity_id=task.id,
                )
                notifications_created += 1

        # 1-day reminder
        elif deadline_date == in_1_day:
            create_notification(
                db, task.assigned_to,
                title="⏰ Task Due Tomorrow",
                message=f"'{task.title}' is due tomorrow ({deadline_date}). Current status: {task.status}.",
                notification_type="deadline_reminder",
                entity_type="task",
                entity_id=task.id,
            )
            notifications_created += 1

        # 3-day reminder
        elif deadline_date == in_3_days:
            create_notification(
                db, task.assigned_to,
                title="📅 Task Due in 3 Days",
                message=f"'{task.title}' is due on {deadline_date}.",
                notification_type="deadline_reminder",
                entity_type="task",
                entity_id=task.id,
            )
            notifications_created += 1

    db.commit()
    return {"notifications_created": notifications_created}
