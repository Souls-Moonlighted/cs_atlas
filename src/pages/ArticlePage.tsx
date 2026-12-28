import { useEffect, useMemo } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { MDXProvider } from '@mdx-js/react';
import {
  ArrowLeft,
  Calendar,
  Clock,
  Info,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import {
  getArticleBySlug,
  getRelatedArticles,
  resolveArticleEntry,
} from '../lib/articles';
import { useLocale } from '../i18n/LocaleContext';
import { mdxComponents } from '../components/mdx/MdxComponents';
import { ReadingProgress } from '../components/articles/ReadingProgress';
import { TableOfContents } from '../components/articles/TableOfContents';
import { EngagementBar } from '../components/articles/EngagementBar';
import { ArticleCard } from '../components/articles/ArticleCard';
import { NotFoundPage } from './NotFoundPage';

export function ArticlePage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { locale, formatDate, getTagLabel } = useLocale();

  const article = slug ? getArticleBySlug(slug) : undefined;

  const resolved = useMemo(() => {
    if (!article) return null;
    return resolveArticleEntry(article, locale);
  }, [article, locale]);

  const relatedArticles = useMemo(() => {
    if (!article) return [];
    return getRelatedArticles(article.slug, 3);
  }, [article]);

  useEffect(() => {
    if (resolved) {
      document.title = `${resolved.entry.frontmatter.title} — CS Atlas`;
    }
    return () => {
      document.title = 'CS Atlas — Computer Science Essays & Visual Guides';
    };
  }, [resolved]);

  if (!article || !resolved) {
    return <NotFoundPage />;
  }

  const { entry, isFallback, resolvedLocale } = resolved;
  const { frontmatter, Component } = entry;

  const publishedAt = frontmatter.publishedAt || article.publishedAt;
  const rawUpdatedAt = frontmatter.updatedAt ?? article.updatedAt;
  const hasUpdatedDate = Boolean(
    rawUpdatedAt && rawUpdatedAt.trim().length > 0 && rawUpdatedAt !== publishedAt
  );

  return (
    <div className="article-page">
      <ReadingProgress />

      <div className="container article-shell">
        <div className="article-top-bar">
          <Link to="/" className="back-link">
            <ArrowLeft size={15} strokeWidth={1.9} />
            <span>{locale === 'vi' ? 'Quay lại Atlas' : 'Back to Atlas'}</span>
          </Link>
        </div>

        <header className="article-header">
          <div className="article-header-badges">
            <span className="category-label">{frontmatter.category}</span>
            {article.hasInteractive && (
              <span className="interactive-badge">
                <Sparkles size={11} strokeWidth={2.2} aria-hidden="true" />
                <span>{locale === 'vi' ? 'Tương tác' : 'Interactive'}</span>
              </span>
            )}
          </div>

          <h1 className="article-title">{frontmatter.title}</h1>
          <p className="article-subtitle">{frontmatter.subtitle}</p>

          <div className="article-meta-bar">
            <span className="article-meta-item">
              <Calendar size={14} strokeWidth={1.8} aria-hidden="true" />
              <span className="article-meta-label">
                {locale === 'vi' ? 'Đăng ngày' : 'Published'}
              </span>
              <time dateTime={publishedAt}>{formatDate(publishedAt, locale)}</time>
            </span>

            {hasUpdatedDate && rawUpdatedAt && (
              <span className="article-meta-item is-updated">
                <RefreshCw size={13} strokeWidth={1.8} aria-hidden="true" />
                <span className="article-meta-label">
                  {locale === 'vi' ? 'Cập nhật' : 'Updated'}
                </span>
                <time dateTime={rawUpdatedAt}>{formatDate(rawUpdatedAt, locale)}</time>
              </span>
            )}

            <span className="article-meta-item">
              <Clock size={14} strokeWidth={1.8} aria-hidden="true" />
              <span>
                {frontmatter.readingTime} {locale === 'vi' ? 'phút đọc' : 'min read'}
              </span>
            </span>
          </div>

          <div className="article-tags-row">
            {article.tags.map((tag) => (
              <button
                key={tag}
                type="button"
                className="tag-chip"
                onClick={() => navigate(`/?tag=${encodeURIComponent(tag)}`)}
              >
                {getTagLabel(tag)}
              </button>
            ))}
          </div>

          {isFallback && (
            <div className="fallback-banner" role="status">
              <Info size={16} strokeWidth={1.9} aria-hidden="true" />
              <span>
                {locale === 'vi'
                  ? `Chuyên khảo này hiện chưa có bản tiếng Việt. Đang hiển thị bản gốc (${resolvedLocale.toUpperCase()}).`
                  : `This essay is not yet available in English. Showing the ${resolvedLocale.toUpperCase()} edition.`}
              </span>
            </div>
          )}
        </header>

        <div className="article-layout">
          <div className="article-main">
            <article id="article-prose" className="prose">
              <MDXProvider components={mdxComponents}>
                <Component />
              </MDXProvider>
            </article>

            <section className="article-end-engagement" aria-label={locale === 'vi' ? 'Tương tác bài viết' : 'Article actions'}>
              <div className="article-end-copy">
                <h2 className="article-end-title">
                  {locale === 'vi'
                    ? 'Bài viết này có hữu ích?'
                    : 'Found this article useful?'}
                </h2>
                <p className="article-end-subtitle">
                  {locale === 'vi'
                    ? 'Lưu lại để đọc sau hoặc chia sẻ bài viết này.'
                    : 'Bookmark it for later reading or share this article.'}
                </p>
              </div>
              <EngagementBar slug={article.slug} title={frontmatter.title} />
            </section>
          </div>

          <aside className="article-rail">
            <div className="article-rail-sticky">
              <TableOfContents
                contentSelector="#article-prose"
                refreshKey={`${article.slug}:${resolvedLocale}`}
              />
              <div className="rail-divider" />
              <div className="rail-actions">
                <span className="rail-actions-label">
                  {locale === 'vi' ? 'Tương tác' : 'Actions'}
                </span>
                <EngagementBar slug={article.slug} title={frontmatter.title} compact />
              </div>
            </div>
          </aside>
        </div>

        {relatedArticles.length > 0 && (
          <section className="related-section" aria-labelledby="related-heading">
            <div className="section-heading-row">
              <h2 id="related-heading" className="section-heading">
                {locale === 'vi' ? 'Bài viết liên quan' : 'Related Articles'}
              </h2>
              <span className="section-heading-rule" aria-hidden="true" />
              <span className="section-heading-meta">
                {relatedArticles.length} {locale === 'vi' ? 'gợi ý' : 'suggested'}
              </span>
            </div>

            <div className="related-grid">
              {relatedArticles.map((related) => (
                <ArticleCard key={related.slug} article={related} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
