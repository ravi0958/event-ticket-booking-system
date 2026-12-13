from datetime import datetime, timedelta, timezone

import pytest

from conftest import payload


def test_admin_update_and_delete(client, admin, make_event):
    url = f"/api/events/{make_event()['id']}"
    updated = client.put(url, json={"name": "Jazz"}, headers=admin)
    assert updated.json()["name"] == "Jazz" and updated.json()["seats_available"] == 10
    assert client.delete(url, headers=admin).status_code == 204
    assert client.delete(url, headers=admin).status_code == 404


def test_non_admin_forbidden(client, user, make_event):
    url = f"/api/events/{make_event()['id']}"
    assert client.post("/api/events", json=payload(event_code="X"), headers=user).status_code == 403
    assert client.put(url, json={"name": "x"}, headers=user).status_code == 403
    assert client.delete(url, headers=user).status_code == 403


def test_duplicate_code_on_create_and_update(client, admin, make_event):
    make_event()
    other = make_event(event_code="EV2")
    assert client.post("/api/events", json=payload(event_code="ev1"), headers=admin).status_code == 409
    update = client.put(f"/api/events/{other['id']}", json={"event_code": "EV1"}, headers=admin)
    assert update.status_code == 409


def test_list_and_search_show_upcoming_only(client, user, make_event):
    make_event()
    make_event(event_code="OLD", days=-1)
    for path in ("/api/events", "/api/events/search"):
        assert [e["event_code"] for e in client.get(path, headers=user).json()] == ["EV1"]


def day(offset):
    return (datetime.now(timezone.utc) + timedelta(days=offset)).date().isoformat()


@pytest.mark.parametrize("params", [
    {"name": "rock"}, {"venue": "arena"}, {"category": "Concert"},
    {"start_date": day(5), "end_date": day(10)},
    {"min_price": 15, "max_price": 19.99},
])
def test_search_filters(client, user, make_event, params):
    make_event()
    make_event(event_code="EV2", name="Summit", venue="Hall", category="conference", days=30, ticket_price=100)
    found = client.get("/api/events/search", params=params, headers=user).json()
    assert [e["event_code"] for e in found] == ["EV1"]


@pytest.mark.parametrize("params", [{"start_date": "nope"}, {"min_price": 5, "max_price": 1}])
def test_search_rejects_bad_ranges(client, user, params):
    assert client.get("/api/events/search", params=params, headers=user).status_code == 400
