"""
WorkSense.AI — FastAPI Backend Entry Point
Registers all routes and configures middleware.
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.config import settings
from app.database import create_tables

app = FastAPI(
    title=settings.APP_NAME,
    description="AI-powered employee task and performance tracking API",
    version="2.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
async def startup_event():
    create_tables()
    print(f"✅ {settings.APP_NAME} started — tables initialized")


# ── Core routes ───────────────────────────────────────────────────────────────
from app.routes.auth_routes import router as auth_router
from app.routes.employee_routes import router as employee_router
from app.routes.task_routes import router as task_router, project_router
from app.routes.attendance_routes import router as attendance_router
from app.routes.ai_routes import router as ai_router

# ── New enterprise routes ─────────────────────────────────────────────────────
from app.routes.feedback_routes import router as feedback_router, skill_router
from app.routes.leave_routes import router as leave_router
from app.routes.notification_routes import router as notification_router

PREFIX = "/api/v1"
app.include_router(auth_router, prefix=PREFIX)
app.include_router(employee_router, prefix=PREFIX)
app.include_router(task_router, prefix=PREFIX)
app.include_router(project_router, prefix=PREFIX)
app.include_router(attendance_router, prefix=PREFIX)
app.include_router(ai_router, prefix=PREFIX)
app.include_router(feedback_router, prefix=PREFIX)
app.include_router(skill_router, prefix=PREFIX)
app.include_router(leave_router, prefix=PREFIX)
app.include_router(notification_router, prefix=PREFIX)


@app.get("/")
def root():
    return {"message": f"{settings.APP_NAME} API v2.0", "docs": "/docs"}


@app.get("/health")
def health():
    return {"status": "healthy", "version": "2.0.0"}
