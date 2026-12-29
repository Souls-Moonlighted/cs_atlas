import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom/server';
import { ThemeProvider } from './theme/ThemeContext';
import { LocaleProvider } from './i18n/LocaleContext';
import { EngagementProvider } from './lib/engagement';
import { ALL_ARTICLES } from './lib/articles';
import App from './App';
import {
  buildCanonicalUrl,
  runWithSeoCollector,
  SITE_NAME,
  type PageSeoOptions,
} from './lib/seo';

export interface PrerenderRouteResult {
  route: string;
  appHtml: string;
  seo: PageSeoOptions | null;
  canonicalUrl: string | null;
  siteName: string;
}

export function getPrerenderRoutes(): string[] {
  return [
    '/',
    '/about',
    '/bookmarks',
    ...ALL_ARTICLES.map((article) => `/articles/${article.slug}`),
  ];
}

export function renderRoute(route: string): PrerenderRouteResult {
  const rawBase = import.meta.env.BASE_URL || '/';
  const normalizedBase = rawBase === '/' ? undefined : rawBase.replace(/\/+$/, '');
  const location = normalizedBase
    ? `${normalizedBase}${route === '/' ? '/' : route}`
    : route;

  const { result, seo } = runWithSeoCollector(() =>
    renderToString(
      <StrictMode>
        <StaticRouter basename={normalizedBase} location={location}>
          <ThemeProvider>
            <LocaleProvider>
              <EngagementProvider>
                <App />
              </EngagementProvider>
            </LocaleProvider>
          </ThemeProvider>
        </StaticRouter>
      </StrictMode>
    )
  );

  const canonicalUrl = seo?.path !== undefined ? buildCanonicalUrl(seo.path) : null;

  return {
    route,
    appHtml: result,
    seo,
    canonicalUrl,
    siteName: SITE_NAME,
  };
}
