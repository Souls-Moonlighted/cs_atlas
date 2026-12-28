import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, FileText, Hash, Search, Sparkles, X } from 'lucide-react';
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

export function CommandSearchModal({ open, onClose }: CommandSearchModalProps) {
  const navigate = useNavigate();
  const { locale, getTagLabel, formatDate } = useLocale();
  const { getLikeCount } = useEngagement();
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    setQuery('');

    const rafId = window.requestAnimationFrame(() => {
      inputRef.current?.focus();
    });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.cancelAnimationFrame(rafId);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);

  const allTags = useMemo(() => getAllTagsWithCounts(), []);

  const matchingTags = useMemo(() => {
    const norm = normalizeSearchText(query);
    if (!norm) return allTags.slice(0, 8);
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

  if (!open) return null;

  const handleSelectArticle = (slug: string) => {
    onClose();
    navigate(`/articles/${slug}`);
  };

  const handleSelectTag = (tag: string) => {
    onClose();
    navigate(`/?tag=${encodeURIComponent(tag)}`);
  };

  return (
    <div
      className="search-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={locale === 'vi' ? 'Tìm kiếm toàn cục' : 'Global search'}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="search-modal">
        <div className="search-modal-input-row">
          <Search size={18} strokeWidth={1.8} className="search-modal-icon" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            className="search-modal-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              locale === 'vi'
                ? 'Tìm bài viết, thuật toán, chủ đề (hỗ trợ không dấu)...'
                : 'Search essays, algorithms, topics...'
            }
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
              aria-label={locale === 'vi' ? 'Xóa từ khóa' : 'Clear search'}
            >
              <X size={15} />
            </button>
          )}
          <button
            type="button"
            className="search-esc-btn"
            onClick={onClose}
            aria-label={locale === 'vi' ? 'Đóng' : 'Close'}
          >
            ESC
          </button>
        </div>

        <div className="search-modal-body">
          {matchingTags.length > 0 && (
            <section className="search-section">
              <div className="search-section-label">
                <Hash size={13} aria-hidden="true" />
                <span>{locale === 'vi' ? 'Chủ đề' : 'Topics'}</span>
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
                {locale === 'vi'
                  ? `Bài viết (${matchingArticles.length})`
                  : `Essays (${matchingArticles.length})`}
              </span>
            </div>

            {ALL_ARTICLES.length === 0 ? (
              <div className="search-empty">
                <p>
                  {locale === 'vi'
                    ? 'Chưa có bài viết nào để tìm kiếm.'
                    : 'No articles published yet.'}
                </p>
              </div>
            ) : matchingArticles.length === 0 ? (
              <div className="search-empty">
                <p>
                  {locale === 'vi'
                    ? `Không tìm thấy kết quả cho "${query}".`
                    : `No essays found matching "${query}".`}
                </p>
              </div>
            ) : (
              <ul className="search-result-list">
                {matchingArticles.map((article) => {
                  const { entry } = resolveArticleEntry(article, locale);
                  return (
                    <li key={article.slug}>
                      <button
                        type="button"
                        className="search-result-item"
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
                                title={locale === 'vi' ? 'Có mô phỏng tương tác' : 'Interactive'}
                              >
                                <Sparkles size={12} />
                              </span>
                            )}
                          </div>
                          <div className="search-result-meta">
                            <span>{entry.frontmatter.category}</span>
                            <span aria-hidden="true">·</span>
                            <span>{formatDate(article.publishedAt, locale)}</span>
                            <span aria-hidden="true">·</span>
                            <span>
                              {entry.frontmatter.readingTime}{' '}
                              {locale === 'vi' ? 'phút' : 'min'}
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
          <span>
            {locale === 'vi'
              ? 'Nhấn ESC để đóng · Tìm tiếng Việt không dấu được hỗ trợ'
              : 'Press ESC to close · Diacritic-insensitive Vietnamese search'}
          </span>
        </div>
      </div>
    </div>
  );
}
