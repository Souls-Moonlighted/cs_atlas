import type { D1Database, Env } from '../types.ts';

export const SLUG_PATTERN = /^[a-z0-9][a-z0-9-]{0,99}$/;
export const VISITOR_ID_PATTERN = /^[a-zA-Z0-9_-]{8,128}$/;
export const COOKIE_NAME = 'cs_atlas_vid';

const CREATE_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS article_likes (
  slug TEXT NOT NULL,
  voter_hash TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  PRIMARY KEY (slug, voter_hash)
)`;

const CREATE_INDEX_SQL = `
CREATE INDEX IF NOT EXISTS idx_article_likes_voter
  ON article_likes (voter_hash)`;

export class LikesConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'LikesConfigError';
  }
}

let schemaReadyPromise: Promise<void> | null = null;
let warnedMissingSecret = false;

/**
 * Ensures the likes table and index exist once per Worker isolate.
 * Even if the user hasn't run `db/schema.sql` manually, binding `DB`
 * in Cloudflare Pages is enough for likes to start working immediately.
 */
export function ensureSchema(db: D1Database): Promise<void> {
  if (!schemaReadyPromise) {
    schemaReadyPromise = (async () => {
      await db.prepare(CREATE_TABLE_SQL).run();
      await db.prepare(CREATE_INDEX_SQL).run();
    })().catch((err) => {
      schemaReadyPromise = null;
      throw err;
    });
  }
  return schemaReadyPromise;
}

export function parseCookie(header: string | null, name: string): string | null {
  if (!header) return null;
  const parts = header.split(';');
  for (const part of parts) {
    const eqIndex = part.indexOf('=');
    if (eqIndex === -1) continue;
    const key = part.slice(0, eqIndex).trim();
    if (key === name) {
      const value = part.slice(eqIndex + 1).trim();
      try {
        return decodeURIComponent(value);
      } catch {
        return value;
      }
    }
  }
  return null;
}

export function buildVisitorCookie(vid: string, isHttps: boolean): string {
  const attrs = [
    `${COOKIE_NAME}=${encodeURIComponent(vid)}`,
    'Path=/',
    'Max-Age=34560000',
    'HttpOnly',
    'SameSite=Lax',
  ];
  if (isHttps) {
    attrs.push('Secure');
  }
  return attrs.join('; ');
}

export async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const bytes = new Uint8Array(hashBuffer);
  let hex = '';
  for (let i = 0; i < bytes.length; i += 1) {
    hex += bytes[i].toString(16).padStart(2, '0');
  }
  return hex;
}

export interface ResolvedVoter {
  voterHash: string | null;
  setCookieHeader: string | null;
}

/**
 * Resolves a privacy-preserving SHA-256 voter hash.
 * Raw visitor IDs and IP addresses are never persisted in D1.
 */
export async function resolveVoter(
  request: Request,
  env: Env,
  bodyVisitorId?: string,
  allowGenerate = false,
): Promise<ResolvedVoter> {
  const configuredSecret = env.LIKE_HASH_SECRET?.trim() ?? '';
  const mode = (env.LIKE_DEDUP_MODE ?? 'visitor').toLowerCase();

  if (mode === 'ip') {
    if (!configuredSecret) {
      throw new LikesConfigError(
        'LIKE_HASH_SECRET must be configured when LIKE_DEDUP_MODE=ip.',
      );
    }
    const ip = request.headers.get('CF-Connecting-IP')?.trim();
    if (ip) {
      const voterHash = await sha256Hex(`ip:${configuredSecret}:${ip}`);
      return { voterHash, setCookieHeader: null };
    }
  }

  let secret = configuredSecret;
  if (!secret) {
    if (!warnedMissingSecret) {
      warnedMissingSecret = true;
      console.warn(
        'LIKE_HASH_SECRET is not set; configure it in Cloudflare Pages environment variables for production.',
      );
    }
    secret = 'cs-atlas-local-visitor-salt';
  }

  const cookieVid = parseCookie(request.headers.get('Cookie'), COOKIE_NAME);
  const headerVid = request.headers.get('X-Visitor-Id')?.trim();
  const bodyVid = bodyVisitorId?.trim();

  let chosenVid: string | null = null;
  let shouldSetCookie = false;

  if (cookieVid && VISITOR_ID_PATTERN.test(cookieVid)) {
    chosenVid = cookieVid;
  } else if (headerVid && VISITOR_ID_PATTERN.test(headerVid)) {
    chosenVid = headerVid;
    shouldSetCookie = allowGenerate;
  } else if (bodyVid && VISITOR_ID_PATTERN.test(bodyVid)) {
    chosenVid = bodyVid;
    shouldSetCookie = allowGenerate;
  } else if (allowGenerate) {
    chosenVid = crypto.randomUUID();
    shouldSetCookie = true;
  }

  if (!chosenVid) {
    return { voterHash: null, setCookieHeader: null };
  }

  const voterHash = await sha256Hex(`vid:${secret}:${chosenVid}`);
  let isHttps = false;
  try {
    isHttps = new URL(request.url).protocol === 'https:';
  } catch {
    isHttps = false;
  }
  if (!isHttps) {
    const forwardedProto = request.headers.get('X-Forwarded-Proto')?.split(',')[0].trim().toLowerCase();
    isHttps = forwardedProto === 'https';
  }

  return {
    voterHash,
    setCookieHeader: shouldSetCookie ? buildVisitorCookie(chosenVid, isHttps) : null,
  };
}

export function jsonResponse(
  data: unknown,
  status = 200,
  extraHeaders?: Record<string, string>,
): Response {
  const headers = new Headers({
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  if (extraHeaders) {
    for (const [key, value] of Object.entries(extraHeaders)) {
      headers.set(key, value);
    }
  }
  return new Response(JSON.stringify(data), { status, headers });
}
