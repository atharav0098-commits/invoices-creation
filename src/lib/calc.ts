import type { Invoice, LineItem, PaymentStatus } from "./types";

/**
 * Invoice calculation engine.
 * Every monetary value is an integer number of minor units (paise / cents) —
 * no floating point money arithmetic happens outside `toMinor` conversions.
 */

export interface LineCalc {
  id: string;
  description: string;
  hsn: string;
  qty: number;
  unit: string;
  rateMinor: number;
  discountPct: number;
  taxRate: number;
  /** qty × rate, before discount */
  grossMinor: number;
  discountMinor: number;
  /** after line discount, before overall discount */
  netMinor: number;
  overallShareMinor: number;
  /** taxable value (excl. tax) */
  taxableMinor: number;
  taxMinor: number;
  totalMinor: number;
}

export interface InvoiceTotals {
  lines: LineCalc[];
  /** sum of net after line-item discounts, before overall discount */
  subtotalMinor: number;
  lineDiscountMinor: number;
  overallDiscountMinor: number;
  discountTotalMinor: number;
  /** taxable base after all discounts */
  taxableMinor: number;
  taxMinor: number;
  cgstMinor: number;
  sgstMinor: number;
  igstMinor: number;
  shippingMinor: number;
  extraMinor: number;
  totalMinor: number;
  paidMinor: number;
  balanceMinor: number;
  /** effective tax rate in percent over the taxable base */
  effectiveRate: number;
}

/** Largest-remainder distribution of an integer across weights (keeps the sum exact). */
export function distribute(total: number, weights: number[]): number[] {
  const count = weights.length;
  if (count === 0 || total <= 0) return weights.map(() => 0);
  const sumW = weights.reduce((a, b) => a + b, 0);
  if (sumW <= 0) return weights.map(() => 0);
  const exact = weights.map((w) => (total * w) / sumW);
  const out = exact.map((v) => Math.floor(v));
  let remainder = total - out.reduce((a, b) => a + b, 0);
  const order = exact
    .map((v, i) => ({ i, frac: v - Math.floor(v) }))
    .sort((a, b) => b.frac - a.frac || a.i - b.i);
  let k = 0;
  while (remainder > 0 && order.length > 0) {
    out[order[k % order.length].i] += 1;
    remainder -= 1;
    k += 1;
  }
  return out;
}

const majorToMinor = (v: number) => Math.round((Number.isFinite(v) ? v : 0) * 100);

export function computeLine(
  item: LineItem,
  taxMode: Invoice["taxMode"],
  overallShareMinor = 0,
): LineCalc {
  const qty = Number.isFinite(item.qty) ? item.qty : 0;
  const rateMinor = majorToMinor(item.rate);
  const grossMinor = Math.round(qty * rateMinor);
  const discountMinor = Math.round((grossMinor * (item.discountPct || 0)) / 100);
  const netMinor = grossMinor - discountMinor;
  const taxableBefore = Math.max(0, netMinor - overallShareMinor);
  const rate = item.taxRate || 0;

  let taxableMinor = taxableBefore;
  let taxMinor = 0;

  if (taxMode === "exclusive" && rate > 0) {
    taxMinor = Math.round((taxableBefore * rate) / 100);
    taxableMinor = taxableBefore;
  } else if (taxMode === "inclusive" && rate > 0) {
    // price already contains tax: taxable = total / (1 + r)
    taxableMinor = Math.round(taxableBefore / (1 + rate / 100));
    taxMinor = taxableBefore - taxableMinor;
  } else {
    taxableMinor = taxableBefore;
    taxMinor = 0;
  }

  return {
    id: item.id,
    description: item.description,
    hsn: item.hsn,
    qty,
    unit: item.unit,
    rateMinor,
    discountPct: item.discountPct || 0,
    taxRate: rate,
    grossMinor,
    discountMinor,
    netMinor,
    overallShareMinor,
    taxableMinor,
    taxMinor,
    totalMinor: taxableMinor + taxMinor,
  };
}

