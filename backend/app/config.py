import os
import json
from pydantic_settings import BaseSettings

CONFIG_JSON_PATH = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "config", "system_config.json"))

def load_json_config():
    if os.path.exists(CONFIG_JSON_PATH):
        try:
            with open(CONFIG_JSON_PATH, "r") as f:
                return json.load(f)
        except Exception as e:
            print(f"Error loading system_config.json: {e}")
    return {}

_json_cfg = load_json_config()

class Settings(BaseSettings):
    PROJECT_NAME: str = _json_cfg.get("project_name", "Smart Patient Safety Monitoring System")
    API_V1_STR: str = "/api/v1"
    
    # Server configuration
    HOST: str = "0.0.0.0"
    PORT: int = 8000
    
    # Database Configuration
    DATABASE_URL: str = os.getenv(
        "DATABASE_URL", 
        "sqlite:///./patient_safety.db"
    )
    
    # Firebase configuration
    FIREBASE_CREDENTIALS_PATH: str = os.getenv("FIREBASE_CREDENTIALS_PATH", "")
    
    # Alert configurations (defaults loaded from JSON)
    BED_EXIT_DURATION_SEC: float = float(_json_cfg.get("bed_exit_duration_sec", 2.0))
    OXYGEN_MASK_REMOVAL_DURATION_SEC: float = float(_json_cfg.get("oxygen_mask_removal_duration_sec", 5.0))
    IV_TOUCH_WARNING_SEC: float = float(_json_cfg.get("iv_touch_warning_sec", 2.0))
    
    # IV Configuration
    IV_HAND: str = _json_cfg.get("iv_config", {}).get("iv_hand", "left")
    IV_ROI_MARGIN: float = float(_json_cfg.get("iv_config", {}).get("iv_roi_margin", 0.15))
    
    # Camera / Processing configuration
    FPS_TARGET: int = int(_json_cfg.get("fps_target", 30))
    SIMULATION_MODE: bool = bool(_json_cfg.get("simulation_mode", False))
    
    DEFAULT_BED_ROI: list = _json_cfg.get("default_bed_roi", [
        (0.2, 0.3),
        (0.8, 0.3),
        (0.8, 0.8),
        (0.2, 0.8)
    ])

    class Config:
        case_sensitive = True

settings = Settings()

def save_config_to_json(updates: dict):
    """Saves updated settings back to config/system_config.json."""
    current = load_json_config()
    current.update(updates)
    try:
        os.makedirs(os.path.dirname(CONFIG_JSON_PATH), exist_ok=True)
        with open(CONFIG_JSON_PATH, "w") as f:
            json.dump(current, f, indent=2)
        print("Updated system_config.json successfully.")
    except Exception as e:
        print(f"Failed to save system_config.json: {e}")

