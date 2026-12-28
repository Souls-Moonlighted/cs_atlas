import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { Locale } from '../types/article';
import {
  formatDateForLocale,
  getTagLabelForLocale,
  translations,
  type Translations,
} from './translations';

const LOCALE_STORAGE_KEY = 'cs-atlas:locale';

export interface LocaleContextValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  toggleLocale: () => void;
  t: Translations;
  formatDate: (isoDate: string, targetLocale?: Locale) => string;
  getTagLabel: (tag: string) => string;
}

const LocaleContext = createContext<LocaleContextValue | null>(null);

function getInitialLocale(): Locale {
  if (typeof window === 'undefined') return 'en';
  try {
    const stored = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    if (stored === 'en' || stored === 'vi') return stored;
    if (window.navigator?.language?.toLowerCase().startsWith('vi')) return 'vi';
  } catch {
    // Ignore storage access errors
  }
  return 'en';
}

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(getInitialLocale);

  useEffect(() => {
    document.documentElement.lang = locale;
    try {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
    } catch {
      // Ignore storage write errors
    }
  }, [locale]);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
  }, []);

  const toggleLocale = useCallback(() => {
    setLocaleState((prev) => (prev === 'en' ? 'vi' : 'en'));
  }, []);

  const formatDate = useCallback(
    (isoDate: string, targetLocale?: Locale) =>
      formatDateForLocale(isoDate, targetLocale ?? locale),
    [locale],
  );

  const getTagLabel = useCallback(
    (tag: string) => getTagLabelForLocale(tag, locale),
    [locale],
  );

  const value = useMemo<LocaleContextValue>(
    () => ({
      locale,
      setLocale,
      toggleLocale,
      t: translations[locale],
      formatDate,
      getTagLabel,
    }),
    [locale, setLocale, toggleLocale, formatDate, getTagLabel],
  );

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale(): LocaleContextValue {
  const ctx = useContext(LocaleContext);
  if (!ctx) {
    throw new Error('useLocale must be used within a LocaleProvider');
  }
  return ctx;
}
