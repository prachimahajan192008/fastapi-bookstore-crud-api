export const BOOK_GENRES = [
  'Fiction',
  'Non-Fiction',
  'Science & Tech',
  'Engineering',
  'History',
  'Biography',
  'Mystery',
  'Philosophy',
] as const;

export type BookGenre = (typeof BOOK_GENRES)[number];

export interface Book {
  id: number;
  title: string;
  author: string;
  isbn: string;
  genre: BookGenre;
  published_year: number;
  price: number;
  stock: number;
  pages: number;
  rating: number | null;
  description: string;
  created_at: string;
  updated_at: string;
}

export interface BookCreateInput {
  title: string;
  author: string;
  isbn: string;
  genre: BookGenre;
  published_year: number;
  price: number;
  stock: number;
  pages: number;
  rating?: number | null;
  description?: string;
}

export type BookUpdateInput = Partial<BookCreateInput>;

export interface PaginatedBooksResponse {
  items: Book[];
  total: number;
  limit: number;
  offset: number;
  filters_applied: {
    q?: string;
    genre?: string;
    author?: string;
    min_price?: number;
    max_price?: number;
    in_stock?: boolean;
    sort_by?: string;
    order?: string;
  };
}

export interface PydanticValidationDetail {
  type: string;
  loc: (string | number)[];
  msg: string;
  input: unknown;
}

export interface HTTPValidationError {
  detail: PydanticValidationDetail[];
}

export interface HealthResponse {
  status: string;
  service: string;
  books_count: number;
  timestamp: string;
}
