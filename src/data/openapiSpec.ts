import { BOOK_GENRES } from '../types/bookstore.ts';

export const OPENAPI_SPEC = {
  openapi: '3.1.0',
  info: {
    title: 'BookStore REST API',
    version: '1.0.0',
    description:
      'Asynchronous BookStore CRUD REST API with Pydantic-style schema validation, query filtering, proper HTTP status codes, and auto-generated OpenAPI documentation. No API keys or auth tokens required.',
  },
  servers: [
    {
      url: '/',
      description: 'Local API Server',
    },
  ],
  tags: [
    { name: 'Books', description: 'Book inventory CRUD, filtering, and pagination' },
    { name: 'System', description: 'Service health and diagnostics' },
  ],
  paths: {
    '/api/books': {
      get: {
        tags: ['Books'],
        summary: 'List and filter books',
        operationId: 'list_books_api_books_get',
        description:
          'Returns a paginated list of books with optional full-text query, genre, author, price range, and stock filters.',
        parameters: [
          {
            name: 'q',
            in: 'query',
            required: false,
            schema: { type: 'string' },
            description: 'Search across title, author, ISBN, or description',
          },
          {
            name: 'genre',
            in: 'query',
            required: false,
            schema: { type: 'string', enum: [...BOOK_GENRES] },
            description: 'Filter by exact catalog genre',
          },
          {
            name: 'author',
            in: 'query',
            required: false,
            schema: { type: 'string' },
            description: 'Case-insensitive author substring match',
          },
          {
            name: 'min_price',
            in: 'query',
            required: false,
            schema: { type: 'number', minimum: 0 },
            description: 'Minimum unit price (inclusive)',
          },
          {
            name: 'max_price',
            in: 'query',
            required: false,
            schema: { type: 'number', minimum: 0 },
            description: 'Maximum unit price (inclusive)',
          },
          {
            name: 'in_stock',
            in: 'query',
            required: false,
            schema: { type: 'boolean' },
            description: 'True for stock > 0, false for out-of-stock',
          },
          {
            name: 'sort_by',
            in: 'query',
            required: false,
            schema: {
              type: 'string',
              enum: ['id', 'title', 'author', 'price', 'published_year', 'stock'],
              default: 'id',
            },
            description: 'Field to sort results by',
          },
          {
            name: 'order',
            in: 'query',
            required: false,
            schema: { type: 'string', enum: ['asc', 'desc'], default: 'asc' },
            description: 'Sort direction',
          },
          {
            name: 'limit',
            in: 'query',
            required: false,
            schema: { type: 'integer', minimum: 1, maximum: 100, default: 20 },
            description: 'Maximum number of records to return',
          },
          {
            name: 'offset',
            in: 'query',
            required: false,
            schema: { type: 'integer', minimum: 0, default: 0 },
            description: 'Pagination offset',
          },
        ],
        responses: {
          '200': {
            description: 'Paginated book collection',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/PaginatedBooksResponse' },
              },
            },
          },
          '422': {
            description: 'Validation Error',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/HTTPValidationError' },
              },
            },
          },
        },
      },
      post: {
        tags: ['Books'],
        summary: 'Create a new book',
        operationId: 'create_book_api_books_post',
        description:
          'Validates request payload against BookCreate schema (including ISBN-10/ISBN-13 checksum) and stores a new book.',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/BookCreate' },
            },
          },
        },
        responses: {
          '201': {
            description: 'Book created successfully',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/BookResponse' },
              },
            },
          },
          '409': {
            description: 'Conflict — duplicate ISBN',
          },
          '422': {
            description: 'Validation Error',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/HTTPValidationError' },
              },
            },
          },
        },
      },
    },
    '/api/books/{book_id}': {
      get: {
        tags: ['Books'],
        summary: 'Retrieve a book by ID',
        operationId: 'get_book_api_books__book_id__get',
        parameters: [
          {
            name: 'book_id',
            in: 'path',
            required: true,
            schema: { type: 'integer', minimum: 1 },
            description: 'Unique integer book identifier',
          },
        ],
        responses: {
          '200': {
            description: 'Book found',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/BookResponse' },
              },
            },
          },
          '404': { description: 'Book not found' },
          '422': {
            description: 'Validation Error',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/HTTPValidationError' },
              },
            },
          },
        },
      },
      put: {
        tags: ['Books'],
        summary: 'Replace an existing book',
        operationId: 'replace_book_api_books__book_id__put',
        parameters: [
          {
            name: 'book_id',
            in: 'path',
            required: true,
            schema: { type: 'integer', minimum: 1 },
            description: 'Unique integer book identifier',
          },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/BookCreate' },
            },
          },
        },
        responses: {
          '200': {
            description: 'Book replaced',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/BookResponse' },
              },
            },
          },
          '404': { description: 'Book not found' },
          '409': { description: 'Conflict — duplicate ISBN' },
          '422': {
            description: 'Validation Error',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/HTTPValidationError' },
              },
            },
          },
        },
      },
      patch: {
        tags: ['Books'],
        summary: 'Partially update an existing book',
        operationId: 'update_book_api_books__book_id__patch',
        parameters: [
          {
            name: 'book_id',
            in: 'path',
            required: true,
            schema: { type: 'integer', minimum: 1 },
            description: 'Unique integer book identifier',
          },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/BookUpdate' },
            },
          },
        },
        responses: {
          '200': {
            description: 'Book updated',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/BookResponse' },
              },
            },
          },
          '404': { description: 'Book not found' },
          '409': { description: 'Conflict — duplicate ISBN' },
          '422': {
            description: 'Validation Error',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/HTTPValidationError' },
              },
            },
          },
        },
      },
      delete: {
        tags: ['Books'],
        summary: 'Delete a book by ID',
        operationId: 'delete_book_api_books__book_id__delete',
        parameters: [
          {
            name: 'book_id',
            in: 'path',
            required: true,
            schema: { type: 'integer', minimum: 1 },
            description: 'Unique integer book identifier',
          },
        ],
        responses: {
          '204': { description: 'Book deleted successfully (empty body)' },
          '404': { description: 'Book not found' },
          '422': {
            description: 'Validation Error',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/HTTPValidationError' },
              },
            },
          },
        },
      },
    },
    '/api/health': {
      get: {
        tags: ['System'],
        summary: 'Service health check',
        operationId: 'health_check_api_health_get',
        responses: {
          '200': {
            description: 'Service is healthy',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/HealthResponse' },
              },
            },
          },
        },
      },
    },
  },
  components: {
    schemas: {
      GenreEnum: {
        type: 'string',
        enum: [...BOOK_GENRES],
        title: 'GenreEnum',
      },
      BookCreate: {
        type: 'object',
        title: 'BookCreate',
        required: ['title', 'author', 'isbn', 'genre', 'published_year', 'price', 'stock', 'pages'],
        properties: {
          title: { type: 'string', minLength: 1, maxLength: 200, example: 'Fluent Python' },
          author: { type: 'string', minLength: 1, maxLength: 120, example: 'Luciano Ramalho' },
          isbn: { type: 'string', minLength: 10, maxLength: 20, example: '978-1-4920-5635-5' },
          genre: { $ref: '#/components/schemas/GenreEnum' },
          published_year: { type: 'integer', minimum: 1450, maximum: 2026, example: 2022 },
          price: { type: 'number', exclusiveMinimum: 0, maximum: 10000, example: 54.99 },
          stock: { type: 'integer', minimum: 0, maximum: 100000, example: 14 },
          pages: { type: 'integer', minimum: 1, maximum: 20000, example: 1014 },
          rating: { type: ['number', 'null'], minimum: 0, maximum: 5, example: 4.9 },
          description: {
            type: 'string',
            maxLength: 1000,
            default: '',
            example: 'Clear, concise, and effective Python programming.',
          },
        },
      },
      BookUpdate: {
        type: 'object',
        title: 'BookUpdate',
        properties: {
          title: { type: ['string', 'null'], minLength: 1, maxLength: 200 },
          author: { type: ['string', 'null'], minLength: 1, maxLength: 120 },
          isbn: { type: ['string', 'null'], minLength: 10, maxLength: 20 },
          genre: { $ref: '#/components/schemas/GenreEnum' },
          published_year: { type: ['integer', 'null'], minimum: 1450, maximum: 2026 },
          price: { type: ['number', 'null'], exclusiveMinimum: 0, maximum: 10000 },
          stock: { type: ['integer', 'null'], minimum: 0, maximum: 100000 },
          pages: { type: ['integer', 'null'], minimum: 1, maximum: 20000 },
          rating: { type: ['number', 'null'], minimum: 0, maximum: 5 },
          description: { type: ['string', 'null'], maxLength: 1000 },
        },
      },
      BookResponse: {
        type: 'object',
        title: 'BookResponse',
        required: [
          'id',
          'title',
          'author',
          'isbn',
          'genre',
          'published_year',
          'price',
          'stock',
          'pages',
          'created_at',
          'updated_at',
        ],
        properties: {
          id: { type: 'integer', example: 1 },
          title: { type: 'string' },
          author: { type: 'string' },
          isbn: { type: 'string' },
          genre: { $ref: '#/components/schemas/GenreEnum' },
          published_year: { type: 'integer' },
          price: { type: 'number' },
          stock: { type: 'integer' },
          pages: { type: 'integer' },
          rating: { type: ['number', 'null'] },
          description: { type: 'string' },
          created_at: { type: 'string', format: 'date-time' },
          updated_at: { type: 'string', format: 'date-time' },
        },
      },
      PaginatedBooksResponse: {
        type: 'object',
        title: 'PaginatedBooksResponse',
        properties: {
          items: { type: 'array', items: { $ref: '#/components/schemas/BookResponse' } },
          total: { type: 'integer' },
          limit: { type: 'integer' },
          offset: { type: 'integer' },
          filters_applied: { type: 'object' },
        },
      },
      ValidationError: {
        type: 'object',
        title: 'ValidationError',
        required: ['loc', 'msg', 'type'],
        properties: {
          loc: { type: 'array', items: { type: ['string', 'integer'] } },
          msg: { type: 'string' },
          type: { type: 'string' },
          input: {},
        },
      },
      HTTPValidationError: {
        type: 'object',
        title: 'HTTPValidationError',
        properties: {
          detail: { type: 'array', items: { $ref: '#/components/schemas/ValidationError' } },
        },
      },
      HealthResponse: {
        type: 'object',
        title: 'HealthResponse',
        properties: {
          status: { type: 'string', example: 'healthy' },
          service: { type: 'string', example: 'bookstore-rest-api' },
          books_count: { type: 'integer', example: 6 },
          timestamp: { type: 'string', format: 'date-time' },
        },
      },
    },
  },
} as const;
