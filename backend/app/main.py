from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.config import settings
from app.database import engine, Base
from app.routes import auth, patients, sessions, analytics

# Automatically create all tables on startup (especially useful for local SQLite prototyping)
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title=settings.PROJECT_NAME,
    description="Backend API for PhysioTrack AI - Physiotherapy Hand Rotation Monitoring application.",
    version="1.0.0"
)

# Configure CORS to allow frontend web client interaction (essential for local prototyping)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Permits all origins for mock testing; scope down in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers under prefix
app.include_router(auth.router, prefix=settings.API_V1_STR)
app.include_router(patients.router, prefix=settings.API_V1_STR)
app.include_router(sessions.router, prefix=settings.API_V1_STR)
app.include_router(analytics.router, prefix=settings.API_V1_STR)

@app.get("/", tags=["Root"])
def read_root():
    return {
        "status": "online",
        "app_name": settings.PROJECT_NAME,
        "version": "1.0.0",
        "docs_url": "/docs"
    }
