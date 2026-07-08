import os
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    PROJECT_NAME: str = "Smart Patient Safety Monitoring System"
    API_V1_STR: str = "/api/v1"
    
    # Server configuration
    HOST: str = "0.0.0.0"
    PORT: int = 8000
    
    # Database Configuration
    # Fallback to SQLite in the workspace, or connect to PostgreSQL via DATABASE_URL
    DATABASE_URL: str = os.getenv(
        "DATABASE_URL", 
        "sqlite:///./patient_safety.db"
    )
    
    # Firebase configuration
    FIREBASE_CREDENTIALS_PATH: str = os.getenv("FIREBASE_CREDENTIALS_PATH", "")
    
    # Alert configurations
    BED_EXIT_DURATION_SEC: float = 2.0
    OXYGEN_MASK_REMOVAL_DURATION_SEC: float = 5.0
    
    # Camera / Processing configuration
    FPS_TARGET: int = 20
    SIMULATION_MODE: bool = False  # Set to False by default for real-time camera tracking
    
    # Default Bed ROI coordinates (normalized 0-1) for a single bed system
    # Format: list of (x, y) tuples representing the polygon vertices
    DEFAULT_BED_ROI: list = [
        (0.2, 0.3),  # Top-left
        (0.8, 0.3),  # Top-right
        (0.8, 0.8),  # Bottom-right
        (0.2, 0.8)   # Bottom-left
    ]

    class Config:
        case_sensitive = True

settings = Settings()
