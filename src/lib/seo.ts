import { useEffect } from 'react';
import type { Locale } from '../types/article';

export const SITE_URL = (
  import.meta.env.VITE_SITE_URL || 'https://cs-atlas-cvt.pages.dev'
).replace(/\/+$/, '');

export const SITE_NAME = 'CS Atlas';

export function buildCanonicalUrl(path: string): string {
  const normalized = path.trim();
  if (!normalized || normalized === '/') {
    return `${SITE_URL}/`;
  }
  return `${SITE_URL}${normalized.startsWith('/') ? normalized : `/${normalized}`}`;
}

export interface PageSeoOptions {
  enabled?: boolean;
  title: string;
  description: string;
  path?: string;
  type?: 'website' | 'article';
  robots?: string;
  locale?: Locale;
  publishedTime?: string;
  modifiedTime?: string;
  jsonLd?: Record<string, unknown> | null;
}

const PAGE_JSONLD_SELECTOR = 'script[type="application/ld+json"][data-seo-jsonld="page"]';

let activeSsrCollector: ((options: PageSeoOptions) => void) | null = null;

export function runWithSeoCollector<T>(renderFn: () => T): {
  result: T;
  seo: PageSeoOptions | null;
} {
  const previousCollector = activeSsrCollector;
  let captured: PageSeoOptions | null = null;
  activeSsrCollector = (opts) => {
    captured = opts;
  };
  let result: T;
  try {
    result = renderFn();
  } finally {
    activeSsrCollector = previousCollector;
  }
  return { result, seo: captured };
}

function upsertMeta(attr: 'name' | 'property', key: string, content: string): void {
  let element = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(attr, key);
    document.head.appendChild(element);
  }
  element.setAttribute('content', content);
}

function removeMeta(attr: 'name' | 'property', key: string): void {
  document.head.querySelector(`meta[${attr}="${key}"]`)?.remove();
}

function upsertLink(rel: string, href: string): void {
  let element = document.head.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
  if (!element) {
    element = document.createElement('link');
    element.setAttribute('rel', rel);
    document.head.appendChild(element);
  }
  element.setAttribute('href', href);
}

function removeLink(rel: string): void {
  document.head.querySelector(`link[rel="${rel}"]`)?.remove();
}

export function usePageSeo(options: PageSeoOptions): void {
  const {
    enabled = true,
    title,
    description,
    path,
    type = 'website',
    robots = 'index, follow',
    locale = 'en',
    publishedTime,
    modifiedTime,
    jsonLd,
  } = options;

  const jsonLdString = jsonLd ? JSON.stringify(jsonLd) : '';

  if (enabled && activeSsrCollector !== null) {
    activeSsrCollector(options);
  }

  useEffect(() => {
    if (!enabled) {
      return;
    }

    document.title = title;

    upsertMeta('name', 'description', description);
    upsertMeta('name', 'robots', robots);
    upsertMeta('property', 'og:title', title);
    upsertMeta('property', 'og:description', description);
    upsertMeta('property', 'og:type', type);
    upsertMeta('property', 'og:site_name', SITE_NAME);
    upsertMeta('property', 'og:locale', locale === 'vi' ? 'vi_VN' : 'en_US');
    upsertMeta('name', 'twitter:card', 'summary');
    upsertMeta('name', 'twitter:title', title);
    upsertMeta('name', 'twitter:description', description);

    if (path !== undefined) {
      const canonicalUrl = buildCanonicalUrl(path);
      upsertLink('canonical', canonicalUrl);
      upsertMeta('property', 'og:url', canonicalUrl);
    } else {
      removeLink('canonical');
      removeMeta('property', 'og:url');
    }

    if (publishedTime) {
      upsertMeta('property', 'article:published_time', publishedTime);
    } else {
      removeMeta('property', 'article:published_time');
    }

    if (modifiedTime) {
      upsertMeta('property', 'article:modified_time', modifiedTime);
    } else {
      removeMeta('property', 'article:modified_time');
    }

    let script = document.head.querySelector<HTMLScriptElement>(PAGE_JSONLD_SELECTOR);
    if (jsonLdString) {
      if (!script) {
        script = document.createElement('script');
        script.setAttribute('type', 'application/ld+json');
        script.setAttribute('data-seo-jsonld', 'page');
        document.head.appendChild(script);
      }
      script.textContent = jsonLdString;
    } else {
      script?.remove();
    }

    return () => {
      document.head.querySelector(PAGE_JSONLD_SELECTOR)?.remove();
    };
  }, [
    enabled,
    title,
    description,
    path,
    type,
    robots,
    locale,
    publishedTime,
    modifiedTime,
    jsonLdString,
  ]);
}
