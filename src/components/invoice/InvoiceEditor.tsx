"use client";

import { useMemo, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ChevronDown,
  Copy,
  Download,
  Package,
  Plus,
  Save,
  Trash2,
  UserPlus,
} from "lucide-react";
import { cx } from "@/lib/cn";
import { useApp, useDraft, blankCustomer, blankItem, uid } from "@/lib/store";
import { computeLine, computeTotals, resolveStatus } from "@/lib/calc";
import { CURRENCIES, formatDate, formatMoney, todayISO } from "@/lib/format";
import { TAX_RATES, UNITS, DOC_LABELS, type DocType, type LineItem, type TemplateId } from "@/lib/types";
import { generateInvoicePdf } from "@/lib/pdf";
import { Modal, toast } from "@/components/ui/overlays";
import {
  Badge,
  Button,
  Field,
  IconButton,
  Input,
  NumberInput,
  Panel,
  Segmented,
  Select,
  StatusPill,
  Textarea,
  Toggle,
} from "@/components/ui/primitives";
import { PreviewPane } from "./PreviewPane";
import { TEMPLATES, ACCENT_SWATCHES, FONT_OPTIONS } from "@/components/templates";

const DOC_TYPES: { value: DocType; label: string }[] = [
  { value: "invoice", label: "Tax Invoice" },
  { value: "quotation", label: "Quotation" },
  { value: "estimate", label: "Estimate" },
  { value: "proforma", label: "Proforma Invoice" },
  { value: "receipt", label: "Receipt" },
  { value: "credit_note", label: "Credit Note" },
  { value: "delivery_note", label: "Delivery Note" },
];

