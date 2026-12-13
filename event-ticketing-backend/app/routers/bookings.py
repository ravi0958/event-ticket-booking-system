from typing import Annotated

from fastapi import APIRouter, HTTPException, Path
from sqlalchemy import select, update

from app.auth import CurrentUser, DbSession
from app.models import Booking, Event, utcnow
from app.routers.events import EventId, get_event_or_404
from app.schemas import BookIn, BookingOut

router = APIRouter(prefix="/api", tags=["bookings"])


@router.post("/events/{event_id}/book", response_model=BookingOut, status_code=201)
def book(event_id: EventId, body: BookIn, user: CurrentUser, db: DbSession):
    now = utcnow()
    # Check and decrement in one statement, so concurrent requests cannot oversell.
    result = db.execute(
        update(Event)
        .where(Event.id == event_id, Event.date_time > now, Event.seats_available >= body.tickets)
        .values(seats_available=Event.seats_available - body.tickets)
        .execution_options(synchronize_session=False))
    event = get_event_or_404(db, event_id)
    if result.rowcount != 1:
        if event.date_time <= now:
            raise HTTPException(400, "Cannot book a past event")
        raise HTTPException(400, f"Only {event.seats_available} seats available")

    booking = Booking(user_id=user.id, event=event, tickets=body.tickets,
                      total_price=event.ticket_price * body.tickets, booked_at=now)
    db.add(booking)
    db.commit()
    return booking


@router.get("/bookings/me", response_model=list[BookingOut])
def my_bookings(user: CurrentUser, db: DbSession):
    query = select(Booking).where(Booking.user_id == user.id).order_by(Booking.booked_at.desc(), Booking.id.desc())
    return db.scalars(query).all()


@router.post("/bookings/{booking_id}/cancel", response_model=BookingOut)
def cancel(booking_id: Annotated[int, Path(ge=1, le=2**31 - 1)], user: CurrentUser, db: DbSession):
    booking = db.get(Booking, booking_id)
    if booking is None:
        raise HTTPException(404, "Booking not found")
    if booking.user_id != user.id:
        raise HTTPException(403, "You can only cancel your own bookings")
    if booking.event.date_time <= utcnow():
        raise HTTPException(400, "Cannot cancel after the event has started")

    # Only one request can flip the status, so seats are restored exactly once.
    result = db.execute(
        update(Booking)
        .where(Booking.id == booking_id, Booking.status == "confirmed")
        .values(status="cancelled")
        .execution_options(synchronize_session=False))
    if result.rowcount != 1:
        raise HTTPException(400, "Booking is already cancelled")
    db.execute(update(Event).where(Event.id == booking.event_id)
               .values(seats_available=Event.seats_available + booking.tickets)
               .execution_options(synchronize_session=False))
    db.commit()
    db.refresh(booking)
    return booking
