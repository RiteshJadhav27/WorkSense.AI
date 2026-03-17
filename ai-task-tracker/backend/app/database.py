"""
Database connection setup using SQLAlchemy.
Provides session factory and Base for model declarations.
"""
from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from app.config import settings

# Create SQLAlchemy engine
engine = create_engine(
    settings.DATABASE_URL,
    pool_pre_ping=True,       # Detect stale connections
    pool_size=10,             # Connection pool size
    max_overflow=20,          # Extra connections beyond pool_size
    echo=settings.DEBUG,      # Log SQL queries in debug mode
)

# Session factory — used in route dependencies
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Base class for all SQLAlchemy models
Base = declarative_base()


def get_db():
    """
    FastAPI dependency that provides a database session per request.
    Ensures the session is always closed after the request.
    """
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def create_tables():
    """Create all tables defined in models. Called on app startup."""
    # Import all models so Base knows about them
    from app.models import employee, task, attendance  # noqa: F401
    Base.metadata.create_all(bind=engine)
