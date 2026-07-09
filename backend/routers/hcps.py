from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from typing import List
from database import get_db
import models
import schemas

router = APIRouter(
    prefix="/api/hcps",
    tags=["hcps"]
)

@router.get("", response_model=List[schemas.HCP])
def search_hcps(
    search: str = Query("", description="Search term for HCP name"),
    db: Session = Depends(get_db)
):
    """
    Search for HCPs in the database by name.
    """
    if not search:
        # Return all HCPs if search query is empty
        return db.query(models.HCP).all()
        
    # Case-insensitive substring match on HCP name
    query_str = f"%{search}%"
    results = db.query(models.HCP).filter(models.HCP.name.ilike(query_str)).all()
    return results
