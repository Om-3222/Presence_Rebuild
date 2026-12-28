from functools import lru_cache

from supabase import Client, create_client

from app.core.config import settings


@lru_cache
def get_supabase() -> Client:
    # This client is server-side only. Never expose the service-role key to React.
    return create_client(settings.supabase_url, settings.supabase_service_role_key)
