import React, { useEffect, useState } from 'react';
import { X, AlertCircle } from 'lucide-react';
import {
  BOOK_GENRES,
  type Book,
  type BookGenre,
  type PydanticValidationDetail,
} from '../types/bookstore.ts';

interface BookFormModalProps {
  isOpen: boolean;
  editingBook: Book | null;
  onClose: () => void;
  onSaved: (book: Book, mode: 'create' | 'edit') => void;
}

export const BookFormModal: React.FC<BookFormModalProps> = ({
  isOpen,
  editingBook,
  onClose,
  onSaved,
}) => {
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [isbn, setIsbn] = useState('');
  const [genre, setGenre] = useState<BookGenre>('Engineering');
  const [publishedYear, setPublishedYear] = useState('2024');
  const [price, setPrice] = useState('29.99');
  const [stock, setStock] = useState('10');
  const [pages, setPages] = useState('320');
  const [rating, setRating] = useState('4.5');
  const [description, setDescription] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!isOpen) return;
    setGeneralError(null);
    setFieldErrors({});
    if (editingBook) {
      setTitle(editingBook.title);
      setAuthor(editingBook.author);
      setIsbn(editingBook.isbn);
      setGenre(editingBook.genre);
      setPublishedYear(String(editingBook.published_year));
      setPrice(String(editingBook.price));
      setStock(String(editingBook.stock));
      setPages(String(editingBook.pages));
      setRating(editingBook.rating !== null ? String(editingBook.rating) : '');
      setDescription(editingBook.description);
    } else {
      setTitle('');
      setAuthor('');
      setIsbn('978-1-4920-5635-5');
      setGenre('Engineering');
      setPublishedYear('2024');
      setPrice('39.99');
      setStock('12');
      setPages('380');
      setRating('4.8');
      setDescription('');
    }
  }, [isOpen, editingBook]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setGeneralError(null);
    setFieldErrors({});

    const payload = {
      title,
      author,
      isbn,
      genre,
      published_year: publishedYear === '' ? '' : Number(publishedYear),
      price: price === '' ? '' : Number(price),
      stock: stock === '' ? '' : Number(stock),
      pages: pages === '' ? '' : Number(pages),
      rating: rating.trim() === '' ? null : Number(rating),
      description,
    };

    try {
      const url = editingBook ? `/api/books/${editingBook.id}` : '/api/books';
      const method = editingBook ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const body = await res.json();

      if (res.status === 422 && Array.isArray(body.detail)) {
        const mapped: Record<string, string> = {};
        (body.detail as PydanticValidationDetail[]).forEach((err) => {
          const field = String(err.loc[err.loc.length - 1] ?? 'body');
          mapped[field] = err.msg;
        });
        setFieldErrors(mapped);
        setGeneralError('Request failed Pydantic schema validation (HTTP 422).');
        setSubmitting(false);
        return;
      }

      if (!res.ok) {
        setGeneralError(typeof body.detail === 'string' ? body.detail : `HTTP ${res.status} error`);
        setSubmitting(false);
        return;
      }

      onSaved(body as Book, editingBook ? 'edit' : 'create');
      onClose();
    } catch (err) {
      setGeneralError(err instanceof Error ? err.message : 'Network error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="book-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-lg">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div>
            <h2 id="book-modal-title" className="text-lg font-semibold text-slate-900">
              {editingBook ? `Edit Book #${editingBook.id}` : 'Create New Book'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 font-mono">
              {editingBook ? `PUT /api/books/${editingBook.id}` : 'POST /api/books'} · Validated via BookCreate schema
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {generalError && (
            <div className="flex items-start gap-2.5 p-3.5 rounded-lg bg-red-50 border border-red-200 text-red-800 text-sm">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{generalError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="book-title" className="block text-xs font-medium text-slate-700 mb-1.5">
                Title <span className="text-red-600">*</span>
              </label>
              <input
                id="book-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Fluent Python"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700 focus:border-teal-700"
              />
              {fieldErrors.title && (
                <p className="mt-1 text-xs text-red-600 font-mono">{fieldErrors.title}</p>
              )}
            </div>

            <div>
              <label htmlFor="book-author" className="block text-xs font-medium text-slate-700 mb-1.5">
                Author <span className="text-red-600">*</span>
              </label>
              <input
                id="book-author"
                type="text"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="e.g. Luciano Ramalho"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700 focus:border-teal-700"
              />
              {fieldErrors.author && (
                <p className="mt-1 text-xs text-red-600 font-mono">{fieldErrors.author}</p>
              )}
            </div>

            <div>
              <label htmlFor="book-isbn" className="block text-xs font-medium text-slate-700 mb-1.5">
                ISBN-10 or ISBN-13 <span className="text-red-600">*</span>
              </label>
              <input
                id="book-isbn"
                type="text"
                value={isbn}
                onChange={(e) => setIsbn(e.target.value)}
                placeholder="978-1-4920-5635-5"
                className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700 focus:border-teal-700"
              />
              {fieldErrors.isbn && (
                <p className="mt-1 text-xs text-red-600 font-mono">{fieldErrors.isbn}</p>
              )}
            </div>

            <div>
              <label htmlFor="book-genre" className="block text-xs font-medium text-slate-700 mb-1.5">
                Genre <span className="text-red-600">*</span>
              </label>
              <select
                id="book-genre"
                value={genre}
                onChange={(e) => setGenre(e.target.value as BookGenre)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700 focus:border-teal-700"
              >
                {BOOK_GENRES.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
              {fieldErrors.genre && (
                <p className="mt-1 text-xs text-red-600 font-mono">{fieldErrors.genre}</p>
              )}
            </div>

            <div>
              <label htmlFor="book-year" className="block text-xs font-medium text-slate-700 mb-1.5">
                Published Year <span className="text-red-600">*</span>
              </label>
              <input
                id="book-year"
                type="number"
                value={publishedYear}
                onChange={(e) => setPublishedYear(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700 focus:border-teal-700"
              />
              {fieldErrors.published_year && (
                <p className="mt-1 text-xs text-red-600 font-mono">{fieldErrors.published_year}</p>
              )}
            </div>

            <div>
              <label htmlFor="book-price" className="block text-xs font-medium text-slate-700 mb-1.5">
                Price (USD) <span className="text-red-600">*</span>
              </label>
              <input
                id="book-price"
                type="number"
                step="0.01"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700 focus:border-teal-700"
              />
              {fieldErrors.price && (
                <p className="mt-1 text-xs text-red-600 font-mono">{fieldErrors.price}</p>
              )}
            </div>

            <div>
              <label htmlFor="book-stock" className="block text-xs font-medium text-slate-700 mb-1.5">
                Stock <span className="text-red-600">*</span>
              </label>
              <input
                id="book-stock"
                type="number"
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700 focus:border-teal-700"
              />
              {fieldErrors.stock && (
                <p className="mt-1 text-xs text-red-600 font-mono">{fieldErrors.stock}</p>
              )}
            </div>

            <div>
              <label htmlFor="book-pages" className="block text-xs font-medium text-slate-700 mb-1.5">
                Pages <span className="text-red-600">*</span>
              </label>
              <input
                id="book-pages"
                type="number"
                value={pages}
                onChange={(e) => setPages(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700 focus:border-teal-700"
              />
              {fieldErrors.pages && (
                <p className="mt-1 text-xs text-red-600 font-mono">{fieldErrors.pages}</p>
              )}
            </div>

            <div>
              <label htmlFor="book-rating" className="block text-xs font-medium text-slate-700 mb-1.5">
                Rating (0.0 – 5.0)
              </label>
              <input
                id="book-rating"
                type="number"
                step="0.1"
                value={rating}
                onChange={(e) => setRating(e.target.value)}
                placeholder="Optional"
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700 focus:border-teal-700"
              />
              {fieldErrors.rating && (
                <p className="mt-1 text-xs text-red-600 font-mono">{fieldErrors.rating}</p>
              )}
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="book-desc" className="block text-xs font-medium text-slate-700 mb-1.5">
                Description
              </label>
              <textarea
                id="book-desc"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Short synopsis of the book..."
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700 focus:border-teal-700"
              />
              {fieldErrors.description && (
                <p className="mt-1 text-xs text-red-600 font-mono">{fieldErrors.description}</p>
              )}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-xs font-semibold text-white bg-teal-700 rounded-lg hover:bg-teal-800 disabled:opacity-60 transition-colors cursor-pointer"
            >
              {submitting ? 'Validating...' : editingBook ? 'Save Changes' : 'Create Book'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
