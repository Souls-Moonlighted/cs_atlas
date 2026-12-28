import type { ComponentType } from 'react';

export type Locale = 'en' | 'vi';
export type ThemeMode = 'light' | 'dark';
export type PaletteId = 'cartographer' | 'cobalt' | 'sage' | 'plum' | 'mono';

export interface ArticleFrontmatter {
  slug: string;
  locale: Locale;
  title: string;
  subtitle: string;
  summary: string;
  publishedAt: string; // YYYY-MM-DD
  updatedAt?: string;  // optional YYYY-MM-DD
  tags: string[];
  category: string;
  readingTime: number;
  featured?: boolean;
  hasInteractive?: boolean;
  keywords?: string[];
}

export interface ArticleEntry {
  frontmatter: ArticleFrontmatter;
  Component: ComponentType<Record<string, unknown>>;
}

export interface BilingualArticle {
  slug: string;
  publishedAt: string;
  updatedAt?: string;
  tags: string[];
  hasInteractive: boolean;
  featured: boolean;
  availableLocales: Locale[];
  entries: Partial<Record<Locale, ArticleEntry>>;
}
