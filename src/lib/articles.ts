import type { ComponentType } from 'react';
import type {
  ArticleEntry,
  ArticleFrontmatter,
  BilingualArticle,
  Locale,
} from '../types/article';
import { getTagLabelForLocale } from '../i18n/translations';
import { draftMdxModules } from 'virtual:draft-articles';

interface MdxModule {
  default: ComponentType<Record<string, unknown>>;
  frontmatter?: ArticleFrontmatter;
}

const mdxModules = import.meta.glob<MdxModule>('../content/articles/*/*.mdx', {
  eager: true,
});

function buildArticles(): BilingualArticle[] {
  const bySlug = new Map<string, Partial<Record<Locale, ArticleEntry>>>();

  for (const mod of [...Object.values(draftMdxModules), ...Object.values(mdxModules)]) {
    const fm = mod?.frontmatter;
    if (!fm || !fm.slug || !fm.locale || !mod.default) continue;
    const locale: Locale = fm.locale === 'vi' ? 'vi' : 'en';
    const normalizedTags = Array.isArray(fm.tags)
      ? Array.from(new Set(fm.tags.map((tag) => tag.trim().toLowerCase()).filter(Boolean)))
      : [];

    const entry: ArticleEntry = {
      frontmatter: {
        ...fm,
        locale,
        tags: normalizedTags,
      },
      Component: mod.default,
    };

    const existing = bySlug.get(fm.slug) ?? {};
    existing[locale] = entry;
    bySlug.set(fm.slug, existing);
  }

  const articles: BilingualArticle[] = [];

  for (const [slug, entries] of bySlug.entries()) {
    const availableLocales: Locale[] = (['en', 'vi'] as Locale[]).filter(
      (loc) => Boolean(entries[loc]),
    );
    if (availableLocales.length === 0) continue;

    const primary = entries.en ?? entries.vi!;
    const secondary = entries.en && entries.vi ? entries.vi : undefined;

    const publishedAt =
      primary.frontmatter.publishedAt || secondary?.frontmatter.publishedAt || '';

    const updatedCandidates = [
      primary.frontmatter.updatedAt,
      secondary?.frontmatter.updatedAt,
    ].filter((d): d is string => Boolean(d && d.trim().length > 0));
    updatedCandidates.sort((a, b) => b.localeCompare(a));
    const updatedAt = updatedCandidates[0];

    const tagSet = new Set<string>();
    for (const loc of availableLocales) {
      for (const tag of entries[loc]!.frontmatter.tags) {
        tagSet.add(tag);
      }
    }

    const hasInteractive = availableLocales.some((loc) =>
      Boolean(entries[loc]!.frontmatter.hasInteractive),
    );
    const featured = availableLocales.some((loc) =>
      Boolean(entries[loc]!.frontmatter.featured),
    );

    articles.push({
      slug,
      publishedAt,
      updatedAt,
      tags: Array.from(tagSet),
      hasInteractive,
      featured,
      availableLocales,
      entries,
    });
  }

  articles.sort((a, b) => {
    const dateCmp = (b.publishedAt || '').localeCompare(a.publishedAt || '');
    if (dateCmp !== 0) return dateCmp;
    return a.slug.localeCompare(b.slug);
  });

  return articles;
}

export const ALL_ARTICLES: BilingualArticle[] = buildArticles();

export const ARTICLE_LABS: Record<string, Array<{ en: string; vi: string }>> = {
  'bits-and-bytes': [
    { en: 'Struct Layout Lab', vi: 'Mô phỏng bố trí struct' },
  ],
  'how-computers-store-numbers': [
    { en: "Two's Complement Lab", vi: "Mô phỏng two's complement" },
    { en: 'IEEE 754 & FP8 Comparator', vi: 'So sánh IEEE 754 & FP8' },
  ],
};

export function getArticleLabs(slug: string): Array<{ en: string; vi: string }> {
  return ARTICLE_LABS[slug] ?? [];
}

export function getArticleBySlug(slug: string): BilingualArticle | undefined {
  return ALL_ARTICLES.find((article) => article.slug === slug);
}

export function resolveArticleEntry(
  article: BilingualArticle,
  locale: Locale,
): { entry: ArticleEntry; isFallback: boolean; resolvedLocale: Locale } {
  const exact = article.entries[locale];
  if (exact) {
    return { entry: exact, isFallback: false, resolvedLocale: locale };
  }

  const fallbackOrder: Locale[] = locale === 'vi' ? ['en', 'vi'] : ['vi', 'en'];
  for (const candidate of fallbackOrder) {
    const found = article.entries[candidate];
    if (found) {
      return { entry: found, isFallback: true, resolvedLocale: candidate };
    }
  }

  // Unreachable for valid BilingualArticle instances
  throw new Error(`Article "${article.slug}" has no available locale entries.`);
}

export function getAllTagsWithCounts(): Array<{ tag: string; count: number }> {
  const counts = new Map<string, number>();
  for (const article of ALL_ARTICLES) {
    for (const tag of article.tags) {
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
  }

  return Array.from(counts.entries())
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => {
      if (b.count !== a.count) return b.count - a.count;
      return a.tag.localeCompare(b.tag);
    });
}

