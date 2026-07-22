from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from typing import List, Optional
from sqlmodel import Session
from app.database import get_session
from app.models import Project
from app.dependencies import verify_clerk_token
from app.config import settings
from google import genai

router = APIRouter(
    prefix="/projects",
    tags=["Chat"]
)

class ChatMessage(BaseModel):
    role: str # "user" or "model"
    content: str

class ChatRequest(BaseModel):
    message: str
    history: List[ChatMessage] = []

@router.post("/{project_id}/chat")
async def chat_with_project(
    project_id: int,
    payload: ChatRequest,
    db: Session = Depends(get_session),
    current_user: dict = Depends(verify_clerk_token)
):
    project = db.get(Project, project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
        
    # Build System Instruction context using project details and parsed PDF text
    system_prompt = (
        f"You are an expert AI mentor guiding a student about the final year project idea: '{project.title}'.\n"
        f"Project Description:\n{project.description or 'No description provided.'}\n\n"
    )
    if project.extracted_pdf_text:
        system_prompt += f"Extracted Presentation Slides Context:\n{project.extracted_pdf_text[:10000]}\n\n"
        
    system_prompt += (
        "Answer the student's questions accurately, briefly, and strictly to-the-point.\n"
        "Keep your response very short, ideally 1-3 sentences or a quick couple of bullet points.\n"
        "Do not provide long explanations or generic introductions. Get straight to the answer."
    )
    
    try:
        # Initialize Gemini Client
        client = genai.Client(api_key=settings.GEMINI_API_KEY)
        
        # Prepare content list matching Gemini SDK expected payload
        contents = []
        for h in payload.history:
            role_type = "user" if h.role == "user" else "model"
            contents.append({"role": role_type, "parts": [{"text": h.content}]})
            
        # Add current user message
        contents.append({"role": "user", "parts": [{"text": payload.message}]})
        
        response = client.models.generate_content(
            model='gemini-2.5-flash',
            contents=contents,
            config={"system_instruction": system_prompt}
        )
        return {"response": response.text}
        
    except Exception as e:
        print(f"Gemini API invocation failed: {str(e)}")
        raise HTTPException(
            status_code=424,
            detail="AI Mentor service is currently offline. Please configure a valid GEMINI_API_KEY in the backend server configuration."
        )
