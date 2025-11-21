from fastapi import APIRouter, HTTPException
from typing import List, Optional, Dict, Any
from pydantic import BaseModel
from db import get_supabase_client
import logging
import uuid
import json

logger = logging.getLogger(__name__)
router = APIRouter()

class EquipmentCreate(BaseModel):
    name: str
    description: str
    category_id: str  # Changed from 'category' to 'category_id'
    total_quantity: int
    image_url: str = None
    specifications: Optional[Dict[str, Any]] = None

class EquipmentUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    category_id: Optional[str] = None
    total_quantity: Optional[int] = None
    available_quantity: Optional[int] = None
    image_url: Optional[str] = None
    specifications: Optional[Dict[str, Any]] = None

@router.get("/equipment")
async def get_all_equipment():
    """Get all available equipment"""
    try:
        client = get_supabase_client()
        result = client.table("equipment").select("*").eq("status", "available").execute()
        
        if result.data:
            return {"equipment": result.data, "count": len(result.data)}
        else:
            return {"equipment": [], "count": 0}
            
    except Exception as e:
        logger.error(f"Error fetching equipment: {e}")
        raise HTTPException(status_code=500, detail="Failed to fetch equipment")

@router.get("/equipment/{equipment_id}")
async def get_equipment_by_id(equipment_id: str):
    """Get equipment by ID"""
    try:
        client = get_supabase_client()
        result = client.table("equipment").select("*").eq("id", equipment_id).execute()
        
        if result.data:
            return result.data[0]
        else:
            raise HTTPException(status_code=404, detail="Equipment not found")
            
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching equipment {equipment_id}: {e}")
        raise HTTPException(status_code=500, detail="Failed to fetch equipment")

@router.get("/equipment/{equipment_id}/availability")
async def check_equipment_availability(
    equipment_id: str, 
    pickup_date: str, 
    pickup_time: str,
    return_date: str, 
    return_time: str
):
    """Check equipment availability for a date and time range"""
    try:
        client = get_supabase_client()
        
        # Get equipment details
        equipment_result = client.table("equipment").select("total_quantity").eq("id", equipment_id).execute()
        
        if not equipment_result.data:
            raise HTTPException(status_code=404, detail="Equipment not found")
        
        total_quantity = equipment_result.data[0]["total_quantity"]
        
        # Get booked quantity for the date range
        # Check for overlapping bookings where:
        # - booking pickup is before our return AND
        # - booking return is after our pickup
        # - status is either 'reserved' or 'checked-out'
        bookings_result = client.table("bookings").select("quantity").eq("equipment_id", equipment_id).in_("status", ["reserved", "checked-out"]).or_(f"and(pickup_date.lte.{return_date},return_date.gte.{pickup_date})").execute()
        
        booked_quantity = sum(booking["quantity"] for booking in bookings_result.data) if bookings_result.data else 0
        available_quantity = max(0, total_quantity - booked_quantity)
        
        return {
            "equipment_id": equipment_id,
            "total_quantity": total_quantity,
            "booked_quantity": booked_quantity,
            "available_quantity": available_quantity,
            "pickup_date": pickup_date,
            "pickup_time": pickup_time,
            "return_date": return_date,
            "return_time": return_time
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error checking availability for equipment {equipment_id}: {e}")
        raise HTTPException(status_code=500, detail="Failed to check availability")

@router.post("/equipment")
async def create_equipment(equipment: EquipmentCreate):
    """Create new equipment"""
    try:
        client = get_supabase_client()
        
        # Generate UUID for equipment
        equipment_id = str(uuid.uuid4())
        
        # Prepare equipment data
        equipment_data = {
            "id": equipment_id,
            "name": equipment.name,
            "description": equipment.description,
            "category_id": equipment.category_id,  
            "total_quantity": equipment.total_quantity,
            "image_url": equipment.image_url,
            "specifications": json.dumps(equipment.specifications) if equipment.specifications else None,
            "status": "available"
        }
        
        # Set available_quantity to total_quantity initially
        equipment_data["available_quantity"] = equipment.total_quantity
        
        # Insert equipment into database
        result = client.table("equipment").insert(equipment_data).execute()
        
        if result.data:
            return {
                "message": "Equipment created successfully",
                "equipment": result.data[0]
            }
        else:
            raise HTTPException(status_code=500, detail="Failed to create equipment")
            
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error creating equipment: {e}")
        raise HTTPException(status_code=500, detail="Failed to create equipment")

@router.patch("/equipment/{equipment_id}")
async def update_equipment(equipment_id: str, equipment_data: EquipmentUpdate):
    """Update equipment (admin endpoint)"""
    try:
        client = get_supabase_client()
        
        # Check if equipment exists
        existing_equipment = client.table("equipment").select("*").eq("id", equipment_id).execute()
        
        if not existing_equipment.data:
            raise HTTPException(status_code=404, detail="Equipment not found")
        
        # Prepare update data (only include non-None values)
        update_data = {}
        for field, value in equipment_data.dict().items():
            if value is not None:
                if field == 'specifications' and isinstance(value, dict):
                    # Convert specifications dict to JSON string for storage
                    update_data[field] = json.dumps(value)
                else:
                    update_data[field] = value
        
        if not update_data:
            raise HTTPException(status_code=400, detail="No fields to update")
        
        # If total_quantity is being updated, ensure available_quantity doesn't exceed it
        if "total_quantity" in update_data:
            current_available = existing_equipment.data[0].get("available_quantity", 0)
            if update_data["total_quantity"] < current_available:
                raise HTTPException(
                    status_code=400, 
                    detail="Total quantity cannot be less than currently available quantity"
                )
        
        # Update equipment
        result = client.table("equipment").update(update_data).eq("id", equipment_id).execute()
        
        if result.data:
            return {
                "message": "Equipment updated successfully",
                "equipment": result.data[0]
            }
        else:
            raise HTTPException(status_code=500, detail="Failed to update equipment")
            
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error updating equipment {equipment_id}: {e}")
        raise HTTPException(status_code=500, detail="Failed to update equipment")

@router.delete("/equipment/{equipment_id}")
async def delete_equipment(equipment_id: str):
    """Delete equipment (admin endpoint)"""
    try:
        client = get_supabase_client()
        
        # Check if equipment exists
        existing_equipment = client.table("equipment").select("*").eq("id", equipment_id).execute()
        
        if not existing_equipment.data:
            raise HTTPException(status_code=404, detail="Equipment not found")
        
        # Check if equipment has any active bookings
        active_bookings = client.table("bookings").select("id").eq("equipment_id", equipment_id).in_("status", ["reserved", "checked-out"]).execute()
        
        if active_bookings.data:
            raise HTTPException(
                status_code=400, 
                detail="Cannot delete equipment with active bookings. Please handle all bookings first."
            )
        
        # Delete equipment
        client.table("equipment").delete().eq("id", equipment_id).execute()
        
        return {"message": "Equipment deleted successfully"}
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error deleting equipment {equipment_id}: {e}")
        raise HTTPException(status_code=500, detail="Failed to delete equipment")