"use client";

import { useMemo } from "react";
import Link from "next/link";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ArrowRight,
  ArrowUpRight,
  FilePlus2,
  Package,
  Plus,
  Receipt,
  TrendingUp,
  UserPlus,
} from "lucide-react";
import { useApp } from "@/lib/store";
import { computeTotals } from "@/lib/calc";
import { computeKpis, recentActivity, revenueByMonth, statusCounts, topCustomers } from "@/lib/analytics";
import { formatMoney, relativeTime } from "@/lib/format";
import { STATUS_LABELS } from "@/lib/types";
import { Button, EmptyState, Panel, StatusPill } from "@/components/ui/primitives";

const STATUS_COLORS: Record<string, string> = {
  paid: "#16A34A",
  unpaid: "#F59E0B",
  partially_paid: "#2563EB",
  overdue: "#DC2626",
  draft: "#9CA3AF",
  cancelled: "#D1D5DB",
};

export default function OverviewPage() {
  const data = useApp((s) => s.data);
  const hydrated = useApp((s) => s.hydrated);
  const loadSample = useApp((s) => s.loadSample);
  const invoices = data.invoices;

  const kpis = useMemo(() => computeKpis(invoices), [invoices]);
  const currency = kpis.dominant;
  const money = (m: number, c = currency) => formatMoney(m, c);

  const months = useMemo(() => revenueByMonth(invoices, currency, 6), [invoices, currency]);
  const statuses = useMemo(() => statusCounts(invoices), [invoices]);
  const customers = useMemo(() => topCustomers(invoices, currency, 5), [invoices, currency]);
  const activity = useMemo(() => recentActivity(invoices, 6), [invoices]);

  const primary = kpis.byCurrency[0];
  const otherCurrencies = kpis.byCurrency.slice(1);

  const isEmpty = hydrated && invoices.length === 0;

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-6 sm:px-6 lg:py-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="micro">Overview</p>
          <h1 className="mt-2 text-[24px] font-semibold tracking-[-0.025em] text-ink">Good to see you.</h1>
          <p className="mt-1 text-[13.5px] text-muted">
            {invoices.length === 0
              ? "Your workspace is empty — create an invoice or load sample data to explore."
              : `${kpis.totalInvoices} document${kpis.totalInvoices === 1 ? "" : "s"} · ${kpis.openCount} open · ${kpis.overdueCount} overdue`}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {invoices.length === 0 && (
            <Button variant="secondary" onClick={() => loadSample()}>
              <Receipt className="h-3.5 w-3.5" />
              Load sample data
            </Button>
          )}
          <Link
            href="/app/invoices/new"
            className="inline-flex h-9 items-center gap-2 rounded-[7px] bg-brand px-3.5 text-[13px] font-semibold text-white transition-colors hover:bg-brand-dark"
          >
            <Plus className="h-4 w-4" />
            Create invoice
          </Link>
        </div>
      </div>

      {isEmpty ? (
        <div className="mt-8 rounded-[12px] border border-line bg-paper">
          <EmptyState
            icon={<FilePlus2 className="h-5 w-5" />}
            title="No documents yet"
            description="Create your first invoice in under a minute, or load a realistic sample set to see how the dashboard, reports and PDF export behave."
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <Link
                  href="/app/invoices/new"
                  className="inline-flex h-10 items-center gap-2 rounded-[7px] bg-brand px-4 text-[13px] font-semibold text-white hover:bg-brand-dark"
                >
                  <Plus className="h-4 w-4" />
                  Create first invoice
                </Link>
                <Button variant="secondary" onClick={() => loadSample()}>
                  Load sample data
                </Button>
              </div>
            }
          />
        </div>
      ) : (
        <>
          {/* ------------------------------------------------ KPI strip */}
          <div className="mt-7 grid grid-cols-2 gap-px overflow-hidden rounded-[12px] border border-line bg-line lg:grid-cols-4">
            <Kpi
              label="Total revenue"
              value={money(primary?.billedMinor ?? 0)}
              sub={`${kpis.totalInvoices} documents billed`}
              accent
            />
            <Kpi
              label="Outstanding payments"
              value={money(primary?.outstandingMinor ?? 0)}
              sub={`${kpis.openCount + kpis.overdueCount} awaiting settlement`}
              subTone={primary && primary.outstandingMinor > 0 ? "warn" : undefined}
            />
            <Kpi label="Total invoices" value={String(kpis.totalInvoices)} sub={`${kpis.draftCount} in draft`} />
            <Kpi
              label="Paid invoices"
              value={String(kpis.paidCount)}
              sub={
                primary && primary.billedMinor > 0
                  ? `${Math.round((primary.collectedMinor / primary.billedMinor) * 100)}% collected`
                  : "nothing collected yet"
              }
              subTone="ok"
            />
          </div>

          {otherCurrencies.length > 0 && (
            <p className="mt-2 font-mono text-[11px] text-muted">
              {otherCurrencies.map((c) => `${c.currency} ${formatMoney(c.outstandingMinor, c.currency)} outstanding`).join(" · ")}{" "}
              shown separately — charts use {currency}.
            </p>
          )}

          {/* ------------------------------------------------ charts row */}
          <div className="mt-5 grid gap-5 lg:grid-cols-[1.7fr_1fr]">
            <Panel
              title="Revenue overview"
              description={`Billed vs collected · last 6 months · ${currency}`}
              actions={
                <Link
                  href="/app/reports"
                  className="inline-flex items-center gap-1 text-[12.5px] font-medium text-brand hover:underline"
                >
                  Full report
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              }
            >
              <div className="h-[248px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={months} margin={{ top: 6, right: 6, left: -18, bottom: 0 }}>
                    <defs>
                      <linearGradient id="gBilled" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#2563EB" stopOpacity={0.22} />
                        <stop offset="100%" stopColor="#2563EB" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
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
                      cursor={{ stroke: "#E5E7EB" }}
                      contentStyle={{
                        borderRadius: 8,
                        border: "1px solid #E5E7EB",
                        fontSize: 12,
                        fontFamily: "IBM Plex Mono",
                        boxShadow: "0 4px 16px -4px rgba(17,24,39,0.14)",
                      }}
                      formatter={(value, name) => [
                        formatMoney(Math.round(Number(value ?? 0)), currency),
                        name === "billedMinor" ? "Billed" : "Collected",
                      ]}
                    />
                    <Area
                      type="monotone"
                      dataKey="billedMinor"
                      stroke="#2563EB"
                      strokeWidth={2}
                      fill="url(#gBilled)"
                    />
                    <Area
                      type="monotone"
                      dataKey="collectedMinor"
                      stroke="#16A34A"
                      strokeWidth={1.6}
                      strokeDasharray="4 3"
                      fill="none"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-3 flex items-center gap-5 border-t border-line pt-3 font-mono text-[10.5px] uppercase tracking-[0.1em] text-muted">
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-brand" /> Billed
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-ok" /> Collected
                </span>
                <span className="ml-auto flex items-center gap-1.5">
                  <TrendingUp className="h-3.5 w-3.5" />
                  {months.reduce((a, m) => a + m.count, 0)} invoices this period
                </span>
              </div>
            </Panel>

            <Panel title="Payment status" description="All documents by resolved status">
              <div className="h-[190px] w-full">
                {statuses.length === 0 ? (
                  <div className="flex h-full items-center justify-center text-[13px] text-muted">
                    Nothing to show yet.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={statuses}
                        dataKey="count"
                        nameKey="status"
                        innerRadius={52}
                        outerRadius={82}
                        paddingAngle={2}
                        stroke="#FFFFFF"
                        strokeWidth={2}
                      >
                        {statuses.map((s) => (
                          <Cell key={s.status} fill={STATUS_COLORS[s.status] ?? "#9CA3AF"} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          borderRadius: 8,
                          border: "1px solid #E5E7EB",
                          fontSize: 12,
                          fontFamily: "IBM Plex Mono",
                        }}
                        formatter={(value, name) => [
                          String(value ?? 0),
                          STATUS_LABELS[String(name) as keyof typeof STATUS_LABELS] ?? String(name),
                        ]}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </div>
              <ul className="mt-2 space-y-1.5 border-t border-line pt-3">
                {statuses.map((s) => (
                  <li key={s.status} className="flex items-center gap-2 text-[12.5px]">
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ background: STATUS_COLORS[s.status] ?? "#9CA3AF" }}
                    />
                    <span className="text-ink-soft">{STATUS_LABELS[s.status]}</span>
                    <span className="ml-auto font-mono tnum text-ink">{s.count}</span>
                  </li>
                ))}
                {statuses.length === 0 && <li className="text-[12.5px] text-muted">No documents yet.</li>}
              </ul>
            </Panel>
          </div>

          {/* ------------------------------------------------ recent + activity */}
          <div className="mt-5 grid gap-5 lg:grid-cols-[1.7fr_1fr]">
            <Panel
              title="Recent invoices"
              description="Newest documents first"
              flush
              actions={
                <Link
                  href="/app/invoices"
                  className="inline-flex items-center gap-1 text-[12.5px] font-medium text-brand hover:underline"
                >
                  View all
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              }
            >
              <div className="overflow-x-auto scroll-thin">
                <table className="w-full min-w-[560px] border-collapse">
                  <thead>
                    <tr className="border-b border-line">
                      {["Invoice", "Customer", "Date", "Status", "Amount"].map((h, i) => (
                        <th
                          key={h}
                          className={`px-5 py-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-muted ${
                            i === 4 ? "text-right" : "text-left"
                          }`}
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {[...invoices]
                      .sort((a, b) => b.issueDate.localeCompare(a.issueDate) || b.createdAt - a.createdAt)
                      .slice(0, 6)
                      .map((inv) => {
                        return (
                          <tr key={inv.id} className="border-b border-line-soft transition-colors last:border-0 hover:bg-chrome">
                            <td className="px-5 py-3">
                              <Link
                                href={`/app/invoices/${inv.id}`}
                                className="font-mono text-[13px] font-medium text-ink hover:text-brand"
                              >
                                {inv.number}
                              </Link>
                            </td>
                            <td className="max-w-[220px] truncate px-5 py-3 text-[13px] text-ink-soft">
                              {inv.customer.name || "—"}
                            </td>
                            <td className="whitespace-nowrap px-5 py-3 font-mono text-[12px] text-muted">
                              {inv.issueDate}
                            </td>
                            <td className="px-5 py-3">
                              <StatusPill status={inv.status} />
                            </td>
                            <td className="whitespace-nowrap px-5 py-3 text-right font-mono text-[13px] font-semibold tnum">
                              {formatMoney(computeTotals(inv).totalMinor, inv.currency)}
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            </Panel>

            <div className="space-y-5">
              <Panel title="Quick actions">
                <div className="grid grid-cols-2 gap-2">
                  <QuickAction href="/app/invoices/new" icon={FilePlus2} label="Create invoice" />
                  <QuickAction href="/app/customers?new=1" icon={UserPlus} label="Add customer" />
                  <QuickAction href="/app/products?new=1" icon={Package} label="Add product" />
                  <QuickAction href="/app/reports" icon={TrendingUp} label="View reports" />
                </div>
              </Panel>

              <Panel title="Recent customer activity" description="Latest document and payment events" flush>
                <ul className="divide-y divide-line">
                  {activity.map((a) => (
                    <li key={a.id}>
                      <Link href={a.href} className="flex items-start gap-3 px-5 py-3 transition-colors hover:bg-chrome">
                        <span
                          className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${
                            a.kind === "payment" ? "bg-ok" : "bg-brand"
                          }`}
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[13px] font-medium text-ink">{a.title}</p>
                          <p className="mt-0.5 text-[11.5px] text-muted">{a.detail}</p>
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="font-mono text-[12.5px] tnum text-ink">
                            {formatMoney(a.amountMinor, a.currency)}
                          </p>
                          <p className="mt-0.5 font-mono text-[10.5px] text-muted">{relativeTime(a.at)}</p>
                        </div>
                      </Link>
                    </li>
                  ))}
                  {activity.length === 0 && (
                    <li className="px-5 py-6 text-center text-[13px] text-muted">No activity yet.</li>
                  )}
                </ul>
              </Panel>

              {customers.length > 0 && (
                <Panel title="Top customers" description={`By billed value · ${currency}`} flush>
                  <ul className="divide-y divide-line">
                    {customers.map((c, i) => (
                      <li key={c.id} className="flex items-center gap-3 px-5 py-3">
                        <span className="font-mono text-[11px] text-muted">{String(i + 1).padStart(2, "0")}</span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[13px] font-medium text-ink">{c.name}</p>
                          <p className="text-[11.5px] text-muted">{c.invoiceCount} invoices</p>
                        </div>
                        <span className="font-mono text-[12.5px] tnum text-ink">
                          {formatMoney(c.billedMinor, currency)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </Panel>
              )}
            </div>
          </div>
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
  subTone,
}: {
  label: string;
  value: string;
  sub: string;
  accent?: boolean;
  subTone?: "ok" | "warn";
}) {
  return (
    <div className="bg-paper px-5 py-4">
      <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted">{label}</p>
      <p
        className={`mt-2 font-mono text-[26px] font-semibold leading-none tnum ${
          accent ? "text-brand" : "text-ink"
        }`}
      >
        {value}
      </p>
      <p
        className={`mt-2 text-[12px] ${
          subTone === "ok" ? "text-ok" : subTone === "warn" ? "text-warn" : "text-muted"
        }`}
      >
        {sub}
      </p>
    </div>
  );
}

function QuickAction({
  href,
  icon: Icon,
  label,
}: {
  href: string;
  icon: typeof FilePlus2;
  label: string;
}) {
  return (
    <Link
      href={href}
      className="group flex flex-col items-start gap-2 rounded-[8px] border border-line bg-chrome px-3 py-3 transition-colors hover:border-brand/40 hover:bg-brand-tint"
    >
      <Icon className="h-4 w-4 text-brand" />
      <span className="text-[12.5px] font-medium text-ink">{label}</span>
      <ArrowUpRight className="h-3 w-3 text-muted transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
    </Link>
  );
}


