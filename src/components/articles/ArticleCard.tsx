import { Link, useNavigate } from 'react-router-dom';
import { Bookmark, Clock, Heart, Sparkles } from 'lucide-react';
import type { BilingualArticle } from '../../types/article';
import { resolveArticleEntry } from '../../lib/articles';
import { useLocale } from '../../i18n/LocaleContext';
import { useEngagement } from '../../lib/engagement';

interface ArticleCardProps {
  article: BilingualArticle;
  onTagClick?: (tag: string) => void;
  selectedTags?: string[];
  variant?: 'default' | 'featured';
}

export function ArticleCard({
  article,
  onTagClick,
  selectedTags = [],
  variant = 'default',
}: ArticleCardProps) {
  const navigate = useNavigate();
  const { locale, formatDate, getTagLabel } = useLocale();
  const { isLiked, getLikeCount, toggleLike, isBookmarked, toggleBookmark } = useEngagement();

  const { entry, isFallback, resolvedLocale } = resolveArticleEntry(article, locale);
  const { frontmatter } = entry;

  const publishedAt = frontmatter.publishedAt || article.publishedAt;
  const rawUpdatedAt = frontmatter.updatedAt ?? article.updatedAt;
  const hasUpdatedDate = Boolean(
    rawUpdatedAt && rawUpdatedAt.trim().length > 0 && rawUpdatedAt !== publishedAt
  );

  const liked = isLiked(article.slug);
  const likeCount = getLikeCount(article.slug);
  const bookmarked = isBookmarked(article.slug);

  const handleTagClick = (event: React.MouseEvent<HTMLButtonElement>, tag: string) => {
    event.preventDefault();
    event.stopPropagation();
    if (onTagClick) {
      onTagClick(tag);
    } else {
      navigate(`/?tag=${encodeURIComponent(tag)}`);
    }
  };

  const handleLikeClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();
    toggleLike(article.slug);
  };

  const handleBookmarkClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();
    toggleBookmark(article.slug);
  };

  return (
    <article className={`article-card ${variant === 'featured' ? 'is-featured' : ''}`}>
      <div className="article-card-header">
        <div className="article-card-plate-group">
          <span className="category-label">{frontmatter.category}</span>
        </div>

        <div className="article-card-badges">
          {isFallback && (
            <span
              className="fallback-chip"
              title={
                locale === 'vi'
                  ? 'Chưa có bản dịch tiếng Việt'
                  : 'Not yet translated to English'
              }
            >
              {resolvedLocale.toUpperCase()}
            </span>
          )}
          {article.hasInteractive && (
            <span className="interactive-badge">
              <Sparkles size={11} strokeWidth={2.2} aria-hidden="true" />
              <span>{locale === 'vi' ? 'Tương tác' : 'Interactive'}</span>
            </span>
          )}
        </div>
      </div>

      <Link to={`/articles/${article.slug}`} className="article-card-link">
        <h3 className="article-card-title">{frontmatter.title}</h3>
        <p className="article-card-summary">{frontmatter.summary}</p>
      </Link>

      <div className="article-card-tags">
        {article.tags.map((tag) => {
          const isSelected = selectedTags.includes(tag);
          return (
            <button
              key={tag}
              type="button"
              className={`tag-chip ${isSelected ? 'is-active' : ''}`}
              onClick={(e) => handleTagClick(e, tag)}
            >
              {getTagLabel(tag)}
            </button>
          );
        })}
      </div>

      <div className="article-card-footer">
        <div className="article-card-meta">
          <div className="article-card-dates">
            <span className="meta-date">
              <span className="meta-date-label">
                {locale === 'vi' ? 'Đăng' : 'Published'}
              </span>{' '}
              <time dateTime={publishedAt}>{formatDate(publishedAt, locale)}</time>
            </span>
            {hasUpdatedDate && rawUpdatedAt && (
              <span className="meta-date is-updated">
                <span className="meta-sep" aria-hidden="true">·</span>
                <span className="meta-date-label">
                  {locale === 'vi' ? 'Cập nhật' : 'Updated'}
                </span>{' '}
                <time dateTime={rawUpdatedAt}>{formatDate(rawUpdatedAt, locale)}</time>
              </span>
            )}
          </div>
          <span className="meta-reading-time">
            <Clock size={12} strokeWidth={1.9} aria-hidden="true" />
            <span>
              {frontmatter.readingTime} {locale === 'vi' ? 'phút đọc' : 'min read'}
            </span>
          </span>
        </div>

        <div className="article-card-actions">
          <button
            type="button"
            className={`card-action-btn like-action ${liked ? 'is-active' : ''}`}
            onClick={handleLikeClick}
            aria-pressed={liked}
            aria-label={
              liked
                ? locale === 'vi'
                  ? `Bỏ thích ${frontmatter.title}`
                  : `Unlike ${frontmatter.title}`
                : locale === 'vi'
                  ? `Thích ${frontmatter.title}`
                  : `Like ${frontmatter.title}`
            }
            title={
              liked
                ? locale === 'vi'
                  ? 'Bỏ thích'
                  : 'Unlike'
                : locale === 'vi'
                  ? 'Thích'
                  : 'Like'
            }
          >
            <Heart
              size={14}
              strokeWidth={1.85}
              fill={liked ? 'currentColor' : 'none'}
            />
            <span className="card-action-count">{likeCount}</span>
          </button>

          <button
            type="button"
            className={`card-action-btn bookmark-action ${bookmarked ? 'is-active' : ''}`}
            onClick={handleBookmarkClick}
            aria-pressed={bookmarked}
            aria-label={
              bookmarked
                ? locale === 'vi'
                  ? `Bỏ lưu ${frontmatter.title}`
                  : `Remove bookmark for ${frontmatter.title}`
                : locale === 'vi'
                  ? `Lưu ${frontmatter.title}`
                  : `Bookmark ${frontmatter.title}`
            }
            title={
              bookmarked
                ? locale === 'vi'
                  ? 'Đã lưu'
                  : 'Bookmarked'
                : locale === 'vi'
                  ? 'Lưu bài viết'
                  : 'Save essay'
            }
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
