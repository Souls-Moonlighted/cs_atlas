import { useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  Check,
  Copy,
  ExternalLink,
  Heart,
  Link2,
  Share2,
} from 'lucide-react';
import { useEngagement } from '../../lib/engagement';
import { useLocale } from '../../i18n/LocaleContext';

interface EngagementBarProps {
  slug: string;
  title: string;
  compact?: boolean;
}

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function EngagementBar({ slug, title, compact = false }: EngagementBarProps) {
  const { locale, t } = useLocale();
  const { isLiked, getLikeCount, toggleLike, likeError, isBookmarked, toggleBookmark } = useEngagement();

  const liked = isLiked(slug);
  const likeCount = getLikeCount(slug);
  const bookmarked = isBookmarked(slug);

  const [shareOpen, setShareOpen] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [copiedMd, setCopiedMd] = useState(false);
  const [likePulse, setLikePulse] = useState(false);

  const shareContainerRef = useRef<HTMLDivElement>(null);
  const copiedTimerRef = useRef<number | null>(null);
  const mdTimerRef = useRef<number | null>(null);
  const pulseTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copiedTimerRef.current !== null) window.clearTimeout(copiedTimerRef.current);
      if (mdTimerRef.current !== null) window.clearTimeout(mdTimerRef.current);
      if (pulseTimerRef.current !== null) window.clearTimeout(pulseTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!shareOpen) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (shareContainerRef.current && !shareContainerRef.current.contains(event.target as Node)) {
        setShareOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setShareOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [shareOpen]);

  const getShareUrl = () => {
    if (typeof window === 'undefined') return '';
    return window.location.href;
  };

  const handleToggleLike = () => {
    const willLike = !liked;
    toggleLike(slug);
    if (willLike) {
      setLikePulse(false);
      window.requestAnimationFrame(() => {
        setLikePulse(true);
        if (pulseTimerRef.current !== null) window.clearTimeout(pulseTimerRef.current);
        pulseTimerRef.current = window.setTimeout(() => setLikePulse(false), 380);
      });
    }
  };

  const handleCopyUrl = async () => {
    const ok = await copyText(getShareUrl());
    if (ok) {
      setCopiedUrl(true);
      if (copiedTimerRef.current !== null) window.clearTimeout(copiedTimerRef.current);
      copiedTimerRef.current = window.setTimeout(() => setCopiedUrl(false), 2000);
    }
  };

  const handleCopyMarkdown = async () => {
    const md = `[${title}](${getShareUrl()})`;
    const ok = await copyText(md);
    if (ok) {
      setCopiedMd(true);
      if (mdTimerRef.current !== null) window.clearTimeout(mdTimerRef.current);
      mdTimerRef.current = window.setTimeout(() => setCopiedMd(false), 2000);
    }
  };

  const handleNativeShare = async () => {
    if (typeof navigator === 'undefined' || !navigator.share) return;
    try {
      await navigator.share({
        title,
        url: getShareUrl(),
      });
      setShareOpen(false);
    } catch {
      // User cancelled share dialog
    }
  };

  const canNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';
  const encodedUrl = encodeURIComponent(getShareUrl());
  const encodedTitle = encodeURIComponent(title);

  return (
    <div className={`engagement-bar ${compact ? 'is-compact' : ''}`}>
      <button
        type="button"
        className={`engagement-btn like-btn ${liked ? 'is-active' : ''} ${likePulse ? 'is-pulsing' : ''}`}
        onClick={handleToggleLike}
        aria-pressed={liked}
        aria-label={
          liked
            ? locale === 'vi'
              ? 'Bỏ thích bài viết'
              : 'Remove like'
            : locale === 'vi'
              ? 'Thích bài viết'
              : 'Like this essay'
        }
        title={
          liked
            ? locale === 'vi'
              ? 'Bỏ thích'
              : 'Unlike'
            : locale === 'vi'
              ? 'Thích bài viết'
              : 'Like article'
        }
      >
        <Heart
          size={compact ? 15 : 16}
          strokeWidth={1.85}
          fill={liked ? 'currentColor' : 'none'}
        />
        <span className="engagement-count">{likeCount}</span>
        {!compact && (
          <span className="engagement-label">
            {liked
              ? locale === 'vi'
                ? 'Đã thích'
                : 'Liked'
              : locale === 'vi'
                ? 'Thích'
                : 'Like'}
          </span>
        )}
      </button>

      <button
        type="button"
        className={`engagement-btn bookmark-btn ${bookmarked ? 'is-active' : ''}`}
        onClick={() => toggleBookmark(slug)}
        aria-pressed={bookmarked}
        aria-label={
          bookmarked
            ? locale === 'vi'
              ? 'Xóa khỏi mục đã lưu'
              : 'Remove bookmark'
            : locale === 'vi'
              ? 'Lưu bài viết'
              : 'Bookmark essay'
        }
      >
        <Bookmark
          size={compact ? 15 : 16}
          strokeWidth={1.85}
          fill={bookmarked ? 'currentColor' : 'none'}
        />
        {!compact && (
          <span className="engagement-label">
            {bookmarked
              ? locale === 'vi'
                ? 'Đã lưu'
                : 'Saved'
              : locale === 'vi'
                ? 'Lưu lại'
                : 'Save'}
          </span>
        )}
      </button>

      <div className="share-popover-wrap" ref={shareContainerRef}>
        <button
          type="button"
          className={`engagement-btn share-btn ${shareOpen ? 'is-active' : ''}`}
          onClick={() => setShareOpen((prev) => !prev)}
          aria-expanded={shareOpen}
          aria-haspopup="menu"
          aria-label={locale === 'vi' ? 'Chia sẻ bài viết' : 'Share essay'}
        >
          <Share2 size={compact ? 15 : 16} strokeWidth={1.85} />
          {!compact && (
            <span className="engagement-label">
              {locale === 'vi' ? 'Chia sẻ' : 'Share'}
            </span>
          )}
        </button>

        {shareOpen && (
          <div
            className={`popover share-popover ${compact ? 'is-rail' : ''}`}
            role="menu"
            aria-label={locale === 'vi' ? 'Tùy chọn chia sẻ' : 'Share options'}
          >
            <div className="popover-header">
              <span className="popover-title">
                {locale === 'vi' ? 'Chia sẻ bài viết' : 'Share this article'}
              </span>
            </div>

            <div className="share-menu-list">
              <button
                type="button"
                role="menuitem"
                className={`share-menu-item ${copiedUrl ? 'is-done' : ''}`}
                onClick={handleCopyUrl}
              >
                {copiedUrl ? <Check size={15} /> : <Link2 size={15} />}
                <span>
                  {copiedUrl
                    ? locale === 'vi'
                      ? 'Đã sao chép!'
                      : 'Copied!'
                    : locale === 'vi'
                      ? 'Sao chép liên kết'
                      : 'Copy URL'}
                </span>
              </button>

              <button
                type="button"
                role="menuitem"
                className={`share-menu-item ${copiedMd ? 'is-done' : ''}`}
                onClick={handleCopyMarkdown}
              >
                {copiedMd ? <Check size={15} /> : <Copy size={15} />}
                <span>
                  {copiedMd
                    ? locale === 'vi'
                      ? 'Đã sao chép Markdown!'
                      : 'Copied Markdown!'
                    : locale === 'vi'
                      ? 'Sao chép link Markdown'
                      : 'Copy Markdown link'}
                </span>
              </button>

              {canNativeShare && (
                <button
                  type="button"
                  role="menuitem"
                  className="share-menu-item"
                  onClick={handleNativeShare}
                >
                  <Share2 size={15} />
                  <span>{locale === 'vi' ? 'Chia sẻ qua thiết bị...' : 'Native share...'}</span>
                </button>
              )}

              <div className="share-menu-divider" />

              <a
                role="menuitem"
                className="share-menu-item"
                href={`https://twitter.com/intent/tweet?text=${encodedTitle}&url=${encodedUrl}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setShareOpen(false)}
              >
                <ExternalLink size={14} />
                <span>{locale === 'vi' ? 'Chia sẻ lên X' : 'Share to X'}</span>
              </a>

              <a
                role="menuitem"
                className="share-menu-item"
                href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setShareOpen(false)}
              >
                <ExternalLink size={14} />
                <span>LinkedIn</span>
              </a>

              <a
                role="menuitem"
                className="share-menu-item"
                href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setShareOpen(false)}
              >
                <ExternalLink size={14} />
                <span>Facebook</span>
              </a>
            </div>
          </div>
        )}
      </div>
      {likeError && (
        <span className="engagement-error" role="status" aria-live="polite">
          {t.article.likeSyncError}
        </span>
      )}
    </div>
  );
}
