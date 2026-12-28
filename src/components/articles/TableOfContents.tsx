import { useEffect, useState } from 'react';
import { List } from 'lucide-react';
import { useLocale } from '../../i18n/LocaleContext';

interface TocHeading {
  id: string;
  text: string;
  level: 2 | 3;
}

interface TableOfContentsProps {
  contentSelector: string;
  refreshKey: string;
}

export function TableOfContents({ contentSelector, refreshKey }: TableOfContentsProps) {
  const { locale } = useLocale();
  const [headings, setHeadings] = useState<TocHeading[]>([]);
  const [activeId, setActiveId] = useState<string>('');

  useEffect(() => {
    let observer: IntersectionObserver | null = null;
    let rafId: number | null = null;
    let mutationObserver: MutationObserver | null = null;

    const collectHeadings = () => {
      const container = document.querySelector(contentSelector);
      if (!container) {
        setHeadings([]);
        return;
      }

      const nodes = Array.from(container.querySelectorAll('h2[id], h3[id]'));
      const nextHeadings: TocHeading[] = nodes
        .map((node) => {
          const text = node.textContent?.trim() ?? '';
          const level: 2 | 3 = node.tagName.toLowerCase() === 'h3' ? 3 : 2;
          return { id: node.id, text, level };
        })
        .filter((h) => h.id && h.text);

      setHeadings(nextHeadings);
      if (nextHeadings.length > 0) {
        setActiveId((prev) =>
          nextHeadings.some((h) => h.id === prev) ? prev : nextHeadings[0].id
        );
      }

      if (observer) observer.disconnect();
      if (nodes.length === 0) return;

      const visibleMap = new Map<string, IntersectionObserverEntry>();

      observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            visibleMap.set(entry.target.id, entry);
          });

          const visible = nodes
            .map((node) => visibleMap.get(node.id))
            .filter((entry): entry is IntersectionObserverEntry => Boolean(entry && entry.isIntersecting));

          if (visible.length > 0) {
            setActiveId(visible[0].target.id);
          } else {
            const scrollY = window.scrollY + 140;
            let current = nodes[0].id;
            for (const node of nodes) {
              const top = node.getBoundingClientRect().top + window.scrollY;
              if (top <= scrollY) {
                current = node.id;
              } else {
                break;
              }
            }
            setActiveId(current);
          }
        },
        {
          rootMargin: '-88px 0px -65% 0px',
          threshold: [0, 1],
        }
      );

      nodes.forEach((node) => observer?.observe(node));
    };

    rafId = window.requestAnimationFrame(() => {
      collectHeadings();
      const container = document.querySelector(contentSelector);
      if (container) {
        mutationObserver = new MutationObserver(() => {
          collectHeadings();
        });
        mutationObserver.observe(container, { childList: true, subtree: true });
      }
    });

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      if (observer) observer.disconnect();
      if (mutationObserver) mutationObserver.disconnect();
    };
  }, [contentSelector, refreshKey]);

  if (headings.length === 0) {
    return null;
  }

  const handleClick = (event: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    event.preventDefault();
    const target = document.getElementById(id);
    if (!target) return;
    setActiveId(id);
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    window.history.replaceState(null, '', `#${id}`);
  };

  return (
    <nav className="toc-nav" aria-label={locale === 'vi' ? 'Mục lục' : 'Table of contents'}>
      <div className="toc-header">
        <List size={13} strokeWidth={2} aria-hidden="true" />
        <span>{locale === 'vi' ? 'Trên trang này' : 'On this page'}</span>
      </div>
      <ul className="toc-list">
        {headings.map((heading) => {
          const isActive = heading.id === activeId;
          return (
            <li
              key={heading.id}
              className={`toc-item toc-level-${heading.level} ${isActive ? 'is-active' : ''}`}
            >
              <a
                href={`#${heading.id}`}
                className="toc-link"
                onClick={(e) => handleClick(e, heading.id)}
                aria-current={isActive ? 'location' : undefined}
              >
                {heading.text}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
