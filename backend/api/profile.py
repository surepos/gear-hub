from fastapi import APIRouter, HTTPException
from typing import List, Optional
from pydantic import BaseModel, EmailStr
from db import get_supabase_client
import logging

logger = logging.getLogger(__name__)
router = APIRouter()

# Pydantic models for request/response
class CreateProfileRequest(BaseModel):
    id: str  # Supabase user ID
    email: EmailStr
    full_name: str
    role: str = "student"  

class UpdateProfileRequest(BaseModel):
    full_name: Optional[str] = None
    role: Optional[str] = None

class ProfileResponse(BaseModel):
    id: str
    email: str
    full_name: str
    role: str
    created_at: str
    updated_at: str

@router.post("/profiles", response_model=ProfileResponse)
async def create_profile(profile_data: CreateProfileRequest):
    """Create a new user profile"""
    try:
        logger.info(f"Creating profile for: {profile_data.email}")
        client = get_supabase_client()
        
        # Validate role
        valid_roles = ["student", "teacher", "admin"]
        if profile_data.role not in valid_roles:
            raise HTTPException(
                status_code=400,
                detail=f"Invalid role. Must be one of: {valid_roles}"
            )
        
        # Check if profile already exists
        existing_profile = client.table("profiles").select("id").eq("email", profile_data.email).execute()
        
        if existing_profile.data:
            raise HTTPException(
                status_code=400,
                detail="Profile with this email already exists"
            )
        
        # Create profile
        logger.info(f"Inserting profile data: {profile_data.dict()}")
        profile_result = client.table("profiles").insert({
            "id": profile_data.id,
            "email": profile_data.email,
            "full_name": profile_data.full_name,
            "role": profile_data.role
        }).execute()
        
        logger.info(f"Profile result: {profile_result}")
        
        if profile_result.data:
            return profile_result.data[0]
        else:
            logger.error(f"Failed to create profile. Result: {profile_result}")
            raise HTTPException(status_code=500, detail="Failed to create profile")
            
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error creating profile: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to create profile: {str(e)}")

@router.get("/profiles/{profile_id}", response_model=ProfileResponse)
async def get_profile_by_id(profile_id: str):
    """Get a specific profile by ID"""
    try:
        client = get_supabase_client()
        
        result = client.table("profiles").select("*").eq("id", profile_id).execute()
        
        if result.data:
            return result.data[0]
        else:
            raise HTTPException(status_code=404, detail="Profile not found")
            
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching profile {profile_id}: {e}")
        raise HTTPException(status_code=500, detail="Failed to fetch profile")

@router.get("/profiles/email/{email}", response_model=ProfileResponse)
async def get_profile_by_email(email: str):
    """Get a profile by email address"""
    try:
        client = get_supabase_client()
        
        result = client.table("profiles").select("*").eq("email", email).execute()
        
        if result.data:
            return result.data[0]
        else:
            raise HTTPException(status_code=404, detail="Profile not found")
            
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching profile by email {email}: {e}")
        raise HTTPException(status_code=500, detail="Failed to fetch profile")

@router.get("/profiles", response_model=List[ProfileResponse])
async def get_all_profiles(role: Optional[str] = None):
    """Get all profiles (admin endpoint) - optionally filter by role"""
    try:
        client = get_supabase_client()
        
        query = client.table("profiles").select("*").order("created_at", desc=True)
        
        if role:
            query = query.eq("role", role)
        
        result = query.execute()
        return result.data if result.data else []
        
    except Exception as e:
        logger.error(f"Error fetching all profiles: {e}")
        raise HTTPException(status_code=500, detail="Failed to fetch profiles")

