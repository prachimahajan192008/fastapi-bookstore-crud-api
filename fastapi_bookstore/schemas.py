from datetime import datetime, timezone
from enum import Enum
import re
from typing import Optional
from pydantic import BaseModel, ConfigDict, Field, field_validator


class GenreEnum(str, Enum):
    FICTION = "Fiction"
    NON_FICTION = "Non-Fiction"
    SCIENCE_TECH = "Science & Tech"
    ENGINEERING = "Engineering"
    HISTORY = "History"
    BIOGRAPHY = "Biography"
    MYSTERY = "Mystery"
    PHILOSOPHY = "Philosophy"


def _validate_isbn(value: str) -> str:
    cleaned = re.sub(r"[\s-]+", "", value.strip().upper())
    if re.fullmatch(r"\d{9}[\dX]", cleaned):
        total = sum(
            (10 if ch == "X" else int(ch)) * (10 - idx)
            for idx, ch in enumerate(cleaned)
        )
        if total % 11 != 0:
            raise ValueError("Invalid ISBN-10 checksum")
        return value.strip()

    if re.fullmatch(r"\d{13}", cleaned):
        total = sum(
            int(ch) * (1 if idx % 2 == 0 else 3)
            for idx, ch in enumerate(cleaned)
        )
        if total % 10 != 0:
            raise ValueError("Invalid ISBN-13 checksum")
        return value.strip()

    raise ValueError("ISBN must be a valid ISBN-10 or ISBN-13 string")


class BookBase(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    title: str = Field(..., min_length=1, max_length=200, description="Book title")
    author: str = Field(..., min_length=1, max_length=120, description="Primary author name")
    isbn: str = Field(..., min_length=10, max_length=20, description="Valid ISBN-10 or ISBN-13")
    genre: GenreEnum = Field(..., description="Catalog genre category")
    published_year: int = Field(
        ...,
        ge=1450,
        le=datetime.now(timezone.utc).year,
        description="Four-digit publication year",
    )
    price: float = Field(..., gt=0, le=10000, description="Unit retail price in USD")
    stock: int = Field(..., ge=0, le=100000, description="Available inventory count")
    pages: int = Field(..., ge=1, le=20000, description="Total page count")
    rating: Optional[float] = Field(
        default=None, ge=0.0, le=5.0, description="Optional reader rating (0.0 to 5.0)"
    )
    description: str = Field(
        default="", max_length=1000, description="Short editorial synopsis"
    )

    @field_validator("isbn")
    @classmethod
    def check_isbn(cls, v: str) -> str:
        return _validate_isbn(v)

    @field_validator("price")
    @classmethod
    def round_price(cls, v: float) -> float:
        return round(v, 2)


class BookCreate(BookBase):
    pass


class BookUpdate(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    title: Optional[str] = Field(default=None, min_length=1, max_length=200)
    author: Optional[str] = Field(default=None, min_length=1, max_length=120)
    isbn: Optional[str] = Field(default=None, min_length=10, max_length=20)
    genre: Optional[GenreEnum] = None
    published_year: Optional[int] = Field(
        default=None, ge=1450, le=datetime.now(timezone.utc).year
    )
    price: Optional[float] = Field(default=None, gt=0, le=10000)
    stock: Optional[int] = Field(default=None, ge=0, le=100000)
    pages: Optional[int] = Field(default=None, ge=1, le=20000)
    rating: Optional[float] = Field(default=None, ge=0.0, le=5.0)
    description: Optional[str] = Field(default=None, max_length=1000)

    @field_validator("isbn")
    @classmethod
    def check_isbn(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return v
        return _validate_isbn(v)

    @field_validator("price")
    @classmethod
    def round_price(cls, v: Optional[float]) -> Optional[float]:
        if v is None:
            return v
        return round(v, 2)


class BookResponse(BookBase):
    id: int
    created_at: datetime
    updated_at: datetime


class PaginatedBooksResponse(BaseModel):
    items: list[BookResponse]
    total: int
    limit: int
    offset: int
    filters_applied: dict[str, object]


class HealthResponse(BaseModel):
    status: str
    service: str
    books_count: int
    timestamp: datetime
