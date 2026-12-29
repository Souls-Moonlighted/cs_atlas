import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = resolve(__dirname, '..');
const ARTICLES_DIR = join(ROOT_DIR, 'src', 'content', 'articles');
const OUTPUT_PATH = join(ROOT_DIR, 'public', 'sitemap.xml');
const SITE_URL = (process.env.VITE_SITE_URL || 'https://cs-atlas-cvt.pages.dev').replace(
  /\/+$/,
  '',
);

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function isValidIsoDate(value) {
  if (!value || !ISO_DATE_RE.test(value)) {
    return false;
  }
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.toISOString().slice(0, 10) === value;
}

function unquote(value) {
  const trimmed = value.trim();
  if (
    trimmed.length >= 2 &&
    ((trimmed.startsWith('"') && trimmed.endsWith('"')) ||
      (trimmed.startsWith("'") && trimmed.endsWith("'")))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

function parseFrontmatter(content) {
  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
  if (!match) {
    return {};
  }

  const fields = {};
  for (const line of match[1].split(/\r?\n/)) {
    const entry = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (!entry) {
      continue;
    }
    const [, key, rawValue] = entry;
    if (key === 'slug' || key === 'publishedAt' || key === 'updatedAt') {
      fields[key] = unquote(rawValue);
    }
  }
  return fields;
}

function escapeXml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function pickLatestDate(current, candidate) {
  if (!isValidIsoDate(candidate)) {
    return current;
  }
  if (!current || candidate > current) {
    return candidate;
  }
  return current;
}

function collectArticles(articlesDir) {
  let dirEntries;
  try {
    dirEntries = readdirSync(articlesDir, { withFileTypes: true });
  } catch (error) {
    if (error && error.code === 'ENOENT') {
      return [];
    }
    throw error;
  }

  const bySlug = new Map();

  for (const dirEntry of dirEntries) {
    if (!dirEntry.isDirectory()) {
      continue;
    }
    const articleDir = join(articlesDir, dirEntry.name);
    const files = readdirSync(articleDir, { withFileTypes: true });

    for (const file of files) {
      if (!file.isFile() || !file.name.endsWith('.mdx')) {
        continue;
      }
      const content = readFileSync(join(articleDir, file.name), 'utf8');
      const { slug, publishedAt, updatedAt } = parseFrontmatter(content);
      if (!slug) {
        continue;
      }

      const existing = bySlug.get(slug) || {
        slug,
        publishedAt: null,
        lastmod: null,
      };
      existing.publishedAt = pickLatestDate(existing.publishedAt, publishedAt);
      existing.lastmod = pickLatestDate(existing.lastmod, publishedAt);
      existing.lastmod = pickLatestDate(existing.lastmod, updatedAt);
      bySlug.set(slug, existing);
    }
  }

  return Array.from(bySlug.values()).sort((a, b) => {
    const dateA = a.publishedAt || '';
    const dateB = b.publishedAt || '';
    if (dateA !== dateB) {
      return dateB.localeCompare(dateA);
    }
    return a.slug.localeCompare(b.slug);
  });
}

function formatUrlEntry({ loc, lastmod, changefreq, priority }) {
  const lines = ['  <url>', `    <loc>${escapeXml(loc)}</loc>`];
  if (lastmod) {
    lines.push(`    <lastmod>${escapeXml(lastmod)}</lastmod>`);
  }
  if (changefreq) {
    lines.push(`    <changefreq>${escapeXml(changefreq)}</changefreq>`);
  }
  if (priority) {
    lines.push(`    <priority>${escapeXml(priority)}</priority>`);
  }
  lines.push('  </url>');
  return lines.join('\n');
}

function generateSitemap() {
  const articles = collectArticles(ARTICLES_DIR);
  const newestDate = articles.reduce(
    (latest, article) => pickLatestDate(latest, article.lastmod),
    null,
  );

  const entries = [
    {
      loc: `${SITE_URL}/`,
      lastmod: newestDate,
      changefreq: 'weekly',
      priority: '1.0',
    },
    {
      loc: `${SITE_URL}/about`,
      lastmod: null,
      changefreq: 'monthly',
      priority: '0.6',
    },
    ...articles.map((article) => ({
      loc: `${SITE_URL}/articles/${encodeURIComponent(article.slug)}`,
      lastmod: article.lastmod,
      changefreq: 'monthly',
      priority: '0.8',
    })),
  ];

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries.map(formatUrlEntry),
    '</urlset>',
    '',
  ].join('\n');

  mkdirSync(dirname(OUTPUT_PATH), { recursive: true });
  writeFileSync(OUTPUT_PATH, xml, 'utf8');
  console.log(`Generated sitemap.xml with ${entries.length} URLs at ${OUTPUT_PATH}`);
}

generateSitemap();
