/** Date helpers that work on "YYYY-MM-DD" strings in local time (no time-zone surprises). */

/** Inclusive "YYYY-MM-DD" range. */
export type DateRange = {
  from: string;
  to: string;
};

const pad = (n: number): string => String(n).padStart(2, "0");

export function toISODate(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function parseISODate(s: string): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function today(): string {
  return toISODate(new Date());
}

export function addDays(iso: string, days: number): string {
  const d = parseISODate(iso);
  d.setDate(d.getDate() + days);
  return toISODate(d);
}

/** Monday..Friday of the week containing the date. */
export function weekRange(iso: string): DateRange {
  const d = parseISODate(iso);
  const offset = (d.getDay() + 6) % 7; // Monday = 0
  const monday = addDays(iso, -offset);
  return { from: monday, to: addDays(monday, 4) };
}

/** First..last day of the month "YYYY-MM". */
export function monthRange(month: string): DateRange {
  const [y, m] = month.split("-").map(Number);
  const last = new Date(y, m, 0).getDate();
  return { from: `${y}-${pad(m)}-01`, to: `${y}-${pad(m)}-${pad(last)}` };
}

export function currentMonth(): string {
  return today().slice(0, 7);
}

export function formatDate(iso: string | null | undefined, options: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" }) {
  if (!iso) return "";
  return parseISODate(iso.slice(0, 10)).toLocaleDateString("en-KE", options);
}

export function formatLongDate(iso: string | null | undefined): string {
  return formatDate(iso, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
}

export function formatDateTime(value: string | number | Date | null | undefined): string {
  if (!value) return "";
  return new Date(value).toLocaleString("en-KE", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

export function weekdayShort(iso: string): string {
  return parseISODate(iso).toLocaleDateString("en-KE", { weekday: "short" });
}
