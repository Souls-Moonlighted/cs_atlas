import {
  Children,
  isValidElement,
  useCallback,
  useEffect,
  useRef,
  useState,
  type AnchorHTMLAttributes,
  type HTMLAttributes,
  type ReactNode,
  type TableHTMLAttributes,
} from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Info,
  Lightbulb,
  Sparkles,
} from 'lucide-react';
import { useLocale } from '../../i18n/LocaleContext';
import {
  CacheLocalityVisualizer,
  ConsistentHashRing,
  FloatFormatsComparator,
  PathfindingAtlas,
  StructLayoutLab,
  TwosComplementLab,
} from '../visualizations';

export type CalloutType = 'note' | 'tip' | 'insight' | 'warning';

export interface CalloutProps {
  type?: CalloutType;
  title?: string;
  children: ReactNode;
}

const CALLOUT_META: Record<
  CalloutType,
  {
    icon: typeof Info;
    label: { en: string; vi: string };
  }
> = {
  note: { icon: Info, label: { en: 'Note', vi: 'Ghi chú' } },
  tip: { icon: Lightbulb, label: { en: 'Tip', vi: 'Mẹo nhỏ' } },
  insight: { icon: Sparkles, label: { en: 'Key Insight', vi: 'Điểm then chốt' } },
  warning: { icon: AlertTriangle, label: { en: 'Warning', vi: 'Lưu ý' } },
};

export function Callout({ type = 'note', title, children }: CalloutProps) {
  const { locale } = useLocale();
  const safeType: CalloutType = type in CALLOUT_META ? type : 'note';
  const meta = CALLOUT_META[safeType];
  const Icon = meta.icon;
  const heading = title ?? (locale === 'vi' ? meta.label.vi : meta.label.en);

  return (
    <aside className={`callout callout-${safeType}`} role="note">
      <div className="callout-title">
        <Icon size={15} strokeWidth={2} aria-hidden="true" />
        <span>{heading}</span>
      </div>
      <div className="callout-body">{children}</div>
    </aside>
  );
}

function extractText(node: ReactNode): string {
  if (node == null || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(extractText).join('');
  if (isValidElement<{ children?: ReactNode }>(node)) {
    return extractText(node.props.children);
  }
  return '';
}

function extractLanguage(className?: string): string {
  if (!className) return 'text';
  const match = className.match(/(?:^|\s)language-([a-zA-Z0-9_+-]+)/);
  if (match && match[1]) return match[1].toLowerCase();
  return 'text';
}

const LANGUAGE_LABELS: Record<string, string> = {
  ts: 'TypeScript',
  tsx: 'TSX',
  typescript: 'TypeScript',
  js: 'JavaScript',
  jsx: 'JSX',
  javascript: 'JavaScript',
  py: 'Python',
  python: 'Python',
  c: 'C',
  cpp: 'C++',
  rust: 'Rust',
  rs: 'Rust',
  go: 'Go',
  asm: 'Assembly',
  x86asm: 'Assembly',
  assembly: 'Assembly',
  llvm: 'LLVM IR',
  fortran: 'Fortran',
  sql: 'SQL',
  bash: 'Bash',
  sh: 'Shell',
  json: 'JSON',
  yaml: 'YAML',
  yml: 'YAML',
  html: 'HTML',
  css: 'CSS',
  text: 'Text',
  plaintext: 'Text',
};

export interface CodeBlockProps extends HTMLAttributes<HTMLPreElement> {
  children?: ReactNode;
}

export function CodeBlock({ children, className, ...props }: CodeBlockProps) {
  const { locale } = useLocale();
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const childArray = Children.toArray(children);
  const firstChild = childArray[0];
  const codeClassName = isValidElement<{ className?: string }>(firstChild)
    ? firstChild.props.className
    : undefined;
  const rawLang = extractLanguage(codeClassName);
  const langLabel = LANGUAGE_LABELS[rawLang] ?? rawLang.toUpperCase();

  const handleCopy = useCallback(async () => {
    const text = extractText(children).replace(/\n$/, '');
    let ok = false;

    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(text);
        ok = true;
      } catch {
        ok = false;
      }
    }

    if (!ok) {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        ta.style.pointerEvents = 'none';
        document.body.appendChild(ta);
        ta.select();
        ok = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        ok = false;
      }
    }

    if (ok) {
      setCopied(true);
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      timerRef.current = window.setTimeout(() => {
        setCopied(false);
        timerRef.current = null;
      }, 1800);
    }
  }, [children]);

  const copyLabel = copied
    ? locale === 'vi'
      ? 'Đã sao chép!'
      : 'Copied!'
    : locale === 'vi'
      ? 'Sao chép'
      : 'Copy';

  return (
    <div className="code-block">
      <div className="code-block-header">
        <span className="code-block-lang">{langLabel}</span>
        <button
          type="button"
          className={`copy-btn${copied ? ' is-copied' : ''}`}
          onClick={handleCopy}
          aria-label={copyLabel}
        >
          {copied ? (
            <Check size={13} strokeWidth={2.2} aria-hidden="true" />
          ) : (
            <Copy size={13} strokeWidth={2} aria-hidden="true" />
          )}
          <span>{copyLabel}</span>
        </button>
      </div>
      <pre className={className} {...props}>
        {children}
      </pre>
    </div>
  );
}

