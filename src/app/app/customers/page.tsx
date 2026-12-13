"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Download, Mail, Pencil, Phone, Plus, Search, Trash2, UserRound } from "lucide-react";
import { blankCustomer, useApp, uid } from "@/lib/store";
import { computeTotals, resolveStatus } from "@/lib/calc";
import { customerStats } from "@/lib/analytics";
import { formatDate, formatMoney, initials } from "@/lib/format";
import type { Customer } from "@/lib/types";
import { exportCustomersCsv } from "@/lib/exportService";
import { toast } from "@/components/ui/overlays";
import { ConfirmDialog, Modal } from "@/components/ui/overlays";
import { Button, EmptyState, Field, Input, StatusPill } from "@/components/ui/primitives";

const schema = z.object({
  name: z.string().min(1, "Customer name is required"),
  email: z
    .string()
    .refine((v) => v === "" || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v), "Enter a valid email address"),
  phone: z.string(),
  address: z.string(),
  city: z.string(),
  state: z.string(),
  country: z.string(),
  pincode: z.string(),
  gstin: z
    .string()
    .refine(
      (v) => v === "" || /^[0-9A-Za-z]{15}$/.test(v),
      "GSTIN is 15 characters (e.g. 29ABCDE1234F1Z5)",
    ),
});

type FormValues = z.infer<typeof schema>;