export function computeTotals(inv: Invoice): InvoiceTotals {
  const taxMode = inv.taxMode;
  const preLines = inv.items.map((it) => computeLine(it, taxMode, 0));

  const subtotalMinor = preLines.reduce((a, l) => a + l.netMinor, 0);
  const lineDiscountMinor = preLines.reduce((a, l) => a + l.discountMinor, 0);

  const overallDiscountMinor = Math.round((subtotalMinor * (inv.overallDiscountPct || 0)) / 100);
  const shares = distribute(
    overallDiscountMinor,
    preLines.map((l) => l.netMinor),
  );

  const lines = inv.items.map((it, i) => computeLine(it, taxMode, shares[i] ?? 0));

  const taxableMinor = lines.reduce((a, l) => a + l.taxableMinor, 0);
  const taxMinor = lines.reduce((a, l) => a + l.taxMinor, 0);

  let cgstMinor = 0;
  let sgstMinor = 0;
  let igstMinor = 0;
  if (taxMinor > 0) {
    if (inv.supplyType === "interstate") {
      igstMinor = taxMinor;
    } else {
      cgstMinor = Math.round(taxMinor / 2);
      sgstMinor = taxMinor - cgstMinor;
    }
  }

  const shippingMinor = majorToMinor(inv.shipping);
  const extraMinor = majorToMinor(inv.extraAmount);
  const totalMinor = taxableMinor + taxMinor + shippingMinor + extraMinor;
  const paidMinor = (inv.payments ?? []).reduce(
    (a, p) => a + majorToMinor(p.amount),
    0,
  );
  const balanceMinor = totalMinor - paidMinor;
  const effectiveRate = taxableMinor > 0 ? (taxMinor / taxableMinor) * 100 : 0;

  return {
    lines,
    subtotalMinor,
    lineDiscountMinor,
    overallDiscountMinor,
    discountTotalMinor: lineDiscountMinor + overallDiscountMinor,
    taxableMinor,
    taxMinor,
    cgstMinor,
    sgstMinor,
    igstMinor,
    shippingMinor,
    extraMinor,
    totalMinor,
    paidMinor,
    balanceMinor,
    effectiveRate,
  };
}

export function emptyTotals(): InvoiceTotals {
  return {
    lines: [],
    subtotalMinor: 0,
    lineDiscountMinor: 0,
    overallDiscountMinor: 0,
    discountTotalMinor: 0,
    taxableMinor: 0,
    taxMinor: 0,
    cgstMinor: 0,
    sgstMinor: 0,
    igstMinor: 0,
    shippingMinor: 0,
    extraMinor: 0,
    totalMinor: 0,
    paidMinor: 0,
    balanceMinor: 0,
    effectiveRate: 0,
  };
}

/** Overdue is derived, never hand-set: unpaid balance + past due date. */
export function resolveStatus(inv: Invoice, today = new Date()): PaymentStatus {
  if (inv.status === "cancelled" || inv.status === "draft" || inv.status === "paid") {
    return inv.status;
  }
  const totals = computeTotals(inv);
  if (totals.balanceMinor <= 0) return "paid";
  if (totals.paidMinor > 0 && totals.balanceMinor > 0) {
    return isPastDue(inv, today) ? "overdue" : "partially_paid";
  }
  return isPastDue(inv, today) ? "overdue" : "unpaid";
}

export function isPastDue(inv: Invoice, today = new Date()): boolean {
  if (!inv.dueDate) return false;
  if (inv.docType !== "invoice" && inv.docType !== "proforma") return false;
  const due = new Date(`${inv.dueDate}T23:59:59`);
  return due.getTime() < today.getTime();
}

export function nextInvoiceNumber(prefix: string, padding: number, n: number): string {
  return `${prefix}${String(n).padStart(Math.max(1, padding), "0")}`;
}
