from fastapi import APIRouter, HTTPException, Depends
from typing import List, Optional
from pydantic import BaseModel
from db import get_supabase_client
import logging
from datetime import datetime

logger = logging.getLogger(__name__)
router = APIRouter()

# Pydantic models for request/response
class CreateBookingRequest(BaseModel):
    user_id: str
    equipment_id: str
    quantity: int
    pickup_date: str
    pickup_time: str
    return_date: str
    return_time: str
    request_id: Optional[str] = None

class UpdateBookingStatusRequest(BaseModel):
    status: str  # "checked-out", "returned"

class EquipmentInfo(BaseModel):
    name: str
    image_url: Optional[str] = None
    category_id: str

class ProfileInfo(BaseModel):
    full_name: str
    email: str

class BookingResponse(BaseModel):
    id: str
    user_id: str
    equipment_id: str
    quantity: int
    pickup_date: str
    pickup_time: str
    return_date: str
    return_time: str
    status: str
    request_id: Optional[str] = None
    actual_return_date: Optional[str] = None
    actual_return_time: Optional[str] = None
    created_at: str
    updated_at: str
    equipment: Optional[EquipmentInfo] = None
    profiles: Optional[ProfileInfo] = None

@router.post("/bookings", response_model=BookingResponse)
async def create_booking(booking_data: CreateBookingRequest):
    """Create a new booking request (status: 'request')"""
    try:
        client = get_supabase_client()
        
        # First, check if equipment exists and is available
        equipment_result = client.table("equipment").select("total_quantity, available_quantity").eq("id", booking_data.equipment_id).execute()
        
        if not equipment_result.data:
            raise HTTPException(status_code=404, detail="Equipment not found")
        
        equipment = equipment_result.data[0]
        
        # Check if requested quantity is available
        if booking_data.quantity > equipment["available_quantity"]:
            raise HTTPException(
                status_code=400, 
                detail=f"Requested quantity ({booking_data.quantity}) exceeds available quantity ({equipment['available_quantity']})"
            )
        
        # Prepare booking data
        booking_insert_data = {
            "user_id": booking_data.user_id,
            "equipment_id": booking_data.equipment_id,
            "quantity": booking_data.quantity,
            "pickup_date": booking_data.pickup_date,
            "pickup_time": booking_data.pickup_time,
            "return_date": booking_data.return_date,
            "return_time": booking_data.return_time,
            "status": "reserved"
        }
        
        # Only add request_id if it's provided and not empty
        if booking_data.request_id:
            booking_insert_data["request_id"] = booking_data.request_id
            
        booking_result = client.table("bookings").insert(booking_insert_data).execute()
        
        # Update equipment available quantity when booking is created
        if booking_result.data:
            new_available_quantity = equipment["available_quantity"] - booking_data.quantity
            client.table("equipment").update({
                "available_quantity": new_available_quantity
            }).eq("id", booking_data.equipment_id).execute()
        
        if booking_result.data:
            return booking_result.data[0]
        else:
            raise HTTPException(status_code=500, detail="Failed to create booking")
            
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error creating booking: {e}")
        raise HTTPException(status_code=500, detail="Failed to create booking")

@router.get("/bookings/user/{user_id}", response_model=List[BookingResponse])
async def get_user_bookings(user_id: str):
    """Get all bookings for a specific user"""
    try:
        client = get_supabase_client()
        
        result = client.table("bookings").select("""
            *,
            equipment(name, image_url, category_id)
        """).eq("user_id", user_id).order("created_at", desc=True).execute()
        
        return result.data if result.data else []
        
    except Exception as e:
        logger.error(f"Error fetching user bookings: {e}")
        raise HTTPException(status_code=500, detail="Failed to fetch user bookings")

@router.get("/bookings", response_model=List[BookingResponse])
async def get_all_bookings(status: Optional[str] = None):
    """Get all bookings (admin endpoint) - optionally filter by status"""
    try:
        client = get_supabase_client()
        
        query = client.table("bookings").select("""
            *,
            equipment(name, image_url, category_id),
            profiles!user_id(full_name, email)
        """).order("created_at", desc=True)
        
      
        
        if status:
            query = query.eq("status", status)
        
        result = query.execute()
        return result.data if result.data else []
        
    except Exception as e:
        logger.error(f"Error fetching all bookings: {e}")
        raise HTTPException(status_code=500, detail="Failed to fetch bookings")

@router.get("/bookings/{booking_id}", response_model=BookingResponse)
async def get_booking_by_id(booking_id: str):
    """Get a specific booking by ID"""
    try:
        client = get_supabase_client()
        
        result = client.table("bookings").select("""
            *,
            equipment(name, image_url, category_id),
            profiles!user_id(full_name, email)
        """).eq("id", booking_id).execute()
        
        if result.data:
            return result.data[0]
        else:
            raise HTTPException(status_code=404, detail="Booking not found")
            
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching booking {booking_id}: {e}")
        raise HTTPException(status_code=500, detail="Failed to fetch booking")