export function getFacetTagsWithCounts(
  articles: BilingualArticle[],
  options: Pick<FilterAndSortOptions, 'query' | 'selectedTags' | 'interactiveOnly' | 'locale'>,
): Array<{ tag: string; count: number; totalCount: number }> {
  const totals = new Map<string, number>();
  for (const article of articles) {
    for (const tag of article.tags) {
      totals.set(tag, (totals.get(tag) ?? 0) + 1);
    }
  }

  const normalizedSelected = Array.from(
    new Set((options.selectedTags ?? []).map((t) => t.trim().toLowerCase()).filter(Boolean)),
  );

  return Array.from(totals.entries())
    .map(([tag, totalCount]) => {
      const nextTags = normalizedSelected.includes(tag)
        ? normalizedSelected
        : [...normalizedSelected, tag];
      const count = filterAndSortArticles(articles, {
        query: options.query,
        selectedTags: nextTags,
        interactiveOnly: options.interactiveOnly,
        sortBy: 'newest',
        locale: options.locale,
      }).length;
      return { tag, count, totalCount };
    })
    .sort((a, b) => {
      if (b.totalCount !== a.totalCount) return b.totalCount - a.totalCount;
      return a.tag.localeCompare(b.tag);
    });
}

export function normalizeSearchText(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .trim();
}

export type ArticleSortBy = 'newest' | 'updated' | 'liked';

export interface FilterAndSortOptions {
  query?: string;
  selectedTags?: string[];
  interactiveOnly?: boolean;
  sortBy?: ArticleSortBy;
  locale: Locale;
  getLikeCount?: (slug: string) => number;
}

function getArticleSearchHaystack(article: BilingualArticle, locale: Locale): string {
  const parts: string[] = [article.slug];

  for (const loc of article.availableLocales) {
    const fm = article.entries[loc]?.frontmatter;
    if (!fm) continue;
    parts.push(fm.title, fm.subtitle, fm.summary, fm.category);
    if (Array.isArray(fm.keywords)) {
      parts.push(...fm.keywords);
    }
  }

  for (const tag of article.tags) {
    parts.push(
      tag,
      tag.replace(/[-_]/g, ' '),
      getTagLabelForLocale(tag, locale),
      getTagLabelForLocale(tag, 'en'),
      getTagLabelForLocale(tag, 'vi'),
    );
  }

  return normalizeSearchText(parts.join(' '));
}

export function filterAndSortArticles(
  articles: BilingualArticle[],
  options: FilterAndSortOptions,
): BilingualArticle[] {
  const {
    query = '',
    selectedTags = [],
    interactiveOnly = false,
    sortBy = 'newest',
    locale,
    getLikeCount = () => 0,
  } = options;

  const normalizedQuery = normalizeSearchText(query);
  const queryTokens = normalizedQuery ? normalizedQuery.split(/\s+/).filter(Boolean) : [];
  const requiredTags = selectedTags.map((t) => t.trim().toLowerCase()).filter(Boolean);

  const filtered = articles.filter((article) => {
    if (interactiveOnly && !article.hasInteractive) {
      return false;
    }

    if (requiredTags.length > 0) {
      const hasAllTags = requiredTags.every((tag) => article.tags.includes(tag));
      if (!hasAllTags) return false;
    }

    if (queryTokens.length > 0) {
      const haystack = getArticleSearchHaystack(article, locale);
      if (!queryTokens.every((token) => haystack.includes(token))) {
        return false;
      }
    }

    return true;
  });

  const sorted = [...filtered];
  sorted.sort((a, b) => {
    if (sortBy === 'updated') {
      const aDate = a.updatedAt || a.publishedAt || '';
      const bDate = b.updatedAt || b.publishedAt || '';
      const cmp = bDate.localeCompare(aDate);
      if (cmp !== 0) return cmp;
    } else if (sortBy === 'liked') {
      const likeDiff = getLikeCount(b.slug) - getLikeCount(a.slug);
      if (likeDiff !== 0) return likeDiff;
    }

    const pubCmp = (b.publishedAt || '').localeCompare(a.publishedAt || '');
    if (pubCmp !== 0) return pubCmp;
    return a.slug.localeCompare(b.slug);
  });

  return sorted;
}

export function getRelatedArticles(slug: string, limit = 3): BilingualArticle[] {
  const target = getArticleBySlug(slug);
  if (!target) return [];

  const targetTags = new Set(target.tags);

  return ALL_ARTICLES.filter((candidate) => candidate.slug !== slug)
    .map((candidate) => {
      let overlap = 0;
      for (const tag of candidate.tags) {
        if (targetTags.has(tag)) overlap += 1;
      }
      return { candidate, overlap };
    })
    .filter(({ overlap }) => overlap > 0)
    .sort((a, b) => {
      if (b.overlap !== a.overlap) return b.overlap - a.overlap;
      if (a.candidate.hasInteractive !== b.candidate.hasInteractive) {
        return a.candidate.hasInteractive ? -1 : 1;
      }
      return (b.candidate.publishedAt || '').localeCompare(a.candidate.publishedAt || '');
    })
    .slice(0, Math.max(0, limit))
    .map(({ candidate }) => candidate);
}
