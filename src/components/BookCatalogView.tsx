import React, { useCallback, useEffect, useState } from 'react';
import {
  Search,
  Pencil,
  Trash2,
  RotateCcw,
  Plus,
  Minus,
  AlertCircle,
} from 'lucide-react';
import {
  BOOK_GENRES,
  type Book,
  type PaginatedBooksResponse,
} from '../types/bookstore.ts';

interface BookCatalogViewProps {
  refreshToken: number;
  onAddBook: () => void;
  onEditBook: (book: Book) => void;
}

export const BookCatalogView: React.FC<BookCatalogViewProps> = ({
  refreshToken,
  onAddBook,
  onEditBook,
}) => {
  const [books, setBooks] = useState<Book[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [resetting, setResetting] = useState(false);

  // Query filters
  const [q, setQ] = useState('');
  const [genre, setGenre] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [stockFilter, setStockFilter] = useState<'all' | 'in_stock' | 'out_of_stock'>('all');
  const [sortBy, setSortBy] = useState<'id' | 'title' | 'price' | 'published_year' | 'stock'>('id');
  const [order, setOrder] = useState<'asc' | 'desc'>('asc');

  const fetchBooks = useCallback(async () => {
    setLoading(true);
    setError(null);
    const params = new URLSearchParams();
    if (q.trim()) params.set('q', q.trim());
    if (genre) params.set('genre', genre);
    if (minPrice.trim()) params.set('min_price', minPrice.trim());
    if (maxPrice.trim()) params.set('max_price', maxPrice.trim());
    if (stockFilter === 'in_stock') params.set('in_stock', 'true');
    if (stockFilter === 'out_of_stock') params.set('in_stock', 'false');
    params.set('sort_by', sortBy);
    params.set('order', order);
    params.set('limit', '50');

    try {
      const res = await fetch(`/api/books?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 422 && Array.isArray(data.detail) && data.detail[0]?.msg) {
          setError(`Query validation error (422): ${data.detail[0].msg}`);
        } else {
          setError(typeof data.detail === 'string' ? data.detail : `HTTP ${res.status}`);
        }
        setBooks([]);
        setTotal(0);
        return;
      }
      const typed = data as PaginatedBooksResponse;
      setBooks(typed.items);
      setTotal(typed.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load catalog');
    } finally {
      setLoading(false);
    }
  }, [q, genre, minPrice, maxPrice, stockFilter, sortBy, order]);

  useEffect(() => {
    fetchBooks();
  }, [fetchBooks, refreshToken]);

  const handleDelete = async (book: Book) => {
    setBusyId(book.id);
    try {
      const res = await fetch(`/api/books/${book.id}`, { method: 'DELETE' });
      if (res.status === 204) {
        await fetchBooks();
      } else {
        const body = await res.json().catch(() => ({}));
        setError(body.detail || `Failed to delete book #${book.id}`);
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleAdjustStock = async (book: Book, delta: number) => {
    const nextStock = Math.max(0, book.stock + delta);
    if (nextStock === book.stock) return;
    setBusyId(book.id);
    try {
      const res = await fetch(`/api/books/${book.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stock: nextStock }),
      });
      if (res.ok) {
        const updated = (await res.json()) as Book;
        setBooks((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleResetSeed = async () => {
    setResetting(true);
    try {
      await fetch('/api/books/reset', { method: 'POST' });
      setQ('');
      setGenre('');
      setMinPrice('');
      setMaxPrice('');
      setStockFilter('all');
      setSortBy('id');
      setOrder('asc');
      await fetchBooks();
    } finally {
      setResetting(false);
    }
  };

  const totalUnits = books.reduce((sum, b) => sum + b.stock, 0);
  const avgPrice =
    books.length > 0 ? books.reduce((sum, b) => sum + b.price, 0) / books.length : 0;

  return (
    <div className="space-y-6">
      <div className="pb-6 border-b border-slate-200 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span>GET /api/books</span>
            <span aria-hidden="true">·</span>
            <span>Query Filtering & Sorting</span>
            <span aria-hidden="true">·</span>
            <span>Live In-Memory Store</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Book Catalog & Inventory
          </h1>
          <p className="text-sm text-slate-600 max-w-2xl">
            Every search, filter, stock update, edit, and delete action executes directly against the
            BookStore REST API endpoints.
          </p>
        </div>

        <button
          type="button"
          onClick={handleResetSeed}
          disabled={resetting}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 self-start md:self-auto cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          {resetting ? 'Resetting...' : 'Reset Seed Catalog'}
        </button>
      </div>

      {/* Summary metrics strip */}
      <div className="grid grid-cols-3 border border-slate-200 rounded-lg bg-white divide-x divide-slate-200">
        <div className="px-4 py-3.5">
          <div className="text-xs text-slate-500">Matching Titles</div>
          <div className="text-xl font-semibold font-mono tabular-nums text-slate-900 mt-0.5">
            {total}
          </div>
        </div>
        <div className="px-4 py-3.5">
          <div className="text-xs text-slate-500">Total Inventory Units</div>
          <div className="text-xl font-semibold font-mono tabular-nums text-slate-900 mt-0.5">
            {totalUnits}
          </div>
        </div>
        <div className="px-4 py-3.5">
          <div className="text-xs text-slate-500">Average Unit Price</div>
          <div className="text-xl font-semibold font-mono tabular-nums text-slate-900 mt-0.5">
            ${avgPrice.toFixed(2)}
          </div>
        </div>
      </div>

      {/* Query Filter Controls */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div className="lg:col-span-2 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Filter by title, author, or ISBN (q)"
              aria-label="Search books"
              className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
            />
          </div>

          <div>
            <select
              value={genre}
              onChange={(e) => setGenre(e.target.value)}
              aria-label="Filter by genre"
              className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
            >
              <option value="">All Genres</option>
              {BOOK_GENRES.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="number"
              min="0"
              step="0.01"
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
              placeholder="Min $"
              aria-label="Minimum price"
              className="w-full px-2.5 py-2 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
            />
            <input
              type="number"
              min="0"
              step="0.01"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              placeholder="Max $"
              aria-label="Maximum price"
              className="w-full px-2.5 py-2 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
            />
          </div>

          <div>
            <select
              value={sortBy}
              onChange={(e) =>
                setSortBy(e.target.value as 'id' | 'title' | 'price' | 'published_year' | 'stock')
              }
              aria-label="Sort by"
              className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
            >
              <option value="id">Sort: ID</option>
              <option value="title">Sort: Title</option>
              <option value="price">Sort: Price</option>
              <option value="published_year">Sort: Year</option>
              <option value="stock">Sort: Stock</option>
            </select>
          </div>

          <div>
            <select
              value={order}
              onChange={(e) => setOrder(e.target.value as 'asc' | 'desc')}
              aria-label="Sort order"
              className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
            >
              <option value="asc">Ascending</option>
              <option value="desc">Descending</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg" role="group" aria-label="Availability filter">
            {(
              [
                { id: 'all', label: 'All Stock' },
                { id: 'in_stock', label: 'In Stock' },
                { id: 'out_of_stock', label: 'Out of Stock' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setStockFilter(opt.id)}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  stockFilter === opt.id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {(q || genre || minPrice || maxPrice || stockFilter !== 'all') && (
            <button
              type="button"
              onClick={() => {
                setQ('');
                setGenre('');
                setMinPrice('');
                setMaxPrice('');
                setStockFilter('all');
              }}
              className="text-xs font-medium text-teal-800 hover:underline cursor-pointer"
            >
              Clear filters
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 p-4 rounded-lg bg-red-50 border border-red-200 text-red-800 text-sm">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Data Grid */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-600">
                <th className="py-3 px-4 w-14">ID</th>
                <th className="py-3 px-4">Title & Author</th>
                <th className="py-3 px-4">ISBN</th>
                <th className="py-3 px-4">Genre</th>
                <th className="py-3 px-4 text-right">Year</th>
                <th className="py-3 px-4 text-right">Price</th>
                <th className="py-3 px-4 text-right">Stock</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {loading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td className="py-3.5 px-4"><div className="h-4 w-6 bg-slate-200 rounded" /></td>
                    <td className="py-3.5 px-4"><div className="h-4 w-48 bg-slate-200 rounded" /></td>
                    <td className="py-3.5 px-4"><div className="h-4 w-32 bg-slate-200 rounded" /></td>
                    <td className="py-3.5 px-4"><div className="h-4 w-24 bg-slate-200 rounded" /></td>
                    <td className="py-3.5 px-4"><div className="h-4 w-12 ml-auto bg-slate-200 rounded" /></td>
                    <td className="py-3.5 px-4"><div className="h-4 w-16 ml-auto bg-slate-200 rounded" /></td>
                    <td className="py-3.5 px-4"><div className="h-4 w-16 ml-auto bg-slate-200 rounded" /></td>
                    <td className="py-3.5 px-4"><div className="h-4 w-16 ml-auto bg-slate-200 rounded" /></td>
                  </tr>
                ))
              ) : books.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 px-4 text-center">
                    <p className="text-sm font-medium text-slate-900">
                      No books match the current query parameters.
                    </p>
                    <p className="text-xs text-slate-500 mt-1 mb-4">
                      Adjust your filter criteria or create a new book record via POST /api/books.
                    </p>
                    <button
                      type="button"
                      onClick={onAddBook}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-teal-700 rounded-lg hover:bg-teal-800 transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add Book
                    </button>
                  </td>
                </tr>
              ) : (
                books.map((book) => (
                  <tr key={book.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4 font-mono text-xs tabular-nums text-slate-500">
                      #{book.id}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-900">{book.title}</div>
                      <div className="text-xs text-slate-500">
                        {book.author} · {book.pages} pp
                        {book.rating !== null ? ` · ${book.rating.toFixed(1)}/5` : ''}
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-600 whitespace-nowrap">
                      {book.isbn}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-700 whitespace-nowrap">
                      {book.genre}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs tabular-nums text-slate-700 text-right">
                      {book.published_year}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs tabular-nums font-medium text-slate-900 text-right">
                      ${book.price.toFixed(2)}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={busyId === book.id || book.stock === 0}
                          onClick={() => handleAdjustStock(book, -1)}
                          aria-label={`Decrease stock for ${book.title}`}
                          className="p-1 text-slate-500 hover:text-slate-900 disabled:opacity-30 rounded border border-slate-200 hover:bg-slate-100 cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span
                          className={`inline-block w-8 text-center font-mono text-xs tabular-nums font-medium ${
                            book.stock === 0 ? 'text-rose-700' : 'text-slate-900'
                          }`}
                        >
                          {book.stock}
                        </span>
                        <button
                          type="button"
                          disabled={busyId === book.id}
                          onClick={() => handleAdjustStock(book, 1)}
                          aria-label={`Increase stock for ${book.title}`}
                          className="p-1 text-slate-500 hover:text-slate-900 disabled:opacity-30 rounded border border-slate-200 hover:bg-slate-100 cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onEditBook(book)}
                          aria-label={`Edit ${book.title}`}
                          className="p-1.5 text-slate-600 hover:text-teal-800 hover:bg-slate-100 rounded transition-colors cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={busyId === book.id}
                          onClick={() => handleDelete(book)}
                          aria-label={`Delete ${book.title}`}
                          className="p-1.5 text-slate-600 hover:text-rose-700 hover:bg-rose-50 rounded transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
