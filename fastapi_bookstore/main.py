from datetime import datetime, timezone
from typing import Literal, Optional
from fastapi import FastAPI, HTTPException, Path, Query, Response, status
from fastapi.middleware.cors import CORSMiddleware
from database import repo
from schemas import (
    BookCreate,
    BookResponse,
    BookUpdate,
    GenreEnum,
    HealthResponse,
    PaginatedBooksResponse,
)

app = FastAPI(
    title="BookStore REST API",
    description=(
        "Asynchronous BookStore CRUD REST API built with FastAPI and Pydantic v2 "
        "validation, query filtering, proper HTTP status codes, and auto-generated Swagger UI (/docs)."
    ),
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/openapi.json",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health", response_model=HealthResponse, tags=["System"])
async def health_check() -> HealthResponse:
    return HealthResponse(
        status="healthy",
        service="bookstore-rest-api",
        books_count=await repo.count(),
        timestamp=datetime.now(timezone.utc),
    )


@app.get(
    "/books",
    response_model=PaginatedBooksResponse,
    status_code=status.HTTP_200_OK,
    tags=["Books"],
    summary="List and filter books",
)
async def list_books(
    q: Optional[str] = Query(default=None, description="Search title, author, ISBN, or description"),
    genre: Optional[GenreEnum] = Query(default=None, description="Filter by exact genre"),
    author: Optional[str] = Query(default=None, description="Case-insensitive author filter"),
    min_price: Optional[float] = Query(default=None, ge=0, description="Minimum price inclusive"),
    max_price: Optional[float] = Query(default=None, ge=0, description="Maximum price inclusive"),
    in_stock: Optional[bool] = Query(default=None, description="Filter by stock availability"),
    sort_by: Literal["id", "title", "author", "price", "published_year", "stock"] = Query(
        default="id", description="Sort field"
    ),
    order: Literal["asc", "desc"] = Query(default="asc", description="Sort direction"),
    limit: int = Query(default=20, ge=1, le=100, description="Max results per page"),
    offset: int = Query(default=0, ge=0, description="Pagination offset"),
) -> PaginatedBooksResponse:
    if min_price is not None and max_price is not None and min_price > max_price:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=[
                {
                    "type": "value_error",
                    "loc": ["query", "min_price"],
                    "msg": "min_price cannot be greater than max_price",
                    "input": min_price,
                }
            ],
        )

    items, total = await repo.list_books(
        q=q,
        genre=genre,
        author=author,
        min_price=min_price,
        max_price=max_price,
        in_stock=in_stock,
        sort_by=sort_by,
        order=order,
        limit=limit,
        offset=offset,
    )
    return PaginatedBooksResponse(
        items=items,
        total=total,
        limit=limit,
        offset=offset,
        filters_applied={
            "q": q,
            "genre": genre.value if genre else None,
            "author": author,
            "min_price": min_price,
            "max_price": max_price,
            "in_stock": in_stock,
            "sort_by": sort_by,
            "order": order,
        },
    )


@app.post(
    "/books",
    response_model=BookResponse,
    status_code=status.HTTP_201_CREATED,
    tags=["Books"],
    summary="Create a new book",
)
async def create_book(payload: BookCreate, response: Response) -> BookResponse:
    try:
        created = await repo.create_book(payload)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exc),
        ) from exc
    response.headers["Location"] = f"/books/{created.id}"
    return created


@app.get(
    "/books/{book_id}",
    response_model=BookResponse,
    status_code=status.HTTP_200_OK,
    tags=["Books"],
    summary="Retrieve a book by ID",
)
async def get_book(
    book_id: int = Path(..., ge=1, description="Unique integer book identifier"),
) -> BookResponse:
    book = await repo.get_book(book_id)
    if book is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Book with id {book_id} not found",
        )
    return book


@app.put(
    "/books/{book_id}",
    response_model=BookResponse,
    status_code=status.HTTP_200_OK,
    tags=["Books"],
    summary="Replace an existing book",
)
async def replace_book(
    payload: BookCreate,
    book_id: int = Path(..., ge=1, description="Unique integer book identifier"),
) -> BookResponse:
    try:
        updated = await repo.replace_book(book_id, payload)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exc),
        ) from exc
    if updated is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Book with id {book_id} not found",
        )
    return updated


@app.patch(
    "/books/{book_id}",
    response_model=BookResponse,
    status_code=status.HTTP_200_OK,
    tags=["Books"],
    summary="Partially update an existing book",
)
async def update_book(
    payload: BookUpdate,
    book_id: int = Path(..., ge=1, description="Unique integer book identifier"),
) -> BookResponse:
    try:
        updated = await repo.update_book(book_id, payload)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exc),
        ) from exc
    if updated is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Book with id {book_id} not found",
        )
    return updated


@app.delete(
    "/books/{book_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    tags=["Books"],
    summary="Delete a book by ID",
)
async def delete_book(
    book_id: int = Path(..., ge=1, description="Unique integer book identifier"),
) -> Response:
    deleted = await repo.delete_book(book_id)
    if not deleted:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Book with id {book_id} not found",
        )
    return Response(status_code=status.HTTP_204_NO_CONTENT)
