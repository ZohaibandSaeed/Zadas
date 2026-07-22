from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Form
from sqlmodel import Session, select, func
from app.database import get_session
from app.models import Project, Like, Comment
from app.schemas.project import ProjectResponse
from app.schemas.comment import CommentCreate, CommentResponse
from app.dependencies import verify_admin_token, verify_clerk_token, get_current_user_optional
from app.services.pdf_service import fetch_and_extract_pdf_text

router = APIRouter(
    prefix="/projects",
    tags=["Projects"]
)

@router.get("", response_model=List[ProjectResponse])
def list_projects(
    offset: int = 0,
    limit: int = 20,
    db: Session = Depends(get_session),
    current_user: Optional[dict] = Depends(get_current_user_optional)
):
    """
    Lists all project ideas, sorted by likes count (descending).
    Includes paging and dynamic check if current user liked the project.
    """
    query = (
        select(Project, func.count(Like.id).label("likes_count"))
        .outerjoin(Like, Project.id == Like.project_id)
        .group_by(Project.id)
        .order_by(func.count(Like.id).desc(), Project.created_at.desc())
        .offset(offset)
        .limit(limit)
    )
    
    results = db.exec(query).all()
    
    response = []
    user_clerk_id = current_user.get("sub") if current_user else None
    
    for project, likes_cnt in results:
        comments_cnt = db.exec(
            select(func.count(Comment.id)).where(Comment.project_id == project.id)
        ).first() or 0
        
        is_liked = False
        if user_clerk_id:
            user_like = db.exec(
                select(Like).where(Like.project_id == project.id, Like.user_clerk_id == user_clerk_id)
            ).first()
            is_liked = user_like is not None
            
        response.append(
            ProjectResponse(
                id=project.id,
                title=project.title,
                description=project.description,
                video_url=project.video_url,
                pdf_url=project.pdf_url,
                github_url=project.github_url,
                demo_url=project.demo_url,
                created_at=project.created_at,
                likes_count=likes_cnt,
                comments_count=comments_cnt,
                is_liked=is_liked
            )
        )
        
    return response

@router.get("/{project_id}", response_model=ProjectResponse)
def get_project(
    project_id: int,
    db: Session = Depends(get_session),
    current_user: Optional[dict] = Depends(get_current_user_optional)
):
    """Fetches full project details including like counts and logged-in user like status."""
    project = db.get(Project, project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
        
    likes_cnt = db.exec(
        select(func.count(Like.id)).where(Like.project_id == project_id)
    ).first() or 0
    
    comments_cnt = db.exec(
        select(func.count(Comment.id)).where(Comment.project_id == project_id)
    ).first() or 0
    
    is_liked = False
    user_clerk_id = current_user.get("sub") if current_user else None
    if user_clerk_id:
        user_like = db.exec(
            select(Like).where(Like.project_id == project_id, Like.user_clerk_id == user_clerk_id)
        ).first()
        is_liked = user_like is not None
        
    return ProjectResponse(
        id=project.id,
        title=project.title,
        description=project.description,
        video_url=project.video_url,
        pdf_url=project.pdf_url,
        github_url=project.github_url,
        demo_url=project.demo_url,
        created_at=project.created_at,
        likes_count=likes_cnt,
        comments_count=comments_cnt,
        is_liked=is_liked
    )

@router.post("", response_model=ProjectResponse)
async def create_project(
    title: str = Form(...),
    description: Optional[str] = Form(None),
    video_url: Optional[str] = Form(None),
    pdf_url: Optional[str] = Form(None),
    github_url: Optional[str] = Form(None),
    demo_url: Optional[str] = Form(None),
    db: Session = Depends(get_session),
    admin_payload: dict = Depends(verify_admin_token)
):
    """
    Creates a new project (Admin Only).
    Accepts text links for video presentation (YouTube) and PDF presentation slides (Google Drive).
    """
    clean_pdf_url = pdf_url.strip() if pdf_url else None
    extracted_text = fetch_and_extract_pdf_text(clean_pdf_url) if clean_pdf_url else None
    
    project = Project(
        title=title.strip(),
        description=description.strip() if description else None,
        video_url=video_url.strip() if video_url else None,
        pdf_url=clean_pdf_url,
        extracted_pdf_text=extracted_text,
        github_url=github_url.strip() if github_url else None,
        demo_url=demo_url.strip() if demo_url else None
    )
    
    db.add(project)
    db.commit()
    db.refresh(project)
    
    return ProjectResponse(
        id=project.id,
        title=project.title,
        description=project.description,
        video_url=project.video_url,
        pdf_url=project.pdf_url,
        github_url=project.github_url,
        demo_url=project.demo_url,
        created_at=project.created_at,
        likes_count=0,
        comments_count=0,
        is_liked=False
    )

@router.delete("/{project_id}")
def delete_project(
    project_id: int,
    db: Session = Depends(get_session),
    admin_payload: dict = Depends(verify_admin_token)
):
    """Deletes a project idea from the database instantly (Admin Only)."""
    project = db.get(Project, project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
        
    db.delete(project)
    db.commit()
    return {"message": f"Project {project_id} successfully deleted"}

@router.post("/{project_id}/like")
def toggle_like_project(
    project_id: int,
    db: Session = Depends(get_session),
    current_user: dict = Depends(verify_clerk_token)
):
    """Toggles student's like status on a project (Student Auth Required)."""
    project = db.get(Project, project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
        
    user_clerk_id = current_user.get("sub")
    
    existing_like = db.exec(
        select(Like).where(Like.project_id == project_id, Like.user_clerk_id == user_clerk_id)
    ).first()
    
    if existing_like:
        db.delete(existing_like)
        db.commit()
        liked = False
    else:
        new_like = Like(project_id=project_id, user_clerk_id=user_clerk_id)
        db.add(new_like)
        db.commit()
        liked = True
        
    likes_cnt = db.exec(
        select(func.count(Like.id)).where(Like.project_id == project_id)
    ).first() or 0
    
    return {"liked": liked, "likes_count": likes_cnt}

@router.post("/{project_id}/comment", response_model=CommentResponse)
def add_comment(
    project_id: int,
    payload: CommentCreate,
    db: Session = Depends(get_session),
    current_user: dict = Depends(verify_clerk_token)
):
    """Adds a new comment on a project (Student Auth Required)."""
    project = db.get(Project, project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
        
    user_clerk_id = current_user.get("sub")
    user_name = current_user.get("name") or current_user.get("email") or "Student"
    user_avatar = current_user.get("picture")
    
    comment = Comment(
        project_id=project_id,
        user_clerk_id=user_clerk_id,
        user_name=user_name,
        user_avatar=user_avatar,
        content=payload.content
    )
    
    db.add(comment)
    db.commit()
    db.refresh(comment)
    
    return comment

@router.get("/{project_id}/comments", response_model=List[CommentResponse])
def get_comments(
    project_id: int,
    db: Session = Depends(get_session)
):
    """Lists comments for a project."""
    project = db.get(Project, project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
        
    comments = db.exec(
        select(Comment).where(Comment.project_id == project_id).order_by(Comment.created_at.desc())
    ).all()
    
    return comments
