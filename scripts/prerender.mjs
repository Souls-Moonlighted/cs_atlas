import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'vite';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = resolve(__dirname, '..');
const DIST_DIR = join(ROOT_DIR, 'dist');
const TEMPLATE_PATH = join(DIST_DIR, 'index.html');
const SSR_OUT_DIR = join(DIST_DIR, '.prerender');

const SEO_HEAD_START = '<!-- seo-head:start -->';
const SEO_HEAD_END = '<!-- seo-head:end -->';
const SEO_HEAD_RE = /<!-- seo-head:start -->[\s\S]*?<!-- seo-head:end -->/;
const ROOT_DIV_MARKER = '<div id="root"></div>';

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function escapeJsonForScript(obj) {
  return JSON.stringify(obj).replace(/<\//g, '<\\/');
}

function buildSeoHeadBlock({ seo, canonicalUrl, siteName }) {
  const title = seo.title ?? '';
  const description = seo.description ?? '';
  const robots = seo.robots || 'index, follow';
  const type = seo.type || 'website';
  const resolvedSiteName = siteName || 'CS Atlas';
  const isVi = seo.locale === 'vi';
  const ogLocale = isVi ? 'vi_VN' : 'en_US';
  const ogLocaleAlternate = isVi ? 'en_US' : 'vi_VN';

  const lines = [
    SEO_HEAD_START,
    `    <meta name="description" content="${escapeHtml(description)}" />`,
    `    <meta name="robots" content="${escapeHtml(robots)}" />`,
  ];

  if (canonicalUrl) {
    lines.push(`    <link rel="canonical" href="${escapeHtml(canonicalUrl)}" />`);
  }

  lines.push(
    `    <meta property="og:type" content="${escapeHtml(type)}" />`,
    `    <meta property="og:site_name" content="${escapeHtml(resolvedSiteName)}" />`,
    `    <meta property="og:title" content="${escapeHtml(title)}" />`,
    `    <meta property="og:description" content="${escapeHtml(description)}" />`,
  );

  if (canonicalUrl) {
    lines.push(`    <meta property="og:url" content="${escapeHtml(canonicalUrl)}" />`);
  }

  lines.push(
    `    <meta property="og:locale" content="${escapeHtml(ogLocale)}" />`,
    `    <meta property="og:locale:alternate" content="${escapeHtml(ogLocaleAlternate)}" />`,
  );

  if (seo.publishedTime) {
    lines.push(
      `    <meta property="article:published_time" content="${escapeHtml(seo.publishedTime)}" />`,
    );
  }

  if (seo.modifiedTime) {
    lines.push(
      `    <meta property="article:modified_time" content="${escapeHtml(seo.modifiedTime)}" />`,
    );
  }

  lines.push(
    '    <meta name="twitter:card" content="summary" />',
    `    <meta name="twitter:title" content="${escapeHtml(title)}" />`,
    `    <meta name="twitter:description" content="${escapeHtml(description)}" />`,
    `    <title>${escapeHtml(title)}</title>`,
  );

  if (seo.jsonLd) {
    lines.push(
      `    <script type="application/ld+json" data-seo-jsonld="page">${escapeJsonForScript(seo.jsonLd)}</script>`,
    );
  }

  lines.push(`    ${SEO_HEAD_END}`);
  return lines.join('\n');
}

function routeToOutputPath(route) {
  if (typeof route !== 'string' || route.length === 0) {
    throw new Error(`Invalid prerender route: ${String(route)}`);
  }

  const normalized = route.replaceAll('\\', '/');
  if (normalized.includes('\0')) {
    throw new Error(`Invalid null byte in prerender route: ${route}`);
  }

  const cleaned = normalized.replace(/^\/+|\/+$/g, '');
  if (cleaned === '') {
    return join(DIST_DIR, 'index.html');
  }

  const segments = cleaned.split('/');
  if (segments.some((segment) => segment === '' || segment === '.' || segment === '..')) {
    throw new Error(`Unsafe prerender route path traversal rejected: ${route}`);
  }

  const outPath = resolve(DIST_DIR, `${cleaned}.html`);
  if (!outPath.startsWith(`${DIST_DIR}${sep}`)) {
    throw new Error(`Prerender output path escapes dist directory: ${route}`);
  }

  return outPath;
}

function assertTemplateMarkers(templateHtml) {
  const startIdx = templateHtml.indexOf(SEO_HEAD_START);
  const endIdx = templateHtml.indexOf(SEO_HEAD_END);

  if (startIdx === -1) {
    throw new Error(`Missing "${SEO_HEAD_START}" marker in ${TEMPLATE_PATH}`);
  }
  if (endIdx === -1) {
    throw new Error(`Missing "${SEO_HEAD_END}" marker in ${TEMPLATE_PATH}`);
  }
  if (endIdx < startIdx) {
    throw new Error(`"${SEO_HEAD_END}" appears before "${SEO_HEAD_START}" in ${TEMPLATE_PATH}`);
  }
  if (!templateHtml.includes(ROOT_DIV_MARKER)) {
    throw new Error(`Missing "${ROOT_DIV_MARKER}" marker in ${TEMPLATE_PATH}`);
  }
}

async function prerender() {
  const templateHtml = readFileSync(TEMPLATE_PATH, 'utf8');
  assertTemplateMarkers(templateHtml);

  const written = [];

  try {
    await build({
      root: ROOT_DIR,
      logLevel: 'warn',
      ssr: {
        noExternal: [
          'react-router-dom',
          'react-router',
          '@remix-run/router',
          'lucide-react',
          '@mdx-js/react',
        ],
      },
      build: {
        ssr: 'src/entry-prerender.tsx',
        outDir: SSR_OUT_DIR,
        emptyOutDir: true,
      },
    });

    const entryUrl = pathToFileURL(join(SSR_OUT_DIR, 'entry-prerender.js')).href;
    const { getPrerenderRoutes, renderRoute } = await import(entryUrl);
    const routes = getPrerenderRoutes();

    if (!Array.isArray(routes) || routes.length === 0) {
      throw new Error('getPrerenderRoutes() returned no routes to prerender');
    }

    for (const route of routes) {
      const { appHtml, seo, canonicalUrl, siteName } = renderRoute(route);

      if (typeof appHtml !== 'string' || !/<h1[\s>]/i.test(appHtml)) {
        throw new Error(`Prerendered HTML for route "${route}" is missing an <h1> element`);
      }

      if (!seo) {
        throw new Error(`Prerendered route "${route}" did not provide SEO metadata`);
      }

      const headBlock = buildSeoHeadBlock({ seo, canonicalUrl, siteName });
      // Use replacer functions so literal `$` characters (`$&`, `$$`, `$1`) in MDX content are preserved.
      const html = templateHtml
        .replace(SEO_HEAD_RE, () => headBlock)
        .replace(ROOT_DIV_MARKER, () => `<div id="root">${appHtml}</div>`);

      const outPath = routeToOutputPath(route);
      mkdirSync(dirname(outPath), { recursive: true });
      writeFileSync(outPath, html, 'utf8');
      written.push({ route, file: relative(ROOT_DIR, outPath) });
    }
  } finally {
    rmSync(SSR_OUT_DIR, { recursive: true, force: true });
  }

  console.log(`Prerendered ${written.length} routes:`);
  for (const entry of written) {
    console.log(`  ${entry.route} -> ${entry.file}`);
  }
}

await prerender();
