import type { PagesContext } from '../../types.ts';
import {
  LikesConfigError,
  SLUG_PATTERN,
  ensureSchema,
  jsonResponse,
  resolveVoter,
} from '../_likes-shared.ts';

const MAX_POST_BODY_BYTES = 1024;
const textEncoder = new TextEncoder();

interface LikeRequestBody {
  action?: 'toggle' | 'like' | 'unlike';
  visitorId?: string;
}

interface CountSingleRow {
  count: number;
}

function extractSlug(params: Record<string, string | string[]>): string | null {
  const raw = params.slug;
  const slug = Array.isArray(raw) ? raw[0] : raw;
  if (!slug || !SLUG_PATTERN.test(slug)) return null;
  return slug;
}

function isSameOriginPost(request: Request): boolean {
  const secFetchSite = request.headers.get('Sec-Fetch-Site')?.trim().toLowerCase();
  if (secFetchSite === 'cross-site') {
    return false;
  }

  const origin = request.headers.get('Origin')?.trim();
  if (origin) {
    try {
      const requestOrigin = new URL(request.url).origin;
      if (origin !== requestOrigin) {
        return false;
      }
    } catch {
      return false;
    }
  }

  return true;
}

export async function onRequestGet(
  context: PagesContext<{ slug: string }>,
): Promise<Response> {
  const { request, env, params } = context;

  if (!env.DB) {
    return jsonResponse({ error: 'Likes service unavailable.' }, 503);
  }

  const slug = extractSlug(params);
  if (!slug) {
    return jsonResponse({ error: 'Invalid article slug.' }, 400);
  }

  try {
    await ensureSchema(env.DB);
    const { voterHash } = await resolveVoter(request, env, undefined, false);

    const countRow = await env.DB.prepare(
      'SELECT COUNT(*) AS count FROM article_likes WHERE slug = ?',
    )
      .bind(slug)
      .first<CountSingleRow>();

    let liked = false;
    if (voterHash) {
      const existing = await env.DB.prepare(
        'SELECT 1 AS found FROM article_likes WHERE slug = ? AND voter_hash = ? LIMIT 1',
      )
        .bind(slug, voterHash)
        .first<{ found: number }>();
      liked = Boolean(existing);
    }

    return jsonResponse({ slug, count: Number(countRow?.count) || 0, liked }, 200);
  } catch (err) {
    if (err instanceof LikesConfigError) {
      console.error('Likes service misconfigured:', err.message);
      return jsonResponse({ error: 'Likes service unavailable.' }, 503);
    }
    console.error(`Failed to load likes for "${slug}":`, err);
    return jsonResponse({ error: 'Failed to load like count.' }, 500);
  }
}

export async function onRequestPost(
  context: PagesContext<{ slug: string }>,
): Promise<Response> {
  const { request, env, params } = context;

  if (!env.DB) {
    return jsonResponse({ error: 'Likes service unavailable.' }, 503);
  }

  const slug = extractSlug(params);
  if (!slug) {
    return jsonResponse({ error: 'Invalid article slug.' }, 400);
  }

  if (!isSameOriginPost(request)) {
    return jsonResponse({ error: 'Cross-origin requests are not allowed.' }, 403);
  }

  const contentType = request.headers.get('Content-Type')?.toLowerCase() ?? '';
  if (!contentType.includes('application/json')) {
    return jsonResponse({ error: 'Content-Type must be application/json.' }, 415);
  }

  const contentLengthHeader = request.headers.get('Content-Length')?.trim();
  if (contentLengthHeader) {
    const declaredLength = Number(contentLengthHeader);
    if (Number.isFinite(declaredLength) && declaredLength > MAX_POST_BODY_BYTES) {
      return jsonResponse({ error: 'Request payload is too large.' }, 413);
    }
  }

  let body: LikeRequestBody = {};
  try {
    const rawBody = await request.text();
    if (textEncoder.encode(rawBody).byteLength > MAX_POST_BODY_BYTES) {
      return jsonResponse({ error: 'Request payload is too large.' }, 413);
    }

    if (rawBody.trim().length > 0) {
      const parsed: unknown = JSON.parse(rawBody);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return jsonResponse({ error: 'Request body must be a JSON object.' }, 400);
      }
      body = parsed as LikeRequestBody;
    }
  } catch {
    return jsonResponse({ error: 'Invalid JSON request body.' }, 400);
  }

  const action =
    body.action === 'like' || body.action === 'unlike' ? body.action : 'toggle';

  try {
    await ensureSchema(env.DB);
    const { voterHash, setCookieHeader } = await resolveVoter(
      request,
      env,
      typeof body.visitorId === 'string' ? body.visitorId : undefined,
      true,
    );

    if (!voterHash) {
      return jsonResponse({ error: 'Could not determine voter identity.' }, 400);
    }

    let liked: boolean;
    if (action === 'like') {
      await env.DB.prepare(
        'INSERT OR IGNORE INTO article_likes (slug, voter_hash) VALUES (?, ?)',
      )
        .bind(slug, voterHash)
        .run();
      liked = true;
    } else if (action === 'unlike') {
      await env.DB.prepare(
        'DELETE FROM article_likes WHERE slug = ? AND voter_hash = ?',
      )
        .bind(slug, voterHash)
        .run();
      liked = false;
    } else {
      const existing = await env.DB.prepare(
        'SELECT 1 AS found FROM article_likes WHERE slug = ? AND voter_hash = ? LIMIT 1',
      )
        .bind(slug, voterHash)
        .first<{ found: number }>();

      if (existing) {
        await env.DB.prepare(
          'DELETE FROM article_likes WHERE slug = ? AND voter_hash = ?',
        )
          .bind(slug, voterHash)
          .run();
        liked = false;
      } else {
        await env.DB.prepare(
          'INSERT OR IGNORE INTO article_likes (slug, voter_hash) VALUES (?, ?)',
        )
          .bind(slug, voterHash)
          .run();
        liked = true;
      }
    }

    const countRow = await env.DB.prepare(
      'SELECT COUNT(*) AS count FROM article_likes WHERE slug = ?',
    )
      .bind(slug)
      .first<CountSingleRow>();

    const headers: Record<string, string> = {};
    if (setCookieHeader) {
      headers['Set-Cookie'] = setCookieHeader;
    }

    return jsonResponse(
      { slug, count: Number(countRow?.count) || 0, liked },
      200,
      headers,
    );
  } catch (err) {
    if (err instanceof LikesConfigError) {
      console.error('Likes service misconfigured:', err.message);
      return jsonResponse({ error: 'Likes service unavailable.' }, 503);
    }
    console.error(`Failed to update like for "${slug}":`, err);
    return jsonResponse({ error: 'Failed to update like.' }, 500);
  }
}
