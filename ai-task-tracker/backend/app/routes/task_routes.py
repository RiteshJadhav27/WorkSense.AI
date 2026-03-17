"""
Task management routes: CRUD, status updates, comments, project management.
"""
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_
from typing import Optional
from datetime import datetime, timezone
from app.database import get_db
from app.models.task import Task, TaskComment, Project, TeamMember
from app.models.employee import Employee
from app.schemas.task_schema import (
    TaskCreate, TaskUpdate, TaskResponse, TaskListResponse,
    TaskCommentCreate, TaskCommentResponse, ProjectCreate, ProjectResponse
)
from app.utils.auth_utils import get_current_employee, require_role
from app.services.notification_service import notify_task_assigned

router = APIRouter(prefix="/tasks", tags=["Tasks"])
project_router = APIRouter(prefix="/projects", tags=["Projects"])


def _build_task_response(task: Task, db: Session) -> dict:
    """Enrich task with assignee/creator names."""
    data = {c.name: getattr(task, c.name) for c in task.__table__.columns}
    data["comments"] = []

    if task.assigned_to:
        emp = db.query(Employee).filter(Employee.id == task.assigned_to).first()
        data["assignee_name"] = emp.name if emp else None
    else:
        data["assignee_name"] = None

    creator = db.query(Employee).filter(Employee.id == task.created_by).first()
    data["creator_name"] = creator.name if creator else None

    for comment in task.comments:
        author = db.query(Employee).filter(Employee.id == comment.author_id).first()
        data["comments"].append({
            **{c.name: getattr(comment, c.name) for c in comment.__table__.columns},
            "author_name": author.name if author else None,
        })

    return data


# ── Task Endpoints ───────────────────────────────────────────────────────────

@router.get("", response_model=TaskListResponse)
def list_tasks(
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=200),
    status: Optional[str] = Query(None),
    priority: Optional[str] = Query(None),
    assigned_to: Optional[str] = Query(None),
    project_id: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    current_user: Employee = Depends(get_current_employee),
):
    query = db.query(Task)

    # Employees only see their own tasks
    if current_user.role == "employee":
        query = query.filter(Task.assigned_to == current_user.id)

    if status:
        query = query.filter(Task.status == status)
    if priority:
        query = query.filter(Task.priority == priority)
    if assigned_to:
        query = query.filter(Task.assigned_to == assigned_to)
    if project_id:
        query = query.filter(Task.project_id == project_id)
    if search:
        query = query.filter(
            or_(Task.title.ilike(f"%{search}%"), Task.description.ilike(f"%{search}%"))
        )

    total = query.count()
    tasks = query.order_by(Task.created_at.desc()).offset((page - 1) * page_size).limit(page_size).all()

    return TaskListResponse(
        tasks=[_build_task_response(t, db) for t in tasks],
        total=total,
    )


@router.get("/{task_id}", response_model=TaskResponse)
def get_task(task_id: str, db: Session = Depends(get_db), _=Depends(get_current_employee)):
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return _build_task_response(task, db)


@router.post("", response_model=TaskResponse, status_code=201)
def create_task(
    payload: TaskCreate,
    db: Session = Depends(get_db),
    current_user: Employee = Depends(require_role("admin", "manager")),
):
    task = Task(
        **payload.model_dump(exclude_unset=True),
        created_by=current_user.id,
    )
    db.add(task)
    db.flush()

    # Notify assignee
    if task.assigned_to:
        notify_task_assigned(db, task, task.assigned_to)

    db.commit()
    db.refresh(task)
    return _build_task_response(task, db)


@router.put("/{task_id}", response_model=TaskResponse)
def update_task(
    task_id: str,
    payload: TaskUpdate,
    db: Session = Depends(get_db),
    current_user: Employee = Depends(get_current_employee),
):
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    # Employees can only update status/progress on their own tasks
    if current_user.role == "employee" and task.assigned_to != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to update this task")

    update_data = payload.model_dump(exclude_unset=True)

    # Auto-set timestamps based on status transitions
    if "status" in update_data:
        if update_data["status"] == "in_progress" and not task.started_at:
            task.started_at = datetime.now(timezone.utc)
        elif update_data["status"] == "completed" and not task.completed_at:
            task.completed_at = datetime.now(timezone.utc)
            update_data["progress_percentage"] = 100

    for field, value in update_data.items():
        setattr(task, field, value)

    db.commit()
    db.refresh(task)
    return _build_task_response(task, db)


@router.delete("/{task_id}", status_code=204)
def delete_task(
    task_id: str,
    db: Session = Depends(get_db),
    _=Depends(require_role("admin", "manager")),
):
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    db.delete(task)
    db.commit()


# ── Comments ─────────────────────────────────────────────────────────────────

@router.post("/{task_id}/comments", response_model=TaskCommentResponse, status_code=201)
def add_comment(
    task_id: str,
    payload: TaskCommentCreate,
    db: Session = Depends(get_db),
    current_user: Employee = Depends(get_current_employee),
):
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    comment = TaskComment(task_id=task_id, author_id=current_user.id, content=payload.content)
    db.add(comment)
    db.commit()
    db.refresh(comment)

    return {**{c.name: getattr(comment, c.name) for c in comment.__table__.columns}, "author_name": current_user.name}


# ── Dashboard Stats ───────────────────────────────────────────────────────────

@router.get("/stats/dashboard", response_model=dict)
def dashboard_stats(
    db: Session = Depends(get_db),
    current_user: Employee = Depends(get_current_employee),
):
    """Aggregate task statistics for the dashboard."""
    query = db.query(Task)
    if current_user.role == "employee":
        query = query.filter(Task.assigned_to == current_user.id)

    tasks = query.all()
    return {
        "total": len(tasks),
        "todo": sum(1 for t in tasks if t.status == "todo"),
        "in_progress": sum(1 for t in tasks if t.status == "in_progress"),
        "review": sum(1 for t in tasks if t.status == "review"),
        "completed": sum(1 for t in tasks if t.status == "completed"),
        "high_priority": sum(1 for t in tasks if t.priority in ("high", "critical")),
    }


# ── Project endpoints ─────────────────────────────────────────────────────────

@project_router.post("", response_model=ProjectResponse, status_code=201)
def create_project(
    payload: ProjectCreate,
    db: Session = Depends(get_db),
    current_user: Employee = Depends(require_role("admin", "manager")),
):
    project = Project(**payload.model_dump(exclude_unset=True), created_by=current_user.id)
    db.add(project)
    db.commit()
    db.refresh(project)
    return project


@project_router.get("", response_model=list)
def list_projects(db: Session = Depends(get_db), _=Depends(get_current_employee)):
    return db.query(Project).all()


@project_router.post("/{project_id}/members")
def add_team_member(
    project_id: str,
    employee_id: str,
    role_in_project: Optional[str] = None,
    db: Session = Depends(get_db),
    _=Depends(require_role("admin", "manager")),
):
    member = TeamMember(project_id=project_id, employee_id=employee_id, role_in_project=role_in_project)
    db.add(member)
    db.commit()
    return {"message": "Team member added"}
