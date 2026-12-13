import pytest

NEW = {"name": "Asha", "email": "asha@example.com", "password": "Passw0rd!"}


def test_register_and_login(client):
    created = client.post("/api/auth/register", json=NEW)
    assert created.status_code == 201
    assert created.json()["role"] == "user"
    assert "hashed_password" not in created.json()
    body = client.post("/api/auth/login", json=NEW).json()
    assert body["token_type"] == "bearer" and body["user"]["email"] == NEW["email"]


def test_duplicate_email_is_case_insensitive(client):
    client.post("/api/auth/register", json=NEW)
    again = client.post("/api/auth/register", json=NEW | {"email": "ASHA@example.com"})
    assert again.status_code == 409


def test_admin_self_registration_blocked(client):
    assert client.post("/api/auth/register", json=NEW | {"role": "admin"}).status_code == 403


def test_invalid_password(client):
    client.post("/api/auth/register", json=NEW)
    assert client.post("/api/auth/login", json=NEW | {"password": "wrong"}).status_code == 401


@pytest.mark.parametrize("headers", [{}, {"Authorization": "Bearer garbage"}])
def test_missing_or_invalid_jwt(client, headers):
    for path in ("/api/events", "/api/events/search", "/api/bookings/me"):
        assert client.get(path, headers=headers).status_code == 401
