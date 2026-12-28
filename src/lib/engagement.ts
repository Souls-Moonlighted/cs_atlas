import {
  createContext,
  createElement,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { ALL_ARTICLES } from './articles';

const VISITOR_ID_KEY = 'cs-atlas:visitor-id';
const LIKES_KEY = 'cs-atlas:likes';
const BOOKMARKS_KEY = 'cs-atlas:bookmarks';

interface LikesSummaryResponse {
  counts?: Record<string, number>;
  likedSlugs?: string[];
}

interface LikeMutationResponse {
  slug?: string;
  count?: number;
  liked?: boolean;
}

export interface EngagementContextValue {
  visitorId: string;
  isLiked: (slug: string) => boolean;
  getLikeCount: (slug: string) => number;
  toggleLike: (slug: string) => void;
  bookmarkedSlugs: string[];
  isBookmarked: (slug: string) => boolean;
  toggleBookmark: (slug: string) => void;
  clearBookmarks: () => void;
}

const EngagementContext = createContext<EngagementContextValue | null>(null);

// Generates or reads a stable anonymous visitor ID stored locally.
function loadOrCreateVisitorId(): string {
  if (typeof window === 'undefined') return 'server-visitor';
  try {
    const existing = window.localStorage.getItem(VISITOR_ID_KEY);
    if (existing && existing.length > 0) return existing;

    const generated =
      typeof window.crypto?.randomUUID === 'function'
        ? window.crypto.randomUUID()
        : `v-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

    window.localStorage.setItem(VISITOR_ID_KEY, generated);
    return generated;
  } catch {
    return `anon-${Math.random().toString(36).slice(2, 10)}`;
  }
}

function loadLikesMap(): Record<string, string> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(LIKES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      const cleaned: Record<string, string> = {};
      for (const [slug, value] of Object.entries(parsed)) {
        if (typeof value === 'string') {
          cleaned[slug] = value;
        }
      }
      return cleaned;
    }
  } catch {
    // Ignore malformed storage values
  }
  return {};
}

function loadBookmarks(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(BOOKMARKS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return Array.from(
        new Set(parsed.filter((item): item is string => typeof item === 'string' && item.length > 0)),
      );
    }
  } catch {
    // Ignore malformed storage values
  }
  return [];
}

function isJsonResponse(res: Response): boolean {
  const ct = res.headers.get('content-type') ?? '';
  return ct.includes('application/json');
}

export function EngagementProvider({ children }: { children: ReactNode }) {
  const [visitorId] = useState<string>(loadOrCreateVisitorId);
  const [likesMap, setLikesMap] = useState<Record<string, string>>(loadLikesMap);
  const [serverCounts, setServerCounts] = useState<Record<string, number>>({});
  const [remoteAvailable, setRemoteAvailable] = useState<boolean>(false);
  const [bookmarkedSlugs, setBookmarkedSlugs] = useState<string[]>(loadBookmarks);

  const likesMapRef = useRef<Record<string, string>>(likesMap);
  const serverCountsRef = useRef<Record<string, number>>(serverCounts);
  const remoteAvailableRef = useRef<boolean>(remoteAvailable);
  const pendingSlugsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    likesMapRef.current = likesMap;
  }, [likesMap]);

  useEffect(() => {
    serverCountsRef.current = serverCounts;
  }, [serverCounts]);

  useEffect(() => {
    remoteAvailableRef.current = remoteAvailable;
  }, [remoteAvailable]);

  useEffect(() => {
    try {
      window.localStorage.setItem(LIKES_KEY, JSON.stringify(likesMap));
    } catch {
      // Ignore storage write errors
    }
  }, [likesMap]);

  useEffect(() => {
    try {
      window.localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(bookmarkedSlugs));
    } catch {
      // Ignore storage write errors
    }
  }, [bookmarkedSlugs]);

  // Hydrate global like counts from Cloudflare Pages Functions + D1.
  // Silently falls back to localStorage mode when `/api/likes` is unavailable
  // (for example during static `vite dev` / `vite preview`).
  useEffect(() => {
    if (typeof window === 'undefined' || typeof fetch !== 'function') return;
    if (ALL_ARTICLES.length === 0) return;

    const publishedSlugs = Array.from(
      new Set(ALL_ARTICLES.map((article) => article.slug).filter(Boolean)),
    ).slice(0, 200);
    if (publishedSlugs.length === 0) return;

    const controller = new AbortController();
    const query = publishedSlugs.map((slug) => encodeURIComponent(slug)).join(',');

    async function hydrateLikes() {
      try {
        const res = await fetch(`/api/likes?slugs=${query}`, {
          method: 'GET',
          credentials: 'same-origin',
          headers: { 'X-Visitor-Id': visitorId },
          signal: controller.signal,
        });

        if (!res.ok || !isJsonResponse(res)) return;
        const data = (await res.json()) as LikesSummaryResponse;
        if (!data || typeof data.counts !== 'object' || !data.counts) return;

        const cleanedCounts: Record<string, number> = {};
        for (const [slug, value] of Object.entries(data.counts)) {
          cleanedCounts[slug] = Math.max(0, Number(value) || 0);
        }

        remoteAvailableRef.current = true;
        setRemoteAvailable(true);
        setServerCounts(cleanedCounts);

        if (Array.isArray(data.likedSlugs)) {
          const likedSet = new Set(
            data.likedSlugs.filter((item): item is string => typeof item === 'string'),
          );
          setLikesMap((prev) => {
            const next: Record<string, string> = {};
            const now = new Date().toISOString();
            for (const slug of likedSet) {
              next[slug] = prev[slug] ?? now;
            }
            return next;
          });
        }
      } catch {
        // Offline, aborted, or static dev server without Pages Functions — keep local fallback.
      }
    }

    void hydrateLikes();
    return () => {
      controller.abort();
    };
  }, [visitorId]);

  const isLiked = useCallback(
    (slug: string): boolean => Boolean(likesMap[slug]),
    [likesMap],
  );

  const getLikeCount = useCallback(
    (slug: string): number => {
      if (remoteAvailable || Object.prototype.hasOwnProperty.call(serverCounts, slug)) {
        return serverCounts[slug] ?? 0;
      }
      return likesMap[slug] ? 1 : 0;
    },
    [likesMap, remoteAvailable, serverCounts],
  );

  const toggleLike = useCallback(
    (slug: string): void => {
      if (!slug || pendingSlugsRef.current.has(slug)) return;

      const wasLiked = Boolean(likesMapRef.current[slug]);
      const nextLiked = !wasLiked;
      const hadRemote = remoteAvailableRef.current;
      const prevServerCount = serverCountsRef.current[slug] ?? 0;
      const prevTimestamp = likesMapRef.current[slug];

      // Optimistic update for snappy UI feedback.
      setLikesMap((prev) => {
        const next = { ...prev };
        if (nextLiked) {
          next[slug] = new Date().toISOString();
        } else {
          delete next[slug];
        }
        return next;
      });

      if (hadRemote) {
        setServerCounts((prev) => ({
          ...prev,
          [slug]: Math.max(0, (prev[slug] ?? 0) + (nextLiked ? 1 : -1)),
        }));
      }

      if (typeof fetch !== 'function') return;

      pendingSlugsRef.current.add(slug);

      void (async () => {
        try {
          const res = await fetch(`/api/likes/${encodeURIComponent(slug)}`, {
            method: 'POST',
            credentials: 'same-origin',
            headers: {
              'Content-Type': 'application/json',
              'X-Visitor-Id': visitorId,
            },
            body: JSON.stringify({
              action: nextLiked ? 'like' : 'unlike',
              visitorId,
            }),
          });

          if (!res.ok || !isJsonResponse(res)) {
            if (hadRemote) {
              throw new Error(`Like update failed (${res.status})`);
            }
            return;
          }

          const data = (await res.json()) as LikeMutationResponse;
          if (typeof data.count !== 'number' || typeof data.liked !== 'boolean') {
            if (hadRemote) {
              throw new Error('Malformed like response');
            }
            return;
          }

          const authoritativeCount = Math.max(0, data.count);
          const authoritativeLiked = data.liked;

          remoteAvailableRef.current = true;
          setRemoteAvailable(true);
          setServerCounts((prev) => ({
            ...prev,
            [slug]: authoritativeCount,
          }));
          setLikesMap((prev) => {
            const next = { ...prev };
            if (authoritativeLiked) {
              next[slug] = next[slug] ?? new Date().toISOString();
            } else {
              delete next[slug];
            }
            return next;
          });
        } catch {
          if (hadRemote) {
            // Roll back optimistic state when the real backend request fails.
            setLikesMap((prev) => {
              const next = { ...prev };
              if (wasLiked) {
                next[slug] = prevTimestamp ?? new Date().toISOString();
              } else {
                delete next[slug];
              }
              return next;
            });
            setServerCounts((prev) => ({
              ...prev,
              [slug]: prevServerCount,
            }));
          }
        } finally {
          pendingSlugsRef.current.delete(slug);
        }
      })();
    },
    [visitorId],
  );

  const isBookmarked = useCallback(
    (slug: string): boolean => bookmarkedSlugs.includes(slug),
    [bookmarkedSlugs],
  );

  const toggleBookmark = useCallback((slug: string): void => {
    if (!slug) return;
    setBookmarkedSlugs((prev) => {
      if (prev.includes(slug)) {
        return prev.filter((item) => item !== slug);
      }
      return [slug, ...prev];
    });
  }, []);

  const clearBookmarks = useCallback((): void => {
    setBookmarkedSlugs([]);
  }, []);

  const value = useMemo<EngagementContextValue>(
    () => ({
      visitorId,
      isLiked,
      getLikeCount,
      toggleLike,
      bookmarkedSlugs,
      isBookmarked,
      toggleBookmark,
      clearBookmarks,
    }),
    [
      visitorId,
      isLiked,
      getLikeCount,
      toggleLike,
      bookmarkedSlugs,
      isBookmarked,
      toggleBookmark,
      clearBookmarks,
    ],
  );

  return createElement(EngagementContext.Provider, { value }, children);
}

export function useEngagement(): EngagementContextValue {
  const ctx = useContext(EngagementContext);
  if (!ctx) {
    throw new Error('useEngagement must be used within an EngagementProvider');
  }
  return ctx;
}
