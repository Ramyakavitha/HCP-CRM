import sys
import os

# Ensure the backend directory is in python path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from database import init_db
from routers.hcps import router as hcps_router
from routers.interactions import router as interactions_router
from routers.chat import router as chat_router

app = FastAPI(
    title="HCP CRM AI-First Backend",
    description="Backend API with LangGraph + SQLite database integration",
    version="1.0.0"
)

# CORS Configuration
origins = [
    "http://localhost:3000",
    "http://localhost:5173",
    "http://127.0.0.1:3000",
    "http://127.0.0.1:5173",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize database on startup
@app.on_event("startup")
def startup_event():
    init_db()

# Routers
app.include_router(hcps_router)
app.include_router(interactions_router)
app.include_router(chat_router)

@app.get("/health", tags=["health"])
def health_check():
    return {"status": "ok", "timestamp": "2026-07-08T18:25:12"}

@app.get("/", tags=["root"])
def read_root():
    return {"message": "HCP CRM AI-First Backend is online. API endpoints available under /api/"}