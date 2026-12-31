import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Cpu, RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react';
import { useLocale } from '../../i18n/LocaleContext';

export type SortOption = 'newest' | 'updated' | 'liked';

interface SearchAndFilterBarProps {
  query: string;
  onQueryChange: (value: string) => void;
  tagsWithCounts: Array<{ tag: string; count: number; totalCount: number }>;
  selectedTags: string[];
  unknownSelectedTags?: string[];
  onToggleTag: (tag: string) => void;
  interactiveOnly: boolean;
  onToggleInteractive: () => void;
  sortBy: SortOption;
  onSortChange: (value: SortOption) => void;
  remoteAvailable: boolean;
  resultCount: number;
  totalCount: number;
  hasActiveFilters: boolean;
  onReset: () => void;
}

export function SearchAndFilterBar({
  query,
  onQueryChange,
  tagsWithCounts,
  selectedTags,
  unknownSelectedTags = [],
  onToggleTag,
  interactiveOnly,
  onToggleInteractive,
  sortBy,
  onSortChange,
  remoteAvailable,
  resultCount,
  totalCount,
  hasActiveFilters,
  onReset,
}: SearchAndFilterBarProps) {
  const { locale, t, getTagLabel } = useLocale();
  const searchInputRef = useRef<HTMLInputElement>(null);
  const hasMountedRef = useRef(false);
  const [announcedSummary, setAnnouncedSummary] = useState('');

  const totalUnit =
    locale === 'en' ? (totalCount === 1 ? 'essay' : 'essays') : t.filters.showingUnit;
  const summaryText = `${t.filters.showingPrefix} ${resultCount} ${t.filters.showingOf} ${totalCount} ${totalUnit}${selectedTags.length > 1 ? t.filters.andActiveNote : ''}`;

  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return;
    }
    const timer = window.setTimeout(() => {
      setAnnouncedSummary(summaryText);
    }, 300);
    return () => {
      window.clearTimeout(timer);
    };
  }, [summaryText]);

  const handleClearQuery = () => {
    onQueryChange('');
    searchInputRef.current?.focus();
  };

  return (
    <section className="filter-panel" aria-label={t.filters.sectionLabel}>
      <div className="filter-top-row">
        <div className="filter-search-wrap">
          <Search size={16} strokeWidth={1.85} className="filter-search-icon" aria-hidden="true" />
          <input
            ref={searchInputRef}
            type="search"
            className="filter-search-input"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder={t.filters.searchPlaceholder}
            aria-label={t.filters.searchAriaLabel}
          />
          {query && (
            <button
              type="button"
              className="filter-clear-btn"
              onClick={handleClearQuery}
              aria-label={t.filters.clearSearch}
            >
              <X size={14} />
            </button>
          )}
        </div>

        <div className="filter-controls-row">
          <button
            type="button"
            className={`filter-toggle-btn ${interactiveOnly ? 'is-active' : ''}`}
            onClick={onToggleInteractive}
            aria-pressed={interactiveOnly}
          >
            <Cpu size={14} strokeWidth={1.9} aria-hidden="true" />
            <span>{t.filters.interactiveOnly}</span>
          </button>

          <label className="filter-sort-wrap">
            <SlidersHorizontal size={14} strokeWidth={1.8} aria-hidden="true" />
            <span className="sr-only">{t.filters.sortLabel}</span>
            <span className="filter-sort-display" aria-hidden="true">
              {sortBy === 'updated'
                ? t.filters.sortUpdated
                : sortBy === 'liked' && remoteAvailable
                  ? t.filters.sortLiked
                  : t.filters.sortNewest}
            </span>
            <ChevronDown size={14} strokeWidth={1.9} className="filter-sort-chevron" aria-hidden="true" />
            <select
              className="filter-sort-select"
              value={sortBy}
              onChange={(e) => onSortChange(e.target.value as SortOption)}
              aria-label={t.filters.sortAriaLabel}
            >
              <option value="newest">{t.filters.sortNewest}</option>
              <option value="updated">{t.filters.sortUpdated}</option>
              {remoteAvailable && (
                <option value="liked">{t.filters.sortLiked}</option>
              )}
            </select>
          </label>
        </div>
      </div>

      <div className="filter-tags-row">
        <div className="filter-tags-list" role="group" aria-label={t.filters.tagsGroupLabel}>
          {unknownSelectedTags.map((tag) => (
            <button
              key={`unknown-${tag}`}
              type="button"
              className="tag-pill filter-tag-pill is-active is-unknown"
              onClick={() => onToggleTag(tag)}
              aria-pressed={true}
              aria-label={`${t.filters.removeUnknownTag}: ${tag}`}
            >
              <span>{t.filters.unknownTagPrefix} {tag}</span>
              <X size={12} strokeWidth={2.2} aria-hidden="true" />
            </button>
          ))}
          {tagsWithCounts.map(({ tag, count }) => {
            const isSelected = selectedTags.includes(tag);
            const isPivot = !isSelected && count === 0;
            const tagLabel = getTagLabel(tag);
            return (
              <button
                key={tag}
                type="button"
                className={`tag-pill filter-tag-pill ${isSelected ? 'is-active' : ''} ${isPivot ? 'is-pivot' : ''}`}
                onClick={() => onToggleTag(tag)}
                aria-pressed={isSelected}
                title={
                  isPivot
                    ? locale === 'vi'
                      ? `Chuyển sang chủ đề ${tagLabel}`
                      : `Switch to ${tagLabel}`
                    : undefined
                }
              >
                <span>{tagLabel}</span>
                <span className="tag-pill-count">{count}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="filter-status-row">
        <div className="filter-status-copy">
          <span className="filter-result-summary">
            {t.filters.showingPrefix} <strong>{resultCount}</strong> {t.filters.showingOf}{' '}
            {totalCount} {totalUnit}
            {selectedTags.length > 1 ? t.filters.andActiveNote : ''}
          </span>
          <span className="sr-only" role="status" aria-live="polite" aria-atomic="true">
            {announcedSummary}
          </span>
          {selectedTags.length >= 1 && (
            <span className="filter-hint">{t.filters.filterHint}</span>
          )}
        </div>

        {hasActiveFilters && (
          <button type="button" className="filter-reset-btn" onClick={onReset}>
            <RotateCcw size={13} strokeWidth={2} aria-hidden="true" />
            <span>{t.filters.reset}</span>
          </button>
        )}
      </div>
    </section>
  );
}
