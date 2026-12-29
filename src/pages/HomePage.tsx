import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Compass, RotateCcw } from 'lucide-react';
import {
  ALL_ARTICLES,
  filterAndSortArticles,
  getAllTagsWithCounts,
} from '../lib/articles';
import { useEngagement } from '../lib/engagement';
import { useLocale } from '../i18n/LocaleContext';
import { usePageSeo } from '../lib/seo';
import { SearchAndFilterBar, type SortOption } from '../components/articles/SearchAndFilterBar';
import { ArticleCard } from '../components/articles/ArticleCard';

export function HomePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { locale } = useLocale();
  const { getLikeCount } = useEngagement();

  usePageSeo({
    title:
      locale === 'vi'
        ? 'CS Atlas — Ghi chép về Khoa học Máy tính'
        : 'CS Atlas — Notes on Computer Science',
    description:
      locale === 'vi'
        ? 'Nơi chia sẻ các bài viết song ngữ Anh–Việt về thuật toán, kiến trúc máy tính, hệ thống phân tán và nhiều chủ đề khoa học máy tính — kèm minh họa trực quan.'
        : 'A personal bilingual publication covering algorithms, computer architecture, distributed systems, and more — pairing clear explanations with interactive visualizations.',
    path: '/',
    type: 'website',
    robots: 'index, follow',
    locale,
  });

  const [query, setQuery] = useState('');
  const [interactiveOnly, setInteractiveOnly] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('newest');

  const selectedTags = useMemo(() => {
    const raw = searchParams.getAll('tag');
    const tags: string[] = [];
    for (const item of raw) {
      for (const part of item.split(',')) {
        const clean = part.trim();
        if (clean && !tags.includes(clean)) {
          tags.push(clean);
        }
      }
    }
    return tags;
  }, [searchParams]);

  const tagsWithCounts = useMemo(() => getAllTagsWithCounts(), []);
  const interactiveCount = useMemo(
    () => ALL_ARTICLES.filter((a) => a.hasInteractive).length,
    []
  );
  const featuredArticles = useMemo(
    () => ALL_ARTICLES.filter((a) => a.featured),
    []
  );

  const filteredArticles = useMemo(() => {
    return filterAndSortArticles(ALL_ARTICLES, {
      query,
      selectedTags,
      interactiveOnly,
      sortBy,
      locale,
      getLikeCount,
    });
  }, [query, selectedTags, interactiveOnly, sortBy, locale, getLikeCount]);

  const hasActiveFilters = Boolean(
    query.trim().length > 0 ||
      selectedTags.length > 0 ||
      interactiveOnly ||
      sortBy !== 'newest'
  );

  const updateSelectedTags = (nextTags: string[]) => {
    const next = new URLSearchParams(searchParams);
    next.delete('tag');
    for (const tag of nextTags) {
      next.append('tag', tag);
    }
    setSearchParams(next, { replace: true });
  };

  const handleToggleTag = (tag: string) => {
    if (selectedTags.includes(tag)) {
      updateSelectedTags(selectedTags.filter((t) => t !== tag));
    } else {
      updateSelectedTags([...selectedTags, tag]);
    }
  };

  const handleReset = () => {
    setQuery('');
    setInteractiveOnly(false);
    setSortBy('newest');
    if (selectedTags.length > 0) {
      updateSelectedTags([]);
    }
  };

  return (
    <div className="home-page">
      <section className="hero-section">
        <div className="hero-grid-bg" aria-hidden="true" />
        <div className="container hero-inner">
          <div className="hero-content">
            <div className="hero-eyebrow">
              <Compass size={14} strokeWidth={1.9} aria-hidden="true" />
              <span>
                {locale === 'vi'
                  ? 'KHOA HỌC MÁY TÍNH · SONG NGỮ EN / VI'
                  : 'COMPUTER SCIENCE · BILINGUAL EN / VI'}
              </span>
            </div>

            <h1 className="hero-title">
              {locale === 'vi'
                ? 'Ghi chép về khoa học máy tính — từ lịch sử, lý thuyết đến hệ thống.'
                : 'Notes on computer science — from history and theory to systems.'}
            </h1>

            <p className="hero-subtitle">
              {locale === 'vi'
                ? 'Nơi chia sẻ các bài viết song ngữ Anh–Việt về thuật toán, kiến trúc máy tính, hệ thống phân tán và nhiều chủ đề khoa học máy tính — kèm minh họa trực quan để dễ quan sát và thử nghiệm.'
                : 'A personal bilingual publication covering algorithms, computer architecture, distributed systems, and more — pairing clear explanations with interactive visualizations.'}
            </p>
          </div>

          <aside className="hero-stats" aria-label={locale === 'vi' ? 'Thống kê' : 'Atlas index stats'}>
            <div className="hero-stat-item">
              <span className="hero-stat-value">{String(ALL_ARTICLES.length).padStart(2, '0')}</span>
              <span className="hero-stat-label">
                {locale === 'vi' ? 'Bài viết' : 'Articles'}
              </span>
            </div>
            <div className="hero-stat-item">
              <span className="hero-stat-value">{String(interactiveCount).padStart(2, '0')}</span>
              <span className="hero-stat-label">
                {locale === 'vi' ? 'Mô phỏng' : 'Interactive'}
              </span>
            </div>
            <div className="hero-stat-item">
              <span className="hero-stat-value">{String(tagsWithCounts.length).padStart(2, '0')}</span>
              <span className="hero-stat-label">
                {locale === 'vi' ? 'Chủ đề' : 'Topics'}
              </span>
            </div>
            <div className="hero-stat-item">
              <span className="hero-stat-value">EN·VI</span>
              <span className="hero-stat-label">
                {locale === 'vi' ? 'Song ngữ' : 'Bilingual'}
              </span>
            </div>
          </aside>
        </div>
      </section>

      <div className="container home-body">
        {ALL_ARTICLES.length > 0 && !hasActiveFilters && featuredArticles.length > 0 && (
          <section className="featured-section" aria-labelledby="featured-heading">
            <div className="section-heading-row">
              <h2 id="featured-heading" className="section-heading">
                {locale === 'vi' ? 'Bài viết nổi bật' : 'Featured Articles'}
              </h2>
              <span className="section-heading-rule" aria-hidden="true" />
              <span className="section-heading-meta">
                {locale === 'vi' ? 'Tuyển chọn' : 'Curated'}
              </span>
            </div>

            <div className="featured-grid">
              {featuredArticles.map((article) => (
                <ArticleCard
                  key={article.slug}
                  article={article}
                  variant="featured"
                  selectedTags={selectedTags}
                  onTagClick={handleToggleTag}
                />
              ))}
            </div>
          </section>
        )}

        <section className="catalog-section" aria-labelledby="catalog-heading">
          <div className="section-heading-row">
            <h2 id="catalog-heading" className="section-heading">
              {locale === 'vi' ? 'Toàn bộ mục lục' : 'Complete Index'}
            </h2>
            <span className="section-heading-rule" aria-hidden="true" />
            <span className="section-heading-meta">
              {filteredArticles.length} {locale === 'vi' ? 'bài' : 'entries'}
            </span>
          </div>

          {ALL_ARTICLES.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon" aria-hidden="true">
                <Compass size={28} strokeWidth={1.5} />
              </div>
              <h3 className="empty-state-title">
                {locale === 'vi'
                  ? 'Chưa có bài viết nào'
                  : 'No articles published yet'}
              </h3>
              <p className="empty-state-text">
                {locale === 'vi' ? (
                  <>
                    Thêm bài viết song ngữ đầu tiên của bạn tại{' '}
                    <code>src/content/articles/&lt;slug&gt;/&#123;en,vi&#125;.mdx</code>{' '}
                    để bắt đầu xây dựng CS Atlas.
                  </>
                ) : (
                  <>
                    Add your first bilingual post under{' '}
                    <code>src/content/articles/&lt;slug&gt;/&#123;en,vi&#125;.mdx</code>{' '}
                    to start building CS Atlas.
                  </>
                )}
              </p>
            </div>
          ) : (
            <>
              <SearchAndFilterBar
                query={query}
                onQueryChange={setQuery}
                tagsWithCounts={tagsWithCounts}
                selectedTags={selectedTags}
                onToggleTag={handleToggleTag}
                interactiveOnly={interactiveOnly}
                onToggleInteractive={() => setInteractiveOnly((prev) => !prev)}
                sortBy={sortBy}
                onSortChange={setSortBy}
                resultCount={filteredArticles.length}
                totalCount={ALL_ARTICLES.length}
                hasActiveFilters={hasActiveFilters}
                onReset={handleReset}
              />

              {filteredArticles.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-state-icon" aria-hidden="true">
                    <Compass size={28} strokeWidth={1.5} />
                  </div>
                  <h3 className="empty-state-title">
                    {locale === 'vi'
                      ? 'Không có bài viết nào khớp bộ lọc'
                      : 'No essays match your current filters'}
                  </h3>
                  <p className="empty-state-text">
                    {locale === 'vi'
                      ? 'Thử bỏ bớt một vài chủ đề, tắt chế độ chỉ xem bài tương tác, hoặc xóa từ khóa tìm kiếm.'
                      : 'Try clearing a tag filter, disabling the interactive-only toggle, or broadening your search terms.'}
                  </p>
                  <button type="button" className="btn btn-primary" onClick={handleReset}>
                    <RotateCcw size={15} strokeWidth={2} />
                    <span>{locale === 'vi' ? 'Đặt lại bộ lọc' : 'Reset filters'}</span>
                  </button>
                </div>
              ) : (
                <div className="articles-grid">
                  {filteredArticles.map((article) => (
                    <ArticleCard
                      key={article.slug}
                      article={article}
                      selectedTags={selectedTags}
                      onTagClick={handleToggleTag}
                    />
                  ))}
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
