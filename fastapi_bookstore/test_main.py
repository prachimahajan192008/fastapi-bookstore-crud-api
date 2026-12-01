from fastapi.testclient import TestClient
from main import app

client = TestClient(app)


def test_health_check() -> None:
    response = client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert data["books_count"] >= 1


def test_list_books_and_query_filtering() -> None:
    response = client.get("/books", params={"genre": "Engineering", "in_stock": "true"})
    assert response.status_code == 200
    body = response.json()
    assert body["total"] >= 1
    assert all(book["genre"] == "Engineering" and book["stock"] > 0 for book in body["items"])


def test_crud_lifecycle_and_validation() -> None:
    # 1. Validation error (422) on invalid ISBN and negative price
    invalid_resp = client.post(
        "/books",
        json={
            "title": "Broken Book",
            "author": "Test Author",
            "isbn": "1234567890",
            "genre": "Engineering",
            "published_year": 2024,
            "price": -10,
            "stock": 5,
            "pages": 100,
        },
    )
    assert invalid_resp.status_code == 422

    # 2. Create valid book (201)
    create_resp = client.post(
        "/books",
        json={
            "title": "Fluent Python",
            "author": "Luciano Ramalho",
            "isbn": "978-1-4920-5635-5",
            "genre": "Engineering",
            "published_year": 2022,
            "price": 54.99,
            "stock": 14,
            "pages": 1014,
            "rating": 4.9,
            "description": "Clear, concise, and effective Python programming.",
        },
    )
    assert create_resp.status_code == 201
    created = create_resp.json()
    book_id = created["id"]
    assert create_resp.headers["location"] == f"/books/{book_id}"

    # 3. Get book by ID (200)
    get_resp = client.get(f"/books/{book_id}")
    assert get_resp.status_code == 200
    assert get_resp.json()["title"] == "Fluent Python"

    # 4. Partial update via PATCH (200)
    patch_resp = client.patch(f"/books/{book_id}", json={"price": 49.5, "stock": 10})
    assert patch_resp.status_code == 200
    assert patch_resp.json()["price"] == 49.5
    assert patch_resp.json()["stock"] == 10

    # 5. Delete book (204) and verify 404 afterward
    del_resp = client.delete(f"/books/{book_id}")
    assert del_resp.status_code == 204
    missing_resp = client.get(f"/books/{book_id}")
    assert missing_resp.status_code == 404
