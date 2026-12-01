import asyncio
from datetime import datetime, timezone
from typing import Optional
from schemas import BookCreate, BookResponse, BookUpdate, GenreEnum


SEED_BOOKS: list[dict] = [
    {
        "title": "Designing Data-Intensive Applications",
        "author": "Martin Kleppmann",
        "isbn": "978-1-4493-7332-0",
        "genre": GenreEnum.ENGINEERING,
        "published_year": 2017,
        "price": 44.99,
        "stock": 18,
        "pages": 616,
        "rating": 4.9,
        "description": "The big ideas behind reliable, scalable, and maintainable distributed systems.",
    },
    {
        "title": "Clean Architecture",
        "author": "Robert C. Martin",
        "isbn": "978-0-13-449416-6",
        "genre": GenreEnum.ENGINEERING,
        "published_year": 2017,
        "price": 36.50,
        "stock": 12,
        "pages": 432,
        "rating": 4.6,
        "description": "Practical software architecture principles for long-lived maintainable systems.",
    },
    {
        "title": "The Pragmatic Programmer",
        "author": "David Thomas",
        "isbn": "978-0-13-595705-9",
        "genre": GenreEnum.SCIENCE_TECH,
        "published_year": 2019,
        "price": 42.00,
        "stock": 25,
        "pages": 352,
        "rating": 4.8,
        "description": "20th Anniversary Edition covering modern software craftsmanship and engineering habits.",
    },
    {
        "title": "Project Hail Mary",
        "author": "Andy Weir",
        "isbn": "978-0-593-13520-4",
        "genre": GenreEnum.FICTION,
        "published_year": 2021,
        "price": 18.99,
        "stock": 31,
        "pages": 496,
        "rating": 4.9,
        "description": "A lone astronaut wakes on a deep-space mission with humanity's survival in his hands.",
    },
    {
        "title": "Sapiens: A Brief History of Humankind",
        "author": "Yuval Noah Harari",
        "isbn": "978-0-06-231609-7",
        "genre": GenreEnum.HISTORY,
        "published_year": 2015,
        "price": 22.50,
        "stock": 9,
        "pages": 464,
        "rating": 4.7,
        "description": "An exploration of how Homo sapiens shaped societies, economies, and science.",
    },
    {
        "title": "Meditations",
        "author": "Marcus Aurelius",
        "isbn": "978-0-14-044933-4",
        "genre": GenreEnum.PHILOSOPHY,
        "published_year": 2006,
        "price": 14.25,
        "stock": 0,
        "pages": 256,
        "rating": 4.8,
        "description": "Private philosophical notebooks of Roman Emperor Marcus Aurelius on Stoic resilience.",
    },
]


class AsyncBookRepository:
    def __init__(self) -> None:
        self._lock = asyncio.Lock()
        self._books: dict[int, BookResponse] = {}
        self._next_id = 1
        now = datetime.now(timezone.utc)
        for item in SEED_BOOKS:
            book = BookResponse(
                id=self._next_id,
                created_at=now,
                updated_at=now,
                **item,
            )
            self._books[self._next_id] = book
            self._next_id += 1

    async def count(self) -> int:
        async with self._lock:
            return len(self._books)

    async def list_books(
        self,
        q: Optional[str] = None,
        genre: Optional[GenreEnum] = None,
        author: Optional[str] = None,
        min_price: Optional[float] = None,
        max_price: Optional[float] = None,
        in_stock: Optional[bool] = None,
        sort_by: str = "id",
        order: str = "asc",
        limit: int = 20,
        offset: int = 0,
    ) -> tuple[list[BookResponse], int]:
        async with self._lock:
            results = list(self._books.values())

        if q:
            needle = q.lower()
            results = [
                b
                for b in results
                if needle in b.title.lower()
                or needle in b.author.lower()
                or needle in b.isbn.lower()
                or needle in b.description.lower()
            ]
        if genre is not None:
            results = [b for b in results if b.genre == genre]
        if author:
            author_needle = author.lower()
            results = [b for b in results if author_needle in b.author.lower()]
        if min_price is not None:
            results = [b for b in results if b.price >= min_price]
        if max_price is not None:
            results = [b for b in results if b.price <= max_price]
        if in_stock is True:
            results = [b for b in results if b.stock > 0]
        elif in_stock is False:
            results = [b for b in results if b.stock == 0]

        reverse = order.lower() == "desc"
        results.sort(key=lambda b: getattr(b, sort_by), reverse=reverse)
        total = len(results)
        return results[offset : offset + limit], total

    async def get_book(self, book_id: int) -> Optional[BookResponse]:
        async with self._lock:
            return self._books.get(book_id)

    async def create_book(self, payload: BookCreate) -> BookResponse:
        async with self._lock:
            for existing in self._books.values():
                if existing.isbn.replace("-", "") == payload.isbn.replace("-", ""):
                    raise ValueError(f"A book with ISBN '{payload.isbn}' already exists")
            now = datetime.now(timezone.utc)
            book = BookResponse(
                id=self._next_id,
                created_at=now,
                updated_at=now,
                **payload.model_dump(),
            )
            self._books[self._next_id] = book
            self._next_id += 1
            return book

    async def replace_book(self, book_id: int, payload: BookCreate) -> Optional[BookResponse]:
        async with self._lock:
            existing = self._books.get(book_id)
            if existing is None:
                return None
            for other_id, other in self._books.items():
                if other_id != book_id and other.isbn.replace("-", "") == payload.isbn.replace("-", ""):
                    raise ValueError(f"A book with ISBN '{payload.isbn}' already exists")
            updated = BookResponse(
                id=book_id,
                created_at=existing.created_at,
                updated_at=datetime.now(timezone.utc),
                **payload.model_dump(),
            )
            self._books[book_id] = updated
            return updated

    async def update_book(self, book_id: int, payload: BookUpdate) -> Optional[BookResponse]:
        async with self._lock:
            existing = self._books.get(book_id)
            if existing is None:
                return None
            updates = payload.model_dump(exclude_unset=True)
            if "isbn" in updates and updates["isbn"] is not None:
                new_isbn = updates["isbn"].replace("-", "")
                for other_id, other in self._books.items():
                    if other_id != book_id and other.isbn.replace("-", "") == new_isbn:
                        raise ValueError(f"A book with ISBN '{updates['isbn']}' already exists")
            merged = existing.model_dump()
            merged.update(updates)
            merged["updated_at"] = datetime.now(timezone.utc)
            updated = BookResponse(**merged)
            self._books[book_id] = updated
            return updated

    async def delete_book(self, book_id: int) -> bool:
        async with self._lock:
            return self._books.pop(book_id, None) is not None


repo = AsyncBookRepository()
