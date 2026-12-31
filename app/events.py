"""Read-only event metadata for certificate management."""
from datetime import date

from fastapi import APIRouter, Depends
from pydantic import BaseModel, ConfigDict
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.models import Event

router = APIRouter(prefix="/events", tags=["events"])


class EventRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    year: int
    start_date: date
    end_date: date
    venue: str


@router.get("", response_model=list[EventRead])
def list_events(db: Session = Depends(get_db)):
    return db.scalars(select(Event).order_by(Event.year.desc(), Event.id)).all()
