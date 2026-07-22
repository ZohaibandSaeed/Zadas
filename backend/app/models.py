from datetime import datetime
from typing import Optional, List
from sqlmodel import SQLModel, Field, Relationship

class Admin(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    username: str = Field(unique=True, index=True)
    password_hash: str
    created_at: datetime = Field(default_factory=datetime.utcnow)

class Project(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    title: str = Field(index=True)
    description: Optional[str] = Field(default=None)
    video_url: Optional[str] = Field(default=None)
    pdf_url: Optional[str] = Field(default=None)
    extracted_pdf_text: Optional[str] = Field(default=None)
    github_url: Optional[str] = Field(default=None)
    demo_url: Optional[str] = Field(default=None)
    created_at: datetime = Field(default_factory=datetime.utcnow)

    # Relationships
    likes: List["Like"] = Relationship(back_populates="project", cascade_delete=True)
    comments: List["Comment"] = Relationship(back_populates="project", cascade_delete=True)

class Like(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    project_id: int = Field(foreign_key="project.id", index=True)
    user_clerk_id: str = Field(index=True)
    created_at: datetime = Field(default_factory=datetime.utcnow)

    # Relationship back to project
    project: Optional[Project] = Relationship(back_populates="likes")

class Comment(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    project_id: int = Field(foreign_key="project.id", index=True)
    user_clerk_id: str = Field(index=True)
    user_name: str
    user_avatar: Optional[str] = Field(default=None)
    content: str
    created_at: datetime = Field(default_factory=datetime.utcnow)

    # Relationship back to project
    project: Optional[Project] = Relationship(back_populates="comments")
