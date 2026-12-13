import { format, parseISO } from "date-fns";

/** All money leaving the calculation engine is an integer count of minor units (paise / cents). */

export const CURRENCIES: { code: string; label: string; symbol: string; locale: string }[] = [
  { code: "INR", label: "Indian Rupee", symbol: "₹", locale: "en-IN" },
  { code: "USD", label: "US Dollar", symbol: "$", locale: "en-US" },
  { code: "EUR", label: "Euro", symbol: "€", locale: "de-DE" },
  { code: "GBP", label: "British Pound", symbol: "£", locale: "en-GB" },
];

export function currencyMeta(code: string) {
  return CURRENCIES.find((c) => c.code === code) ?? CURRENCIES[0];
}

export function toMinor(major: number): number {
  if (!Number.isFinite(major)) return 0;
  return Math.round(major * 100);
}

export function toMajor(minor: number): number {
  return minor / 100;
}

/** 1234567 -> "12,34,567.00" for INR, "1,234,567.00" elsewhere. */
export function formatMoney(
  minor: number,
  currency = "INR",
  opts?: { symbol?: boolean; decimals?: number },
): string {
  const meta = currencyMeta(currency);
  const value = Math.abs(minor) / 100;
  const decimals = typeof opts?.decimals === "number" ? opts.decimals : 2;
  const body = new Intl.NumberFormat(meta.locale, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
  const sign = minor < 0 ? "−" : "";
  if (opts?.symbol === false) return `${sign}${body}`;
  return `${sign}${meta.symbol}${body}`;
}

export function formatNumber(n: number, decimals = 2): string {
  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(Number.isFinite(n) ? n : 0);
}

export function formatDate(iso: string, pattern = "dd MMM yyyy"): string {
  if (!iso) return "—";
  try {
    return format(parseISO(iso), pattern);
  } catch {
    return iso;
  }
}

export function todayISO(): string {
  return format(new Date(), "yyyy-MM-dd");
}

export function addDaysISO(iso: string, days: number): string {
  const d = iso ? parseISO(iso) : new Date();
  d.setDate(d.getDate() + days);
  return format(d, "yyyy-MM-dd");
}

export function relativeTime(ts: number): string {
  const diff = Date.now() - ts;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return formatDate(new Date(ts).toISOString());
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}
