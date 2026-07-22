import io
import time
from typing import Optional
from fastapi import HTTPException
import cloudinary
import cloudinary.uploader
from app.config import settings

# Configure Cloudinary credentials
cloudinary.config(
    cloud_name=settings.CLOUDINARY_CLOUD_NAME,
    api_key=settings.CLOUDINARY_API_KEY,
    api_secret=settings.CLOUDINARY_API_SECRET,
    secure=True
)

def upload_pdf_to_cloudinary(file_bytes: bytes, filename: str) -> str:
    """
    Uploads a PDF presentation to Cloudinary using resource_type="auto".
    Handles PDFs smoothly up to 100MB.
    """
    try:
        file_like = io.BytesIO(file_bytes)
        clean_name = filename.rsplit(".", 1)[0].replace(" ", "_")
        public_id = f"pdf_{clean_name}_{int(time.time())}"
        
        response = cloudinary.uploader.upload(
            file_like,
            resource_type="auto",
            folder="fyp_pdfs",
            public_id=public_id
        )
        return response.get("secure_url", "")
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Cloudinary PDF upload failed: {str(e)}"
        )

def extract_public_id(url: str) -> Optional[str]:
    """Helper to extract public_id from a Cloudinary URL."""
    if not url or "/upload/" not in url:
        return None
    try:
        parts = url.split("/upload/")
        path_after_upload = parts[1]
        path_segments = path_after_upload.split("/")
        
        # Remove version prefix (e.g., 'v1784660162')
        if path_segments[0].startswith("v") and path_segments[0][1:].isdigit():
            public_id_with_ext = "/".join(path_segments[1:])
        else:
            public_id_with_ext = "/".join(path_segments)
            
        # Strip file extension if present
        if "." in public_id_with_ext:
            return public_id_with_ext.rsplit(".", 1)[0]
        return public_id_with_ext
    except Exception:
        return None

def delete_file_from_cloudinary(url: str, resource_type: str = "auto") -> bool:
    """Deletes an asset from Cloudinary using its secure URL."""
    public_id = extract_public_id(url)
    if not public_id:
        return False
    try:
        res = cloudinary.uploader.destroy(public_id, resource_type=resource_type)
        if res.get("result") != "ok":
            # Retry with resource_type image or raw if auto didn't match
            res = cloudinary.uploader.destroy(public_id, resource_type="image")
            if res.get("result") != "ok":
                res = cloudinary.uploader.destroy(public_id, resource_type="raw")
        return res.get("result") == "ok"
    except Exception as e:
        print(f"Cloudinary deletion failed for {public_id}: {str(e)}")
        return False
