import type { PagesContext } from '../../types.ts';
import {
  LikesConfigError,
  SLUG_PATTERN,
  ensureSchema,
  jsonResponse,
  resolveVoter,
} from '../_likes-shared.ts';

const MAX_REQUESTED_SLUGS = 200;
const MAX_DEFAULT_RESULTS = 500;
// Stay comfortably under Cloudflare D1's 100 bound-parameter limit per query.
const SQL_IN_CHUNK_SIZE = 90;

interface CountRow {
  slug: string;
  count: number;
}

interface SlugRow {
  slug: string;
}

function parseRequestedSlugs(requestUrl: string): string[] | null {
  const url = new URL(requestUrl);
  if (!url.searchParams.has('slugs')) {
    return null;
  }

  const rawParam = url.searchParams.get('slugs') ?? '';
  const unique = new Set<string>();
  for (const part of rawParam.split(',')) {
    const slug = part.trim();
    if (!slug || !SLUG_PATTERN.test(slug)) continue;
    unique.add(slug);
    if (unique.size >= MAX_REQUESTED_SLUGS) break;
  }
  return Array.from(unique);
}

function chunkArray<T>(items: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
}

export async function onRequestGet(context: PagesContext): Promise<Response> {
  const { request, env } = context;

  if (!env.DB) {
    return jsonResponse({ error: 'Likes service unavailable.' }, 503);
  }

  let requestedSlugs: string[] | null;
  try {
    requestedSlugs = parseRequestedSlugs(request.url);
  } catch {
    return jsonResponse({ error: 'Invalid request URL.' }, 400);
  }

  if (requestedSlugs !== null && requestedSlugs.length === 0) {
    return jsonResponse({ counts: {}, likedSlugs: [] }, 200);
  }

  try {
    await ensureSchema(env.DB);
    const { voterHash } = await resolveVoter(request, env, undefined, false);

    const counts: Record<string, number> = {};
    let likedSlugs: string[] = [];

    if (requestedSlugs !== null) {
      for (const chunk of chunkArray(requestedSlugs, SQL_IN_CHUNK_SIZE)) {
        const placeholders = chunk.map(() => '?').join(', ');
        const countResult = await env.DB.prepare(
          `SELECT slug, COUNT(*) AS count FROM article_likes WHERE slug IN (${placeholders}) GROUP BY slug`,
        )
          .bind(...chunk)
          .all<CountRow>();

        for (const row of countResult.results ?? []) {
          counts[row.slug] = Number(row.count) || 0;
        }
      }

      if (voterHash) {
        const likedSet = new Set<string>();
        for (const chunk of chunkArray(requestedSlugs, SQL_IN_CHUNK_SIZE)) {
          const placeholders = chunk.map(() => '?').join(', ');
          const likedResult = await env.DB.prepare(
            `SELECT slug FROM article_likes WHERE voter_hash = ? AND slug IN (${placeholders})`,
          )
            .bind(voterHash, ...chunk)
            .all<SlugRow>();

          for (const row of likedResult.results ?? []) {
            likedSet.add(row.slug);
          }
        }
        likedSlugs = Array.from(likedSet);
      }
    } else {
      const countResult = await env.DB.prepare(
        'SELECT slug, COUNT(*) AS count FROM article_likes GROUP BY slug LIMIT ?',
      )
        .bind(MAX_DEFAULT_RESULTS)
        .all<CountRow>();

      for (const row of countResult.results ?? []) {
        counts[row.slug] = Number(row.count) || 0;
      }

      if (voterHash) {
        const likedResult = await env.DB.prepare(
          'SELECT slug FROM article_likes WHERE voter_hash = ? LIMIT ?',
        )
          .bind(voterHash, MAX_DEFAULT_RESULTS)
          .all<SlugRow>();
        likedSlugs = (likedResult.results ?? []).map((row) => row.slug);
      }
    }

    return jsonResponse({ counts, likedSlugs }, 200);
  } catch (err) {
    if (err instanceof LikesConfigError) {
      console.error('Likes service misconfigured:', err.message);
      return jsonResponse({ error: 'Likes service unavailable.' }, 503);
    }
    console.error('Failed to load article likes:', err);
    return jsonResponse({ error: 'Failed to load likes.' }, 500);
  }
}
