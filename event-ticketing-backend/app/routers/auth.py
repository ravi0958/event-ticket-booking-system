from fastapi import APIRouter, HTTPException
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from app.auth import DbSession, create_token, passwords, unauthorized
from app.config import settings
from app.models import User
from app.schemas import LoginIn, RegisterIn, TokenOut, UserOut

router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.post("/register", response_model=UserOut, status_code=201)
def register(body: RegisterIn, db: DbSession):
    if body.role == "admin" and not settings.allow_admin_registration:
        raise HTTPException(403, "Admin self-registration is disabled")
    user = User(name=body.name, email=body.email.lower(), role=body.role,
                hashed_password=passwords.hash(body.password))
    db.add(user)
    try:
        db.commit()
    except IntegrityError:
        raise HTTPException(409, "Email already registered")
    return user


@router.post("/login", response_model=TokenOut)
def login(body: LoginIn, db: DbSession):
    user = db.scalar(select(User).where(User.email == body.email.lower()))
    if user is None or not passwords.verify(body.password, user.hashed_password):
        raise unauthorized("Invalid email or password")
    return TokenOut(access_token=create_token(user), user=UserOut.model_validate(user))
