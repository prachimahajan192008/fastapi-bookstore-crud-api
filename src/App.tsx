import { useEffect, useState } from 'react';
import { TopBar, type ActiveTab } from './components/TopBar.tsx';
import { SwaggerDocsView } from './components/SwaggerDocsView.tsx';
import { BookCatalogView } from './components/BookCatalogView.tsx';
import { ValidationLabView } from './components/ValidationLabView.tsx';
import { ProjectSourceView } from './components/ProjectSourceView.tsx';
import { BookFormModal } from './components/BookFormModal.tsx';
import type { Book } from './types/bookstore.ts';

function getInitialTab(): ActiveTab {
  if (typeof window !== 'undefined' && window.location.pathname === '/docs') {
    return 'docs';
  }
  return 'docs';
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>(getInitialTab);
  const [refreshToken, setRefreshToken] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingBook, setEditingBook] = useState<Book | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    const handlePopState = () => {
      if (window.location.pathname === '/docs') {
        setActiveTab('docs');
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const handleSelectTab = (tab: ActiveTab) => {
    setActiveTab(tab);
    const targetPath = tab === 'docs' ? '/docs' : '/';
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
  };

  const notifyMutation = (message?: string) => {
    setRefreshToken((n) => n + 1);
    if (message) {
      setToastMessage(message);
      setTimeout(() => setToastMessage(null), 3200);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <TopBar
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        onOpenAddBook={() => {
          setEditingBook(null);
          setModalOpen(true);
        }}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8">
        {toastMessage && (
          <div
            role="status"
            className="mb-6 px-4 py-3 text-xs font-medium bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-lg flex items-center justify-between"
          >
            <span>{toastMessage}</span>
            <button
              type="button"
              onClick={() => setToastMessage(null)}
              className="text-emerald-700 hover:underline cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {activeTab === 'docs' && (
          <SwaggerDocsView onDataMutated={() => notifyMutation()} />
        )}

        {activeTab === 'catalog' && (
          <BookCatalogView
            refreshToken={refreshToken}
            onAddBook={() => {
              setEditingBook(null);
              setModalOpen(true);
            }}
            onEditBook={(book) => {
              setEditingBook(book);
              setModalOpen(true);
            }}
          />
        )}

        {activeTab === 'validation' && (
          <ValidationLabView onDataMutated={() => notifyMutation()} />
        )}

        {activeTab === 'source' && <ProjectSourceView />}
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>BookStore REST API · Asynchronous CRUD & Pydantic Validation</span>
          <div className="flex items-center gap-4">
            <a href="/openapi.json" target="_blank" rel="noreferrer" className="hover:text-slate-900">
              OpenAPI JSON
            </a>
            <button
              type="button"
              onClick={() => handleSelectTab('source')}
              className="hover:text-slate-900 cursor-pointer"
            >
              README.md
            </button>
          </div>
        </div>
      </footer>

      <BookFormModal
        isOpen={modalOpen}
        editingBook={editingBook}
        onClose={() => setModalOpen(false)}
        onSaved={(book, mode) => {
          notifyMutation(
            mode === 'create'
              ? `Created book #${book.id}: ${book.title}`
              : `Updated book #${book.id}: ${book.title}`
          );
        }}
      />
    </div>
  );
}
