import type { ReactNode } from 'react';
import { useLocale } from '../../i18n/LocaleContext';

export interface VizFrameProps {
  figNumber: string;
  title: string;
  subtitle?: string;
  caption?: string;
  badge?: string;
  legend?: ReactNode;
  children: ReactNode;
  className?: string;
}

export function VizFrame({
  figNumber,
  title,
  subtitle,
  caption,
  badge,
  legend,
  children,
  className,
}: VizFrameProps) {
  const { locale } = useLocale();
  const isVi = locale === 'vi';
  const badgeText = badge ?? (isVi ? 'Tương tác' : 'Interactive');

  return (
    <figure className={`viz-frame${className ? ` ${className}` : ''}`}>
      <div className="viz-header">
        <div className="viz-header-main">
          <div className="viz-eyebrow">
            <span className="viz-fig-badge">FIG {figNumber}</span>
            <span className="viz-interactive-badge">
              <span className="viz-interactive-dot" aria-hidden="true" />
              {badgeText}
            </span>
          </div>
          <div className="viz-title">{title}</div>
          {subtitle ? <p className="viz-subtitle">{subtitle}</p> : null}
        </div>
      </div>

      <div className="viz-stage">{children}</div>

      {legend || caption ? (
        <figcaption className="viz-footer">
          {legend ? <div className="viz-legend">{legend}</div> : null}
          {caption ? <p className="viz-caption">{caption}</p> : null}
        </figcaption>
      ) : null}
    </figure>
  );
}
