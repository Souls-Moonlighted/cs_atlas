import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, Route, Routes, useLocation } from 'react-router-dom';
import { Header } from './components/layout/Header';
import { Footer } from './components/layout/Footer';
import { CommandSearchModal } from './components/layout/CommandSearchModal';
import { HomePage } from './pages/HomePage';
import { ArticlePage } from './pages/ArticlePage';
import { BookmarksPage } from './pages/BookmarksPage';
import { AboutPage } from './pages/AboutPage';
import { NotFoundPage } from './pages/NotFoundPage';

import { useLocale } from './i18n/LocaleContext';
import { useEngagement } from './lib/engagement';

function ScrollToTop() {
  const { pathname, hash, key, state } = useLocation();
  const prevRef = useRef({ pathname, hash, key });
  const hasMountedRef = useRef(false);

  useEffect(() => {
    const prev = prevRef.current;
    prevRef.current = { pathname, hash, key };

    const pathnameChanged = prev.pathname !== pathname;
    const hashChanged = prev.hash !== hash;
    const explicitHashScroll = Boolean(
      (state as { scrollToHash?: boolean } | null)?.scrollToHash && prev.key !== key,
    );

    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      if (hash) {
        const target = document.getElementById(hash.slice(1));
        if (target) {
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
          return;
        }
      }
      window.scrollTo({ top: 0, behavior: 'auto' });
      return;
    }

    if (pathnameChanged) {
      if (hash) {
        const target = document.getElementById(hash.slice(1));
        if (target) {
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
          return;
        }
      }
      window.scrollTo({ top: 0, behavior: 'auto' });
      return;
    }

    if (hash && (hashChanged || explicitHashScroll)) {
      const target = document.getElementById(hash.slice(1));
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  }, [pathname, hash, key, state]);

  return null;
}

export default function App() {
  const { t } = useLocale();
  const { bookmarkNotice, clearBookmarkNotice } = useEngagement();
  const [searchOpen, setSearchOpen] = useState(false);
  const handleCloseSearch = useCallback(() => setSearchOpen(false), []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSearchOpen((prev) => !prev);
        return;
      }

      if (
        event.key === '/' &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey &&
        !searchOpen
      ) {
        if (document.querySelector('.mobile-nav-drawer')) return;
        const active = document.activeElement;
        const tag = active?.tagName;
        const isEditable =
          tag === 'INPUT' ||
          tag === 'TEXTAREA' ||
          tag === 'SELECT' ||
          (active instanceof HTMLElement && active.isContentEditable);
        if (isEditable) return;

        const filterInput = document.querySelector<HTMLInputElement>('.filter-search-input');
        event.preventDefault();
        if (filterInput && filterInput.getClientRects().length > 0) {
          filterInput.focus();
        } else {
          setSearchOpen(true);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [searchOpen]);

  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link">
        {t.nav.skipToContent}
      </a>
      <ScrollToTop />
      <Header onOpenSearch={() => setSearchOpen(true)} />

      <main className="app-main" id="main-content" tabIndex={-1}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/articles/:slug" element={<ArticlePage />} />
          <Route path="/bookmarks" element={<BookmarksPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>

      <Footer />

      <CommandSearchModal open={searchOpen} onClose={handleCloseSearch} />

      {bookmarkNotice && (
        <div className="bookmark-toast" role="status" aria-live="polite">
          <span>
            {bookmarkNotice.action === 'added'
              ? t.article.bookmarkSavedToast
              : t.article.bookmarkRemovedToast}
          </span>
          {bookmarkNotice.action === 'added' && (
            <Link
              to="/bookmarks"
              className="bookmark-toast-link"
              onClick={clearBookmarkNotice}
            >
              {t.article.viewBookmarks}
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