@router.patch("/bookings/{booking_id}/status")
async def update_booking_status(booking_id: str, status_data: UpdateBookingStatusRequest):
    """Update booking status (admin endpoint) - 'reserved', 'checked-out', or 'returned'"""
    try:
        client = get_supabase_client()
        
        # Validate status
        valid_statuses = ["reserved", "checked-out", "returned"]
        if status_data.status not in valid_statuses:
            raise HTTPException(
                status_code=400, 
                detail=f"Invalid status. Must be one of: {valid_statuses}"
            )
        
        # Get current booking
        booking_result = client.table("bookings").select("*").eq("id", booking_id).execute()
        
        if not booking_result.data:
            raise HTTPException(status_code=404, detail="Booking not found")
        
        current_booking = booking_result.data[0]
        
        # Prepare update data
        update_data = {"status": status_data.status}
        
        # If marking as returned, set actual return date/time
        if status_data.status == "returned":
            update_data["actual_return_date"] = datetime.now().strftime("%Y-%m-%d")
            update_data["actual_return_time"] = datetime.now().strftime("%H:%M:%S")
        
        # If changing back to reserved, clear actual return date/time
        if status_data.status == "reserved":
            update_data["actual_return_date"] = None
            update_data["actual_return_time"] = None
        
        # Update booking status
        result = client.table("bookings").update(update_data).eq("id", booking_id).execute()
        
        if result.data:
            # Handle equipment quantity changes based on status transitions
            equipment_result = client.table("equipment").select("available_quantity").eq("id", current_booking["equipment_id"]).execute()
            
            if equipment_result.data:
                current_available = equipment_result.data[0]["available_quantity"]
                
                # If changing to 'returned', increase available quantity back
                if status_data.status == "returned":
                    new_available = current_available + current_booking["quantity"]
                    client.table("equipment").update({
                        "available_quantity": new_available
                    }).eq("id", current_booking["equipment_id"]).execute()
                
                # If changing back to 'reserved', decrease available quantity
                elif status_data.status == "reserved" and current_booking["status"] in ["checked-out", "returned"]:
                    new_available = current_available - current_booking["quantity"]
                    if new_available >= 0:  # Ensure we don't go negative
                        client.table("equipment").update({
                            "available_quantity": new_available
                        }).eq("id", current_booking["equipment_id"]).execute()
                    else:
                        raise HTTPException(
                            status_code=400, 
                            detail="Cannot change to reserved: insufficient available quantity"
                        )
            
            return {"message": f"Booking status updated to {status_data.status}", "booking": result.data[0]}
        else:
            raise HTTPException(status_code=500, detail="Failed to update booking status")
            
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error updating booking status: {e}")
        raise HTTPException(status_code=500, detail="Failed to update booking status")

@router.patch("/bookings/{booking_id}/checkout")
async def checkout_booking(booking_id: str):
    """Check out a reserved booking (change status to 'checked-out')"""
    try:
        client = get_supabase_client()
        
        # Get current booking
        booking_result = client.table("bookings").select("*").eq("id", booking_id).execute()
        
        if not booking_result.data:
            raise HTTPException(status_code=404, detail="Booking not found")
        
        current_booking = booking_result.data[0]
        
        # Only allow checkout if status is 'reserved'
        if current_booking["status"] != "reserved":
            raise HTTPException(
                status_code=400, 
                detail="Only reserved bookings can be checked out"
            )
        
        # Update booking status to 'checked-out'
        result = client.table("bookings").update({
            "status": "checked-out"
        }).eq("id", booking_id).execute()
        
        if result.data:
            return {"message": "Booking checked out successfully", "booking": result.data[0]}
        else:
            raise HTTPException(status_code=500, detail="Failed to check out booking")
            
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error checking out booking: {e}")
        raise HTTPException(status_code=500, detail="Failed to check out booking")

@router.delete("/bookings/{booking_id}")
async def cancel_booking(booking_id: str):
    """Cancel a booking (only if status is 'request')"""
    try:
        client = get_supabase_client()
        
        # Get current booking
        booking_result = client.table("bookings").select("*").eq("id", booking_id).execute()
        
        if not booking_result.data:
            raise HTTPException(status_code=404, detail="Booking not found")
        
        current_booking = booking_result.data[0]
        
        # Only allow cancellation if status is 'request' or 'reserved'
        if current_booking["status"] not in ["request", "reserved"]:
            raise HTTPException(
                status_code=400, 
                detail="Only bookings with 'request' or 'reserved' status can be cancelled"
            )
        
        # Restore equipment quantity before deleting booking
        equipment_result = client.table("equipment").select("available_quantity").eq("id", current_booking["equipment_id"]).execute()
        if equipment_result.data:
            current_available = equipment_result.data[0]["available_quantity"]
            new_available = current_available + current_booking["quantity"]
            
            client.table("equipment").update({
                "available_quantity": new_available
            }).eq("id", current_booking["equipment_id"]).execute()
        
        # Delete the booking
        client.table("bookings").delete().eq("id", booking_id).execute()
        
        return {"message": "Booking cancelled successfully"}
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error cancelling booking: {e}")
        raise HTTPException(status_code=500, detail="Failed to cancel booking")

@router.get("/bookings/stats/summary")
async def get_booking_stats():
    """Get booking statistics (admin endpoint)"""
    try:
        client = get_supabase_client()
        
        # Get counts by status
        stats_result = client.table("bookings").select("status").execute()
        
        if not stats_result.data:
            return {
                "total_bookings": 0,
                "by_status": {
                    "request": 0,
                    "checked-out": 0,
                    "returned": 0
                }
            }
        
        # Count by status
        status_counts = {}
        for booking in stats_result.data:
            status = booking["status"]
            status_counts[status] = status_counts.get(status, 0) + 1
        
        return {
            "total_bookings": len(stats_result.data),
            "by_status": {
                "request": status_counts.get("request", 0),
                "checked-out": status_counts.get("checked-out", 0),
                "returned": status_counts.get("returned", 0)
            }
        }
        
    except Exception as e:
        logger.error(f"Error fetching booking stats: {e}")
        raise HTTPException(status_code=500, detail="Failed to fetch booking statistics")
