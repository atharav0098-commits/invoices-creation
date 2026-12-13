"use client";

import { useRef, useState } from "react";
import { AlertTriangle, Download, HardDrive, ShieldCheck, Trash2, Upload } from "lucide-react";
import { useApp } from "@/lib/store";
import { CURRENCIES } from "@/lib/format";
import { TAX_RATES, type TaxMode, type SupplyType } from "@/lib/types";
import { exportBackup, parseBackup } from "@/lib/exportService";
import { ConfirmDialog, toast } from "@/components/ui/overlays";
import { Button, Field, Input, NumberInput, Panel, Segmented, Select, Textarea, Toggle } from "@/components/ui/primitives";
import { TEMPLATES, FONT_OPTIONS, ACCENT_SWATCHES } from "@/components/templates";
import { cx } from "@/lib/cn";

export default function SettingsPage() {
  const business = useApp((s) => s.data.business);
  const settings = useApp((s) => s.data.settings);
  const setBusiness = useApp((s) => s.setBusiness);
  const setSettings = useApp((s) => s.setSettings);
  const replaceAll = useApp((s) => s.replaceAll);
  const clearAll = useApp((s) => s.clearAll);
  const data = useApp((s) => s.data);

  const [clearOpen, setClearOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [pendingImport, setPendingImport] = useState<Awaited<ReturnType<typeof parseBackup>> | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const onImportFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = parseBackup(String(reader.result));
      if (result.error || !result.data) {
        toast.error(result.error ?? "Import failed");
        return;
      }
      setPendingImport(result);
      setImportOpen(true);
    };
    reader.onerror = () => toast.error("Could not read that file");
    reader.readAsText(file);
  };

  return (
    <div className="mx-auto max-w-[1080px] px-4 py-6 sm:px-6 lg:py-8">
      <div>
        <p className="micro">Configuration</p>
        <h1 className="mt-2 text-[24px] font-semibold tracking-[-0.025em] text-ink">Business settings</h1>
        <p className="mt-1 max-w-[640px] text-[13.5px] text-muted">
          Everything here saves automatically to this browser and is reused across every invoice, quotation and receipt
          you create.
        </p>
      </div>

      {/* ---------------------------------------------------- business */}
      <Panel
        className="mt-6"
        title="Business profile"
        description="Letterhead details shown on your documents"
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Business name" className="sm:col-span-2">
            <Input value={business.name} onChange={(e) => setBusiness({ name: e.target.value })} placeholder="Meera Studio" />
          </Field>
          <Field label="Tagline" hint="optional">
            <Input value={business.tagline} onChange={(e) => setBusiness({ tagline: e.target.value })} placeholder="Brand & Product Design" />
          </Field>
          <Field label="Website" hint="optional">
            <Input value={business.website} onChange={(e) => setBusiness({ website: e.target.value })} placeholder="studio.in" />
          </Field>
          <Field label="Email">
            <Input type="email" value={business.email} onChange={(e) => setBusiness({ email: e.target.value })} />
          </Field>
          <Field label="Phone">
            <Input value={business.phone} onChange={(e) => setBusiness({ phone: e.target.value })} />
          </Field>
          <Field label="Address" className="sm:col-span-2">
            <Input value={business.address} onChange={(e) => setBusiness({ address: e.target.value })} />
          </Field>
          <Field label="City">
            <Input value={business.city} onChange={(e) => setBusiness({ city: e.target.value })} />
          </Field>
          <Field label="PIN code">
            <Input value={business.pincode} onChange={(e) => setBusiness({ pincode: e.target.value })} />
          </Field>
          <Field label="State">
            <Input value={business.state} onChange={(e) => setBusiness({ state: e.target.value })} />
          </Field>
          <Field label="Country">
            <Input value={business.country} onChange={(e) => setBusiness({ country: e.target.value })} />
          </Field>
          <Field label="GSTIN" hint="optional">
            <Input
              value={business.gstin}
              onChange={(e) => setBusiness({ gstin: e.target.value.toUpperCase() })}
              className="font-mono"
              placeholder="29ABCDE1234F1Z5"
            />
          </Field>
          <Field label="Logo" hint="PNG or JPG, stored locally">
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-[7px] border border-line bg-paper px-3.5 text-[13px] font-medium text-ink hover:bg-faint">
                <Upload className="h-3.5 w-3.5" />
                Upload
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
                    reader.onload = () => setBusiness({ logoDataUrl: String(reader.result) });
                    reader.readAsDataURL(file);
                  }}
                />
              </label>
              {business.logoDataUrl && (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={business.logoDataUrl} alt="Logo preview" className="h-9 max-w-[130px] rounded border border-line bg-white object-contain p-1" />
                  <Button size="sm" variant="ghost" onClick={() => setBusiness({ logoDataUrl: "" })}>
                    Remove
                  </Button>
                </>
              )}
            </div>
          </Field>
        </div>

        <div className="mt-5 border-t border-line pt-5">
          <p className="micro mb-3">Bank &amp; payment details</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Bank name">
              <Input value={business.bankName} onChange={(e) => setBusiness({ bankName: e.target.value })} placeholder="HDFC Bank" />
            </Field>
            <Field label="Account number">
              <Input value={business.bankAccount} onChange={(e) => setBusiness({ bankAccount: e.target.value })} className="font-mono" />
            </Field>
            <Field label="IFSC">
              <Input value={business.bankIfsc} onChange={(e) => setBusiness({ bankIfsc: e.target.value.toUpperCase() })} className="font-mono" />
            </Field>
            <Field label="UPI ID">
              <Input value={business.upi} onChange={(e) => setBusiness({ upi: e.target.value })} className="font-mono" placeholder="name@okbank" />
            </Field>
          </div>
        </div>
      </Panel>

      {/* ---------------------------------------------------- invoice defaults */}
      <Panel className="mt-5" title="Invoice defaults" description="Applied to every new document you create">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Default currency">
            <Select value={settings.currency} onChange={(e) => setSettings({ currency: e.target.value })}>
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code} — {c.label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Default tax rate">
            <Select
              value={String(settings.defaultTaxRate)}
              onChange={(e) => setSettings({ defaultTaxRate: Number(e.target.value) })}
            >
              {TAX_RATES.map((r) => (
                <option key={r} value={r}>
                  {r === 0 ? "0 (nil)" : `${r}%`}
                </option>
              ))}
            </Select>
          </Field>
          <div>
            <p className="micro mb-2">Tax mode</p>
            <Segmented
              value={settings.taxMode}
              onChange={(v) => setSettings({ taxMode: v as TaxMode })}
              options={[
                { value: "none", label: "No tax" },
                { value: "exclusive", label: "GST added" },
                { value: "inclusive", label: "GST included" },
              ]}
            />
          </div>
          <div>
            <p className="micro mb-2">Supply type</p>
            <Segmented
              value={settings.supplyType}
              onChange={(v) => setSettings({ supplyType: v as SupplyType })}
              options={[
                { value: "intrastate", label: "Intra-state" },
                { value: "interstate", label: "Inter-state" },
              ]}
            />
          </div>
          <Field label="Default payment terms">
            <Input
              value={settings.paymentTerms}
              onChange={(e) => setSettings({ paymentTerms: e.target.value })}
              placeholder="Due within 15 days"
            />
          </Field>
          <Field label="Default template">
            <Select
              value={settings.defaultTemplate}
              onChange={(e) => setSettings({ defaultTemplate: e.target.value as typeof settings.defaultTemplate })}
            >
              {TEMPLATES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Number prefix" hint="e.g. INV-">
            <Input value={settings.numberPrefix} onChange={(e) => setSettings({ numberPrefix: e.target.value })} className="font-mono" />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Digits">
              <NumberInput
                value={settings.numberPadding}
                precision={0}
                min={1}
                max={8}
                onChange={(v) => setSettings({ numberPadding: Math.max(1, Math.min(8, Math.round(v))) })}
              />
            </Field>
            <Field label="Next number">
              <NumberInput
                value={settings.nextNumber}
                precision={0}
                min={1}
                onChange={(v) => setSettings({ nextNumber: Math.max(1, Math.round(v)) })}
              />
            </Field>
          </div>
          <div className="sm:col-span-2 rounded-[8px] border border-line bg-faint px-3.5 py-3 text-[12.5px] text-muted">
            Preview:{" "}
            <span className="font-mono font-semibold text-ink">
              {settings.numberPrefix}
              {String(settings.nextNumber).padStart(settings.numberPadding, "0")}
            </span>{" "}
            · existing documents are never renumbered.
          </div>
          <div className="sm:col-span-2">
            <p className="micro mb-2">Accent colour</p>
            <div className="flex flex-wrap gap-2">
              {ACCENT_SWATCHES.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={`Accent ${c}`}
                  onClick={() => setSettings({ accent: c })}
                  className={cx(
                    "h-7 w-7 rounded-full border-2 transition-transform hover:scale-110",
                    settings.accent === c ? "border-ink" : "border-transparent",
                  )}
                  style={{ background: c }}
                />
              ))}
              <label className="flex h-7 cursor-pointer items-center gap-1.5 rounded-full border border-line px-2 text-[11px] text-muted">
                Custom
                <input
                  type="color"
                  value={settings.accent}
                  onChange={(e) => setSettings({ accent: e.target.value })}
                  className="h-5 w-5 cursor-pointer border-0 bg-transparent p-0"
                />
              </label>
            </div>
          </div>
          <Field label="Typeface">
            <Select value={settings.font} onChange={(e) => setSettings({ font: e.target.value })}>
              {FONT_OPTIONS.map((f) => (
                <option key={f.value} value={f.value}>
                  {f.label}
                </option>
              ))}
            </Select>
          </Field>
        </div>
      </Panel>

      {/* ---------------------------------------------------- defaults text */}
      <Panel className="mt-5" title="Default notes and terms" description="Pre-filled on every new document">
        <div className="grid gap-3">
          <Field label="Default notes">
            <Textarea rows={3} value={settings.defaultNotes} onChange={(e) => setSettings({ defaultNotes: e.target.value })} />
          </Field>
          <Field label="Default terms & conditions">
            <Textarea rows={4} value={settings.defaultTerms} onChange={(e) => setSettings({ defaultTerms: e.target.value })} />
          </Field>
        </div>
      </Panel>

      {/* ---------------------------------------------------- data & privacy */}
      <Panel
        className="mt-5"
        title="Data, backup and privacy"
        description="Everything lives in this browser's IndexedDB"
        actions={
          <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-[0.1em] text-ok">
            <ShieldCheck className="h-3.5 w-3.5" />
            Local only
          </span>
        }
      >
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-[8px] border border-line p-4">
            <Download className="h-4 w-4 text-brand" />
            <p className="mt-2.5 text-[13.5px] font-semibold text-ink">Export backup</p>
            <p className="mt-1 text-[12.5px] leading-relaxed text-muted">
              Download every invoice, customer, product and setting as a single JSON file.
            </p>
            <Button
              className="mt-3"
              size="sm"
              variant="secondary"
              onClick={() => {
                exportBackup(data);
                toast.success("Backup downloaded");
              }}
            >
              Download JSON
            </Button>
          </div>

          <div className="rounded-[8px] border border-line p-4">
            <Upload className="h-4 w-4 text-brand" />
            <p className="mt-2.5 text-[13.5px] font-semibold text-ink">Restore backup</p>
            <p className="mt-1 text-[12.5px] leading-relaxed text-muted">
              Import a previously exported file. It replaces the data currently in this browser.
            </p>
            <Button className="mt-3" size="sm" variant="secondary" onClick={() => fileRef.current?.click()}>
              Choose file
            </Button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) onImportFile(f);
                e.target.value = "";
              }}
            />
          </div>

          <div className="rounded-[8px] border border-[#f6d2d2] bg-[#fefafa] p-4">
            <Trash2 className="h-4 w-4 text-bad" />
            <p className="mt-2.5 text-[13.5px] font-semibold text-ink">Clear all data</p>
            <p className="mt-1 text-[12.5px] leading-relaxed text-muted">
              Permanently remove every document, contact and setting from this browser.
            </p>
            <Button className="mt-3" size="sm" variant="danger" onClick={() => setClearOpen(true)}>
              Clear everything
            </Button>
          </div>
        </div>

        <div className="mt-5 flex items-start gap-3 rounded-[8px] border border-line bg-faint px-4 py-3.5">
          <HardDrive className="mt-0.5 h-4 w-4 shrink-0 text-muted" />
          <div className="text-[12.5px] leading-relaxed text-muted">
            <p className="font-medium text-ink-soft">How your data is handled</p>
            <p className="mt-1">
              Nothing is uploaded — there is no server component, no account and no analytics tracker. Browser-local data
              can be lost if you clear site data, use private browsing or move to another device, so export a backup
              regularly. INVOICELY helps you prepare documents and does not provide tax, accounting or legal advice.
            </p>
          </div>
        </div>
      </Panel>

      <ConfirmDialog
        open={clearOpen}
        title="Clear all data?"
        message={
          <>
            This permanently deletes {data.invoices.length} document{data.invoices.length === 1 ? "" : "s"},{" "}
            {data.customers.length} customer{data.customers.length === 1 ? "" : "s"} and {data.products.length} product
            {data.products.length === 1 ? "" : "s"} from this browser. Export a backup first if you might need them.
          </>
        }
        confirmLabel="Yes, clear everything"
        onConfirm={() => {
          clearAll();
          setClearOpen(false);
          toast.success("All local data cleared");
        }}
        onCancel={() => setClearOpen(false)}
      />

      <ConfirmDialog
        open={importOpen}
        title="Restore this backup?"
        danger={false}
        confirmLabel="Restore data"
        message={
          <>
            <span className="flex items-center gap-2 text-[12.5px] font-medium text-warn">
              <AlertTriangle className="h-4 w-4" />
              This replaces everything currently stored in this browser.
            </span>
            <span className="mt-2 block text-[12.5px]">
              {pendingImport?.data?.invoices.length ?? 0} document
              {(pendingImport?.data?.invoices.length ?? 0) === 1 ? "" : "s"},{" "}
              {pendingImport?.data?.customers.length ?? 0} customer
              {(pendingImport?.data?.customers.length ?? 0) === 1 ? "" : "s"} found.
            </span>
          </>
        }
        onConfirm={() => {
          if (pendingImport?.data) {
            replaceAll(pendingImport.data);
            toast.success("Backup restored");
          }
          setImportOpen(false);
          setPendingImport(null);
        }}
        onCancel={() => {
          setImportOpen(false);
          setPendingImport(null);
        }}
      />
    </div>
  );
}
