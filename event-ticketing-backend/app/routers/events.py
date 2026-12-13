from datetime import date, datetime, time, timezone
from decimal import Decimal
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Path, Query, Response
from sqlalchemy import func, select, update
from sqlalchemy.exc import IntegrityError

from app.auth import DbSession, current_user, require_admin
from app.models import Event, utcnow
from app.schemas import AddSeatsIn, EventIn, EventOut, EventUpdate

router = APIRouter(prefix="/api/events", tags=["events"], dependencies=[Depends(current_user)])
admin_only = [Depends(require_admin)]
EventId = Annotated[int, Path(ge=1, le=2**31 - 1)]
PriceQuery = Annotated[Decimal | None, Query(ge=0, le=10_000_000)]


def get_event_or_404(db: DbSession, event_id: int) -> Event:
    event = db.get(Event, event_id, populate_existing=True)
    if event is None:
        raise HTTPException(404, "Event not found")
    return event


def _commit_unique_code(db: DbSession) -> None:
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "Event code already exists")


def _parse_bound(value: str | None, end_of_day: bool) -> datetime | None:
    """A bare date covers the whole UTC day; naive datetimes are read as UTC."""
    if value is None:
        return None
    try:
        if len(value) == 10:
            return datetime.combine(date.fromisoformat(value), time.max if end_of_day else time.min, timezone.utc)
        parsed = datetime.fromisoformat(value)
    except ValueError:
        raise HTTPException(400, f"Invalid ISO date: {value}")
    return parsed if parsed.tzinfo else parsed.replace(tzinfo=timezone.utc)


def _upcoming():
    return select(Event).where(Event.date_time > utcnow()).order_by(Event.date_time, Event.id)


@router.post("", response_model=EventOut, status_code=201, dependencies=admin_only)
def create_event(body: EventIn, db: DbSession):
    event = Event(**body.model_dump())
    db.add(event)
    _commit_unique_code(db)
    return event


@router.get("", response_model=list[EventOut])
def list_events(db: DbSession):
    return db.scalars(_upcoming()).all()


@router.get("/search", response_model=list[EventOut])
def search_events(
    db: DbSession,
    name: str | None = None,
    venue: str | None = None,
    category: str | None = None,
    start_date: str | None = None,
    end_date: str | None = None,
    min_price: PriceQuery = None,
    max_price: PriceQuery = None,
):
    start, end = _parse_bound(start_date, False), _parse_bound(end_date, True)
    if start and end and start > end:
        raise HTTPException(400, "start_date must not be after end_date")
    if min_price is not None and max_price is not None and min_price > max_price:
        raise HTTPException(400, "min_price must not exceed max_price")

    query = _upcoming()
    if name:
        query = query.where(func.lower(Event.name).contains(name.lower(), autoescape=True))
    if venue:
        query = query.where(func.lower(Event.venue).contains(venue.lower(), autoescape=True))
    if category:
        query = query.where(Event.category == category.strip().lower())
    if start:
        query = query.where(Event.date_time >= start)
    if end:
        query = query.where(Event.date_time <= end)
    if min_price is not None:
        query = query.where(Event.ticket_price >= min_price)
    if max_price is not None:
        query = query.where(Event.ticket_price <= max_price)
    return db.scalars(query).all()


@router.put("/{event_id}", response_model=EventOut, dependencies=admin_only)
def update_event(event_id: EventId, body: EventUpdate, db: DbSession):
    event = get_event_or_404(db, event_id)
    for field, value in body.model_dump(exclude_unset=True).items():
        setattr(event, field, value)
    _commit_unique_code(db)
    return event


@router.delete("/{event_id}", status_code=204, dependencies=admin_only)
def delete_event(event_id: EventId, db: DbSession):
    db.delete(get_event_or_404(db, event_id))
    try:
        db.commit()
    except IntegrityError:
        raise HTTPException(409, "Cannot delete an event that has booking records")
    return Response(status_code=204)


@router.post("/{event_id}/add-seats", response_model=EventOut, dependencies=admin_only)
def add_seats(event_id: EventId, body: AddSeatsIn, db: DbSession):
    db.execute(update(Event).where(Event.id == event_id)
               .values(seats_available=Event.seats_available + body.seats)
               .execution_options(synchronize_session=False))
    db.commit()
    return get_event_or_404(db, event_id)
