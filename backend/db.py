from supabase import create_client, Client
import logging
import os
from dotenv import load_dotenv

load_dotenv(".env")

logger = logging.getLogger(__name__)

# Initialize Supabase client
supabase: Client = None

def get_supabase_client() -> Client:
    """Get Supabase client instance"""
    global supabase
    if supabase is None:
        supabase_url = os.getenv("SUPABASE_URL")
        supabase_key = os.getenv("SUPABASE_KEY")
        if not supabase_url or not supabase_key:
            raise ValueError("SUPABASE_URL and SUPABASE_KEY must be set in environment variables")
        
        supabase = create_client(supabase_url, supabase_key)
        logger.info("Supabase client initialized successfully")
    
    return supabase

