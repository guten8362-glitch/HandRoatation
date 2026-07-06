import os
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    PROJECT_NAME: str = "PhysioTrack AI"
    API_V1_STR: str = "/api/v1"
    
    # JWT Auth Configuration
    # In a production system, this should be loaded securely from environment variables
    SECRET_KEY: str = os.getenv("SECRET_KEY", "supersecretkeyforphysiotrackai_poseestimator_2026")
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24  # 1 day
    
    # Database Configuration
    # Defaults to local SQLite file for immediate local developer execution, 
    # but points to postgres if configured.
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./physiotrack.db")

    class Config:
        case_sensitive = True

settings = Settings()
