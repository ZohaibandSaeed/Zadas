import io
import re
import requests
from pypdf import PdfReader

def extract_text_from_pdf_bytes(file_bytes: bytes) -> str:
    """Extracts text content from raw PDF bytes using pypdf."""
    try:
        pdf_file = io.BytesIO(file_bytes)
        reader = PdfReader(pdf_file)
        text_content = []
        
        max_pages = min(len(reader.pages), 15)
        for i in range(max_pages):
            page = reader.pages[i]
            page_text = page.extract_text()
            if page_text:
                text_content.append(page_text)
                
        return "\n".join(text_content)
    except Exception as e:
        print(f"PDF bytes extraction error: {str(e)}")
        return ""

def extract_drive_file_id(url: str) -> str:
    """Extracts Google Drive File ID from various shareable URL formats."""
    if not url:
        return ""
    
    # Match /file/d/FILE_ID/
    match = re.search(r'/file/d/([a-zA-Z0-9_-]+)', url)
    if match:
        return match.group(1)
        
    # Match id=FILE_ID
    match = re.search(r'[?&]id=([a-zA-Z0-9_-]+)', url)
    if match:
        return match.group(1)
        
    return ""

def fetch_and_extract_pdf_text(pdf_url: str) -> str:
    """
    Attempts to fetch PDF from a Google Drive or direct URL and extract text for Gemini AI.
    Never throws exceptions.
    """
    if not pdf_url:
        return ""
        
    try:
        download_url = pdf_url
        drive_id = extract_drive_file_id(pdf_url)
        
        if drive_id:
            download_url = f"https://drive.google.com/uc?export=download&id={drive_id}"
            
        headers = {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
        }
        
        response = requests.get(download_url, headers=headers, timeout=10)
        if response.status_code == 200 and response.content:
            return extract_text_from_pdf_bytes(response.content)
            
    except Exception as e:
        print(f"Fetch PDF text error from {pdf_url}: {str(e)}")
        
    return ""
