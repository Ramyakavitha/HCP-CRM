from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from database import get_db
import models
import schemas

router = APIRouter(
    prefix="/api/interactions",
    tags=["interactions"]
)

@router.get("", response_model=List[schemas.Interaction])
def list_interactions(db: Session = Depends(get_db)):
    """
    Get a list of all logged interactions, ordered by latest.
    """
    return db.query(models.Interaction).order_by(models.Interaction.created_at.desc()).all()

@router.get("/{interaction_id}", response_model=schemas.Interaction)
def get_interaction(interaction_id: int, db: Session = Depends(get_db)):
    """
    Get details of a single interaction by ID.
    """
    interaction = db.query(models.Interaction).filter(models.Interaction.id == interaction_id).first()
    if not interaction:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Interaction with ID {interaction_id} not found"
        )
    return interaction

@router.post("", response_model=schemas.Interaction, status_code=status.HTTP_201_CREATED)
def create_interaction(interaction_in: schemas.InteractionCreate, db: Session = Depends(get_db)):
    """
    Log a new interaction.
    """
    db_interaction = models.Interaction(**interaction_in.model_dump())
    db.add(db_interaction)
    db.commit()
    db.refresh(db_interaction)
    return db_interaction

@router.patch("/{interaction_id}", response_model=schemas.Interaction)
def update_interaction(
    interaction_id: int,
    interaction_in: schemas.InteractionUpdate,
    db: Session = Depends(get_db)
):
    """
    Update an existing interaction.
    """
    db_interaction = db.query(models.Interaction).filter(models.Interaction.id == interaction_id).first()
    if not db_interaction:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Interaction with ID {interaction_id} not found"
        )
    
    update_data = interaction_in.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(db_interaction, field, value)
        
    db.commit()
    db.refresh(db_interaction)
    return db_interaction

@router.delete("/{interaction_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_interaction(interaction_id: int, db: Session = Depends(get_db)):
    """
    Delete an interaction.
    """
    db_interaction = db.query(models.Interaction).filter(models.Interaction.id == interaction_id).first()
    if not db_interaction:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Interaction with ID {interaction_id} not found"
        )
    db.delete(db_interaction)
    db.commit()
    return None
