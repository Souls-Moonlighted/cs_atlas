import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Bookmark, Menu, Moon, Search, Sun, X } from 'lucide-react';
import { useTheme } from '../../theme/ThemeContext';
import { useLocale } from '../../i18n/LocaleContext';
import { useEngagement } from '../../lib/engagement';
import { PalettePicker } from './PalettePicker';

interface HeaderProps {
  onOpenSearch: () => void;
}

export function BrandMark() {
  return (
    <svg
      className="brand-mark"
      width="28"
      height="28"
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <circle cx="14" cy="14" r="11.5" stroke="currentColor" strokeWidth="1.25" strokeOpacity="0.45" />
      <circle cx="14" cy="14" r="6.5" stroke="currentColor" strokeWidth="1" strokeDasharray="2 2.5" strokeOpacity="0.55" />
      <line x1="14" y1="1.5" x2="14" y2="5.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      <line x1="14" y1="22.5" x2="14" y2="26.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      <line x1="1.5" y1="14" x2="5.5" y2="14" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      <line x1="22.5" y1="14" x2="26.5" y2="14" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M9.5 17.5L14 8.5L19 15.5" stroke="var(--accent)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="14" cy="8.5" r="2.1" fill="var(--accent)" />
      <circle cx="9.5" cy="17.5" r="1.8" fill="var(--bg)" stroke="var(--accent-2)" strokeWidth="1.6" />
      <circle cx="19" cy="15.5" r="1.8" fill="var(--bg)" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

export function Header({ onOpenSearch }: HeaderProps) {
  const { theme, toggleTheme } = useTheme();
  const { locale, toggleLocale } = useLocale();
  const { bookmarkedSlugs } = useEngagement();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isMac, setIsMac] = useState(false);

  useEffect(() => {
    if (typeof navigator !== 'undefined') {
      setIsMac(/Mac|iPod|iPhone|iPad/i.test(navigator.platform || navigator.userAgent));
    }
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!mobileOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileOpen(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [mobileOpen]);

  const bookmarkCount = bookmarkedSlugs.length;

  return (
    <header className="site-header">
      <div className="container header-inner">
        <Link to="/" className="brand-link" aria-label="CS Atlas Home">
          <BrandMark />
          <span className="brand-wordmark">CS Atlas</span>
          <span className="brand-coord" aria-hidden="true">
            {locale === 'vi' ? 'VI' : 'EN'}
          </span>
        </Link>

        <nav className="desktop-nav" aria-label={locale === 'vi' ? 'Điều hướng chính' : 'Main navigation'}>
          <NavLink to="/" end className={({ isActive }) => `nav-link ${isActive ? 'is-active' : ''}`}>
            Atlas
          </NavLink>
          <NavLink
            to="/bookmarks"
            className={({ isActive }) => `nav-link nav-link-bookmarks ${isActive ? 'is-active' : ''}`}
          >
            <span>{locale === 'vi' ? 'Đã lưu' : 'Bookmarks'}</span>
            {bookmarkCount > 0 && (
              <span className="nav-count-pill" aria-label={`${bookmarkCount}`}>
                {bookmarkCount}
              </span>
            )}
          </NavLink>
          <NavLink to="/about" className={({ isActive }) => `nav-link ${isActive ? 'is-active' : ''}`}>
            {locale === 'vi' ? 'Giới thiệu' : 'About'}
          </NavLink>
        </nav>

        <div className="header-utils">
          <button
            type="button"
            className="search-trigger"
            onClick={onOpenSearch}
            aria-label={locale === 'vi' ? 'Mở tìm kiếm' : 'Open search'}
          >
            <Search size={15} strokeWidth={1.8} />
            <span className="search-trigger-label">
              {locale === 'vi' ? 'Tìm kiếm...' : 'Search...'}
            </span>
            <kbd className="search-kbd">{isMac ? '⌘K' : 'Ctrl+K'}</kbd>
          </button>

          <button
            type="button"
            className="locale-toggle"
            onClick={toggleLocale}
            aria-label={
              locale === 'vi'
                ? 'Chuyển sang tiếng Anh'
                : 'Switch to Vietnamese'
            }
            title={
              locale === 'vi'
                ? 'Switch to English'
                : 'Chuyển sang Tiếng Việt'
            }
          >
            <span className={locale === 'en' ? 'is-active' : ''}>EN</span>
            <span className="locale-sep" aria-hidden="true">/</span>
            <span className={locale === 'vi' ? 'is-active' : ''}>VI</span>
          </button>

          <PalettePicker />

          <button
            type="button"
            className="icon-btn"
            onClick={toggleTheme}
            aria-label={
              theme === 'dark'
                ? locale === 'vi'
                  ? 'Chuyển sang nền sáng'
                  : 'Switch to light mode'
                : locale === 'vi'
                  ? 'Chuyển sang nền tối'
                  : 'Switch to dark mode'
            }
            title={
              theme === 'dark'
                ? locale === 'vi'
                  ? 'Nền sáng'
                  : 'Light mode'
                : locale === 'vi'
                  ? 'Nền tối'
                  : 'Dark mode'
            }
          >
            {theme === 'dark' ? <Sun size={16} strokeWidth={1.8} /> : <Moon size={16} strokeWidth={1.8} />}
          </button>

          <button
            type="button"
            className="icon-btn mobile-menu-btn"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={locale === 'vi' ? 'Mở menu' : 'Toggle menu'}
          >
            {mobileOpen ? <X size={18} strokeWidth={1.8} /> : <Menu size={18} strokeWidth={1.8} />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="mobile-nav-drawer" id="mobile-nav-drawer">
          <div className="container mobile-nav-inner">
            <button
              type="button"
              className="mobile-search-btn"
              onClick={() => {
                setMobileOpen(false);
                onOpenSearch();
              }}
            >
              <Search size={16} strokeWidth={1.8} />
              <span>{locale === 'vi' ? 'Tìm bài viết, chủ đề...' : 'Search essays, tags...'}</span>
            </button>

            <nav className="mobile-nav-links" aria-label={locale === 'vi' ? 'Menu di động' : 'Mobile navigation'}>
              <NavLink to="/" end className={({ isActive }) => `mobile-nav-link ${isActive ? 'is-active' : ''}`}>
                Atlas
              </NavLink>
              <NavLink
                to="/bookmarks"
                className={({ isActive }) => `mobile-nav-link ${isActive ? 'is-active' : ''}`}
              >
                <span className="mobile-nav-link-row">
                  <Bookmark size={15} strokeWidth={1.8} />
                  <span>{locale === 'vi' ? 'Đã lưu' : 'Bookmarks'}</span>
                </span>
                {bookmarkCount > 0 && <span className="nav-count-pill">{bookmarkCount}</span>}
              </NavLink>
              <NavLink to="/about" className={({ isActive }) => `mobile-nav-link ${isActive ? 'is-active' : ''}`}>
                {locale === 'vi' ? 'Giới thiệu' : 'About'}
              </NavLink>
            </nav>
          </div>
        </div>
      )}
    </header>
  );
}
