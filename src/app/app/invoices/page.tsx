"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Copy,
  Download,
  FilePlus2,
  MoreHorizontal,
  Pencil,
  Search,
  SlidersHorizontal,
  Trash2,
  BadgeCheck,
  X,
} from "lucide-react";
import { uid, useApp } from "@/lib/store";
import { computeTotals, resolveStatus } from "@/lib/calc";
import { formatDate, formatMoney, todayISO } from "@/lib/format";
import { DOC_LABELS, STATUS_LABELS, type PaymentStatus } from "@/lib/types";
import { exportInvoicesCsv } from "@/lib/exportService";
import { generateInvoicePdf } from "@/lib/pdf";
import { toast } from "@/components/ui/overlays";
import { ConfirmDialog, Modal } from "@/components/ui/overlays";
import {
  Button,
  EmptyState,
  Field,
  IconButton,
  Input,
  NumberInput,
  Panel,
  Select,
  StatusPill,
} from "@/components/ui/primitives";
import { cx } from "@/lib/cn";

const STATUSES: PaymentStatus[] = ["draft", "unpaid", "partially_paid", "paid", "overdue", "cancelled"];

type SortKey = "date-desc" | "date-asc" | "amount-desc" | "amount-asc";

export default function InvoicesPage() {
  const router = useRouter();
  const data = useApp((s) => s.data);
  const removeInvoice = useApp((s) => s.removeInvoice);
  const addPayment = useApp((s) => s.addPayment);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<"" | PaymentStatus>("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [sort, setSort] = useState<SortKey>("date-desc");
  const [menuId, setMenuId] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [payFor, setPayFor] = useState<string | null>(null);
  const [payAmount, setPayAmount] = useState(0);
  const [payDate, setPayDate] = useState(todayISO());
  const [payMethod, setPayMethod] = useState("Bank transfer");
  const [pdfBusy, setPdfBusy] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuId(null);
        setConfirmId(null);
        setPayFor(null);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = data.invoices.filter((inv) => {
      if (q && !`${inv.number} ${inv.customer.name} ${inv.customer.email} ${inv.docType}`.toLowerCase().includes(q))
        return false;
      if (status && resolveStatus(inv) !== status) return false;
      if (from && inv.issueDate < from) return false;
      if (to && inv.issueDate > to) return false;
      return true;
    });
    const amount = (inv: (typeof data.invoices)[number]) => computeTotals(inv).totalMinor;
    list.sort((a, b) => {
      switch (sort) {
        case "date-asc":
          return a.issueDate.localeCompare(b.issueDate);
        case "amount-desc":
          return amount(b) - amount(a);
        case "amount-asc":
          return amount(a) - amount(b);
        default:
          return b.issueDate.localeCompare(a.issueDate) || b.createdAt - a.createdAt;
      }
    });
    return list;
  }, [data.invoices, query, status, from, to, sort]);

  const filtered = Boolean(query || status || from || to);
  const target = data.invoices.find((i) => i.id === confirmId) ?? null;
  const payInvoice = data.invoices.find((i) => i.id === payFor) ?? null;

  const resetFilters = () => {
    setQuery("");
    setStatus("");
    setFrom("");
    setTo("");
    setSort("date-desc");
  };

  const openPayment = (id: string) => {
    const inv = data.invoices.find((i) => i.id === id);
    if (!inv) return;
    setPayAmount(computeTotals(inv).balanceMinor / 100);
    setPayDate(todayISO());
    setPayFor(id);
    setMenuId(null);
  };

  const downloadPdf = async (id: string) => {
    const inv = data.invoices.find((i) => i.id === id);
    if (!inv) return;
    setPdfBusy(id);
    try {
      await generateInvoicePdf(inv, data.business);
      toast.success(`${inv.number} PDF downloaded`);
    } catch {
      toast.error("Could not generate the PDF");
    } finally {
      setPdfBusy(null);
      setMenuId(null);
    }
  };

  const duplicate = (id: string) => {
    const inv = data.invoices.find((i) => i.id === id);
    if (!inv) return;
    const copy = {
      ...inv,
      id: crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}`,
      number: `${inv.number}-COPY`,
      status: "draft" as const,
      payments: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    useApp.getState().upsertInvoice(copy);
    setMenuId(null);
    toast.success("Duplicated as a draft");
    router.push(`/app/invoices/${copy.id}`);
  };

  const convertible = (docType: string) =>
    docType === "quotation" || docType === "estimate" || docType === "proforma" || docType === "delivery_note";

  const convertToInvoice = (id: string) => {
    const inv = data.invoices.find((i) => i.id === id);
    if (!inv) return;
    const nums = data.invoices
      .map((i) => parseInt(i.number.replace(/\D/g, ""), 10))
      .filter((n) => Number.isFinite(n));
    const nextNumber = Math.max(data.settings.nextNumber, ...(nums.length ? nums : [0])) + 1;
    const number = `${data.settings.numberPrefix}${String(nextNumber).padStart(
      Math.max(1, data.settings.numberPadding),
      "0",
    )}`;
    const copy = {
      ...inv,
      id: uid(),
      docType: "invoice" as const,
      number,
      status: "draft" as const,
      payments: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    useApp.getState().upsertInvoice(copy);
    useApp.getState().setSettings({ nextNumber: nextNumber + 1 });
    setMenuId(null);
    toast.success(`${inv.number} converted to ${number}`);
    router.push(`/app/invoices/${copy.id}`);
  };

  const markPaid = (id: string) => {
    const inv = data.invoices.find((i) => i.id === id);
    if (!inv) return;
    const balance = computeTotals(inv).balanceMinor;
    if (balance > 0) {
      addPayment(id, {
        id: `${Date.now()}`,
        date: todayISO(),
        amount: balance / 100,
        method: "Bank transfer",
        note: "Marked as paid",
      });
    }
    setMenuId(null);
    toast.success(`${inv.number} marked as paid`);
  };

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-6 sm:px-6 lg:py-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="micro">Documents</p>
          <h1 className="mt-2 text-[24px] font-semibold tracking-[-0.025em] text-ink">Invoices</h1>
          <p className="mt-1 text-[13.5px] text-muted">
            {rows.length} of {data.invoices.length} document{data.invoices.length === 1 ? "" : "s"}
            {filtered ? " match your filters" : ""}.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => exportInvoicesCsv(rows)} disabled={rows.length === 0}>
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </Button>
          <Link
            href="/app/invoices/new"
            className="inline-flex h-9 items-center gap-2 rounded-[7px] bg-brand px-3.5 text-[13px] font-semibold text-white transition-colors hover:bg-brand-dark"
          >
            <FilePlus2 className="h-4 w-4" />
            New invoice
          </Link>
        </div>
      </div>

      {/* filters */}
      <div className="mt-6 flex flex-wrap items-end gap-3 rounded-[12px] border border-line bg-paper px-4 py-3.5">
        <label className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search number, customer or email…"
            className="pl-9"
            aria-label="Search invoices"
          />
        </label>
        <label className="w-[170px]">
          <span className="mb-1 block font-mono text-[9.5px] uppercase tracking-[0.1em] text-muted">Status</span>
          <Select value={status} onChange={(e) => setStatus(e.target.value as "" | PaymentStatus)}>
            <option value="">All statuses</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABELS[s]}
              </option>
            ))}
          </Select>
        </label>
        <label className="w-[150px]">
          <span className="mb-1 block font-mono text-[9.5px] uppercase tracking-[0.1em] text-muted">From</span>
          <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        </label>
        <label className="w-[150px]">
          <span className="mb-1 block font-mono text-[9.5px] uppercase tracking-[0.1em] text-muted">To</span>
          <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        </label>
        <label className="w-[170px]">
          <span className="mb-1 block font-mono text-[9.5px] uppercase tracking-[0.1em] text-muted">Sort</span>
          <Select value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>
            <option value="date-desc">Date · newest first</option>
            <option value="date-asc">Date · oldest first</option>
            <option value="amount-desc">Amount · high to low</option>
            <option value="amount-asc">Amount · low to high</option>
          </Select>
        </label>
        {filtered && (
          <Button variant="ghost" size="sm" onClick={resetFilters}>
            <X className="h-3.5 w-3.5" />
            Clear
          </Button>
        )}
      </div>

      {data.invoices.length === 0 ? (
        <div className="mt-6 rounded-[12px] border border-line bg-paper">
          <EmptyState
            icon={<FilePlus2 className="h-5 w-5" />}
            title="No invoices yet"
            description="Documents you create or duplicate are saved here automatically, with payment history and PDF export."
            action={
              <Link
                href="/app/invoices/new"
                className="inline-flex h-10 items-center gap-2 rounded-[7px] bg-brand px-4 text-[13px] font-semibold text-white hover:bg-brand-dark"
              >
                Create invoice
              </Link>
            }
          />
        </div>
      ) : rows.length === 0 ? (
        <div className="mt-6 rounded-[12px] border border-line bg-paper">
          <EmptyState
            icon={<SlidersHorizontal className="h-5 w-5" />}
            title="No documents match those filters"
            description="Try a wider date range, a different status, or clear the search."
            action={
              <Button variant="secondary" onClick={resetFilters}>
                Clear filters
              </Button>
            }
          />
        </div>
      ) : (
        <>
          {/* desktop table */}
          <div className="mt-6 hidden overflow-visible rounded-[12px] border border-line bg-paper md:block">
            <table className="w-full border-collapse">
              <thead>
                <tr className="border-b border-line">
                  {["Invoice", "Customer", "Issued", "Due", "Amount", "Status", ""].map((h, i) => (
                    <th
                      key={h + i}
                      className={cx(
                        "px-4 py-3 font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-muted",
                        i === 4 ? "text-right" : "text-left",
                      )}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((inv) => {
                  const t = computeTotals(inv);
                  const st = resolveStatus(inv);
                  return (
                    <tr key={inv.id} className="group border-b border-line-soft last:border-0 hover:bg-chrome">
                      <td className="px-4 py-3">
                        <Link
                          href={`/app/invoices/${inv.id}`}
                          className="font-mono text-[13px] font-medium text-ink hover:text-brand"
                        >
                          {inv.number}
                        </Link>
                        <span className="mt-0.5 block text-[11px] text-muted">{DOC_LABELS[inv.docType]}</span>
                      </td>
                      <td className="max-w-[240px] px-4 py-3">
                        <Link href={`/app/invoices/${inv.id}`} className="block truncate text-[13px] text-ink-soft hover:text-brand">
                          {inv.customer.name || "—"}
                        </Link>
                        {inv.customer.email && (
                          <span className="block truncate text-[11.5px] text-muted">{inv.customer.email}</span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-[12.5px] text-muted">
                        {formatDate(inv.issueDate, "dd MMM yy")}
                      </td>
                      <td
                        className={cx(
                          "whitespace-nowrap px-4 py-3 font-mono text-[12.5px]",
                          st === "overdue" ? "text-bad" : "text-muted",
                        )}
                      >
                        {inv.dueDate ? formatDate(inv.dueDate, "dd MMM yy") : "—"}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <span className="block font-mono text-[13.5px] font-semibold tnum text-ink">
                          {formatMoney(t.totalMinor, inv.currency)}
                        </span>
                        {t.balanceMinor > 0 && t.paidMinor > 0 && (
                          <span className="block font-mono text-[11px] text-warn">
                            due {formatMoney(t.balanceMinor, inv.currency)}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <StatusPill status={st} />
                      </td>
                      <td className="relative px-2 py-3 text-right">
                        <IconButton
                          label={`Actions for ${inv.number}`}
                          onClick={() => setMenuId(menuId === inv.id ? null : inv.id)}
                          aria-expanded={menuId === inv.id}
                        >
                          <MoreHorizontal className="h-4 w-4" />
                        </IconButton>
                        {menuId === inv.id && (
                          <>
                            <div className="fixed inset-0 z-30" onClick={() => setMenuId(null)} />
                            <div
                              ref={menuRef}
                              className="absolute right-2 top-11 z-40 w-52 overflow-hidden rounded-[10px] border border-line bg-paper py-1 text-left shadow-pop"
                            >
                              <MenuLink icon={Pencil} label="Edit" href={`/app/invoices/${inv.id}`} onClick={() => setMenuId(null)} />
                              {convertible(inv.docType) && (
                                <MenuItem
                                  icon={BadgeCheck}
                                  label="Convert to invoice"
                                  onClick={() => convertToInvoice(inv.id)}
                                />
                              )}
                              <MenuItem icon={Download} label={pdfBusy === inv.id ? "Generating…" : "Download PDF"} onClick={() => void downloadPdf(inv.id)} busy={pdfBusy === inv.id} />
                              <MenuItem icon={Copy} label="Duplicate" onClick={() => duplicate(inv.id)} />
                              {st !== "paid" && st !== "cancelled" && (
                                <MenuItem icon={BadgeCheck} label="Mark as paid" onClick={() => markPaid(inv.id)} />
                              )}
                              {st !== "paid" && st !== "cancelled" && st !== "draft" && (
                                <MenuItem icon={BadgeCheck} label="Record payment" onClick={() => openPayment(inv.id)} muted />
                              )}
                              <div className="my-1 border-t border-line" />
                              <MenuItem
                                icon={Trash2}
                                label="Delete"
                                danger
                                onClick={() => {
                                  setConfirmId(inv.id);
                                  setMenuId(null);
                                }}
                              />
                            </div>
                          </>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* mobile cards */}
          <div className="mt-6 space-y-3 md:hidden">
            {rows.map((inv) => {
              const t = computeTotals(inv);
              const st = resolveStatus(inv);
              return (
                <div key={inv.id} className="rounded-[12px] border border-line bg-paper p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Link href={`/app/invoices/${inv.id}`} className="font-mono text-[13.5px] font-semibold text-ink">
                        {inv.number}
                      </Link>
                      <p className="mt-0.5 truncate text-[13px] text-ink-soft">{inv.customer.name || "—"}</p>
                    </div>
                    <StatusPill status={st} />
                  </div>
                  <div className="mt-3 flex items-end justify-between gap-3 border-t border-line pt-3">
                    <div className="font-mono text-[11.5px] text-muted">
                      {formatDate(inv.issueDate, "dd MMM yy")}
                      {inv.dueDate ? ` → ${formatDate(inv.dueDate, "dd MMM yy")}` : ""}
                    </div>
                    <div className="text-right">
                      <div className="font-mono text-[15px] font-semibold tnum text-ink">
                        {formatMoney(t.totalMinor, inv.currency)}
                      </div>
                      {t.balanceMinor > 0 && t.paidMinor > 0 && (
                        <div className="font-mono text-[11px] text-warn">
                          due {formatMoney(t.balanceMinor, inv.currency)}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Link
                      href={`/app/invoices/${inv.id}`}
                      className="inline-flex h-8 items-center gap-1.5 rounded-[7px] border border-line px-3 text-[12.5px] font-medium text-ink hover:bg-faint"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </Link>
                    <Button size="sm" variant="secondary" onClick={() => void downloadPdf(inv.id)} loading={pdfBusy === inv.id}>
                      <Download className="h-3.5 w-3.5" />
                      PDF
                    </Button>
                    {st !== "paid" && st !== "cancelled" && (
                      <Button size="sm" variant="ghost" onClick={() => openPayment(inv.id)}>
                        Record payment
                      </Button>
                    )}
                    {convertible(inv.docType) && (
                      <Button size="sm" variant="ghost" onClick={() => convertToInvoice(inv.id)}>
                        <BadgeCheck className="h-3.5 w-3.5" />
                        Convert to invoice
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setConfirmId(inv.id);
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      <ConfirmDialog
        open={Boolean(target)}
        title="Delete this document?"
        message={
          <>
            <strong>{target?.number}</strong> and its payment history will be removed from this browser. This cannot be
            undone — export a backup first if you need it later.
          </>
        }
        confirmLabel="Delete invoice"
        onConfirm={() => {
          if (target) {
            removeInvoice(target.id);
            toast.success(`${target.number} deleted`);
          }
          setConfirmId(null);
        }}
        onCancel={() => setConfirmId(null)}
      />

      <Modal
        open={Boolean(payInvoice)}
        onClose={() => setPayFor(null)}
        title="Record payment"
        description={
          payInvoice
            ? `${payInvoice.number} · balance ${formatMoney(computeTotals(payInvoice).balanceMinor, payInvoice.currency)}`
            : undefined
        }
        footer={
          <>
            <Button variant="secondary" onClick={() => setPayFor(null)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                if (!payInvoice) return;
                if (payAmount <= 0) {
                  toast.error("Enter an amount greater than zero");
                  return;
                }
                addPayment(payInvoice.id, {
                  id: `${Date.now()}`,
                  date: payDate,
                  amount: payAmount,
                  method: payMethod,
                  note: "",
                });
                setPayFor(null);
                toast.success("Payment recorded");
              }}
            >
              Record payment
            </Button>
          </>
        }
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Amount">
            <NumberInput value={payAmount} onChange={setPayAmount} min={0} />
          </Field>
          <Field label="Date">
            <Input type="date" value={payDate} onChange={(e) => setPayDate(e.target.value)} />
          </Field>
          <Field label="Method" className="sm:col-span-2">
            <Select value={payMethod} onChange={(e) => setPayMethod(e.target.value)}>
              {["Bank transfer", "UPI", "Cash", "Cheque", "Card", "Wire transfer", "Other"].map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </Select>
          </Field>
        </div>
      </Modal>
    </div>
  );
}

function MenuItem({
  icon: Icon,
  label,
  onClick,
  danger,
  muted,
  busy,
}: {
  icon: typeof Copy;
  label: string;
  onClick: () => void;
  danger?: boolean;
  muted?: boolean;
  busy?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy}
      className={cx(
        "flex w-full items-center gap-2.5 px-3 py-2 text-[13px] transition-colors hover:bg-faint disabled:opacity-60",
        danger ? "text-bad" : muted ? "text-muted" : "text-ink-soft",
      )}
    >
      <Icon className="h-3.5 w-3.5" />
      {label}
    </button>
  );
}

function MenuLink({
  icon: Icon,
  label,
  href,
  onClick,
}: {
  icon: typeof Copy;
  label: string;
  href: string;
  onClick: () => void;
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className="flex w-full items-center gap-2.5 px-3 py-2 text-[13px] text-ink-soft transition-colors hover:bg-faint"
    >
      <Icon className="h-3.5 w-3.5" />
      {label}
    </Link>
  );
}
