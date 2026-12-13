from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone

import pytest


def book(client, headers, event, tickets):
    return client.post(f"/api/events/{event['id']}/book", json={"tickets": tickets}, headers=headers)


def seats(client, headers):
    return client.get("/api/events", headers=headers).json()[0]["seats_available"]


def cancel(client, headers, booking):
    return client.post(f"/api/bookings/{booking['id']}/cancel", headers=headers)


def test_booking_snapshots_price(client, admin, user, make_event):
    event = make_event()
    response = book(client, user, event, 3)
    assert response.status_code == 201
    assert response.json()["total_price"] == 59.97
    assert response.json()["status"] == "confirmed" and response.json()["booked_at"]
    assert seats(client, user) == 7
    client.put(f"/api/events/{event['id']}", json={"ticket_price": 50}, headers=admin)
    mine = client.get("/api/bookings/me", headers=user).json()
    assert mine[0]["total_price"] == 59.97 and mine[0]["event"]["name"] == "Rock Night"


@pytest.mark.parametrize("tickets", [0, -1, 1.5, 2.0, "2", True, 11, 10**30])
def test_invalid_ticket_count_leaves_seats(client, user, make_event, tickets):
    response = book(client, user, make_event(), tickets)
    assert response.status_code == 400 and response.json()["detail"]
    assert seats(client, user) == 10


def test_past_and_missing_events(client, user, make_event):
    assert book(client, user, make_event(days=-1), 1).status_code == 400
    assert book(client, user, {"id": 999}, 1).status_code == 404


def test_concurrent_bookings_never_oversell(client, user, make_event):
    event = make_event(seats_available=3)
    with ThreadPoolExecutor(8) as pool:
        codes = list(pool.map(lambda _: book(client, user, event, 1).status_code, range(8)))
    assert sorted(codes) == [201] * 3 + [400] * 5
    assert seats(client, user) == 0


def test_add_seats(client, admin, user, make_event):
    url = f"/api/events/{make_event()['id']}/add-seats"
    assert client.post(url, json={"seats": 50}, headers=admin).json()["seats_available"] == 60
    assert client.post(url, json={"seats": 0}, headers=admin).status_code == 400
    assert client.post(url, json={"seats": 1}, headers=user).status_code == 403
    assert client.post("/api/events/999/add-seats", json={"seats": 1}, headers=admin).status_code == 404


def test_owner_cancels_once(client, user, make_event):
    booking = book(client, user, make_event(), 4).json()
    assert cancel(client, user, booking).json()["status"] == "cancelled"
    assert seats(client, user) == 10
    assert cancel(client, user, booking).status_code == 400
    assert seats(client, user) == 10


def test_non_owner_cannot_cancel(client, user, make_user, make_event):
    booking = book(client, user, make_event(), 1).json()
    assert cancel(client, make_user("other@example.com"), booking).status_code == 403


def test_cannot_cancel_started_event(client, admin, user, make_event):
    event = make_event()
    booking = book(client, user, event, 1).json()
    past = (datetime.now(timezone.utc) - timedelta(hours=1)).isoformat()
    client.put(f"/api/events/{event['id']}", json={"date_time": past}, headers=admin)
    assert cancel(client, user, booking).status_code == 400


def test_event_with_bookings_cannot_be_deleted(client, admin, user, make_event):
    event = make_event()
    book(client, user, event, 1)
    assert client.delete(f"/api/events/{event['id']}", headers=admin).status_code == 409
