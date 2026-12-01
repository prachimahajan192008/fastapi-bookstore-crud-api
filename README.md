# BookStore REST API with Pydantic Validation

An asynchronous **BookStore CRUD REST API** featuring strict Pydantic-style schema validation, multi-parameter query filtering, structured HTTP error handling, and an interactive **Swagger UI (`/docs`)** explorer — built without requiring any external API keys, secrets, or authentication tokens.

---

## Key Features

- **Full Async CRUD Lifecycle**: `GET`, `POST`, `PUT`, `PATCH`, and `DELETE` endpoints for managing bookstore inventory.
- **Strict Request & Response Validation**:
  - **ISBN-10 & ISBN-13 checksum verification** (accepts hyphenated or plain formats).
  - **Bounds & type checks** (`published_year` between `1450` and current year, `price > 0`, `stock >= 0`, `pages >= 1`, `rating` between `0.0` and `5.0`).
  - **Whitespace trimming** and non-empty string enforcement on `title` and `author`.
  - **FastAPI-compatible `422 Unprocessable Entity`** responses returning field-level `loc`, `msg`, `type`, and `input` diagnostics.
- **Query Filtering, Sorting & Pagination**: Filter books by keyword (`q`), `genre`, `author`, `min_price`, `max_price`, and `in_stock`, with configurable `sort_by`, `order`, `limit`, and `offset`.
- **Auto-Generated OpenAPI 3.1 & Interactive `/docs`**: Live Swagger-style endpoint explorer for inspecting schemas and executing real requests directly in the browser.
- **Zero External APIs or Tokens**: Runs 100% locally with no `.env` secrets, API keys, or JWT tokens required.

---

## Project Structure

```text
├── README.md                     # Project documentation & usage guide
├── server.ts                     # Express REST API server + Vite dev/prod host (Port 3000)
├── src/
│   ├── App.tsx                   # Interactive Swagger /docs, Catalog, Validation Lab & Source Viewer
│   ├── data/openapiSpec.ts       # OpenAPI 3.1.0 schema & endpoint definitions
│   ├── types/bookstore.ts        # Shared TypeScript interfaces for Book schemas & responses
│   └── components/               # Modular UI components
└── fastapi_bookstore/            # Standalone Python FastAPI + Pydantic v2 implementation
    ├── main.py                   # Async FastAPI application & route handlers
    ├── schemas.py                # Pydantic v2 models & custom ISBN/price field validators
    ├── database.py               # Async in-memory repository with asyncio.Lock & seed data
    ├── test_main.py              # Pytest suite covering CRUD, filtering & 422 validation
    └── requirements.txt          # Python dependencies (FastAPI, Uvicorn, Pydantic, Pytest)
```

---

## API Endpoints

| Method | Endpoint | Description | Success Status | Error Statuses |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Service health & book count | `200 OK` | — |
| `GET` | `/api/books` | List, filter, sort, and paginate books | `200 OK` | `422` |
| `POST` | `/api/books` | Create a new book (sets `Location` header) | `201 Created` | `409`, `422` |
| `GET` | `/api/books/{book_id}` | Fetch a single book by integer ID | `200 OK` | `404`, `422` |
| `PUT` | `/api/books/{book_id}` | Replace an existing book record | `200 OK` | `404`, `409`, `422` |
| `PATCH` | `/api/books/{book_id}` | Partially update book fields | `200 OK` | `404`, `409`, `422` |
| `DELETE` | `/api/books/{book_id}` | Remove a book from the catalog | `204 No Content` | `404`, `422` |
| `GET` | `/openapi.json` | Machine-readable OpenAPI 3.1.0 specification | `200 OK` | — |

*(Note: When running the standalone Python FastAPI server in `fastapi_bookstore/`, routes are mounted at `/books`, `/books/{book_id}`, `/health`, `/docs`, `/redoc`, and `/openapi.json`.)*

---

## Pydantic Validation Rules (`BookCreate` / `BookUpdate`)

| Field | Type | Constraints |
| :--- | :--- | :--- |
| `title` | `string` | Required, trimmed, length `1–200` |
| `author` | `string` | Required, trimmed, length `1–120` |
| `isbn` | `string` | Required, valid **ISBN-10** or **ISBN-13** checksum |
| `genre` | `enum` | `Fiction`, `Non-Fiction`, `Science & Tech`, `Engineering`, `History`, `Biography`, `Mystery`, `Philosophy` |
| `published_year` | `integer` | Between `1450` and current year |
| `price` | `number` | Strictly `> 0` and `<= 10000` (rounded to 2 decimals) |
| `stock` | `integer` | Between `0` and `100000` |
| `pages` | `integer` | Between `1` and `20000` |
| `rating` | `number \| null` | Optional, between `0.0` and `5.0` |
| `description` | `string` | Optional, max length `1000` |

---

## Running Locally

### Option 1: Interactive Web App & Live REST API (Node + Express + React)

```bash
npm install
npm run dev
```

- Web App & Interactive Swagger Explorer: `http://localhost:3000`
- Direct `/docs` view: `http://localhost:3000/docs`
- OpenAPI 3.1 Spec: `http://localhost:3000/openapi.json`

### Option 2: Python FastAPI Server (`fastapi_bookstore/`)

```bash
cd fastapi_bookstore
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

- FastAPI Swagger UI: `http://127.0.0.1:8000/docs`
- FastAPI ReDoc: `http://127.0.0.1:8000/redoc`
- Run automated tests:

```bash
pytest -v
```

---

## Example `curl` Requests

### List Engineering Books in Stock
```bash
curl "http://localhost:3000/api/books?genre=Engineering&in_stock=true&sort_by=price&order=asc"
```

### Create a New Book (`201 Created`)
```bash
curl -X POST "http://localhost:3000/api/books" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Fluent Python",
    "author": "Luciano Ramalho",
    "isbn": "978-1-4920-5635-5",
    "genre": "Engineering",
    "published_year": 2022,
    "price": 54.99,
    "stock": 14,
    "pages": 1014,
    "rating": 4.9,
    "description": "Clear, concise, and effective Python programming."
  }'
```

### Trigger Pydantic Validation Error (`422 Unprocessable Entity`)
```bash
curl -X POST "http://localhost:3000/api/books" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "",
    "author": "Unknown",
    "isbn": "1234567890",
    "genre": "Engineering",
    "published_year": 2099,
    "price": -15,
    "stock": -1,
    "pages": 0
  }'
```
