import { Link } from 'react-router-dom';
import { ArrowLeft, Bookmark, Trash2, X } from 'lucide-react';
import { getArticleBySlug } from '../lib/articles';
import { useEngagement } from '../lib/engagement';
import { useLocale } from '../i18n/LocaleContext';
import { usePageSeo } from '../lib/seo';
import type { BilingualArticle } from '../types/article';
import { ArticleCard } from '../components/articles/ArticleCard';

export function BookmarksPage() {
  const { locale } = useLocale();
  const { bookmarkedSlugs, toggleBookmark, clearBookmarks } = useEngagement();

  usePageSeo({
    title: locale === 'vi' ? 'Bài viết đã lưu — CS Atlas' : 'Bookmarks — CS Atlas',
    description:
      locale === 'vi'
        ? 'Danh sách các bài viết CS Atlas được lưu cục bộ ngay trên trình duyệt này để đọc lại.'
        : 'Your saved CS Atlas articles, stored locally in this browser for later reading.',
    path: '/bookmarks',
    robots: 'noindex, nofollow',
    locale,
  });

  const savedArticles = bookmarkedSlugs
    .map((slug) => getArticleBySlug(slug))
    .filter((item): item is BilingualArticle => Boolean(item));

  return (
    <div className="container page-shell">
      <div className="page-top-bar">
        <Link to="/" className="back-link">
          <ArrowLeft size={15} strokeWidth={1.9} />
          <span>{locale === 'vi' ? 'Quay lại Atlas' : 'Back to Atlas'}</span>
        </Link>
      </div>

      <header className="page-header">
        <div className="page-header-row">
          <div>
            <span className="page-eyebrow">
              <Bookmark size={13} strokeWidth={2} aria-hidden="true" />
              <span>{locale === 'vi' ? 'TỦ SÁCH CÁ NHÂN' : 'READING SHELF'}</span>
            </span>
            <h1 className="page-title">
              {locale === 'vi' ? 'Bài viết đã lưu' : 'Bookmarks'}
            </h1>
            <p className="page-subtitle">
              {locale === 'vi'
                ? 'Danh sách chuyên khảo được lưu cục bộ ngay trên trình duyệt này.'
                : 'Your saved essays, stored locally in this browser for quick return.'}
            </p>
          </div>

          {savedArticles.length > 0 && (
            <button
              type="button"
              className="btn btn-ghost-danger"
              onClick={clearBookmarks}
            >
              <Trash2 size={15} strokeWidth={1.85} />
              <span>{locale === 'vi' ? 'Xóa tất cả' : 'Clear all'}</span>
            </button>
          )}
        </div>
      </header>

      {savedArticles.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon" aria-hidden="true">
            <Bookmark size={28} strokeWidth={1.5} />
          </div>
          <h2 className="empty-state-title">
            {locale === 'vi' ? 'Chưa có bài viết nào được lưu' : 'Your shelf is empty'}
          </h2>
          <p className="empty-state-text">
            {locale === 'vi'
              ? 'Nhấn biểu tượng đánh dấu trên bất kỳ thẻ bài viết hoặc trang chuyên khảo nào để lưu lại đọc sau.'
              : 'Click the bookmark icon on any article card or essay page to pin it here for later reading.'}
          </p>
          <Link to="/" className="btn btn-primary">
            <span>{locale === 'vi' ? 'Khám phá Atlas' : 'Explore the Atlas'}</span>
          </Link>
        </div>
      ) : (
        <div className="articles-grid bookmarks-grid">
          {savedArticles.map((article) => (
            <div key={article.slug} className="bookmark-item-wrap">
              <button
                type="button"
                className="bookmark-remove-pill"
                onClick={() => toggleBookmark(article.slug)}
                aria-label={
                  locale === 'vi' ? 'Xóa khỏi danh sách đã lưu' : 'Remove from bookmarks'
                }
              >
                <X size={13} strokeWidth={2.2} />
                <span>{locale === 'vi' ? 'Bỏ lưu' : 'Remove'}</span>
              </button>
              <ArticleCard article={article} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
