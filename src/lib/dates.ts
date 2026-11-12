import type { Locale } from "./types";

const INTL: Record<Locale, string> = {
  en: "en-US",
  fa: "fa-IR-u-ca-gregory",
  ar: "ar-u-ca-gregory-nu-arab",
  nl: "nl-NL",
  de: "de-DE",
  id: "id-ID",
  fr: "fr-FR",
};

export const isRtl = (locale: Locale) => locale === "fa" || locale === "ar";

export const dayMs = 86_400_000;

export function addDays(days: number, base = new Date()): string {
  const d = new Date(base);
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + days);
  return d.toISOString();
}

export function startOfDay(iso: string | Date): Date {
  const d = new Date(iso);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function fmtDate(iso: string, locale: Locale, style: "short" | "long" | "month" = "short") {
  const intl = INTL[locale];
  const opts: Intl.DateTimeFormatOptions =
    style === "month"
      ? { month: "long", year: "numeric" }
      : style === "long"
        ? { day: "numeric", month: "long", year: "numeric" }
        : { month: "short", day: "numeric", year: "numeric" };
  try {
    return new Intl.DateTimeFormat(intl, opts).format(new Date(iso));
  } catch {
    return new Date(iso).toLocaleDateString();
  }
}

export function fmtDayNum(iso: string, locale: Locale) {
  try {
    return new Intl.DateTimeFormat(INTL[locale], { day: "numeric" }).format(new Date(iso));
  } catch {
    return String(new Date(iso).getDate());
  }
}

export function fmtNumber(n: number, locale: Locale) {
  try {
    return new Intl.NumberFormat(INTL[locale]).format(n);
  } catch {
    return String(n);
  }
}

export function percentSign(locale: Locale) {
  return locale === "fa" || locale === "ar" ? "٪" : "%";
}

export function fmtPct(value: number, locale: Locale, digits = 0) {
  const rounded = digits > 0 ? Number(value.toFixed(digits)) : Math.round(value);
  return `${fmtNumber(rounded, locale)}${percentSign(locale)}`;
}

export function relTime(iso: string, locale: Locale) {
  const diff = new Date(iso).getTime() - Date.now();
  const abs = Math.abs(diff);
  const rtf = new Intl.RelativeTimeFormat(INTL[locale], { numeric: "auto" });
  const hour = 3_600_000;
  if (abs < hour) return rtf.format(Math.round(diff / 60_000), "minute");
  if (abs < dayMs) return rtf.format(Math.round(diff / hour), "hour");
  if (abs < dayMs * 30) return rtf.format(Math.round(diff / dayMs), "day");
  return rtf.format(Math.round(diff / (dayMs * 30)), "month");
}

export function daysUntil(iso: string) {
  return Math.ceil((startOfDay(iso).getTime() - startOfDay(new Date()).getTime()) / dayMs);
}

export function isOverdue(iso: string) {
  return daysUntil(iso) < 0;
}

export function weekdayLabels(locale: Locale) {
  const intl = INTL[locale];
  const weekStart = locale === "fa" ? 6 : locale === "ar" ? 0 : 1; // Saturday (fa), Sunday (ar), Monday otherwise
  const base = new Date(2024, 0, 7 + (weekStart === 6 ? 0 : 0)); // Sunday Jan 7 2024
  const labels: string[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(base);
    d.setDate(base.getDate() + ((weekStart + i) % 7));
    labels.push(new Intl.DateTimeFormat(intl, { weekday: "short" }).format(d));
  }
  return { labels, weekStart };
}

export function monthMatrix(year: number, month: number, weekStart: number) {
  const first = new Date(year, month, 1);
  const offset = (first.getDay() - weekStart + 7) % 7;
  const start = new Date(year, month, 1 - offset);
  const weeks: Date[][] = [];
  for (let w = 0; w < 6; w++) {
    const row: Date[] = [];
    for (let d = 0; d < 7; d++) {
      const day = new Date(start);
      day.setDate(start.getDate() + w * 7 + d);
      row.push(day);
    }
    weeks.push(row);
  }
  return weeks;
}

export function sameDay(a: Date | string, b: Date | string) {
  const da = new Date(a);
  const db = new Date(b);
  return (
    da.getFullYear() === db.getFullYear() &&
    da.getMonth() === db.getMonth() &&
    da.getDate() === db.getDate()
  );
}

export function toDateInput(iso: string) {
  const d = new Date(iso);
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

export function fromDateInput(value: string) {
  const d = new Date(value + "T12:00:00");
  return d.toISOString();
}

export function fmtMonthTitle(date: Date, locale: Locale) {
  try {
    return new Intl.DateTimeFormat(INTL[locale], { month: "long", year: "numeric" }).format(date);
  } catch {
    return date.toDateString();
  }
}

export function uid(prefix = "id") {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36).slice(-3)}`;
}
