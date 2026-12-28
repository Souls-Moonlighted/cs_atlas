import { useEffect, useRef, useState } from 'react';
import { Check, Palette } from 'lucide-react';
import { PALETTES } from '../../theme/palettes';
import { useTheme } from '../../theme/ThemeContext';
import { useLocale } from '../../i18n/LocaleContext';
import type { PaletteId } from '../../types/article';

export function PalettePicker() {
  const { palette, setPalette, theme } = useTheme();
  const { locale } = useLocale();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const activePalette = PALETTES.find((p) => p.id === palette) ?? PALETTES[0];

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const handleSelect = (id: PaletteId) => {
    setPalette(id);
    setOpen(false);
  };

  return (
    <div className="palette-picker" ref={containerRef}>
      <button
        type="button"
        className="icon-btn palette-trigger"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={locale === 'vi' ? 'Chọn Color Palette' : 'Choose color palette'}
        title={`Color Palette: ${activePalette.name.en}`}
      >
        <span
          className="palette-trigger-dot"
          style={{ backgroundColor: activePalette.swatches[theme][1] }}
          aria-hidden="true"
        />
        <Palette size={16} strokeWidth={1.75} className="palette-trigger-icon" />
      </button>

      {open && (
        <div
          className="popover palette-popover"
          role="listbox"
          aria-label={locale === 'vi' ? 'Color Palettes' : 'Color palettes'}
        >
          <div className="popover-header">
            <span className="popover-title">Color Palette</span>
            <span className="popover-subtitle">
              {theme === 'dark'
                ? locale === 'vi'
                  ? 'Nền tối'
                  : 'Dark mode'
                : locale === 'vi'
                  ? 'Nền sáng'
                  : 'Light mode'}
            </span>
          </div>

          <div className="palette-list">
            {PALETTES.map((item) => {
              const isActive = item.id === palette;
              const currentSwatches = item.swatches[theme];
              const altSwatches = item.swatches[theme === 'dark' ? 'light' : 'dark'];

              return (
                <button
                  key={item.id}
                  type="button"
                  role="option"
                  aria-selected={isActive}
                  className={`palette-option ${isActive ? 'is-active' : ''}`}
                  onClick={() => handleSelect(item.id)}
                >
                  <div className="palette-swatches" aria-hidden="true">
                    <span
                      className="swatch-primary"
                      style={{ backgroundColor: currentSwatches[0] }}
                    />
                    <span
                      className="swatch-accent"
                      style={{ backgroundColor: currentSwatches[1] }}
                    />
                    <span
                      className="swatch-secondary"
                      style={{ backgroundColor: currentSwatches[2] }}
                    />
                    <span
                      className="swatch-alt-divider"
                      title={theme === 'dark' ? 'Light preview' : 'Dark preview'}
                    />
                    <span
                      className="swatch-alt"
                      style={{ backgroundColor: altSwatches[1] }}
                    />
                  </div>

                  <div className="palette-meta">
                    <span className="palette-name">
                      {locale === 'vi' ? item.name.vi : item.name.en}
                    </span>
                    <span className="palette-desc">
                      {locale === 'vi' ? item.description.vi : item.description.en}
                    </span>
                  </div>

                  <span className="palette-check" aria-hidden="true">
                    {isActive && <Check size={14} strokeWidth={2.4} />}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
