import { Link } from 'react-router-dom';
import { Bookmark, Clock, Cpu } from 'lucide-react';
import type { BilingualArticle } from '../../types/article';
import { getArticleLabs, normalizeSearchText, resolveArticleEntry } from '../../lib/articles';
import { useLocale } from '../../i18n/LocaleContext';
import { useEngagement } from '../../lib/engagement';

interface ArticleCardProps {
  article: BilingualArticle;
  variant?: 'default' | 'featured';
}

export function ArticleCard({
  article,
  variant = 'default',
}: ArticleCardProps) {
  const { locale, t, formatDate, getTagLabel } = useLocale();
  const { isBookmarked, toggleBookmark } = useEngagement();

  const { entry, isFallback, resolvedLocale } = resolveArticleEntry(article, locale);
  const { frontmatter } = entry;

  const publishedAt = frontmatter.publishedAt || article.publishedAt;
  const rawUpdatedAt = frontmatter.updatedAt ?? article.updatedAt;
  const hasUpdatedDate = Boolean(
    rawUpdatedAt && rawUpdatedAt.trim().length > 0 && rawUpdatedAt !== publishedAt,
  );

  const bookmarked = isBookmarked(article.slug);
  const labs = getArticleLabs(article.slug);

  const displayTags = (() => {
    if (article.tags.length <= 3) return article.tags;
    const categoryNorm = normalizeSearchText(frontmatter.category);
    const distinct: string[] = [];
    const overlapping: string[] = [];
    for (const tag of article.tags) {
      const labelNorm = normalizeSearchText(getTagLabel(tag));
      if (categoryNorm.includes(labelNorm)) {
        overlapping.push(tag);
      } else {
        distinct.push(tag);
      }
    }
    return [...distinct, ...overlapping].slice(0, 3);
  })();

  const handleBookmarkClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();
    toggleBookmark(article.slug);
  };

  return (
    <article className={`article-card ${variant === 'featured' ? 'is-featured' : ''}`}>
      <div className="article-card-header">
        <div className="article-card-plate-group">
          <span className="category-label" title={frontmatter.category}>
            {frontmatter.category}
          </span>
        </div>

        <div className="article-card-badges">
          {isFallback && (
            <span className="fallback-chip" title={t.article.fallbackChipTitle}>
              {resolvedLocale.toUpperCase()}
            </span>
          )}
          {article.hasInteractive && (
            <span className="interactive-badge">
              <Cpu size={11} strokeWidth={2.2} aria-hidden="true" />
              <span>{t.article.interactive}</span>
            </span>
          )}
        </div>
      </div>

      <Link to={`/articles/${article.slug}`} className="article-card-link">
        <h3 className="article-card-title">{frontmatter.title}</h3>
      </Link>
      <p className="article-card-summary">{frontmatter.summary}</p>

      {labs.length > 0 && (
        <div className="article-card-labs">
          {labs.map((lab) => (
            <span key={lab.en} className="article-card-lab-item">
              <Cpu size={11} strokeWidth={2} aria-hidden="true" />
              <span>{lab[locale]}</span>
            </span>
          ))}
        </div>
      )}

      {displayTags.length > 0 && (
        <div className="article-card-tags">
          {displayTags.map((tag) => (
            <span key={tag} className="tag-meta">
              {getTagLabel(tag)}
            </span>
          ))}
        </div>
      )}

      <div className="article-card-footer">
        <div className="article-card-meta">
          <div className="article-card-dates">
            <span className="meta-date">
              <span className="meta-date-label">{t.article.publishedShort}</span>{' '}
              <time dateTime={publishedAt}>{formatDate(publishedAt, locale)}</time>
            </span>
            {hasUpdatedDate && rawUpdatedAt && (
              <span className="meta-date is-updated">
                <span className="meta-sep" aria-hidden="true">·</span>
                <span className="meta-date-label">{t.article.updated}</span>{' '}
                <time dateTime={rawUpdatedAt}>{formatDate(rawUpdatedAt, locale)}</time>
              </span>
            )}
          </div>
          <span className="meta-reading-time">
            <Clock size={12} strokeWidth={1.9} aria-hidden="true" />
            <span>
              {frontmatter.readingTime} {t.article.minRead}
            </span>
          </span>
        </div>

        <div className="article-card-actions">
          <button
            type="button"
            className={`card-action-btn bookmark-action ${bookmarked ? 'is-active' : ''}`}
            onClick={handleBookmarkClick}
            aria-pressed={bookmarked}
            aria-label={
              bookmarked
                ? `${t.article.removeBookmark}: ${frontmatter.title}`
                : `${t.article.bookmarkEssay}: ${frontmatter.title}`
            }
            title={bookmarked ? t.article.bookmarked : t.article.bookmarkEssay}
          >
            <Bookmark
              size={14}
              strokeWidth={1.85}
              fill={bookmarked ? 'currentColor' : 'none'}
            />
          </button>
        </div>
      </div>
    </article>
  );
}
