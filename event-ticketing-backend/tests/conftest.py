import os
import tempfile
from datetime import datetime, timedelta, timezone

import pytest

# Must be set before the app is imported.
os.environ["DATABASE_URL"] = f"sqlite:///{tempfile.mkdtemp()}/test.db"
os.environ["JWT_SECRET"] = "test-secret-that-is-at-least-32-bytes-long"

from fastapi.testclient import TestClient  # noqa: E402

from app.database import Base, engine  # noqa: E402
from app.main import app  # noqa: E402


@pytest.fixture
def client():
    Base.metadata.drop_all(engine)
    with TestClient(app) as test_client:
        yield test_client


def _login(client, email, password):
    response = client.post("/api/auth/login", json={"email": email, "password": password})
    return {"Authorization": f"Bearer {response.json()['access_token']}"}


@pytest.fixture
def admin(client):
    return _login(client, "admin@example.com", "Admin@123")


@pytest.fixture
def make_user(client):
    def make(email="user@example.com"):
        client.post("/api/auth/register", json={"name": "User", "email": email, "password": "Passw0rd!"})
        return _login(client, email, "Passw0rd!")

    return make


@pytest.fixture
def user(make_user):
    return make_user()


def payload(days=10, **overrides):
    return {"event_code": "EV1", "name": "Rock Night", "venue": "City Arena", "category": "concert",
            "date_time": (datetime.now(timezone.utc) + timedelta(days=days)).isoformat(),
            "ticket_price": 19.99, "seats_available": 10} | overrides


@pytest.fixture
def make_event(client, admin):
    def make(**overrides):
        response = client.post("/api/events", json=payload(**overrides), headers=admin)
        assert response.status_code == 201, response.text
        return response.json()

    return make
