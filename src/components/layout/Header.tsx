import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Bookmark, Compass, Info, Menu, Moon, Search, Sun, X } from 'lucide-react';
import { useTheme } from '../../theme/ThemeContext';
import { useLocale } from '../../i18n/LocaleContext';
import { useEngagement } from '../../lib/engagement';
import { PalettePicker } from './PalettePicker';

interface HeaderProps {
  onOpenSearch: () => void;
}

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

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
  const { locale, t, toggleLocale } = useLocale();
  const { bookmarkedSlugs } = useEngagement();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isMac, setIsMac] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);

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

    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;

    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';

    const backdropEl = backdropRef.current;
    const drawerEl = drawerRef.current;

    const handleBackdropScroll = (event: WheelEvent | TouchEvent) => {
      event.preventDefault();
    };

    const handleDrawerWheel = (event: WheelEvent) => {
      if (drawerEl && drawerEl.scrollHeight <= drawerEl.clientHeight) {
        event.preventDefault();
      }
    };

    backdropEl?.addEventListener('wheel', handleBackdropScroll, { passive: false });
    backdropEl?.addEventListener('touchmove', handleBackdropScroll, { passive: false });
    drawerEl?.addEventListener('wheel', handleDrawerWheel, { passive: false });

    const rafId = window.requestAnimationFrame(() => {
      const firstFocusable = drawerRef.current?.querySelector<HTMLElement>(FOCUSABLE_SELECTOR);
      firstFocusable?.focus();
    });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setMobileOpen(false);
        menuButtonRef.current?.focus();
        return;
      }

      if (event.key === 'Tab' && drawerRef.current) {
        const focusable = Array.from(
          drawerRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
        );
        if (focusable.length === 0) return;

        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        const active = document.activeElement as HTMLElement | null;

        if (event.shiftKey) {
          if (active === first || !drawerRef.current.contains(active)) {
            event.preventDefault();
            last.focus();
          }
        } else if (active === last || !drawerRef.current.contains(active)) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
      backdropEl?.removeEventListener('wheel', handleBackdropScroll);
      backdropEl?.removeEventListener('touchmove', handleBackdropScroll);
      drawerEl?.removeEventListener('wheel', handleDrawerWheel);
      window.cancelAnimationFrame(rafId);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [mobileOpen]);

  const bookmarkCount = bookmarkedSlugs.length;

  return (
    <>
    <header className={`site-header ${mobileOpen ? 'is-drawer-open' : ''}`}>
      <div className="container header-inner">
        <Link to="/" className="brand-link" aria-label={t.nav.homeAriaLabel}>
          <BrandMark />
          <span className="brand-wordmark">CS Atlas</span>
        </Link>

        <nav className="desktop-nav" aria-label={t.nav.mainNavLabel}>
          <NavLink to="/" end className={({ isActive }) => `nav-link ${isActive ? 'is-active' : ''}`}>
            {t.nav.atlas}
          </NavLink>
          <NavLink
            to="/bookmarks"
            className={({ isActive }) => `nav-link nav-link-bookmarks ${isActive ? 'is-active' : ''}`}
          >
            <span>{t.nav.bookmarks}</span>
            {bookmarkCount > 0 && (
              <span className="nav-count-pill">
                {bookmarkCount}
                <span className="sr-only"> {t.nav.savedCountSuffix}</span>
              </span>
            )}
          </NavLink>
          <NavLink to="/about" className={({ isActive }) => `nav-link ${isActive ? 'is-active' : ''}`}>
            {t.nav.about}
          </NavLink>
        </nav>

        <div className="header-utils">
          <button
            type="button"
            className="search-trigger"
            onClick={onOpenSearch}
            aria-label={t.nav.openSearch}
          >
            <Search size={15} strokeWidth={1.8} />
            <span className="search-trigger-label">
              {location.pathname === '/' ? t.nav.quickSearchLabel : t.nav.searchPlaceholder}
            </span>
            <kbd className="search-kbd">{isMac ? '⌘K' : 'Ctrl+K'}</kbd>
          </button>

          <button
            type="button"
            className="locale-toggle"
            onClick={toggleLocale}
            aria-label={t.nav.switchToOtherLocale}
            title={t.nav.switchLocaleTitle}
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
            aria-label={theme === 'dark' ? t.nav.switchToLight : t.nav.switchToDark}
            title={theme === 'dark' ? t.nav.lightMode : t.nav.darkMode}
          >
            {theme === 'dark' ? <Sun size={16} strokeWidth={1.8} /> : <Moon size={16} strokeWidth={1.8} />}
          </button>

          <button
            ref={menuButtonRef}
            type="button"
            className="icon-btn mobile-menu-btn"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={mobileOpen ? t.nav.closeMenu : t.nav.openMenu}
          >
            {mobileOpen ? <X size={18} strokeWidth={1.8} /> : <Menu size={18} strokeWidth={1.8} />}
            {bookmarkCount > 0 && !mobileOpen && (
              <span className="mobile-menu-badge" aria-hidden="true">
                {bookmarkCount}
              </span>
            )}
          </button>
        </div>
      </div>
    </header>

    {mobileOpen && (
      <>
        <div className="header-spacer" aria-hidden="true" />
        <div
          ref={backdropRef}
          className="mobile-nav-backdrop"
          aria-hidden="true"
          onClick={() => {
            setMobileOpen(false);
            menuButtonRef.current?.focus();
          }}
        />
        <div
          ref={drawerRef}
          className="mobile-nav-drawer"
          id="mobile-nav-drawer"
          role="dialog"
          aria-modal="true"
          aria-label={t.nav.mobileNavLabel}
        >
          <div className="container mobile-nav-inner">
            <div className="mobile-drawer-header">
              <span className="mobile-drawer-title">{t.nav.mobileMenuTitle}</span>
              <button
                type="button"
                className="icon-btn mobile-drawer-close"
                onClick={() => {
                  setMobileOpen(false);
                  menuButtonRef.current?.focus();
                }}
                aria-label={t.nav.closeMenu}
              >
                <X size={18} strokeWidth={1.8} aria-hidden="true" />
              </button>
            </div>

            <button
              type="button"
              className="mobile-search-btn"
              onClick={() => {
                setMobileOpen(false);
                onOpenSearch();
              }}
            >
              <Search size={16} strokeWidth={1.8} aria-hidden="true" />
              <span>{t.searchModal.placeholder}</span>
            </button>

            <nav className="mobile-nav-links">
              <NavLink to="/" end className={({ isActive }) => `mobile-nav-link ${isActive ? 'is-active' : ''}`}>
                <span className="mobile-nav-link-row">
                  <Compass size={15} strokeWidth={1.8} aria-hidden="true" />
                  <span>{t.nav.atlas}</span>
                </span>
              </NavLink>
              <NavLink
                to="/bookmarks"
                className={({ isActive }) => `mobile-nav-link ${isActive ? 'is-active' : ''}`}
              >
                <span className="mobile-nav-link-row">
                  <Bookmark size={15} strokeWidth={1.8} aria-hidden="true" />
                  <span>{t.nav.bookmarks}</span>
                </span>
                {bookmarkCount > 0 && (
                  <span className="nav-count-pill">
                    {bookmarkCount}
                    <span className="sr-only"> {t.nav.savedCountSuffix}</span>
                  </span>
                )}
              </NavLink>
              <NavLink to="/about" className={({ isActive }) => `mobile-nav-link ${isActive ? 'is-active' : ''}`}>
                <span className="mobile-nav-link-row">
                  <Info size={15} strokeWidth={1.8} aria-hidden="true" />
                  <span>{t.nav.about}</span>
                </span>
              </NavLink>
            </nav>
          </div>
        </div>
      </>
    )}
    </>
  );
}
