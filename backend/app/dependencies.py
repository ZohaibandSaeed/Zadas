from datetime import datetime, timedelta
from typing import Optional
import jwt
from fastapi import HTTPException, Security, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from app.config import settings
from app.database import get_session
from sqlmodel import Session

# Token security schemes
security = HTTPBearer()

def create_admin_token(username: str) -> str:
    """Generates a secure HS256 JWT for the Admin panel session."""
    payload = {
        "sub": username,
        "role": "admin",
        "exp": datetime.utcnow() + timedelta(days=7) # Admin token valid for 7 days
    }
    return jwt.encode(payload, settings.JWT_SECRET, algorithm="HS256")

def verify_admin_token(credentials: HTTPAuthorizationCredentials = Security(security)) -> dict:
    """FastAPI dependency to verify Admin requests using local HS256 token verification."""
    token = credentials.credentials
    try:
        payload = jwt.decode(token, settings.JWT_SECRET, algorithms=["HS256"])
        if payload.get("role") != "admin":
            raise HTTPException(status_code=403, detail="Forbidden: Admin access required")
        return payload
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Admin session expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid admin session token")

def verify_clerk_token(credentials: HTTPAuthorizationCredentials = Security(security)) -> dict:
    """FastAPI dependency to verify Student requests using Clerk's public RS256 token verification."""
    token = credentials.credentials
    
    if not settings.CLERK_JWT_KEY or "BEGIN PUBLIC KEY" not in settings.CLERK_JWT_KEY:
        # Development mode bypass or warning if key not set
        raise HTTPException(
            status_code=500, 
            detail="Clerk public key is not configured on the server. Please set CLERK_JWT_KEY."
        )

    try:
        # Load the PEM key from settings, replacing literal \n with newlines
        pem_key = settings.CLERK_JWT_KEY.replace("\\n", "\n")
        
        # Verify the JWT using PyJWT (signature and expiration are verified automatically)
        payload = jwt.decode(
            token,
            pem_key,
            algorithms=["RS256"],
            options={"verify_aud": False} # Clerk uses dynamic client audiences; verify_aud is off by default
        )
        return payload
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Session expired, please log in again")
    except jwt.InvalidTokenError as e:
        raise HTTPException(status_code=401, detail=f"Unauthorized session: {str(e)}")

def get_current_user_optional(credentials: Optional[HTTPAuthorizationCredentials] = Depends(HTTPBearer(auto_error=False))) -> Optional[dict]:
    """Dependency to optionally get the logged-in student user without failing if they are not authenticated."""
    if not credentials:
        return None
    try:
        token = credentials.credentials
        if not settings.CLERK_JWT_KEY or "BEGIN PUBLIC KEY" not in settings.CLERK_JWT_KEY:
            return None
        pem_key = settings.CLERK_JWT_KEY.replace("\\n", "\n")
        payload = jwt.decode(token, pem_key, algorithms=["RS256"], options={"verify_aud": False})
        return payload
    except Exception:
        return None
