from datetime import datetime
from decimal import Decimal
from typing import Annotated, Literal

from pydantic import (AwareDatetime, BaseModel, ConfigDict, EmailStr, Field, PlainSerializer,
                      StrictInt, StringConstraints, field_validator, model_validator)


def _text(max_length: int, **extra):
    return Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=max_length, **extra)]


JsonMoney = Annotated[Decimal, PlainSerializer(float, return_type=float, when_used="json")]
Price = Annotated[Decimal, Field(ge=0, max_digits=9, decimal_places=2)]
Seats = Annotated[StrictInt, Field(ge=0, le=1_000_000)]
Quantity = Annotated[StrictInt, Field(ge=1, le=1_000_000)]


class ORMModel(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class RegisterIn(BaseModel):
    name: _text(100)
    email: EmailStr
    password: str = Field(min_length=8, max_length=72)
    role: Literal["user", "admin"] = "user"

    @field_validator("password")
    @classmethod
    def within_bcrypt_limit(cls, value: str) -> str:
        if len(value.encode()) > 72:
            raise ValueError("Password must be at most 72 bytes")
        return value


class LoginIn(BaseModel):
    email: EmailStr
    password: str = Field(max_length=128)


class UserOut(ORMModel):
    id: int
    name: str
    email: str
    role: str


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class EventIn(BaseModel):
    event_code: _text(50, to_upper=True)
    name: _text(200)
    venue: _text(200)
    category: _text(50, to_lower=True)
    date_time: AwareDatetime
    ticket_price: Price
    seats_available: Seats


class EventUpdate(BaseModel):
    """Only the supplied fields change, so editing a name never resets seats."""

    event_code: _text(50, to_upper=True) | None = None
    name: _text(200) | None = None
    venue: _text(200) | None = None
    category: _text(50, to_lower=True) | None = None
    date_time: AwareDatetime | None = None
    ticket_price: Price | None = None
    seats_available: Seats | None = None

    @model_validator(mode="after")
    def reject_nulls(self):
        if any(getattr(self, field) is None for field in self.model_fields_set):
            raise ValueError("Fields cannot be null")
        return self


class EventOut(ORMModel):
    id: int
    event_code: str
    name: str
    venue: str
    category: str
    date_time: datetime
    ticket_price: JsonMoney
    seats_available: int


class EventSummary(ORMModel):
    id: int
    event_code: str
    name: str
    venue: str
    date_time: datetime


class BookIn(BaseModel):
    tickets: Quantity


class AddSeatsIn(BaseModel):
    seats: Quantity


class BookingOut(ORMModel):
    id: int
    user_id: int
    event_id: int
    tickets: int
    total_price: JsonMoney
    booked_at: datetime
    status: str
    event: EventSummary
