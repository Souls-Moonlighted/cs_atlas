import { RotateCcw, Search, SlidersHorizontal, Sparkles, X } from 'lucide-react';
import { useLocale } from '../../i18n/LocaleContext';

export type SortOption = 'newest' | 'updated' | 'liked';

interface SearchAndFilterBarProps {
  query: string;
  onQueryChange: (value: string) => void;
  tagsWithCounts: Array<{ tag: string; count: number }>;
  selectedTags: string[];
  onToggleTag: (tag: string) => void;
  interactiveOnly: boolean;
  onToggleInteractive: () => void;
  sortBy: SortOption;
  onSortChange: (value: SortOption) => void;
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
  onToggleTag,
  interactiveOnly,
  onToggleInteractive,
  sortBy,
  onSortChange,
  resultCount,
  totalCount,
  hasActiveFilters,
  onReset,
}: SearchAndFilterBarProps) {
  const { locale, getTagLabel } = useLocale();

  return (
    <section
      className="filter-panel"
      aria-label={locale === 'vi' ? 'Tìm kiếm và lọc bài viết' : 'Search and filter essays'}
    >
      <div className="filter-top-row">
        <div className="filter-search-wrap">
          <Search size={16} strokeWidth={1.85} className="filter-search-icon" aria-hidden="true" />
          <input
            type="search"
            className="filter-search-input"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder={
              locale === 'vi'
                ? 'Tìm theo tiêu đề, từ khóa hoặc chủ đề (vd: do thi, cache)...'
                : 'Filter by title, keyword, or topic (e.g. graph, cache)...'
            }
            aria-label={locale === 'vi' ? 'Tìm bài viết' : 'Search essays'}
          />
          {query && (
            <button
              type="button"
              className="filter-clear-btn"
              onClick={() => onQueryChange('')}
              aria-label={locale === 'vi' ? 'Xóa tìm kiếm' : 'Clear search'}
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
            <Sparkles size={14} strokeWidth={1.9} />
            <span>{locale === 'vi' ? 'Chỉ bài có mô phỏng' : 'Interactive only'}</span>
          </button>

          <label className="filter-sort-wrap">
            <SlidersHorizontal size={14} strokeWidth={1.8} aria-hidden="true" />
            <span className="sr-only">{locale === 'vi' ? 'Sắp xếp' : 'Sort by'}</span>
            <select
              className="filter-sort-select"
              value={sortBy}
              onChange={(e) => onSortChange(e.target.value as SortOption)}
              aria-label={locale === 'vi' ? 'Sắp xếp theo' : 'Sort essays by'}
            >
              <option value="newest">
                {locale === 'vi' ? 'Mới nhất' : 'Newest published'}
              </option>
              <option value="updated">
                {locale === 'vi' ? 'Mới cập nhật' : 'Recently updated'}
              </option>
              <option value="liked">
                {locale === 'vi' ? 'Đã thích' : 'Most liked'}
              </option>
            </select>
          </label>
        </div>
      </div>

      <div className="filter-tags-row">
        <div className="filter-tags-list" role="group" aria-label={locale === 'vi' ? 'Lọc theo chủ đề' : 'Filter by tags'}>
          {tagsWithCounts.map(({ tag, count }) => {
            const isSelected = selectedTags.includes(tag);
            return (
              <button
                key={tag}
                type="button"
                className={`tag-pill filter-tag-pill ${isSelected ? 'is-active' : ''}`}
                onClick={() => onToggleTag(tag)}
                aria-pressed={isSelected}
              >
                <span>{getTagLabel(tag)}</span>
                <span className="tag-pill-count">{count}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="filter-status-row">
        <span className="filter-result-summary">
          {locale === 'vi' ? (
            <>
              Hiển thị <strong>{resultCount}</strong> / {totalCount} chuyên khảo
              {selectedTags.length > 1 && ' (khớp tất cả chủ đề đã chọn)'}
            </>
          ) : (
            <>
              Showing <strong>{resultCount}</strong> of {totalCount} essays
              {selectedTags.length > 1 && ' (matching all selected tags)'}
            </>
          )}
        </span>

        {hasActiveFilters && (
          <button type="button" className="filter-reset-btn" onClick={onReset}>
            <RotateCcw size={13} strokeWidth={2} />
            <span>{locale === 'vi' ? 'Đặt lại bộ lọc' : 'Reset filters'}</span>
          </button>
        )}
      </div>
    </section>
  );
}
