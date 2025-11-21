from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from config import settings
import logging
from dotenv import load_dotenv
from api.equipment import router as equipment_router
from api.bookings import router as bookings_router
from api.profile import router as profile_router

# Load environment variables
load_dotenv(".env")

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(
    title=settings.PROJECT_NAME,
    description="School Inventory Management System API",
    version="1.0.0"
)

# Add CORS middleware
# Update CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",  
        "http://127.0.0.1:3000",
        "https://yourproductiondomain.com",  
    ],  
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    allow_headers=["*"],
)

# Include routers
app.include_router(equipment_router, prefix="/api/v1", tags=["equipment"])
app.include_router(bookings_router, prefix="/api/v1", tags=["bookings"])
app.include_router(profile_router, prefix="/api/v1", tags=["profiles"])

@app.get("/")
def root():
    return {
        "message": "School Inventory Management API is running ✅",
        "version": "1.0.0",
        "docs": "/docs",
        "endpoints": {
            "equipment": {
                "get_all": "/api/v1/equipment",
                "get_by_id": "/api/v1/equipment/{equipment_id}",
                "check_availability": "/api/v1/equipment/{equipment_id}/availability"
            },
            "bookings": {
                "create": "/api/v1/bookings",
                "get_user_bookings": "/api/v1/bookings/user/{user_id}",
                "get_all": "/api/v1/bookings",
                "get_by_id": "/api/v1/bookings/{booking_id}",
                "update_status": "/api/v1/bookings/{booking_id}/status",
                "cancel": "/api/v1/bookings/{booking_id}",
                "stats": "/api/v1/bookings/stats/summary"
            },
            "profiles": {
                "create": "/api/v1/profiles",
                "get_by_id": "/api/v1/profiles/{profile_id}",
                "get_by_email": "/api/v1/profiles/email/{email}",
                "get_all": "/api/v1/profiles",
                "update": "/api/v1/profiles/{profile_id}",
                "delete": "/api/v1/profiles/{profile_id}",
                "get_bookings": "/api/v1/profiles/{profile_id}/bookings",
                "stats": "/api/v1/profiles/stats/summary"
            }
        }
    }