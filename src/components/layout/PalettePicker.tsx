import { useEffect, useRef, useState } from 'react';
import { Check, Palette } from 'lucide-react';
import { PALETTES } from '../../theme/palettes';
import { useTheme } from '../../theme/ThemeContext';
import { useLocale } from '../../i18n/LocaleContext';
import type { PaletteId } from '../../types/article';

export function PalettePicker() {
  const { palette, setPalette, theme } = useTheme();
  const { locale, t } = useLocale();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const activePalette = PALETTES.find((p) => p.id === palette) ?? PALETTES[0];
  const activeIndex = Math.max(
    0,
    PALETTES.findIndex((p) => p.id === palette),
  );

  useEffect(() => {
    if (!open) return;

    const rafId = window.requestAnimationFrame(() => {
      optionRefs.current[activeIndex]?.focus();
    });

    const handlePointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      window.cancelAnimationFrame(rafId);
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, activeIndex]);

  const handleSelect = (id: PaletteId) => {
    setPalette(id);
    setOpen(false);
    triggerRef.current?.focus();
  };

  const handleListKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const currentIdx = optionRefs.current.findIndex((el) => el === document.activeElement);
    const total = PALETTES.length;
    if (total === 0) return;

    let nextIdx = -1;
    if (event.key === 'ArrowDown') {
      nextIdx = currentIdx < 0 ? 0 : (currentIdx + 1) % total;
    } else if (event.key === 'ArrowUp') {
      nextIdx = currentIdx <= 0 ? total - 1 : currentIdx - 1;
    } else if (event.key === 'Home') {
      nextIdx = 0;
    } else if (event.key === 'End') {
      nextIdx = total - 1;
    }

    if (nextIdx >= 0) {
      event.preventDefault();
      optionRefs.current[nextIdx]?.focus();
    }
  };

  const handleBlur = (event: React.FocusEvent<HTMLDivElement>) => {
    if (!open) return;
    const nextTarget = event.relatedTarget as Node | null;
    if (nextTarget && containerRef.current && !containerRef.current.contains(nextTarget)) {
      setOpen(false);
    }
  };

  const activeName = locale === 'vi' ? activePalette.name.vi : activePalette.name.en;

  return (
    <div className="palette-picker" ref={containerRef} onBlur={handleBlur}>
      <button
        ref={triggerRef}
        type="button"
        className="icon-btn palette-trigger"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={t.nav.choosePalette}
        title={`${t.nav.palette}: ${activeName}`}
      >
        <span
          className="palette-trigger-dot"
          style={{ backgroundColor: activePalette.swatches[theme][1] }}
          aria-hidden="true"
        />
        <Palette size={16} strokeWidth={1.75} className="palette-trigger-icon" aria-hidden="true" />
      </button>

      {open && (
        <div className="popover palette-popover">
          <div className="popover-header">
            <span id="palette-menu-title" className="popover-title">
              {t.nav.palette}
            </span>
            <span className="popover-subtitle">
              {theme === 'dark' ? t.nav.darkMode : t.nav.lightMode}
            </span>
          </div>

          <div
            className="palette-list"
            role="menu"
            aria-labelledby="palette-menu-title"
            onKeyDown={handleListKeyDown}
          >
            {PALETTES.map((item, idx) => {
              const isActive = item.id === palette;
              const currentSwatches = item.swatches[theme];

              return (
                <button
                  key={item.id}
                  ref={(el) => {
                    optionRefs.current[idx] = el;
                  }}
                  type="button"
                  role="menuitemradio"
                  aria-checked={isActive}
                  tabIndex={isActive ? 0 : -1}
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
                  </div>

                  <div className="palette-meta">
                    <span className="palette-name">
                      {locale === 'vi' ? item.name.vi : item.name.en}
                    </span>
                    <span className="palette-desc">
                      {item.description[theme][locale]}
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