export function InvoiceEditor({ mode }: { mode: "create" | "edit" }) {
  const router = useRouter();
  const draft = useDraft((s) => s.draft);
  const dirty = useDraft((s) => s.dirty);
  const patch = useDraft((s) => s.patch);
  const setItems = useDraft((s) => s.setItems);
  const markSaved = useDraft((s) => s.markSaved);
  const data = useApp((s) => s.data);
  const upsertInvoice = useApp((s) => s.upsertInvoice);
  const upsertCustomer = useApp((s) => s.upsertCustomer);
  const removeInvoice = useApp((s) => s.removeInvoice);
  const setSettings = useApp((s) => s.setSettings);

  const [tab, setTab] = useState<"edit" | "preview">("edit");
  const [open, setOpen] = useState<Record<string, boolean>>({
    A: true, B: true, C: true, D: true, E: false, F: false,
  });
  const [showErrors, setShowErrors] = useState(false);
  const [productPicker, setProductPicker] = useState(false);
  const [newCustomer, setNewCustomer] = useState(false);
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [payAmount, setPayAmount] = useState(0);
  const [payDate, setPayDate] = useState(todayISO());
  const [payMethod, setPayMethod] = useState("Bank transfer");
  const [pdfBusy, setPdfBusy] = useState(false);

  const totals = useMemo(() => (draft ? computeTotals(draft) : null), [draft]);

  if (!draft || !totals) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-[13px] text-muted">
        Preparing the editor…
      </div>
    );
  }

  const business = data.business;
  const errors = validate(draft);
  const show = showErrors && errors.length > 0;

  const save = () => {
    if (errors.length) {
      setShowErrors(true);
      toast.error(errors[0]);
      return;
    }
    upsertInvoice(draft);
    markSaved();
    if (mode === "create") {
      const nums = data.invoices
        .map((i) => parseInt(i.number.replace(/\D/g, ""), 10))
        .filter((n) => Number.isFinite(n));
      setSettings({ nextNumber: Math.max(data.settings.nextNumber, ...nums, 0) + 1 });
      toast.success(`${draft.number} saved`);
      router.push(`/app/invoices/${draft.id}`);
    } else {
      toast.success("Changes saved");
    }
  };

  const downloadPdf = async () => {
    if (errors.length) {
      setShowErrors(true);
      toast.error(errors[0]);
      return;
    }
    setPdfBusy(true);
    try {
      await generateInvoicePdf(draft, business);
      toast.success("PDF downloaded");
    } catch {
      toast.error("Could not generate the PDF");
    } finally {
      setPdfBusy(false);
    }
  };

  const duplicate = () => {
    const copy = {
      ...draft,
      id: uid(),
      number: `${draft.number}-COPY`,
      status: "draft" as const,
      payments: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    upsertInvoice(copy);
    toast.success("Duplicated as a draft");
    router.push(`/app/invoices/${copy.id}`);
  };

  const updateItem = (id: string, patchItem: Partial<LineItem>) =>
    setItems(draft.items.map((i) => (i.id === id ? { ...i, ...patchItem } : i)));

  const addProductToItems = (p: { name: string; description: string; hsn: string; unit: string; price: number; taxRate: number }) => {
    setItems([
      ...draft.items,
      {
        id: uid(),
        description: p.description || p.name,
        hsn: p.hsn,
        qty: 1,
        unit: p.unit,
        rate: p.price,
        discountPct: 0,
        taxRate: p.taxRate,
      },
    ]);
    setProductPicker(false);
    toast.info(`${p.name} added`);
  };

  const editor = (
    <div className="relative pl-9">
      <div className="absolute bottom-2 left-[13px] top-2 w-px bg-line" aria-hidden="true" />

      {/* ---------------------------------------------------------- A */}
      <Section
        letter="A"
        title="Business details"
        hint="Saved across every document"
        open={open.A}
        onToggle={() => setOpen((o) => ({ ...o, A: !o.A }))}
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Business name" className="sm:col-span-2">
            <Input
              value={business.name}
              onChange={(e) => useApp.getState().setBusiness({ name: e.target.value })}
              placeholder="Meera Studio"
            />
          </Field>
          <Field label="Email">
            <Input
              type="email"
              value={business.email}
              onChange={(e) => useApp.getState().setBusiness({ email: e.target.value })}
              placeholder="hello@studio.in"
            />
          </Field>
          <Field label="Phone">
            <Input
              value={business.phone}
              onChange={(e) => useApp.getState().setBusiness({ phone: e.target.value })}
              placeholder="+91 98450 22119"
            />
          </Field>
          <Field label="Address" className="sm:col-span-2">
            <Input
              value={business.address}
              onChange={(e) => useApp.getState().setBusiness({ address: e.target.value })}
              placeholder="4th Floor, 12th Main, Indiranagar"
            />
          </Field>
          <Field label="City">
            <Input value={business.city} onChange={(e) => useApp.getState().setBusiness({ city: e.target.value })} />
          </Field>
          <Field label="PIN code">
            <Input value={business.pincode} onChange={(e) => useApp.getState().setBusiness({ pincode: e.target.value })} />
          </Field>
          <Field label="State">
            <Input value={business.state} onChange={(e) => useApp.getState().setBusiness({ state: e.target.value })} />
          </Field>
          <Field label="Country">
            <Input value={business.country} onChange={(e) => useApp.getState().setBusiness({ country: e.target.value })} />
          </Field>
          <Field label="GSTIN" hint="optional">
            <Input
              value={business.gstin}
              onChange={(e) => useApp.getState().setBusiness({ gstin: e.target.value.toUpperCase() })}
              placeholder="29ABCDE1234F1Z5"
              className="font-mono"
            />
          </Field>
          <Field label="Website" hint="optional">
            <Input
              value={business.website}
              onChange={(e) => useApp.getState().setBusiness({ website: e.target.value })}
              placeholder="studio.in"
            />
          </Field>
          <Field label="Logo" hint="stored in your browser" className="sm:col-span-2">
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-[7px] border border-line bg-paper px-3.5 text-[13px] font-medium text-ink transition-colors hover:bg-faint">
                <Plus className="h-3.5 w-3.5" />
                Upload logo
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    if (file.size > 700_000) {
                      toast.error("Please pick a logo under 700 KB");
                      return;
                    }
                    const reader = new FileReader();
                    reader.onload = () =>
                      useApp.getState().setBusiness({ logoDataUrl: String(reader.result) });
                    reader.readAsDataURL(file);
                  }}
                />
              </label>
              {business.logoDataUrl ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={business.logoDataUrl} alt="Business logo" className="h-9 max-w-[120px] rounded border border-line bg-white object-contain p-1" />
                  <Button size="sm" variant="ghost" onClick={() => useApp.getState().setBusiness({ logoDataUrl: "" })}>
                    Remove
                  </Button>
                </>
              ) : (
                <span className="text-[12px] text-muted">No logo — your initials are used instead.</span>
              )}
            </div>
          </Field>
        </div>
        <div className="mt-3 flex justify-end">
          <Linkish href="/app/settings" label="Open full business settings" />
        </div>
      </Section>

      {/* ---------------------------------------------------------- B */}
      <Section
        letter="B"
        title="Customer details"
        hint="Pick a saved customer or type a new one"
        open={open.B}
        onToggle={() => setOpen((o) => ({ ...o, B: !o.B }))}
        badge={draft.customer.name ? "ok" : "warn"}
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Saved customer" className="sm:col-span-2">
            <Select
              value={draft.customerId}
              onChange={(e) => {
                const id = e.target.value;
                if (id === "__new") {
                  setNewCustomer(true);
                  patch({ customerId: "" });
                  return;
                }
                const c = data.customers.find((x) => x.id === id);
                if (c) {
                  setNewCustomer(false);
                  patch({
                    customerId: c.id,
                    customer: {
                      name: c.name, email: c.email, phone: c.phone, address: c.address,
                      city: c.city, state: c.state, country: c.country, pincode: c.pincode, gstin: c.gstin,
                    },
                  });
                }
              }}
            >
              <option value="">— None, type details below —</option>
              {data.customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                  {c.city ? ` · ${c.city}` : ""}
                </option>
              ))}
              <option value="__new">＋ Add new customer…</option>
            </Select>
          </Field>

          <Field label="Customer name" required>
            <Input
              value={draft.customer.name}
              onChange={(e) => patch({ customer: { ...draft.customer, name: e.target.value } })}
              placeholder="Nandi Foods Pvt Ltd"
              invalid={show && !draft.customer.name}
            />
          </Field>
          <Field label="Email">
            <Input
              type="email"
              value={draft.customer.email}
              onChange={(e) => patch({ customer: { ...draft.customer, email: e.target.value } })}
              placeholder="accounts@company.in"
            />
          </Field>
          <Field label="Phone">
            <Input
              value={draft.customer.phone}
              onChange={(e) => patch({ customer: { ...draft.customer, phone: e.target.value } })}
            />
          </Field>
          <Field label="GSTIN" hint="optional">
            <Input
              value={draft.customer.gstin}
              onChange={(e) => patch({ customer: { ...draft.customer, gstin: e.target.value.toUpperCase() } })}
              placeholder="29AABCN4521K1ZP"
              className="font-mono"
            />
          </Field>
          <Field label="Address" className="sm:col-span-2">
            <Input
              value={draft.customer.address}
              onChange={(e) => patch({ customer: { ...draft.customer, address: e.target.value } })}
              placeholder="Unit 7, Peenya Industrial Area"
            />
          </Field>
          <Field label="City">
            <Input
              value={draft.customer.city}
              onChange={(e) => patch({ customer: { ...draft.customer, city: e.target.value } })}
            />
          </Field>
          <Field label="PIN code">
            <Input
              value={draft.customer.pincode}
              onChange={(e) => patch({ customer: { ...draft.customer, pincode: e.target.value } })}
            />
          </Field>
          <Field label="State">
            <Input
              value={draft.customer.state}
              onChange={(e) => patch({ customer: { ...draft.customer, state: e.target.value } })}
            />
          </Field>
          <Field label="Country">
            <Input
              value={draft.customer.country}
              onChange={(e) => patch({ customer: { ...draft.customer, country: e.target.value } })}
            />
          </Field>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="secondary"
            disabled={!draft.customer.name}
            onClick={() => {
              const c = { ...blankCustomer(), ...draft.customer };
              upsertCustomer(c);
              patch({ customerId: c.id });
              toast.success("Customer saved to your list");
            }}
          >
            <UserPlus className="h-3.5 w-3.5" />
            Save customer
          </Button>
          {draft.customerId && (
            <span className="text-[12px] text-muted">
              Linked to a saved customer — edits here stay on this invoice only.
            </span>
          )}
          {newCustomer && !draft.customerId && (
            <span className="text-[12px] text-brand">Enter the new customer’s details above.</span>
          )}
        </div>
      </Section>

      {/* ---------------------------------------------------------- C */}
      <Section
        letter="C"
        title="Invoice information"
        hint="Number, dates and currency"
        open={open.C}
        onToggle={() => setOpen((o) => ({ ...o, C: !o.C }))}
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Document type" className="sm:col-span-2">
            <div className="flex flex-wrap gap-1.5">
              {DOC_TYPES.map((d) => (
                <button
                  key={d.value}
                  type="button"
                  onClick={() => patch({ docType: d.value })}
                  className={cx(
                    "rounded-[6px] border px-2.5 py-1.5 text-[12px] font-medium transition-colors",
                    draft.docType === d.value
                      ? "border-brand bg-brand-tint text-brand-dark"
                      : "border-line bg-paper text-ink-soft hover:bg-faint",
                  )}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </Field>
          <Field label="Number" required>
            <Input
              value={draft.number}
              onChange={(e) => patch({ number: e.target.value })}
              className="font-mono"
              invalid={show && !draft.number.trim()}
            />
          </Field>
          <Field label="Purchase order" hint="optional">
            <Input value={draft.poNumber} onChange={(e) => patch({ poNumber: e.target.value })} className="font-mono" />
          </Field>
          <Field label="Issue date" required>
            <Input type="date" value={draft.issueDate} onChange={(e) => patch({ issueDate: e.target.value })} />
          </Field>
          <Field label="Due date">
            <Input type="date" value={draft.dueDate} onChange={(e) => patch({ dueDate: e.target.value })} />
          </Field>
          <Field label="Payment terms">
            <Input
              value={draft.paymentTerms}
              onChange={(e) => patch({ paymentTerms: e.target.value })}
              placeholder="Due within 15 days"
            />
          </Field>
          <Field label="Currency">
            <Select value={draft.currency} onChange={(e) => patch({ currency: e.target.value })}>
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code} — {c.label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Place of supply">
            <Input
              value={draft.placeOfSupply}
              onChange={(e) => patch({ placeOfSupply: e.target.value })}
              placeholder="Karnataka"
            />
          </Field>
          <Field label="Status" hint="paid / overdue are derived">
            <div className="flex items-center gap-2">
              <Select
                className="flex-1"
                value={draft.status}
                onChange={(e) => patch({ status: e.target.value as typeof draft.status })}
              >
                <option value="draft">Draft</option>
                <option value="unpaid">Unpaid</option>
                <option value="paid">Paid</option>
                <option value="cancelled">Cancelled</option>
              </Select>
              <StatusPill status={resolveStatus(draft)} />
            </div>
          </Field>
        </div>
      </Section>

      {/* ---------------------------------------------------------- D */}
      <Section
        letter="D"
        title="Products and services"
        hint={`${draft.items.length} line item${draft.items.length === 1 ? "" : "s"}`}
        open={open.D}
        onToggle={() => setOpen((o) => ({ ...o, D: !o.D }))}
        badge={draft.items.some((i) => i.description) ? "ok" : "warn"}
        action={
          <Button size="sm" variant="secondary" onClick={() => setProductPicker(true)}>
            <Package className="h-3.5 w-3.5" />
            Saved products
          </Button>
        }
      >
        <div className="space-y-3">
          {draft.items.map((item, idx) => {
            const lineTotal = computeLine(item, draft.taxMode).totalMinor;
            return (
              <div key={item.id} className="rounded-[10px] border border-line bg-paper">
                <div className="flex items-center gap-3 border-b border-line px-3 py-2">
                  <span className="font-mono text-[11px] text-muted tnum">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <span className="ml-auto font-mono text-[13px] font-semibold tnum text-ink">
                    {formatMoney(lineTotal, draft.currency)}
                  </span>
                  <IconButton
                    label="Remove line"
                    onClick={() => setItems(draft.items.filter((i) => i.id !== item.id))}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </IconButton>
                </div>
                <div className="space-y-2.5 p-3">
                  <input
                    value={item.description}
                    onChange={(e) => updateItem(item.id, { description: e.target.value })}
                    placeholder="Describe the work, product or service…"
                    aria-label={`Item ${idx + 1} description`}
                    className="w-full rounded-[7px] border border-transparent bg-transparent px-1 py-1 text-[13.5px] font-medium text-ink outline-none transition-colors placeholder:text-[#9aa1ab] hover:border-line focus:border-brand focus:bg-paper"
                  />
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
                    <MiniField label="Qty">
                      <NumberInput
                        value={item.qty}
                        precision={2}
                        onChange={(v) => updateItem(item.id, { qty: v })}
                        min={0}
                      />
                    </MiniField>
                    <MiniField label="Unit">
                      <Select value={item.unit} onChange={(e) => updateItem(item.id, { unit: e.target.value })}>
                        {UNITS.map((u) => (
                          <option key={u} value={u}>
                            {u}
                          </option>
                        ))}
                      </Select>
                    </MiniField>
                    <MiniField label="Rate">
                      <NumberInput
                        value={item.rate}
                        onChange={(v) => updateItem(item.id, { rate: v })}
                        min={0}
                      />
                    </MiniField>
                    <MiniField label="Disc %">
                      <NumberInput
                        value={item.discountPct}
                        precision={1}
                        onChange={(v) => updateItem(item.id, { discountPct: Math.min(100, Math.max(0, v)) })}
                        min={0}
                        max={100}
                      />
                    </MiniField>
                    <MiniField label="Tax %">
                      <Select
                        value={String(item.taxRate)}
                        onChange={(e) => updateItem(item.id, { taxRate: Number(e.target.value) })}
                        disabled={draft.taxMode === "none"}
                      >
                        {TAX_RATES.map((r) => (
                          <option key={r} value={r}>
                            {r === 0 ? "0 (nil)" : `${r}%`}
                          </option>
                        ))}
                      </Select>
                    </MiniField>
                    <MiniField label="HSN/SAC">
                      <Input
                        value={item.hsn}
                        onChange={(e) => updateItem(item.id, { hsn: e.target.value })}
                        placeholder="998391"
                        className="font-mono"
                      />
                    </MiniField>
                  </div>
                </div>
              </div>
            );
          })}

          {draft.items.length === 0 && (
            <div className="rounded-[10px] border border-dashed border-line bg-paper px-4 py-8 text-center">
              <p className="text-[13px] text-muted">No line items yet.</p>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" onClick={() => setItems([...draft.items, blankItem(data.settings.defaultTaxRate)])}>
              <Plus className="h-3.5 w-3.5" />
              Add item
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setProductPicker(true)}>
              <Package className="h-3.5 w-3.5" />
              From saved products
            </Button>
          </div>
        </div>
      </Section>

      {/* ---------------------------------------------------------- E */}
      <Section
        letter="E"
        title="Tax, charges and payments"
        hint="GST mode, discounts, shipping, payments"
        open={open.E}
        onToggle={() => setOpen((o) => ({ ...o, E: !o.E }))}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <p className="micro mb-2">Pricing</p>
            <Segmented
              value={draft.taxMode}
              onChange={(v) => patch({ taxMode: v })}
              options={[
                { value: "none", label: "No tax" },
                { value: "exclusive", label: "GST added" },
                { value: "inclusive", label: "GST included" },
              ]}
            />
            <p className="mt-2 text-[11.5px] leading-relaxed text-muted">
              Tax-free invoices are fully supported. Prices are entered {draft.taxMode === "inclusive" ? "with" : "without"} tax.
            </p>
          </div>
          <div>
            <p className="micro mb-2">Supply type</p>
            <Segmented
              value={draft.supplyType}
              onChange={(v) => patch({ supplyType: v })}
              options={[
                { value: "intrastate", label: "Intra-state · CGST + SGST" },
                { value: "interstate", label: "Inter-state · IGST" },
              ]}
            />
            <p className="mt-2 text-[11.5px] leading-relaxed text-muted">
              {draft.supplyType === "interstate"
                ? "IGST is charged on the full taxable value."
                : "Tax is split equally into CGST and SGST."}
            </p>
          </div>

          <Field label="Overall discount %" hint="applies across items">
            <NumberInput
              value={draft.overallDiscountPct}
              precision={1}
              min={0}
              max={100}
              onChange={(v) => patch({ overallDiscountPct: Math.min(100, Math.max(0, v)) })}
            />
          </Field>
          <Field label="Shipping charges">
            <NumberInput value={draft.shipping} onChange={(v) => patch({ shipping: Math.max(0, v) })} min={0} />
          </Field>
          <Field label="Additional charge label" hint="optional">
            <Input
              value={draft.extraLabel}
              onChange={(e) => patch({ extraLabel: e.target.value })}
              placeholder="Courier & printing"
            />
          </Field>
          <Field label="Additional charge amount">
            <NumberInput value={draft.extraAmount} onChange={(v) => patch({ extraAmount: Math.max(0, v) })} min={0} />
          </Field>

          <div className="sm:col-span-2 border-t border-line pt-4">
            <Toggle
              checked={draft.reverseCharge}
              onChange={(v) => patch({ reverseCharge: v })}
              label="Reverse charge applies"
              description="Shown on the document as a reverse-charge indicator. Confirm applicability with your tax adviser."
            />
          </div>

          <div className="sm:col-span-2 border-t border-line pt-4">
            <div className="flex items-center justify-between gap-3">
              <p className="micro">Payments received</p>
              <Button size="sm" variant="secondary" onClick={() => { setPayAmount(totals.balanceMinor / 100); setPaymentOpen(true); }}>
                <Plus className="h-3.5 w-3.5" />
                Record payment
              </Button>
            </div>
            {draft.payments.length === 0 ? (
              <p className="mt-3 text-[12.5px] text-muted">
                Nothing recorded yet — balance due {formatMoney(totals.totalMinor, draft.currency)}.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-line rounded-[8px] border border-line">
                {draft.payments.map((p) => (
                  <li key={p.id} className="flex items-center gap-3 px-3 py-2.5 text-[13px]">
                    <span className="font-mono text-[12px] text-muted">{formatDate(p.date)}</span>
                    <span className="truncate">{p.method}</span>
                    <span className="ml-auto font-mono tnum font-semibold">
                      {formatMoney(Math.round(p.amount * 100), draft.currency)}
                    </span>
                    <IconButton
                      label="Remove payment"
                      onClick={() =>
                        patch({ payments: draft.payments.filter((x) => x.id !== p.id) })
                      }
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </IconButton>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </Section>

      {/* ---------------------------------------------------------- F */}
      <Section
        letter="F"
        title="Template and notes"
        hint="Layout, accent, notes and terms"
        open={open.F}
        onToggle={() => setOpen((o) => ({ ...o, F: !o.F }))}
      >
        <div className="space-y-4">
          <div>
            <p className="micro mb-2">Template</p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {TEMPLATES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => patch({ template: t.id as TemplateId })}
                  className={cx(
                    "rounded-[8px] border px-2.5 py-2 text-left transition-colors",
                    draft.template === t.id
                      ? "border-brand bg-brand-tint"
                      : "border-line bg-paper hover:bg-faint",
                  )}
                >
                  <span className="block text-[12px] font-semibold leading-tight text-ink">{t.name}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <p className="micro mb-2">Accent colour</p>
              <div className="flex flex-wrap gap-2">
                {ACCENT_SWATCHES.map((c) => (
                  <button
                    key={c}
                    type="button"
                    aria-label={`Accent ${c}`}
                    onClick={() => patch({ accent: c })}
                    className={cx(
                      "h-7 w-7 rounded-full border-2 transition-transform hover:scale-110",
                      draft.accent === c ? "border-ink" : "border-transparent",
                    )}
                    style={{ background: c }}
                  />
                ))}
                <label className="flex h-7 cursor-pointer items-center gap-1.5 rounded-full border border-line px-2 text-[11px] text-muted">
                  Custom
                  <input
                    type="color"
                    value={draft.accent}
                    onChange={(e) => patch({ accent: e.target.value })}
                    className="h-5 w-5 cursor-pointer border-0 bg-transparent p-0"
                  />
                </label>
              </div>
            </div>
            <div>
              <p className="micro mb-2">Typeface</p>
              <Select value={draft.font} onChange={(e) => patch({ font: e.target.value })}>
                {FONT_OPTIONS.map((f) => (
                  <option key={f.value} value={f.value}>
                    {f.label}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <Field label="Notes" hint="shown on the document">
            <Textarea
              rows={3}
              value={draft.notes}
              onChange={(e) => patch({ notes: e.target.value })}
              placeholder="Thank you for your business."
            />
          </Field>
          <Field label="Terms & conditions">
            <Textarea
              rows={3}
              value={draft.terms}
              onChange={(e) => patch({ terms: e.target.value })}
              placeholder="Payment is due within the stated terms…"
            />
          </Field>
          <Field label="Payment instructions">
            <Textarea
              rows={2}
              value={draft.paymentInstructions}
              onChange={(e) => patch({ paymentInstructions: e.target.value })}
              placeholder="UPI: yourname@bank"
            />
          </Field>
        </div>
      </Section>

      {/* ---------------------------------------------------- totals summary */}
      <div className="mt-6 rounded-[10px] border border-line bg-paper p-4">
        <div className="space-y-2 text-[13px]">
          <SummaryRow label="Subtotal" value={formatMoney(totals.subtotalMinor, draft.currency)} />
          {totals.discountTotalMinor > 0 && (
            <SummaryRow
              label="Discounts"
              value={`− ${formatMoney(totals.discountTotalMinor, draft.currency)}`}
            />
          )}
          {totals.taxMinor > 0 && (
            <SummaryRow
              label={draft.supplyType === "interstate" ? "IGST" : "CGST + SGST"}
              value={formatMoney(totals.taxMinor, draft.currency)}
            />
          )}
          {(totals.shippingMinor > 0 || totals.extraMinor > 0) && (
            <SummaryRow
              label="Shipping & extra"
              value={formatMoney(totals.shippingMinor + totals.extraMinor, draft.currency)}
            />
          )}
          <div className="flex items-baseline justify-between border-t border-line pt-2.5">
            <span className="micro">Total {draft.currency}</span>
            <span className="font-mono text-[20px] font-bold tnum" style={{ color: draft.accent }}>
              {formatMoney(totals.totalMinor, draft.currency)}
            </span>
          </div>
          {totals.paidMinor > 0 && (
            <>
              <SummaryRow label="Paid" value={`− ${formatMoney(totals.paidMinor, draft.currency)}`} tone="ok" />
              <SummaryRow label="Balance due" value={formatMoney(totals.balanceMinor, draft.currency)} strong />
            </>
          )}
        </div>
      </div>

      {show && (
        <div className="mt-4 flex items-start gap-2.5 rounded-[8px] border border-[#f6d2d2] bg-[#fdecec] px-3.5 py-3 text-[12.5px] text-[#b91c1c]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <p className="font-semibold">Fix before saving:</p>
            <ul className="mt-1 list-inside list-disc space-y-0.5">
              {errors.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="flex min-h-[calc(100vh-56px)] flex-col">
      {/* editor header */}
      <div className="sticky top-14 z-10 border-b border-line bg-paper/95 backdrop-blur">
        <div className="flex flex-wrap items-center gap-3 px-4 py-3 sm:px-6">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="truncate font-mono text-[15px] font-semibold tracking-tight text-ink">
                {draft.number || "Untitled"}
              </h1>
              <Badge tone={draft.status === "draft" ? "neutral" : "brand"}>
                {DOC_LABELS[draft.docType]}
              </Badge>
              {dirty && <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-warn">unsaved</span>}
            </div>
            <p className="mt-0.5 truncate text-[12.5px] text-muted">
              {draft.customer.name || "No customer yet"} · {formatDate(draft.issueDate)}
            </p>
          </div>

          <div className="ml-auto flex flex-wrap items-center gap-2">
            {mode === "edit" && (
              <Button size="sm" variant="ghost" onClick={duplicate}>
                <Copy className="h-3.5 w-3.5" />
                Duplicate
              </Button>
            )}
            <Button size="sm" variant="secondary" onClick={downloadPdf} loading={pdfBusy}>
              <Download className="h-3.5 w-3.5" />
              Download PDF
            </Button>
            <Button size="sm" variant="primary" onClick={save}>
              <Save className="h-3.5 w-3.5" />
              {mode === "create" ? "Save invoice" : "Save changes"}
            </Button>
          </div>
        </div>

        {/* mobile tabs */}
        <div className="flex gap-1 border-t border-line px-4 pb-2 pt-2 lg:hidden">
          <Segmented
            value={tab}
            onChange={setTab}
            options={[
              { value: "edit", label: "Editor" },
              { value: "preview", label: "Preview" },
            ]}
          />
        </div>
      </div>

      {/* body */}
      <div className="grid flex-1 lg:grid-cols-[minmax(0,1fr)_minmax(430px,0.92fr)]">
        <div className={cx("px-4 py-6 sm:px-6", tab === "preview" && "hidden lg:block")}>
          <div className="mx-auto max-w-[720px]">{editor}</div>
        </div>
        <div
          className={cx(
            "h-[calc(100vh-150px)] border-l border-line lg:sticky lg:top-[112px] lg:h-[calc(100vh-112px)]",
            tab === "edit" && "hidden lg:block",
          )}
        >
          <PreviewPane inv={draft} business={business} />
        </div>
      </div>

      {/* product picker */}
      <Modal
        open={productPicker}
        onClose={() => setProductPicker(false)}
        title="Add a saved product or service"
        description="Your rate card — SKU, HSN/SAC, unit and default tax travel with the item."
      >
        {data.products.length === 0 ? (
          <div className="py-6 text-center">
            <p className="text-[13px] text-muted">No saved products yet.</p>
            <Button className="mt-4" size="sm" onClick={() => router.push("/app/products")}>
              Add products
            </Button>
          </div>
        ) : (
          <ul className="divide-y divide-line">
            {data.products.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => addProductToItems(p)}
                  className="flex w-full items-center gap-3 px-1 py-3 text-left transition-colors hover:bg-faint"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13.5px] font-medium text-ink">{p.name}</p>
                    <p className="truncate text-[12px] text-muted">
                      {p.sku || "—"} · {p.hsn ? `HSN ${p.hsn} · ` : ""}
                      {p.unit}
                    </p>
                  </div>
                  <span className="shrink-0 font-mono text-[13px] tnum text-ink">
                    {formatMoney(Math.round(p.price * 100), draft.currency)}
                  </span>
                  <Plus className="h-4 w-4 shrink-0 text-brand" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </Modal>

      {/* record payment */}
      <Modal
        open={paymentOpen}
        onClose={() => setPaymentOpen(false)}
        title="Record a payment"
        description={`Balance due ${formatMoney(totals.balanceMinor, draft.currency)}`}
        footer={
          <>
            <Button variant="secondary" onClick={() => setPaymentOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                if (payAmount <= 0) {
                  toast.error("Enter an amount greater than zero");
                  return;
                }
                patch({
                  payments: [
                    ...draft.payments,
                    { id: uid(), date: payDate, amount: payAmount, method: payMethod, note: "" },
                  ],
                });
                setPaymentOpen(false);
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

/* ------------------------------------------------------------------ helpers */

function validate(draft: {
  number: string;
  customer: { name: string };
  items: LineItem[];
}): string[] {
  const errors: string[] = [];
  if (!draft.number.trim()) errors.push("Invoice number cannot be empty.");
  if (!draft.customer.name.trim()) errors.push("Add a customer name.");
  if (draft.items.length === 0) errors.push("Add at least one line item.");
  else if (!draft.items.some((i) => i.description.trim()))
    errors.push("Give at least one line item a description.");
  return errors;
}

function Section({
  letter,
  title,
  hint,
  open,
  onToggle,
  children,
  badge,
  action,
}: {
  letter: string;
  title: string;
  hint?: string;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
  badge?: "ok" | "warn";
  action?: ReactNode;
}) {
  return (
    <section className="relative">
      <span
        className={cx(
          "absolute -left-9 top-3.5 flex h-7 w-7 items-center justify-center rounded-full border font-mono text-[11px] font-semibold transition-colors",
          open ? "border-brand bg-brand text-white" : "border-line bg-paper text-muted",
        )}
        aria-hidden="true"
      >
        {letter}
      </span>
      <div className="flex items-center gap-3 border-b border-line py-3">
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          className="group flex min-w-0 flex-1 items-center gap-2 text-left"
        >
          <ChevronDown
            className={cx(
              "h-4 w-4 shrink-0 text-muted transition-transform duration-150",
              open ? "rotate-0" : "-rotate-90",
            )}
          />
          <span className="truncate text-[14px] font-semibold tracking-tight text-ink group-hover:text-brand">
            {title}
          </span>
          {badge && (
            <span
              className={cx(
                "h-1.5 w-1.5 shrink-0 rounded-full",
                badge === "ok" ? "bg-ok" : "bg-warn",
              )}
            />
          )}
          {hint && <span className="hidden truncate text-[12px] text-muted sm:inline">· {hint}</span>}
        </button>
        {action}
      </div>
      {open && <div className="py-5">{children}</div>}
    </section>
  );
}

function MiniField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block font-mono text-[9.5px] uppercase tracking-[0.1em] text-muted">{label}</span>
      {children}
    </label>
  );
}

function SummaryRow({
  label,
  value,
  tone,
  strong,
}: {
  label: string;
  value: string;
  tone?: "ok";
  strong?: boolean;
}) {
  return (
    <div className="flex items-baseline justify-between">
      <span className={cx("text-muted", strong && "font-semibold text-ink")}>{label}</span>
      <span
        className={cx(
          "font-mono tnum",
          tone === "ok" && "text-ok",
          strong ? "font-semibold text-ink" : "text-ink-soft",
        )}
      >
        {value}
      </span>
    </div>
  );
}

function Linkish({ href, label }: { href: string; label: string }) {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={() => router.push(href)}
      className="text-[12.5px] font-medium text-brand hover:underline"
    >
      {label} →
    </button>
  );
}


