"use client";

import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Download, FileSpreadsheet } from "lucide-react";
import { useApp } from "@/lib/store";
import { computeKpis, monthlyReport, revenueByMonth, topCustomers } from "@/lib/analytics";
import { exportInvoicesCsv, exportMonthlyCsv } from "@/lib/exportService";
import { formatMoney } from "@/lib/format";
import { Button, EmptyState, Field, Input, Panel, Select } from "@/components/ui/primitives";
import { cx } from "@/lib/cn";

export default function ReportsPage() {
  const data = useApp((s) => s.data);
  const invoices = data.invoices;

  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [currency, setCurrency] = useState("");
  const [range, setRange] = useState<"all" | "6m" | "ytd" | "12m">("6m");

  const currencies = useMemo(
    () => [...new Set(invoices.map((i) => i.currency))],
    [invoices],
  );
  const active = currency || (currencies[0] ?? data.settings.currency);

  const filtered = useMemo(() => {
    const now = new Date();
    let start = "";
    if (range === "6m") {
      const d = new Date(now.getFullYear(), now.getMonth() - 5, 1);
      start = d.toISOString().slice(0, 10);
    } else if (range === "12m") {
      const d = new Date(now.getFullYear(), now.getMonth() - 11, 1);
      start = d.toISOString().slice(0, 10);
    } else if (range === "ytd") {
      start = `${now.getFullYear()}-01-01`;
    }
    return invoices.filter((i) => {
      if (i.currency !== active) return false;
      if (from && i.issueDate < from) return false;
      if (to && i.issueDate > to) return false;
      if (start && i.issueDate < start) return false;
      return true;
    });
  }, [invoices, from, to, range, active]);

  const kpis = useMemo(() => computeKpis(filtered), [filtered]);
  const months = useMemo(() => revenueByMonth(filtered, active, range === "12m" ? 12 : 6), [filtered, active, range]);
  const byMonth = useMemo(() => monthlyReport(filtered, active), [filtered, active]);
  const customers = useMemo(() => topCustomers(filtered, active, 8), [filtered, active]);

  const primary = kpis.byCurrency[0];
  const collectedPct =
    primary && primary.billedMinor > 0
      ? Math.round((primary.collectedMinor / primary.billedMinor) * 100)
      : 0;

  const money = (m: number) => formatMoney(m, active);

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-6 sm:px-6 lg:py-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="micro">Analytics</p>
          <h1 className="mt-2 text-[24px] font-semibold tracking-[-0.025em] text-ink">Reports &amp; analytics</h1>
          <p className="mt-1 text-[13.5px] text-muted">
            Calculated from {invoices.length} stored document{invoices.length === 1 ? "" : "s"} — nothing is estimated.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" disabled={filtered.length === 0} onClick={() => exportInvoicesCsv(filtered)}>
            <FileSpreadsheet className="h-3.5 w-3.5" />
            Invoices CSV
          </Button>
          <Button variant="secondary" disabled={filtered.length === 0} onClick={() => exportMonthlyCsv(filtered)}>
            <Download className="h-3.5 w-3.5" />
            Monthly CSV
          </Button>
        </div>
      </div>

      {/* filters */}
      <div className="mt-6 grid gap-3 rounded-[12px] border border-line bg-paper px-4 py-3.5 sm:grid-cols-2 lg:grid-cols-5">
        <Field label="Quick range">
          <Select value={range} onChange={(e) => setRange(e.target.value as typeof range)}>
            <option value="6m">Last 6 months</option>
            <option value="12m">Last 12 months</option>
            <option value="ytd">This year</option>
            <option value="all">All time</option>
          </Select>
        </Field>
        <Field label="From date">
          <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        </Field>
        <Field label="To date">
          <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        </Field>
        <Field label="Currency">
          <Select value={active} onChange={(e) => setCurrency(e.target.value)}>
            {(currencies.length ? currencies : [data.settings.currency]).map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
        </Field>
        <div className="flex items-end">
          <Button
            variant="ghost"
            className="w-full"
            onClick={() => {
              setFrom("");
              setTo("");
              setRange("6m");
              setCurrency("");
            }}
          >
            Reset filters
          </Button>
        </div>
      </div>

      {invoices.length === 0 ? (
        <div className="mt-6 rounded-[12px] border border-line bg-paper">
          <EmptyState
            icon={<FileSpreadsheet className="h-5 w-5" />}
            title="Nothing to report yet"
            description="Reports are built from your saved invoices. Create a document or load sample data to see revenue trends, top customers and monthly summaries."
          />
        </div>
      ) : (
        <>
          <div className="mt-5 grid grid-cols-2 gap-px overflow-hidden rounded-[12px] border border-line bg-line lg:grid-cols-4">
            <Kpi label="Billed" value={money(primary?.billedMinor ?? 0)} sub={`${filtered.length} documents`} accent />
            <Kpi
              label="Collected"
              value={money(primary?.collectedMinor ?? 0)}
              sub={`${collectedPct}% of billed`}
              tone={collectedPct >= 70 ? "ok" : "warn"}
            />
            <Kpi
              label="Outstanding"
              value={money(primary?.outstandingMinor ?? 0)}
              sub={`${kpis.openCount + kpis.overdueCount} open documents`}
              tone={primary && primary.outstandingMinor > 0 ? "warn" : "ok"}
            />
            <Kpi
              label="Documents"
              value={String(filtered.length)}
              sub={`${kpis.paidCount} paid · ${kpis.overdueCount} overdue`}
            />
          </div>

          <div className="mt-5 grid gap-5 lg:grid-cols-[1.6fr_1fr]">
            <Panel
              title="Revenue trend"
              description={`Billed vs collected by month · ${active}`}
              actions={
                <span className="font-mono text-[10.5px] uppercase tracking-[0.1em] text-muted">
                  {months.length} months
                </span>
              }
            >
              <div className="h-[280px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={months} margin={{ top: 6, right: 6, left: -16, bottom: 0 }} barGap={4}>
                    <CartesianGrid stroke="#EEF0F3" vertical={false} />
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 11, fill: "#6B7280", fontFamily: "IBM Plex Mono" }}
                      tickLine={false}
                      axisLine={{ stroke: "#E5E7EB" }}
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: "#6B7280", fontFamily: "IBM Plex Mono" }}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(v: number) => `${Math.round(v / 1000)}k`}
                    />
                    <Tooltip
                      cursor={{ fill: "rgba(37,99,235,0.06)" }}
                      contentStyle={{
                        borderRadius: 8,
                        border: "1px solid #E5E7EB",
                        fontSize: 12,
                        fontFamily: "IBM Plex Mono",
                      }}
                      formatter={(value, name) => [
                        formatMoney(Math.round(Number(value ?? 0)), active),
                        name === "billedMinor" ? "Billed" : "Collected",
                      ]}
                    />
                    <Legend
                      wrapperStyle={{ fontSize: 11, fontFamily: "IBM Plex Mono", textTransform: "uppercase" }}
                    />
                    <Bar dataKey="billedMinor" name="Billed" fill="#2563EB" radius={[3, 3, 0, 0]} maxBarSize={26} />
                    <Bar dataKey="collectedMinor" name="Collected" fill="#16A34A" radius={[3, 3, 0, 0]} maxBarSize={26} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Panel>

            <Panel title="Top customers" description={`By billed value · ${active}`} flush>
              {customers.length === 0 ? (
                <p className="px-5 py-8 text-center text-[13px] text-muted">No customers in this range.</p>
              ) : (
                <ul className="divide-y divide-line">
                  {customers.map((c, i) => {
                    const max = customers[0].billedMinor || 1;
                    return (
                      <li key={c.id} className="px-5 py-3">
                        <div className="flex items-baseline gap-3">
                          <span className="font-mono text-[11px] text-muted">{String(i + 1).padStart(2, "0")}</span>
                          <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-ink">{c.name}</span>
                          <span className="font-mono text-[13px] font-semibold tnum text-ink">
                            {formatMoney(c.billedMinor, active)}
                          </span>
                        </div>
                        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-faint">
                          <div
                            className="h-full rounded-full bg-brand transition-all duration-500"
                            style={{ width: `${Math.max(4, (c.billedMinor / max) * 100)}%` }}
                          />
                        </div>
                        <div className="mt-1.5 flex justify-between font-mono text-[10.5px] text-muted">
                          <span>{c.invoiceCount} invoices</span>
                          <span>
                            outstanding {formatMoney(c.outstandingMinor, active)}
                          </span>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Panel>
          </div>

          <Panel
            className="mt-5"
            title="Monthly summary"
            description="Exact totals per month — the same numbers as the CSV export"
            flush
          >
            <div className="overflow-x-auto scroll-thin">
              <table className="w-full min-w-[560px] border-collapse">
                <thead>
                  <tr className="border-b border-line">
                    {["Month", "Invoices", "Billed", "Collected", "Outstanding"].map((h, i) => (
                      <th
                        key={h}
                        className={cx(
                          "px-5 py-3 font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-muted",
                          i >= 2 ? "text-right" : "text-left",
                        )}
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {byMonth.map((m) => (
                    <tr key={m.key} className="border-b border-line-soft last:border-0 hover:bg-chrome">
                      <td className="px-5 py-3 font-mono text-[13px] text-ink">{m.label}</td>
                      <td className="px-5 py-3 font-mono text-[13px] tnum text-ink-soft">{m.count}</td>
                      <td className="px-5 py-3 text-right font-mono text-[13px] tnum text-ink">
                        {formatMoney(m.billedMinor, active)}
                      </td>
                      <td className="px-5 py-3 text-right font-mono text-[13px] tnum text-ok">
                        {formatMoney(m.collectedMinor, active)}
                      </td>
                      <td className="px-5 py-3 text-right font-mono text-[13px] tnum text-ink-soft">
                        {formatMoney(m.billedMinor - m.collectedMinor, active)}
                      </td>
                    </tr>
                  ))}
                  {byMonth.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-5 py-8 text-center text-[13px] text-muted">
                        No documents in the selected range.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Panel>
        </>
      )}
    </div>
  );
}

function Kpi({
  label,
  value,
  sub,
  accent,
  tone,
}: {
  label: string;
  value: string;
  sub: string;
  accent?: boolean;
  tone?: "ok" | "warn";
}) {
  return (
    <div className="bg-paper px-5 py-4">
      <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted">{label}</p>
      <p className={cx("mt-2 font-mono text-[24px] font-semibold leading-none tnum", accent ? "text-brand" : "text-ink")}>
        {value}
      </p>
      <p className={cx("mt-2 text-[12px]", tone === "ok" ? "text-ok" : tone === "warn" ? "text-warn" : "text-muted")}>
        {sub}
      </p>
    </div>
  );
}
