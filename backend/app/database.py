from sqlmodel import create_engine, SQLModel, Session
from app.config import settings

# Adjust postgres scheme if necessary
db_url = settings.DATABASE_URL
if db_url and db_url.startswith("postgres://"):
    db_url = db_url.replace("postgres://", "postgresql://", 1)

if not db_url:
    raise ValueError("DATABASE_URL is not set in the environment or .env file.")

# Create SQLModel engine
engine = create_engine(
    db_url,
    echo=False, # Set to False for clean console logging
    pool_pre_ping=True, # Automatically reconnects dropped/idle SSL connections
)

def init_db():
    """Initializes the database, creating all tables."""
    # Import models to register them on SQLModel.metadata
    from app.models import Admin, Project, Like, Comment
    SQLModel.metadata.create_all(engine)

def get_session():
    """Dependency generator for database sessions."""
    with Session(engine) as session:
        yield session
