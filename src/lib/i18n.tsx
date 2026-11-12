import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { Locale } from "./types";
import { isRtl } from "./dates";
import en, { type Dict } from "./locales/en";
import fa from "./locales/fa";
import ar from "./locales/ar";
import { de, fr, id, nl } from "./locales/others";
import { nlExtra } from "./locales/extra-nl";
import { deExtra } from "./locales/extra-de";
import { frExtra } from "./locales/extra-fr";
import { idExtra } from "./locales/extra-id";

export type TKey = keyof Dict;

export const LOCALE_META: Record<Locale, { native: string; english: string }> = {
  en: { native: "English", english: "English" },
  nl: { native: "Nederlands", english: "Dutch" },
  de: { native: "Deutsch", english: "German" },
  id: { native: "Bahasa Indonesia", english: "Indonesian" },
  fr: { native: "Français", english: "French" },
  fa: { native: "فارسی", english: "Persian" },
  ar: { native: "العربية", english: "Arabic" },
};

const DICTS: Record<Locale, Dict> = {
  en,
  fa: fa as Dict,
  ar: ar as Dict,
  nl: { ...en, ...nl, ...nlExtra } as Dict,
  de: { ...en, ...de, ...deExtra } as Dict,
  id: { ...en, ...id, ...idExtra } as Dict,
  fr: { ...en, ...fr, ...frExtra } as Dict,
};

const FALLBACK: Dict = en;
const STORAGE_KEY = "northwind.locale.v1";

type Ctx = {
  locale: Locale;
  dir: "ltr" | "rtl";
  setLocale: (l: Locale) => void;
  t: (key: TKey, vars?: Record<string, string | number>) => string;
};

const I18nContext = createContext<Ctx | null>(null);

function readInitial(): Locale {
  try {
    const saved = localStorage.getItem(STORAGE_KEY) as Locale | null;
    if (saved && saved in DICTS) return saved;
  } catch {
    /* ignore */
  }
  return "en";
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(readInitial);

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = isRtl(locale) ? "rtl" : "ltr";
    try {
      localStorage.setItem(STORAGE_KEY, locale);
    } catch {
      /* ignore */
    }
  }, [locale]);

  const setLocale = useCallback((l: Locale) => setLocaleState(l), []);

  const t = useCallback(
    (key: TKey, vars?: Record<string, string | number>) => {
      const raw = DICTS[locale]?.[key] ?? FALLBACK[key] ?? key;
      if (!vars) return raw;
      return raw.replace(/\{(\w+)\}/g, (_, name: string) =>
        vars[name] !== undefined ? String(vars[name]) : `{${name}}`
      );
    },
    [locale]
  );

  const value = useMemo<Ctx>(
    () => ({ locale, dir: isRtl(locale) ? "rtl" : "ltr", setLocale, t }),
    [locale, setLocale, t]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used inside I18nProvider");
  return ctx;
}

export { DICTS };
