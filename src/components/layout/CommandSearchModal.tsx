import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Cpu, FileText, Hash, Search, X } from 'lucide-react';
import {
  ALL_ARTICLES,
  filterAndSortArticles,
  getAllTagsWithCounts,
  normalizeSearchText,
  resolveArticleEntry,
} from '../../lib/articles';
import { useEngagement } from '../../lib/engagement';
import { useLocale } from '../../i18n/LocaleContext';

interface CommandSearchModalProps {
  open: boolean;
  onClose: () => void;
}

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function CommandSearchModal({ open, onClose }: CommandSearchModalProps) {
  const navigate = useNavigate();
  const { locale, t, getTagLabel, formatDate } = useLocale();
  const { getLikeCount } = useEngagement();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);

  const modalRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const resultRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const navigatingRef = useRef(false);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const allTags = useMemo(() => getAllTagsWithCounts(), []);

  const matchingTags = useMemo(() => {
    const norm = normalizeSearchText(query);
    if (!norm) return allTags;
    return allTags.filter(({ tag }) => {
      const label = getTagLabel(tag);
      return (
        normalizeSearchText(tag).includes(norm) ||
        normalizeSearchText(label).includes(norm)
      );
    });
  }, [allTags, query, getTagLabel]);

  const matchingArticles = useMemo(() => {
    return filterAndSortArticles(ALL_ARTICLES, {
      query,
      selectedTags: [],
      interactiveOnly: false,
      sortBy: 'newest',
      locale,
      getLikeCount,
    });
  }, [query, locale, getLikeCount]);

  useEffect(() => {
    if (matchingArticles.length === 0) {
      setActiveIndex(-1);
    } else {
      setActiveIndex(0);
    }
  }, [query, open, matchingArticles.length]);

  useEffect(() => {
    if (!open || activeIndex < 0) return;
    resultRefs.current[activeIndex]?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, open]);

  useEffect(() => {
    if (!open) return;

    navigatingRef.current = false;
    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    setQuery('');

    const rafId = window.requestAnimationFrame(() => {
      inputRef.current?.focus();
    });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCloseRef.current();
        return;
      }

      if (event.key === 'Tab' && modalRef.current) {
        const focusable = Array.from(
          modalRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
        );
        if (focusable.length === 0) return;

        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        const active = document.activeElement as HTMLElement | null;

        if (event.shiftKey) {
          if (active === first || !modalRef.current.contains(active)) {
            event.preventDefault();
            last.focus();
          }
        } else if (active === last || !modalRef.current.contains(active)) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.cancelAnimationFrame(rafId);
      document.removeEventListener('keydown', handleKeyDown);
      if (!navigatingRef.current) {
        if (previousFocusRef.current?.isConnected) {
          previousFocusRef.current.focus();
        } else {
          const candidates = Array.from(
            document.querySelectorAll<HTMLElement>('.mobile-menu-btn, .search-trigger'),
          );
          const visibleFallback =
            candidates.find((el) => el.getClientRects().length > 0) ?? candidates[0];
          visibleFallback?.focus();
        }
      }
    };
  }, [open]);

  if (!open) return null;

  const handleSelectArticle = (slug: string) => {
    navigatingRef.current = true;
    onClose();
    navigate(`/articles/${slug}`);
  };

  const handleSelectTag = (tag: string) => {
    navigatingRef.current = true;
    onClose();
    navigate(`/?tag=${encodeURIComponent(tag)}#catalog-heading`, {
      state: { scrollToHash: true },
    });
  };

  const handleInputKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    const count = matchingArticles.length;
    if (count === 0) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((prev) => (prev + 1) % count);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? count - 1 : prev - 1));
    } else if (event.key === 'Enter' && activeIndex >= 0 && matchingArticles[activeIndex]) {
      event.preventDefault();
      handleSelectArticle(matchingArticles[activeIndex].slug);
    }
  };

  const activeDescendantId =
    activeIndex >= 0 && matchingArticles[activeIndex]
      ? `search-result-${matchingArticles[activeIndex].slug}`
      : undefined;

  return (
    <div
      className="search-modal-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={modalRef}
        className="search-modal"
        role="dialog"
        aria-modal="true"
        aria-label={t.searchModal.dialogLabel}
      >
        <div className="search-modal-input-row">
          <Search size={18} strokeWidth={1.8} className="search-modal-icon" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            className="search-modal-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleInputKeyDown}
            placeholder={t.searchModal.placeholder}
            aria-label={t.searchModal.inputLabel}
            role="combobox"
            aria-expanded={open && matchingArticles.length > 0}
            aria-controls={matchingArticles.length > 0 ? 'command-search-results' : undefined}
            aria-activedescendant={activeDescendantId}
            autoComplete="off"
            spellCheck={false}
          />
          {query && (
            <button
              type="button"
              className="search-clear-btn"
              onClick={() => {
                setQuery('');
                inputRef.current?.focus();
              }}
              aria-label={t.searchModal.clearSearch}
            >
              <X size={15} />
            </button>
          )}
          <button
            type="button"
            className="search-esc-btn"
            onClick={onClose}
            aria-label={t.searchModal.close}
          >
            ESC
          </button>
        </div>

        <div className="search-modal-body">
          {matchingTags.length > 0 && (
            <section className="search-section">
              <div className="search-section-label">
                <Hash size={13} aria-hidden="true" />
                <span>{t.searchModal.tagsHeading}</span>
              </div>
              <div className="search-tag-list">
                {matchingTags.map(({ tag, count }) => (
                  <button
                    key={tag}
                    type="button"
                    className="search-tag-chip"
                    onClick={() => handleSelectTag(tag)}
                  >
                    <span>{getTagLabel(tag)}</span>
                    <span className="search-tag-count">{count}</span>
                  </button>
                ))}
              </div>
            </section>
          )}

          <section className="search-section">
            <div className="search-section-label">
              <span>
                {t.searchModal.articlesHeading} ({matchingArticles.length})
              </span>
            </div>

            {ALL_ARTICLES.length === 0 ? (
              <div className="search-empty">
                <p>{t.searchModal.emptyCatalog}</p>
              </div>
            ) : matchingArticles.length === 0 ? (
              <div className="search-empty">
                <p>
                  {t.searchModal.noResults} "{query}".
                </p>
              </div>
            ) : (
              <ul
                id="command-search-results"
                className="search-result-list"
                role="listbox"
                aria-label={t.searchModal.articlesHeading}
              >
                {matchingArticles.map((article, idx) => {
                  const { entry } = resolveArticleEntry(article, locale);
                  const isActive = idx === activeIndex;
                  return (
                    <li key={article.slug} role="presentation">
                      <button
                        id={`search-result-${article.slug}`}
                        ref={(el) => {
                          resultRefs.current[idx] = el;
                        }}
                        type="button"
                        role="option"
                        aria-selected={isActive}
                        className={`search-result-item ${isActive ? 'is-keyboard-active' : ''}`}
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={() => handleSelectArticle(article.slug)}
                      >
                        <div className="search-result-plate">
                          <FileText size={15} strokeWidth={1.8} aria-hidden="true" />
                        </div>
                        <div className="search-result-content">
                          <div className="search-result-title-row">
                            <span className="search-result-title">
                              {entry.frontmatter.title}
                            </span>
                            {article.hasInteractive && (
                              <span
                                className="search-interactive-dot"
                                title={t.searchModal.interactiveTitle}
                              >
                                <Cpu size={12} aria-hidden="true" />
                              </span>
                            )}
                          </div>
                          <div className="search-result-meta">
                            <span>{entry.frontmatter.category}</span>
                            <span aria-hidden="true">·</span>
                            <span>{formatDate(article.publishedAt, locale)}</span>
                            <span aria-hidden="true">·</span>
                            <span>
                              {entry.frontmatter.readingTime} {t.article.minShort}
                            </span>
                          </div>
                        </div>
                        <ArrowRight size={15} className="search-result-arrow" aria-hidden="true" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>

        <div className="search-modal-footer">
          <span>{t.searchModal.hintFooter}</span>
        </div>
      </div>
    </div>
  );
}
