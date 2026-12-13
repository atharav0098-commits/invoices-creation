import type { AppData, Invoice } from "./types";
import { computeTotals, resolveStatus } from "./calc";

export function downloadFile(filename: string, content: string, mime: string): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function exportBackup(data: AppData): void {
  const payload = {
    app: "invoicely",
    version: 1,
    exportedAt: new Date().toISOString(),
    data,
  };
  const stamp = new Date().toISOString().slice(0, 10);
  downloadFile(`invoicely-backup-${stamp}.json`, JSON.stringify(payload, null, 2), "application/json");
}

export interface ImportResult {
  ok: boolean;
  message: string;
}

export function parseBackup(raw: string): { data?: AppData; error?: string } {
  try {
    const parsed = JSON.parse(raw) as { app?: string; data?: AppData } & Partial<AppData>;
    const data: AppData | undefined = parsed.data ?? (parsed.invoices ? (parsed as AppData) : undefined);
    if (!data || !Array.isArray(data.invoices)) {
      return { error: "That file does not look like an INVOICELY backup." };
    }
    return {
      data: {
        business: data.business,
        settings: data.settings,
        customers: data.customers ?? [],
        products: data.products ?? [],
        invoices: data.invoices,
      },
    };
  } catch {
    return { error: "The file could not be parsed as JSON." };
  }
}

const csvCell = (v: unknown): string => {
  const s = v === null || v === undefined ? "" : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

const csvRow = (cells: unknown[]): string => cells.map(csvCell).join(",");

function downloadCsv(filename: string, rows: string[]): void {
  downloadFile(filename, rows.join("\r\n"), "text/csv;charset=utf-8");
}

export function exportInvoicesCsv(invoices: Invoice[]): void {
  const head = csvRow([
    "Invoice No",
    "Type",
    "Customer",
    "Issue Date",
    "Due Date",
    "Currency",
    "Subtotal",
    "Tax",
    "Total",
    "Paid",
    "Balance",
    "Status",
    "Template",
  ]);
  const rows = invoices.map((inv) => {
    const t = computeTotals(inv);
    const major = (m: number) => (m / 100).toFixed(2);
    return csvRow([
      inv.number,
      inv.docType,
      inv.customer.name,
      inv.issueDate,
      inv.dueDate,
      inv.currency,
      major(t.subtotalMinor),
      major(t.taxMinor),
      major(t.totalMinor),
      major(t.paidMinor),
      major(t.balanceMinor),
      resolveStatus(inv),
      inv.template,
    ]);
  });
  downloadCsv(`invoicely-invoices-${new Date().toISOString().slice(0, 10)}.csv`, [head, ...rows]);
}

export function exportMonthlyCsv(
  invoices: Invoice[],
): void {
  const buckets = new Map<string, { count: number; total: number; paid: number }>();
  for (const inv of invoices) {
    const key = inv.issueDate.slice(0, 7);
    const t = computeTotals(inv);
    const cur = buckets.get(key) ?? { count: 0, total: 0, paid: 0 };
    cur.count += 1;
    cur.total += t.totalMinor;
    cur.paid += t.paidMinor;
    buckets.set(key, cur);
  }
  const keys = [...buckets.keys()].sort();
  const head = csvRow(["Month", "Invoices", "Total", "Collected"]);
  const rows = keys.map((k) => {
    const b = buckets.get(k)!;
    return csvRow([k, b.count, (b.total / 100).toFixed(2), (b.paid / 100).toFixed(2)]);
  });
  downloadCsv(`invoicely-monthly-${new Date().toISOString().slice(0, 10)}.csv`, [head, ...rows]);
}

export function exportCustomersCsv(invoices: Invoice[], customers: { id: string; name: string }[]): void {
  const head = csvRow(["Customer", "Invoices", "Billed", "Collected", "Outstanding"]);
  const rows = customers.map((c) => {
    const mine = invoices.filter((i) => i.customerId === c.id);
    let total = 0;
    let paid = 0;
    for (const inv of mine) {
      const t = computeTotals(inv);
      total += t.totalMinor;
      paid += t.paidMinor;
    }
    return csvRow([c.name, mine.length, (total / 100).toFixed(2), (paid / 100).toFixed(2), ((total - paid) / 100).toFixed(2)]);
  });
  downloadCsv(`invoicely-customers-${new Date().toISOString().slice(0, 10)}.csv`, [head, ...rows]);
}
