"""
AI-Powered Employee Task & Performance Tracking System — FastAPI Backend
Entry point: initializes the app, registers routes, and sets up middleware.
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.config import settings
from app.database import create_tables

# ── App initialization ────────────────────────────────────────────────────────
app = FastAPI(
    title=settings.APP_NAME,
    description="AI-powered employee task and performance tracking API",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

# ── CORS Middleware ───────────────────────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Startup: create DB tables ─────────────────────────────────────────────────
@app.on_event("startup")
async def startup_event():
    create_tables()
    print(f"✅ {settings.APP_NAME} started — tables initialized")


# ── Register routes ───────────────────────────────────────────────────────────
from app.routes.auth_routes import router as auth_router
from app.routes.employee_routes import router as employee_router
from app.routes.task_routes import router as task_router, project_router
from app.routes.attendance_routes import router as attendance_router
from app.routes.ai_routes import router as ai_router

app.include_router(auth_router, prefix="/api/v1")
app.include_router(employee_router, prefix="/api/v1")
app.include_router(task_router, prefix="/api/v1")
app.include_router(project_router, prefix="/api/v1")
app.include_router(attendance_router, prefix="/api/v1")
app.include_router(ai_router, prefix="/api/v1")


@app.get("/")
def root():
    return {"message": f"{settings.APP_NAME} API is running", "docs": "/docs"}


@app.get("/health")
def health_check():
    return {"status": "healthy", "version": "1.0.0"}
