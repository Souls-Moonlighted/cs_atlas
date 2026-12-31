import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowDown, ArrowUpRight, Compass, RotateCcw } from 'lucide-react';
import {
  ALL_ARTICLES,
  filterAndSortArticles,
  getAllTagsWithCounts,
  getArticleLabs,
  getFacetTagsWithCounts,
} from '../lib/articles';
import { useEngagement } from '../lib/engagement';
import { useLocale } from '../i18n/LocaleContext';
import { usePageSeo } from '../lib/seo';
import { SearchAndFilterBar, type SortOption } from '../components/articles/SearchAndFilterBar';
import { ArticleCard } from '../components/articles/ArticleCard';
import heroAtlasEmblemImg from '../assets/hero-atlas-emblem.webp';

function isValidSort(value: string | null): value is SortOption {
  return value === 'newest' || value === 'updated' || value === 'liked';
}

export function HomePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { locale, t, getTagLabel } = useLocale();
  const { getLikeCount, remoteAvailable } = useEngagement();

  usePageSeo({
    title:
      locale === 'vi'
        ? 'CS Atlas — Ghi chép về Khoa học Máy tính'
        : 'CS Atlas — Notes on Computer Science',
    description: t.site.description,
    path: '/',
    type: 'website',
    robots: 'index, follow',
    locale,
  });

  const query = searchParams.get('q') ?? '';
  const interactiveOnly = searchParams.get('interactive') === '1';

  const rawSort = searchParams.get('sort');
  const sortBy: SortOption = isValidSort(rawSort)
    ? rawSort === 'liked' && !remoteAvailable
      ? 'newest'
      : rawSort
    : 'newest';

  const selectedTags = useMemo(() => {
    const raw = searchParams.getAll('tag');
    const tags: string[] = [];
    for (const item of raw) {
      for (const part of item.split(',')) {
        const clean = part.trim().toLowerCase();
        if (clean && !tags.includes(clean)) {
          tags.push(clean);
        }
      }
    }
    return tags;
  }, [searchParams]);

  const allTags = useMemo(() => getAllTagsWithCounts(), []);
  const knownTagSet = useMemo(() => new Set(allTags.map((item) => item.tag)), [allTags]);
  const unknownSelectedTags = useMemo(
    () => selectedTags.filter((tag) => !knownTagSet.has(tag)),
    [selectedTags, knownTagSet],
  );
  const knownSelectedTags = useMemo(
    () => selectedTags.filter((tag) => knownTagSet.has(tag)),
    [selectedTags, knownTagSet],
  );

  const facetTags = useMemo(
    () =>
      getFacetTagsWithCounts(ALL_ARTICLES, {
        query,
        selectedTags,
        interactiveOnly,
        locale,
      }),
    [query, selectedTags, interactiveOnly, locale],
  );

  const totalLabCount = useMemo(
    () => ALL_ARTICLES.reduce((sum, article) => sum + getArticleLabs(article.slug).length, 0),
    [],
  );

  const leadArticle = ALL_ARTICLES[0];

  const featuredArticles = useMemo(
    () => ALL_ARTICLES.filter((a) => a.featured),
    [],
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
      sortBy !== 'newest' ||
      Boolean(rawSort && rawSort !== 'newest'),
  );

  const essayUnit = (count: number) =>
    locale === 'en' ? (count === 1 ? 'essay' : 'essays') : t.hero.metaEssays;

  const labUnit = (count: number) =>
    locale === 'en'
      ? count === 1
        ? 'interactive lab'
        : 'interactive labs'
      : t.hero.metaInteractive;

  const emptyDiagnostic = useMemo(() => {
    const causes: string[] = [];
    const trimmedQuery = query.trim();

    if (unknownSelectedTags.length > 0) {
      const names = unknownSelectedTags.map((tag) => `"${tag}"`).join(', ');
      causes.push(
        locale === 'vi'
          ? `chủ đề không tồn tại (${names})`
          : `unknown topic (${names})`,
      );
    }

    if (trimmedQuery.length > 0) {
      causes.push(
        locale === 'vi'
          ? `từ khóa "${trimmedQuery}"`
          : `search query "${trimmedQuery}"`,
      );
    }

    if (knownSelectedTags.length > 0) {
      const labels = knownSelectedTags.map((tag) => getTagLabel(tag)).join(' + ');
      causes.push(
        locale === 'vi'
          ? `chủ đề ${labels}`
          : knownSelectedTags.length > 1
            ? `topic combination (${labels})`
            : `topic ${labels}`,
      );
    }

    if (interactiveOnly) {
      causes.push(
        locale === 'vi'
          ? `bộ lọc "${t.filters.interactiveOnly}"`
          : `the "${t.filters.interactiveOnly}" filter`,
      );
    }

    if (causes.length === 0) return t.filters.emptyBody;

    const joined =
      causes.length === 1
        ? causes[0]
        : locale === 'vi'
          ? `${causes.slice(0, -1).join(', ')} và ${causes[causes.length - 1]}`
          : `${causes.slice(0, -1).join(', ')} and ${causes[causes.length - 1]}`;

    return locale === 'vi'
      ? `Không có bài viết nào khớp ${joined}. ${t.filters.emptyBody}`
      : `No essays match ${joined}. ${t.filters.emptyBody}`;
  }, [query, unknownSelectedTags, knownSelectedTags, interactiveOnly, locale, getTagLabel, t]);

  const showFeaturedSection =
    ALL_ARTICLES.length >= 6 &&
    featuredArticles.length > 0 &&
    featuredArticles.length < ALL_ARTICLES.length &&
    !hasActiveFilters;

  const displayedFeatured = showFeaturedSection ? featuredArticles.slice(0, 2) : [];

  const handleQueryChange = (nextQuery: string) => {
    const next = new URLSearchParams(searchParams);
    if (nextQuery.length > 0) {
      next.set('q', nextQuery);
    } else {
      next.delete('q');
    }
    setSearchParams(next, { replace: true });
  };

  const updateSelectedTags = (nextTags: string[]) => {
    const next = new URLSearchParams(searchParams);
    next.delete('tag');
    for (const tag of nextTags) {
      next.append('tag', tag);
    }
    setSearchParams(next);
  };

  const handleToggleTag = (tag: string) => {
    const clean = tag.trim().toLowerCase();
    if (selectedTags.includes(clean)) {
      updateSelectedTags(selectedTags.filter((item) => item !== clean));
      return;
    }

    const nextTags = [...selectedTags, clean];
    if (selectedTags.length > 0) {
      const intersectionCount = filterAndSortArticles(ALL_ARTICLES, {
        query,
        selectedTags: nextTags,
        interactiveOnly,
        sortBy: 'newest',
        locale,
      }).length;
      if (intersectionCount === 0) {
        updateSelectedTags([clean]);
        return;
      }
    }

    updateSelectedTags(nextTags);
  };

  const handleToggleInteractive = () => {
    const next = new URLSearchParams(searchParams);
    if (interactiveOnly) {
      next.delete('interactive');
    } else {
      next.set('interactive', '1');
    }
    setSearchParams(next);
  };

  const handleSortChange = (nextSort: SortOption) => {
    const next = new URLSearchParams(searchParams);
    if (nextSort === 'newest') {
      next.delete('sort');
    } else {
      next.set('sort', nextSort);
    }
    setSearchParams(next);
  };

  const handleReset = () => {
    const next = new URLSearchParams(searchParams);
    next.delete('q');
    next.delete('tag');
    next.delete('interactive');
    next.delete('sort');
    setSearchParams(next);
  };

  return (
    <div className="home-page">
      <section className="hero-section" aria-labelledby="hero-title">
        <div className="container hero-inner">
          <div className="hero-content">
            <h1 id="hero-title" className="hero-title">{t.hero.title}</h1>
            <p className="hero-subtitle">{t.hero.subtitle}</p>
            <p className="hero-meta-strip" aria-label={t.hero.metaAriaLabel}>
              <span>
                <strong>{ALL_ARTICLES.length}</strong> {essayUnit(ALL_ARTICLES.length)}
              </span>
              <span className="hero-meta-sep" aria-hidden="true">·</span>
              <span>
                <strong>{totalLabCount}</strong> {labUnit(totalLabCount)}
              </span>
              <span className="hero-meta-sep" aria-hidden="true">·</span>
              <span>{t.hero.metaBilingual}</span>
            </p>
            <div className="hero-actions">
              {leadArticle && (
                <Link to={`/articles/${leadArticle.slug}`} className="btn btn-primary hero-read-cta">
                  <span>{t.hero.startReading}</span>
                  <ArrowUpRight size={15} strokeWidth={2} aria-hidden="true" />
                </Link>
              )}
              <a href="#catalog-heading" className="hero-index-cta">
                <span>{t.hero.exploreIndex}</span>
                <ArrowDown size={15} strokeWidth={2} aria-hidden="true" />
              </a>
            </div>
          </div>

          <div className="hero-art-wrap">
            <img
              src={heroAtlasEmblemImg}
              alt=""
              aria-hidden="true"
              width={960}
              height={720}
              className="hero-art"
              loading="eager"
              decoding="async"
            />
          </div>
        </div>
      </section>

      <div className="container home-body">
        {displayedFeatured.length > 0 && (
          <section className="featured-section" aria-labelledby="featured-heading">
            <div className="section-heading-row">
              <h2 id="featured-heading" className="section-heading">
                {t.sections.featuredTitle}
              </h2>
              <span className="section-heading-rule" aria-hidden="true" />
              <span className="section-heading-meta">{t.sections.featuredMeta}</span>
            </div>

            <div className="featured-grid">
              {displayedFeatured.map((article) => (
                <ArticleCard
                  key={article.slug}
                  article={article}
                  variant="featured"
                />
              ))}
            </div>
          </section>
        )}

        <section className="catalog-section" aria-labelledby="catalog-heading">
          <div className="section-heading-row">
            <h2 id="catalog-heading" className="section-heading">
              {t.sections.indexTitle}
            </h2>
            <span className="section-heading-rule" aria-hidden="true" />
            <span className="section-heading-meta">
              {filteredArticles.length} {essayUnit(filteredArticles.length)}
            </span>
          </div>

          {ALL_ARTICLES.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon" aria-hidden="true">
                <Compass size={28} strokeWidth={1.5} />
              </div>
              <h3 className="empty-state-title">{t.sections.emptyPublishedTitle}</h3>
              <p className="empty-state-text">
                {locale === 'vi' ? (
                  <>
                    Thêm bài viết song ngữ đầu tiên của bạn tại{' '}
                    <code>src/content/articles/&lt;slug&gt;/&#123;en,vi&#125;.mdx</code>{' '}
                    để bắt đầu xây dựng CS Atlas.
                  </>
                ) : (
                  <>
                    Add your first bilingual essay under{' '}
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
                onQueryChange={handleQueryChange}
                tagsWithCounts={facetTags}
                selectedTags={selectedTags}
                unknownSelectedTags={unknownSelectedTags}
                onToggleTag={handleToggleTag}
                interactiveOnly={interactiveOnly}
                onToggleInteractive={handleToggleInteractive}
                sortBy={sortBy}
                onSortChange={handleSortChange}
                remoteAvailable={remoteAvailable}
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
                  <h3 className="empty-state-title">{t.filters.emptyTitle}</h3>
                  <p className="empty-state-text">{emptyDiagnostic}</p>
                  <button type="button" className="btn btn-primary" onClick={handleReset}>
                    <RotateCcw size={15} strokeWidth={2} />
                    <span>{t.filters.reset}</span>
                  </button>
                </div>
              ) : (
                <div className="articles-grid">
                  {filteredArticles.map((article) => (
                    <ArticleCard
                      key={article.slug}
                      article={article}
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
