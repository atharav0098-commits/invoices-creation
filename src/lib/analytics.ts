import { computeTotals, resolveStatus } from "./calc";
import type { Customer, Invoice, PaymentStatus } from "./types";

export interface CurrencyTotals {
  currency: string;
  billedMinor: number;
  collectedMinor: number;
  outstandingMinor: number;
  count: number;
}

export interface Kpis {
  byCurrency: CurrencyTotals[];
  dominant: string;
  totalInvoices: number;
  paidCount: number;
  overdueCount: number;
  draftCount: number;
  openCount: number;
}

const blank = (currency: string): CurrencyTotals => ({
  currency,
  billedMinor: 0,
  collectedMinor: 0,
  outstandingMinor: 0,
  count: 0,
});

export function computeKpis(invoices: Invoice[]): Kpis {
  const map = new Map<string, CurrencyTotals>();
  let paidCount = 0;
  let overdueCount = 0;
  let draftCount = 0;
  let openCount = 0;

  for (const inv of invoices) {
    const t = computeTotals(inv);
    const cur = map.get(inv.currency) ?? blank(inv.currency);
    // drafts are not issued yet, so they never count as billed or outstanding
    if (resolveStatus(inv) !== "draft") {
      cur.billedMinor += t.totalMinor;
      cur.collectedMinor += t.paidMinor;
      cur.outstandingMinor += Math.max(0, t.balanceMinor);
    }
    cur.count += 1;
    map.set(inv.currency, cur);

    const status = resolveStatus(inv);
    if (status === "paid") paidCount += 1;
    else if (status === "overdue") overdueCount += 1;
    else if (status === "draft") draftCount += 1;
    else openCount += 1;
  }

  const byCurrency = [...map.values()].sort((a, b) => b.billedMinor - a.billedMinor);
  return {
    byCurrency,
    dominant: byCurrency[0]?.currency ?? "INR",
    totalInvoices: invoices.length,
    paidCount,
    overdueCount,
    draftCount,
    openCount,
  };
}

export interface MonthPoint {
  key: string;
  label: string;
  billedMinor: number;
  collectedMinor: number;
  count: number;
}

const MONTH_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Billed vs collected for the last `months` calendar months, in `currency`. */
export function revenueByMonth(invoices: Invoice[], currency: string, months = 6): MonthPoint[] {
  const now = new Date();
  const points: MonthPoint[] = [];
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    points.push({
      key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`,
      label: MONTH_SHORT[d.getMonth()],
      billedMinor: 0,
      collectedMinor: 0,
      count: 0,
    });
  }
  const index = new Map(points.map((p) => [p.key, p]));
  for (const inv of invoices) {
    if (inv.currency !== currency) continue;
    if (resolveStatus(inv) === "draft") continue;
    const key = inv.issueDate.slice(0, 7);
    const target = index.get(key);
    if (!target) continue;
    const t = computeTotals(inv);
    target.billedMinor += t.totalMinor;
    target.collectedMinor += t.paidMinor;
    target.count += 1;
  }
  return points;
}

export interface StatusPoint {
  status: PaymentStatus;
  count: number;
}

const ORDER: PaymentStatus[] = ["paid", "unpaid", "partially_paid", "overdue", "draft", "cancelled"];

export function statusCounts(invoices: Invoice[]): StatusPoint[] {
  const counts = new Map<PaymentStatus, number>();
  for (const inv of invoices) {
    const s = resolveStatus(inv);
    counts.set(s, (counts.get(s) ?? 0) + 1);
  }
  return ORDER.map((status) => ({ status, count: counts.get(status) ?? 0 })).filter((p) => p.count > 0);
}

export interface CustomerStat {
  id: string;
  name: string;
  invoiceCount: number;
  billedMinor: number;
  outstandingMinor: number;
}

export function topCustomers(invoices: Invoice[], currency: string, limit = 5): CustomerStat[] {
  const map = new Map<string, CustomerStat>();
  for (const inv of invoices) {
    if (inv.currency !== currency) continue;
    if (resolveStatus(inv) === "draft") continue;
    const key = inv.customerId || inv.customer.name || "unassigned";
    const t = computeTotals(inv);
    const row = map.get(key) ?? {
      id: key,
      name: inv.customer.name || "Unnamed customer",
      invoiceCount: 0,
      billedMinor: 0,
      outstandingMinor: 0,
    };
    row.invoiceCount += 1;
    row.billedMinor += t.totalMinor;
    row.outstandingMinor += Math.max(0, t.balanceMinor);
    map.set(key, row);
  }
  return [...map.values()].sort((a, b) => b.billedMinor - a.billedMinor).slice(0, limit);
}

export interface CustomerLifetime extends CustomerStat {
  lastInvoiceDate: string;
  status: PaymentStatus;
}

export function customerStats(customer: Customer, invoices: Invoice[]): CustomerLifetime {
  const mine = invoices.filter((i) => i.customerId === customer.id);
  let billed = 0;
  let outstanding = 0;
  let last = "";
  let status: PaymentStatus = "draft";
  for (const inv of mine) {
    if (resolveStatus(inv) === "draft") continue;
    const t = computeTotals(inv);
    billed += t.totalMinor;
    outstanding += Math.max(0, t.balanceMinor);
    if (!last || inv.issueDate > last) last = inv.issueDate;
    status = resolveStatus(inv);
  }
  return {
    id: customer.id,
    name: customer.name,
    invoiceCount: mine.length,
    billedMinor: billed,
    outstandingMinor: outstanding,
    lastInvoiceDate: last,
    status,
  };
}

export interface Activity {
  id: string;
  kind: "invoice" | "payment";
  title: string;
  detail: string;
  at: number;
  currency: string;
  amountMinor: number;
  href: string;
}

export function recentActivity(invoices: Invoice[], limit = 6): Activity[] {
  const rows: Activity[] = [];
  for (const inv of invoices) {
    rows.push({
      id: `${inv.id}-created`,
      kind: "invoice",
      title: `${inv.number} · ${inv.customer.name || "No customer"}`,
      detail: `Issued ${inv.issueDate}`,
      at: inv.updatedAt || inv.createdAt,
      currency: inv.currency,
      amountMinor: computeTotals(inv).totalMinor,
      href: `/app/invoices/${inv.id}`,
    });
    for (const p of inv.payments) {
      rows.push({
        id: `${inv.id}-${p.id}`,
        kind: "payment",
        title: `Payment on ${inv.number}`,
        detail: `${p.method} · ${p.date}`,
        at: new Date(p.date).getTime() || inv.updatedAt,
        currency: inv.currency,
        amountMinor: Math.round(p.amount * 100),
        href: `/app/invoices/${inv.id}`,
      });
    }
  }
  return rows.sort((a, b) => b.at - a.at).slice(0, limit);
}

export function monthlyReport(invoices: Invoice[], currency: string): MonthPoint[] {
  const map = new Map<string, MonthPoint>();
  for (const inv of invoices) {
    if (inv.currency !== currency) continue;
    if (resolveStatus(inv) === "draft") continue;
    const key = inv.issueDate.slice(0, 7);
    const row = map.get(key) ?? {
      key,
      label: key,
      billedMinor: 0,
      collectedMinor: 0,
      count: 0,
    };
    const t = computeTotals(inv);
    row.billedMinor += t.totalMinor;
    row.collectedMinor += t.paidMinor;
    row.count += 1;
    map.set(key, row);
  }
  return [...map.values()].sort((a, b) => b.key.localeCompare(a.key));
}
