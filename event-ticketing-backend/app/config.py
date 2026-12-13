import os
import secrets
from dataclasses import dataclass


def _database_url() -> str:
    url = os.getenv("DATABASE_URL", "sqlite:///./events.db")
    # Use the installed psycopg 3 driver for plain PostgreSQL URLs.
    return url.replace("postgresql://", "postgresql+psycopg://", 1)


@dataclass(frozen=True)
class Settings:
    database_url: str = _database_url()
    # A random fallback keeps local runs safe; set JWT_SECRET to persist sessions.
    jwt_secret: str = os.getenv("JWT_SECRET") or secrets.token_hex(32)
    jwt_algorithm: str = "HS256"
    token_minutes: int = int(os.getenv("TOKEN_MINUTES", "60"))
    admin_email: str = os.getenv("ADMIN_EMAIL", "admin@example.com")
    admin_password: str = os.getenv("ADMIN_PASSWORD", "Admin@123")
    # Off by default: otherwise anyone could register themselves as an admin.
    allow_admin_registration: bool = os.getenv("ALLOW_ADMIN_REGISTRATION", "false").lower() == "true"
    cors_origins: tuple[str, ...] = ("http://localhost:5173", "http://localhost:3000")


settings = Settings()
