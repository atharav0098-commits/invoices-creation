"use client";

import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Package, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { blankProduct, useApp, uid } from "@/lib/store";
import { TAX_RATES, UNITS, type Product } from "@/lib/types";
import { formatMoney } from "@/lib/format";
import { toast } from "@/components/ui/overlays";
import { ConfirmDialog, Modal } from "@/components/ui/overlays";
import { Button, EmptyState, Field, Input, NumberInput, Select } from "@/components/ui/primitives";
import { cx } from "@/lib/cn";

const schema = z.object({
  name: z.string().min(1, "Product or service name is required"),
  description: z.string(),
  sku: z.string(),
  hsn: z.string(),
  unit: z.string().min(1),
  price: z.number().min(0, "Price cannot be negative"),
  taxRate: z.number().min(0),
});

type FormValues = z.infer<typeof schema>;

export default function ProductsPage() {
  const data = useApp((s) => s.data);
  const upsertProduct = useApp((s) => s.upsertProduct);
  const removeProduct = useApp((s) => s.removeProduct);

  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<Product | null>(null);
  const [openForm, setOpenForm] = useState(false);
  const [confirmId, setConfirmId] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: blankProduct() as unknown as FormValues,
  });

  const priceValue = watch("price");
  const taxValue = watch("taxRate");

  const openNew = () => {
    setEditing(null);
    reset({ ...blankProduct(), taxRate: data.settings.defaultTaxRate });
    setOpenForm(true);
  };

  const openEdit = (p: Product) => {
    setEditing(p);
    reset({ ...p });
    setOpenForm(true);
  };

  const onSubmit = (values: FormValues) => {
    const now = Date.now();
    const record: Product = {
      ...(editing ?? blankProduct()),
      ...values,
      id: editing?.id ?? uid(),
      createdAt: editing?.createdAt ?? now,
      updatedAt: now,
    };
    upsertProduct(record);
    setOpenForm(false);
    toast.success(editing ? "Product updated" : "Product added");
  };

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.products.filter(
      (p) =>
        !q ||
        `${p.name} ${p.description} ${p.sku} ${p.hsn}`.toLowerCase().includes(q),
    );
  }, [data.products, query]);

  const toDelete = data.products.find((p) => p.id === confirmId) ?? null;

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-6 sm:px-6 lg:py-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="micro">Rate card</p>
          <h1 className="mt-2 text-[24px] font-semibold tracking-[-0.025em] text-ink">Products &amp; services</h1>
          <p className="mt-1 text-[13.5px] text-muted">
            {data.products.length} item{data.products.length === 1 ? "" : "s"} — drop any of them into an invoice with one
            click.
          </p>
        </div>
        <Button variant="primary" onClick={openNew}>
          <Plus className="h-4 w-4" />
          New product
        </Button>
      </div>

      <div className="mt-6 flex items-center gap-3 rounded-[12px] border border-line bg-paper px-4 py-3">
        <label className="relative w-full max-w-[380px]">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, SKU or HSN/SAC…"
            className="pl-9"
            aria-label="Search products"
          />
        </label>
      </div>

      {data.products.length === 0 ? (
        <div className="mt-6 rounded-[12px] border border-line bg-paper">
          <EmptyState
            icon={<Package className="h-5 w-5" />}
            title="Your rate card is empty"
            description="Save the products and services you sell most often with their price, unit and default tax rate."
            action={
              <Button variant="primary" onClick={openNew}>
                <Plus className="h-4 w-4" />
                Add first product
              </Button>
            }
          />
        </div>
      ) : rows.length === 0 ? (
        <div className="mt-6 rounded-[12px] border border-line bg-paper">
          <EmptyState
            icon={<Search className="h-5 w-5" />}
            title="No products match that search"
            action={
              <Button variant="secondary" onClick={() => setQuery("")}>
                Clear search
              </Button>
            }
          />
        </div>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-[12px] border border-line bg-paper scroll-thin">
          <table className="w-full min-w-[780px] border-collapse">
            <thead>
              <tr className="border-b border-line">
                {["Product / service", "SKU", "HSN/SAC", "Unit", "Price", "Tax", ""].map((h, i) => (
                  <th
                    key={h + i}
                    className={`px-4 py-3 font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-muted ${
                      i === 4 ? "text-right" : "text-left"
                    }`}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id} className="border-b border-line-soft last:border-0 hover:bg-chrome">
                  <td className="px-4 py-3">
                    <span className="block text-[13.5px] font-medium text-ink">{p.name}</span>
                    {p.description && (
                      <span className="mt-0.5 block max-w-[380px] truncate text-[12px] text-muted">
                        {p.description}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 font-mono text-[12.5px] text-ink-soft">{p.sku || "—"}</td>
                  <td className="px-4 py-3 font-mono text-[12.5px] text-ink-soft">{p.hsn || "—"}</td>
                  <td className="px-4 py-3 text-[12.5px] text-ink-soft">{p.unit}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-right font-mono text-[13.5px] font-semibold tnum text-ink">
                    {formatMoney(Math.round(p.price * 100), data.settings.currency)}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={cx(
                        "inline-flex rounded-[5px] border px-1.5 py-[2px] font-mono text-[10.5px]",
                        p.taxRate > 0 ? "border-line bg-faint text-ink-soft" : "border-line bg-paper text-muted",
                      )}
                    >
                      {p.taxRate}%
                    </span>
                  </td>
                  <td className="px-3 py-3 text-right">
                    <div className="flex justify-end gap-1">
                      <Button size="sm" variant="ghost" onClick={() => openEdit(p)} aria-label={`Edit ${p.name}`}>
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setConfirmId(p.id)}
                        aria-label={`Delete ${p.name}`}
                      >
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

      <Modal
        open={openForm}
        onClose={() => setOpenForm(false)}
        title={editing ? `Edit ${editing.name}` : "New product or service"}
        description="Used by the item picker inside the invoice editor."
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpenForm(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={handleSubmit(onSubmit)} loading={isSubmitting}>
              {editing ? "Save changes" : "Add product"}
            </Button>
          </>
        }
      >
        <form onSubmit={handleSubmit(onSubmit)} className="grid gap-3 sm:grid-cols-2">
          <Field label="Name" required className="sm:col-span-2">
            <Input {...register("name")} invalid={Boolean(errors.name)} placeholder="Brand identity package" autoFocus />
            {errors.name && <span className="mt-1 block text-[11.5px] text-bad">{errors.name.message}</span>}
          </Field>
          <Field label="Description" className="sm:col-span-2">
            <Input {...register("description")} placeholder="Logo, type system, colour palette and brand guide." />
          </Field>
          <Field label="SKU">
            <Input {...register("sku")} className="font-mono" placeholder="SRV-BRAND" />
          </Field>
          <Field label="HSN / SAC code">
            <Input {...register("hsn")} className="font-mono" placeholder="998391" />
          </Field>
          <Field label="Unit">
            <Select {...register("unit")}>
              {UNITS.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Default tax rate">
            <Select {...register("taxRate", { valueAsNumber: true })}>
              {TAX_RATES.map((r) => (
                <option key={r} value={r}>
                  {r === 0 ? "0 (nil)" : `${r}%`}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Price per unit" className="sm:col-span-2">
            <NumberInput
              value={Number.isFinite(priceValue) ? priceValue : 0}
              min={0}
              onChange={(v) => setValue("price", v, { shouldDirty: true, shouldValidate: true })}
            />
            {errors.price && <span className="mt-1 block text-[11.5px] text-bad">{errors.price.message}</span>}
          </Field>
        </form>
        <p className="mt-3 text-[12px] text-muted">
          Tax rate {taxValue}% applies by default when this item is added to an invoice.
        </p>
      </Modal>

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Delete this product?"
        message={
          <>
            <strong>{toDelete?.name}</strong> will be removed from your rate card. Invoices that already use it keep
            their line items unchanged.
          </>
        }
        confirmLabel="Delete product"
        onConfirm={() => {
          if (toDelete) {
            removeProduct(toDelete.id);
            toast.success(`${toDelete.name} deleted`);
          }
          setConfirmId(null);
        }}
        onCancel={() => setConfirmId(null)}
      />
    </div>
  );
}


