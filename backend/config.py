import os
from typing import Optional

class Settings:    
    # API Configuration
    API_V1_STR: str = "/api/v1"
    PROJECT_NAME: str = "School Inventory Management"
    
    # CORS Configuration
    BACKEND_CORS_ORIGINS: list = [
        "http://localhost:3000",  # Next.js dev server
        "http://localhost:3001",
        "http://127.0.0.1:3000",
        "http://127.0.0.1:3001",
    ]

settings = Settings()
