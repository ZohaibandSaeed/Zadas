from fastapi import APIRouter, HTTPException, Depends
from app.schemas.admin import AdminLogin, AdminToken
from app.config import settings
from app.dependencies import create_admin_token

router = APIRouter(
    prefix="/admin",
    tags=["Admin Authentication"]
)

@router.post("/login", response_model=AdminToken)
def admin_login(payload: AdminLogin):
    """Authenticates the administrator using configured credentials and returns a session JWT."""
    if payload.username != settings.ADMIN_USERNAME or payload.password != settings.ADMIN_PASSWORD:
        raise HTTPException(status_code=401, detail="Invalid admin credentials")
    
    token = create_admin_token(payload.username)
    return AdminToken(access_token=token, token_type="bearer")