function classifyHref(
  rawHref?: string
): { kind: 'external' | 'safe' | 'blocked'; href?: string } {
  if (typeof rawHref !== 'string') return { kind: 'safe', href: undefined };
  const trimmed = rawHref.trim();
  if (!trimmed) return { kind: 'safe', href: undefined };

  // Strip ASCII control characters and whitespace when checking scheme to prevent obfuscation
  const compact = trimmed.replace(/[\u0000-\u0020\u007f]+/g, '').toLowerCase();

  if (compact.startsWith('#') || compact.startsWith('?')) {
    return { kind: 'safe', href: trimmed };
  }
  if (compact.startsWith('/')) {
    // Disallow protocol-relative URLs (e.g. //example.com)
    if (compact.startsWith('//')) {
      return { kind: 'blocked' };
    }
    return { kind: 'safe', href: trimmed };
  }
  if (compact.startsWith('./') || compact.startsWith('../')) {
    return { kind: 'safe', href: trimmed };
  }

  const schemeMatch = compact.match(/^([a-z][a-z0-9+.-]*):/);
  if (schemeMatch) {
    const scheme = schemeMatch[1];
    if (scheme === 'http' || scheme === 'https') {
      return { kind: 'external', href: trimmed };
    }
    if (scheme === 'mailto') {
      return { kind: 'safe', href: trimmed };
    }
    // Block javascript:, data:, vbscript:, file:, blob:, etc.
    return { kind: 'blocked' };
  }

  return { kind: 'safe', href: trimmed };
}

function MdxAnchor({ href, children, target, rel, ...props }: AnchorHTMLAttributes<HTMLAnchorElement>) {
  const result = classifyHref(href);

  if (result.kind === 'blocked') {
    return <span>{children}</span>;
  }

  if (result.kind === 'external') {
    return (
      <a {...props} href={result.href} target="_blank" rel="noopener noreferrer">
        {children}
      </a>
    );
  }

  return (
    <a
      {...props}
      href={result.href}
      target={target}
      rel={target === '_blank' ? 'noopener noreferrer' : rel}
    >
      {children}
    </a>
  );
}

function MdxTable({ children, ...props }: TableHTMLAttributes<HTMLTableElement>) {
  return (
    <div className="viz-table-scroll">
      <table {...props}>{children}</table>
    </div>
  );
}

export const mdxComponents = {
  pre: CodeBlock,
  a: MdxAnchor,
  table: MdxTable,
  Callout,
  PathfindingAtlas,
  CacheLocalityVisualizer,
  ConsistentHashRing,
  TwosComplementLab,
  FloatFormatsComparator,
  StructLayoutLab,
};
