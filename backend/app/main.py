from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.database import init_db
from app.routers import admin, projects, chat

app = FastAPI(
    title="FYP Ideas Platform API",
    description="Backend API for managing and interacting with FYP ideas.",
    version="1.0.0"
)

# Configure CORS
# Allow strict origins for production (Netlify) and local development
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "https://zadas.netlify.app"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
def on_startup():
    # Initialize the database and create tables
    init_db()

# Include Routers
app.include_router(admin.router)
app.include_router(projects.router)
app.include_router(chat.router)

@app.get("/")
def read_root():
    return {"status": "ok", "message": "FYP Ideas Platform API is running"}