export default function CustomersPage() {
  const data = useApp((s) => s.data);
  const upsertCustomer = useApp((s) => s.upsertCustomer);
  const removeCustomer = useApp((s) => s.removeCustomer);

  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<Customer | null>(null);
  const [openForm, setOpenForm] = useState(false);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: blankCustomer() as unknown as FormValues,
  });

  const openNew = () => {
    setEditing(null);
    reset({ ...blankCustomer() });
    setOpenForm(true);
  };

  const openEdit = (c: Customer) => {
    setEditing(c);
    reset({ ...c });
    setOpenForm(true);
  };

  const onSubmit = (values: FormValues) => {
    const now = Date.now();
    const record: Customer = {
      ...(editing ?? blankCustomer()),
      ...values,
      id: editing?.id ?? uid(),
      createdAt: editing?.createdAt ?? now,
      updatedAt: now,
    };
    upsertCustomer(record);
    setOpenForm(false);
    toast.success(editing ? "Customer updated" : "Customer added");
  };

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.customers
      .map((c) => ({ customer: c, stats: customerStats(c, data.invoices) }))
      .filter(
        ({ customer }) =>
          !q ||
          `${customer.name} ${customer.email} ${customer.city} ${customer.gstin}`.toLowerCase().includes(q),
      )
      .sort((a, b) => b.stats.billedMinor - a.stats.billedMinor || a.customer.name.localeCompare(b.customer.name));
  }, [data.customers, data.invoices, query]);

  const detail = data.customers.find((c) => c.id === detailId) ?? null;
  const detailStats = detail ? customerStats(detail, data.invoices) : null;
  const detailInvoices = detail
    ? data.invoices
        .filter((i) => i.customerId === detail.id)
        .sort((a, b) => b.issueDate.localeCompare(a.issueDate))
    : [];
  const toDelete = data.customers.find((c) => c.id === confirmId) ?? null;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setDetailId(null);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-6 sm:px-6 lg:py-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="micro">Directory</p>
          <h1 className="mt-2 text-[24px] font-semibold tracking-[-0.025em] text-ink">Customers</h1>
          <p className="mt-1 text-[13.5px] text-muted">
            {data.customers.length} saved · billing totals from your stored invoices.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            disabled={data.customers.length === 0}
            onClick={() => exportCustomersCsv(data.invoices, data.customers)}
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </Button>
          <Button variant="primary" onClick={openNew}>
            <Plus className="h-4 w-4" />
            New customer
          </Button>
        </div>
      </div>

      <div className="mt-6 flex items-center gap-3 rounded-[12px] border border-line bg-paper px-4 py-3">
        <label className="relative w-full max-w-[380px]">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, city, GSTIN or email…"
            className="pl-9"
            aria-label="Search customers"
          />
        </label>
        <span className="ml-auto hidden font-mono text-[11px] uppercase tracking-[0.1em] text-muted sm:block">
          {rows.length} shown
        </span>
      </div>

      {data.customers.length === 0 ? (
        <div className="mt-6 rounded-[12px] border border-line bg-paper">
          <EmptyState
            icon={<UserRound className="h-5 w-5" />}
            title="No customers yet"
            description="Save the businesses and people you invoice. Their details, GSTIN and history stay in this browser."
            action={
              <Button variant="primary" onClick={openNew}>
                <Plus className="h-4 w-4" />
                Add first customer
              </Button>
            }
          />
        </div>
      ) : rows.length === 0 ? (
        <div className="mt-6 rounded-[12px] border border-line bg-paper">
          <EmptyState
            icon={<Search className="h-5 w-5" />}
            title="No customers match that search"
            description="Try a different name, city or GSTIN."
            action={
              <Button variant="secondary" onClick={() => setQuery("")}>
                Clear search
              </Button>
            }
          />
        </div>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-[12px] border border-line bg-paper scroll-thin">
          <table className="w-full min-w-[760px] border-collapse">
            <thead>
              <tr className="border-b border-line">
                {["Customer", "Contact", "Location", "Invoices", "Billed", "Outstanding", ""].map((h, i) => (
                  <th
                    key={h + i}
                    className={`px-4 py-3 font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-muted ${
                      i >= 3 && i <= 5 ? "text-right" : "text-left"
                    }`}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(({ customer, stats }) => (
                <tr key={customer.id} className="border-b border-line-soft last:border-0 hover:bg-chrome">
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => setDetailId(customer.id)}
                      className="flex items-center gap-3 text-left"
                    >
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-tint font-mono text-[11px] font-semibold text-brand-dark">
                        {initials(customer.name)}
                      </span>
                      <span>
                        <span className="block text-[13.5px] font-medium text-ink hover:text-brand">
                          {customer.name}
                        </span>
                        {customer.gstin && (
                          <span className="block font-mono text-[11px] text-muted">{customer.gstin}</span>
                        )}
                      </span>
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    {customer.email && (
                      <span className="block text-[12.5px] text-ink-soft">{customer.email}</span>
                    )}
                    {customer.phone && (
                      <span className="block font-mono text-[11.5px] text-muted">{customer.phone}</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-[12.5px] text-ink-soft">
                    {[customer.city, customer.state].filter(Boolean).join(", ") || "—"}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-[13px] tnum text-ink-soft">
                    {stats.invoiceCount}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right font-mono text-[13px] font-semibold tnum text-ink">
                    {stats.invoiceCount > 0
                      ? formatMoney(stats.billedMinor, dominantOf(data.invoices, customer.id))
                      : "—"}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right font-mono text-[13px] tnum">
                    <span className={stats.outstandingMinor > 0 ? "text-warn" : "text-ok"}>
                      {stats.invoiceCount > 0
                        ? formatMoney(stats.outstandingMinor, dominantOf(data.invoices, customer.id))
                        : "—"}
                    </span>
                  </td>
                  <td className="px-3 py-3 text-right">
                    <div className="flex justify-end gap-1">
                      <Button size="sm" variant="ghost" onClick={() => openEdit(customer)}>
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => setConfirmId(customer.id)}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ---------------------------------------------------------- form */}
      <Modal
        open={openForm}
        onClose={() => setOpenForm(false)}
        title={editing ? `Edit ${editing.name}` : "New customer"}
        description="Stored locally and reused on every invoice."
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpenForm(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={handleSubmit(onSubmit)} loading={isSubmitting}>
              {editing ? "Save changes" : "Add customer"}
            </Button>
          </>
        }
      >
        <form onSubmit={handleSubmit(onSubmit)} className="grid gap-3 sm:grid-cols-2">
          <Field label="Name" required className="sm:col-span-2">
            <Input
              {...register("name")}
              invalid={Boolean(errors.name)}
              placeholder="Nandi Foods Pvt Ltd"
              autoFocus
            />
            {errors.name && <span className="mt-1 block text-[11.5px] text-bad">{errors.name.message}</span>}
          </Field>
          <Field label="Email">
            <Input {...register("email")} type="email" invalid={Boolean(errors.email)} placeholder="accounts@company.in" />
            {errors.email && <span className="mt-1 block text-[11.5px] text-bad">{errors.email.message}</span>}
          </Field>
          <Field label="Phone">
            <Input {...register("phone")} placeholder="+91 98450 22119" />
          </Field>
          <Field label="Address" className="sm:col-span-2">
            <Input {...register("address")} placeholder="Unit 7, Peenya Industrial Area" />
          </Field>
          <Field label="City">
            <Input {...register("city")} />
          </Field>
          <Field label="PIN code">
            <Input {...register("pincode")} />
          </Field>
          <Field label="State">
            <Input {...register("state")} />
          </Field>
          <Field label="Country">
            <Input {...register("country")} />
          </Field>
          <Field label="GSTIN" hint="15 characters, optional" className="sm:col-span-2">
            <Input
              {...register("gstin")}
              className="font-mono uppercase"
              invalid={Boolean(errors.gstin)}
              placeholder="29AABCN4521K1ZP"
            />
            {errors.gstin && <span className="mt-1 block text-[11.5px] text-bad">{errors.gstin.message}</span>}
          </Field>
        </form>
      </Modal>

      {/* ---------------------------------------------------------- detail */}
      <Modal
        open={Boolean(detail)}
        onClose={() => setDetailId(null)}
        title={detail?.name ?? ""}
        description={detailStats ? `${detailStats.invoiceCount} documents on file` : undefined}
        size="lg"
        footer={
          <>
            {detail && (
              <Button variant="danger" onClick={() => { setConfirmId(detail.id); setDetailId(null); }}>
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </Button>
            )}
            <Button variant="secondary" onClick={() => setDetailId(null)}>
              Close
            </Button>
            {detail && (
              <Button variant="primary" onClick={() => openEdit(detail)}>
                <Pencil className="h-3.5 w-3.5" />
                Edit
              </Button>
            )}
          </>
        }
      >
        {detail && (
          <div className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-[8px] border border-line p-3.5">
                <p className="micro">Contact</p>
                <div className="mt-2 space-y-1.5 text-[13px] text-ink-soft">
                  <p className="flex items-center gap-2 break-all">
                    <Mail className="h-3.5 w-3.5 shrink-0 text-muted" />
                    {detail.email || "—"}
                  </p>
                  <p className="flex items-center gap-2">
                    <Phone className="h-3.5 w-3.5 shrink-0 text-muted" />
                    {detail.phone || "—"}
                  </p>
                </div>
              </div>
              <div className="rounded-[8px] border border-line p-3.5">
                <p className="micro">Billing address</p>
                <p className="mt-2 text-[13px] leading-relaxed text-ink-soft">
                  {detail.address && (
                    <>
                      {detail.address}
                      <br />
                    </>
                  )}
                  {[detail.city, detail.pincode].filter(Boolean).join(" - ")}
                  <br />
                  {[detail.state, detail.country].filter(Boolean).join(", ")}
                </p>
                {detail.gstin && (
                  <p className="mt-2 font-mono text-[12px] text-ink">GSTIN {detail.gstin}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-px overflow-hidden rounded-[8px] border border-line bg-line">
              <div className="bg-paper p-3.5 text-center">
                <p className="font-mono text-[19px] font-semibold tnum text-ink">{detailStats?.invoiceCount ?? 0}</p>
                <p className="mt-1 font-mono text-[9.5px] uppercase tracking-[0.1em] text-muted">Documents</p>
              </div>
              <div className="bg-paper p-3.5 text-center">
                <p className="font-mono text-[19px] font-semibold tnum text-brand">
                  {formatMoney(detailStats?.billedMinor ?? 0, dominantOf(data.invoices, detail.id))}
                </p>
                <p className="mt-1 font-mono text-[9.5px] uppercase tracking-[0.1em] text-muted">Billed</p>
              </div>
              <div className="bg-paper p-3.5 text-center">
                <p
                  className={`font-mono text-[19px] font-semibold tnum ${
                    (detailStats?.outstandingMinor ?? 0) > 0 ? "text-warn" : "text-ok"
                  }`}
                >
                  {formatMoney(detailStats?.outstandingMinor ?? 0, dominantOf(data.invoices, detail.id))}
                </p>
                <p className="mt-1 font-mono text-[9.5px] uppercase tracking-[0.1em] text-muted">Outstanding</p>
              </div>
            </div>

            <div>
              <p className="micro mb-2">Invoice history</p>
              {detailInvoices.length === 0 ? (
                <p className="rounded-[8px] border border-dashed border-line px-4 py-6 text-center text-[13px] text-muted">
                  No documents for this customer yet.
                </p>
              ) : (
                <ul className="divide-y divide-line rounded-[8px] border border-line">
                  {detailInvoices.map((inv) => {
                    const t = computeTotals(inv);
                    return (
                      <li key={inv.id} className="flex items-center gap-3 px-3.5 py-2.5">
                        <Link
                          href={`/app/invoices/${inv.id}`}
                          className="font-mono text-[12.5px] font-medium text-ink hover:text-brand"
                        >
                          {inv.number}
                        </Link>
                        <span className="font-mono text-[11.5px] text-muted">{formatDate(inv.issueDate)}</span>
                        <span className="ml-auto">
                          <StatusPill status={resolveStatus(inv)} />
                        </span>
                        <span className="w-[110px] shrink-0 text-right font-mono text-[13px] font-semibold tnum">
                          {formatMoney(t.totalMinor, inv.currency)}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Delete this customer?"
        message={
          <>
            <strong>{toDelete?.name}</strong> will be removed from your directory. Existing invoices keep their billing
            snapshot, but you will no longer be able to link new invoices to this customer.
          </>
        }
        confirmLabel="Delete customer"
        onConfirm={() => {
          if (toDelete) {
            removeCustomer(toDelete.id);
            toast.success(`${toDelete.name} deleted`);
          }
          setConfirmId(null);
        }}
        onCancel={() => setConfirmId(null)}
      />
    </div>
  );
}

function dominantOf(invoices: { customerId: string; currency: string }[], customerId: string): string {
  const mine = invoices.filter((i) => i.customerId === customerId);
  return mine[0]?.currency ?? "INR";
}