@router.patch("/profiles/{profile_id}", response_model=ProfileResponse)
async def update_profile(profile_id: str, profile_data: UpdateProfileRequest):
    """Update a profile (admin endpoint)"""
    try:
        client = get_supabase_client()
        
        # Check if profile exists
        existing_profile = client.table("profiles").select("*").eq("id", profile_id).execute()
        
        if not existing_profile.data:
            raise HTTPException(status_code=404, detail="Profile not found")
        
        # Validate role if provided
        if profile_data.role:
            valid_roles = ["student", "teacher", "admin"]
            if profile_data.role not in valid_roles:
                raise HTTPException(
                    status_code=400,
                    detail=f"Invalid role. Must be one of: {valid_roles}"
                )
        
        # Prepare update data (only include non-None values)
        update_data = {}
        if profile_data.full_name is not None:
            update_data["full_name"] = profile_data.full_name
        if profile_data.role is not None:
            update_data["role"] = profile_data.role
        
        if not update_data:
            raise HTTPException(status_code=400, detail="No fields to update")
        
        # Update profile
        result = client.table("profiles").update(update_data).eq("id", profile_id).execute()
        
        if result.data:
            return result.data[0]
        else:
            raise HTTPException(status_code=500, detail="Failed to update profile")
            
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error updating profile {profile_id}: {e}")
        raise HTTPException(status_code=500, detail="Failed to update profile")

@router.delete("/profiles/{profile_id}")
async def delete_profile(profile_id: str):
    """Delete a profile (admin endpoint)"""
    try:
        client = get_supabase_client()
        
        # Check if profile exists
        existing_profile = client.table("profiles").select("*").eq("id", profile_id).execute()
        
        if not existing_profile.data:
            raise HTTPException(status_code=404, detail="Profile not found")
        
        # Check if profile has any bookings
        bookings_result = client.table("bookings").select("id").eq("user_id", profile_id).execute()
        
        if bookings_result.data:
            raise HTTPException(
                status_code=400,
                detail="Cannot delete profile with existing bookings. Please handle bookings first."
            )
        
        # Delete profile
        client.table("profiles").delete().eq("id", profile_id).execute()
        
        return {"message": "Profile deleted successfully"}
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error deleting profile {profile_id}: {e}")
        raise HTTPException(status_code=500, detail="Failed to delete profile")

@router.get("/profiles/{profile_id}/bookings")
async def get_profile_bookings(profile_id: str):
    """Get all bookings for a specific profile"""
    try:
        client = get_supabase_client()
        
        # Check if profile exists
        profile_result = client.table("profiles").select("id").eq("id", profile_id).execute()
        
        if not profile_result.data:
            raise HTTPException(status_code=404, detail="Profile not found")
        
        # Get bookings with equipment details
        result = client.table("bookings").select("""
            *,
            equipment(name, image_url, category_id)
        """).eq("user_id", profile_id).order("created_at", desc=True).execute()
        
        return {
            "profile_id": profile_id,
            "bookings": result.data if result.data else [],
            "total_bookings": len(result.data) if result.data else 0
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching profile bookings: {e}")
        raise HTTPException(status_code=500, detail="Failed to fetch profile bookings")

@router.get("/profiles/stats/summary")
async def get_profile_stats():
    """Get profile statistics (admin endpoint)"""
    try:
        client = get_supabase_client()
        
        # Get all profiles
        profiles_result = client.table("profiles").select("role").execute()
        
        if not profiles_result.data:
            return {
                "total_profiles": 0,
                "by_role": {
                    "student": 0,
                    "teacher": 0,
                    "admin": 0
                }
            }
        
        # Count by role
        role_counts = {}
        for profile in profiles_result.data:
            role = profile["role"]
            role_counts[role] = role_counts.get(role, 0) + 1
        
        return {
            "total_profiles": len(profiles_result.data),
            "by_role": {
                "student": role_counts.get("student", 0),
                "teacher": role_counts.get("teacher", 0),
                "admin": role_counts.get("admin", 0)
            }
        }
        
    except Exception as e:
        logger.error(f"Error fetching profile stats: {e}")
        raise HTTPException(status_code=500, detail="Failed to fetch profile statistics")
