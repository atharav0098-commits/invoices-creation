"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Download, Palette, Sparkles } from "lucide-react";
import { useApp } from "@/lib/store";
import { computeTotals } from "@/lib/calc";
import { demoBusiness, demoInvoice } from "@/lib/demo";
import { ACCENT_SWATCHES, FONT_OPTIONS, TEMPLATES } from "@/components/templates";
import { SheetPeek } from "@/components/invoice/SheetPeek";
import { generateInvoicePdf } from "@/lib/pdf";
import { toast } from "@/components/ui/overlays";
import { Button, Panel, Select } from "@/components/ui/primitives";
import { cx } from "@/lib/cn";
import type { TemplateId } from "@/lib/types";

export default function TemplatesPage() {
  const router = useRouter();
  const data = useApp((s) => s.data);
  const setSettings = useApp((s) => s.setSettings);

  const [sourceId, setSourceId] = useState<string>("sample");
  const [accent, setAccent] = useState<string>(data.settings.accent);
  const [font, setFont] = useState<string>(data.settings.font);
  const [busy, setBusy] = useState<string | null>(null);

  const source = useMemo(() => {
    if (sourceId === "sample") return demoInvoice;
    return data.invoices.find((i) => i.id === sourceId) ?? demoInvoice;
  }, [sourceId, data.invoices]);

  const business = sourceId === "sample" ? demoBusiness : data.business;
  const totals = useMemo(() => computeTotals(source), [source]);

  const useInEditor = (id: TemplateId) => {
    setSettings({ defaultTemplate: id, accent, font });
    toast.success(`${TEMPLATES.find((t) => t.id === id)?.name} set as default`);
    router.push("/app/invoices/new");
  };

  const download = async (id: TemplateId) => {
    setBusy(id);
    try {
      await generateInvoicePdf(
        { ...source, template: id, accent, font } as typeof source,
        business,
      );
      toast.success("Sample PDF downloaded");
    } catch {
      toast.error("Could not generate the PDF");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-6 sm:px-6 lg:py-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="micro">Templates</p>
          <h1 className="mt-2 text-[24px] font-semibold tracking-[-0.025em] text-ink">
            Eight invoice layouts
          </h1>
          <p className="mt-1 max-w-[620px] text-[13.5px] text-muted">
            Every preview below is the real document renderer — what you see is what the PDF exports. Switching
            templates never touches your invoice data.
          </p>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <label className="block">
            <span className="mb-1 block font-mono text-[9.5px] uppercase tracking-[0.1em] text-muted">
              Preview document
            </span>
            <Select value={sourceId} onChange={(e) => setSourceId(e.target.value)} className="w-[230px]">
              <option value="sample">Sample document</option>
              {data.invoices.slice(0, 25).map((i) => (
                <option key={i.id} value={i.id}>
                  {i.number} · {i.customer.name || "No customer"}
                </option>
              ))}
            </Select>
          </label>
        </div>
      </div>

      <Panel className="mt-6" title="Customise the preview" description="Accent and typeface apply to every template you export.">
        <div className="flex flex-wrap items-end gap-6">
          <div>
            <p className="micro mb-2">Accent colour</p>
            <div className="flex flex-wrap gap-2">
              {ACCENT_SWATCHES.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={`Accent ${c}`}
                  onClick={() => setAccent(c)}
                  className={cx(
                    "h-7 w-7 rounded-full border-2 transition-transform hover:scale-110",
                    accent === c ? "border-ink" : "border-transparent",
                  )}
                  style={{ background: c }}
                />
              ))}
              <label className="flex h-7 cursor-pointer items-center gap-1.5 rounded-full border border-line px-2 text-[11px] text-muted">
                Custom
                <input
                  type="color"
                  value={accent}
                  onChange={(e) => setAccent(e.target.value)}
                  className="h-5 w-5 cursor-pointer border-0 bg-transparent p-0"
                />
              </label>
            </div>
          </div>
          <label className="block">
            <span className="micro mb-2 block">Typeface</span>
            <Select value={font} onChange={(e) => setFont(e.target.value)} className="w-[190px]">
              {FONT_OPTIONS.map((f) => (
                <option key={f.value} value={f.value}>
                  {f.label}
                </option>
              ))}
            </Select>
          </label>
          <div className="rounded-[8px] border border-line bg-faint px-3.5 py-2.5">
            <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-muted">Current default</p>
            <p className="mt-1 text-[13px] font-medium text-ink">
              {TEMPLATES.find((t) => t.id === data.settings.defaultTemplate)?.name}
            </p>
          </div>
        </div>
      </Panel>

      <div className="mt-6 grid gap-6 [grid-template-columns:repeat(auto-fill,minmax(300px,1fr))]">
        {TEMPLATES.map((t) => {
          const isDefault = data.settings.defaultTemplate === t.id;
          return (
            <article key={t.id} className="overflow-hidden rounded-[12px] border border-line bg-paper">
              <div
                className="relative h-[420px] overflow-hidden bg-desk"
                style={{
                  backgroundImage: "radial-gradient(circle at 1px 1px, rgba(17,24,39,0.05) 1px, transparent 0)",
                  backgroundSize: "16px 16px",
                }}
              >
                <SheetPeek
                  className="h-full w-full"
                  height={420}
                  inv={{ ...source, template: t.id, accent, font } as typeof source}
                  business={business}
                  totals={totals}
                />
                {isDefault && (
                  <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-ok px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.1em] text-white shadow-pop">
                    <Check className="h-3 w-3" />
                    Default
                  </span>
                )}
              </div>
              <div className="border-t border-line p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-[14px] font-semibold text-ink">{t.name}</h2>
                    <p className="mt-1 text-[12.5px] leading-relaxed text-muted">{t.blurb}</p>
                  </div>
                  <Palette className="mt-0.5 h-4 w-4 shrink-0 text-muted" />
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Button size="sm" variant="primary" onClick={() => useInEditor(t.id)}>
                    <Sparkles className="h-3.5 w-3.5" />
                    Use in editor
                  </Button>
                  <Button size="sm" variant="secondary" onClick={() => void download(t.id)} loading={busy === t.id}>
                    <Download className="h-3.5 w-3.5" />
                    PDF
                  </Button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      <div className="mt-8 rounded-[12px] border border-line bg-paper p-5">
        <p className="text-[13.5px] leading-relaxed text-muted">
          Templates control layout only — your line items, taxes, payments and customer details are stored separately and
          survive every template change. To edit a saved document,{" "}
          <button
            type="button"
            onClick={() => router.push("/app/invoices")}
            className="font-medium text-brand hover:underline"
          >
            open your invoice list
          </button>
          .
        </p>
      </div>
    </div>
  );
}
