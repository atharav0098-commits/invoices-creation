"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Maximize2, Minus, Plus } from "lucide-react";
import type { Business, Invoice } from "@/lib/types";
import { computeTotals } from "@/lib/calc";
import { TemplateRenderer } from "@/components/templates";
import { IconButton } from "@/components/ui/primitives";
import { cx } from "@/lib/cn";

const A4_W = 794;
const A4_H = 1123;

export function PreviewPane({
  inv,
  business,
  className,
  toolbar = true,
}: {
  inv: Invoice;
  business: Business;
  className?: string;
  toolbar?: boolean;
}) {
  const totals = computeTotals(inv);
  const wrapRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const [base, setBase] = useState(0.6);
  const [zoom, setZoom] = useState(1);
  const [sheetH, setSheetH] = useState(A4_H);

  const measure = useCallback(() => {
    const el = wrapRef.current;
    if (!el) return;
    const available = el.clientWidth - 48;
    setBase(Math.min(1, Math.max(0.24, available / A4_W)));
    const sheet = sheetRef.current;
    if (sheet) setSheetH(Math.max(A4_H, sheet.offsetHeight));
  }, []);

  useLayoutEffect(() => {
    measure();
    const el = wrapRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => measure());
    ro.observe(el);
    return () => ro.disconnect();
  }, [measure]);

  useEffect(() => {
    const id = window.setTimeout(() => {
      const sheet = sheetRef.current;
      if (sheet) setSheetH(Math.max(A4_H, sheet.offsetHeight));
    }, 60);
    return () => window.clearTimeout(id);
  }, [inv, totals]);

  const scale = base * zoom;
  const width = A4_W * scale;
  const height = sheetH * scale;

  return (
    <div className={cx("flex h-full min-h-0 flex-col", className)}>
      {toolbar && (
        <div className="flex items-center justify-between gap-3 border-b border-line bg-paper px-4 py-2">
          <div className="flex items-baseline gap-2">
            <span className="micro">Live preview</span>
            <span className="font-mono text-[11px] text-muted">A4 · {inv.currency}</span>
          </div>
          <div className="flex items-center gap-1 rounded-[7px] border border-line bg-chrome px-1 py-0.5">
            <IconButton label="Zoom out" onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.1).toFixed(2))))}>
              <Minus className="h-3.5 w-3.5" />
            </IconButton>
            <span className="w-12 text-center font-mono text-[11px] tnum text-ink-soft">
              {Math.round(scale * 100)}%
            </span>
            <IconButton label="Zoom in" onClick={() => setZoom((z) => Math.min(2, Number((z + 0.1).toFixed(2))))}>
              <Plus className="h-3.5 w-3.5" />
            </IconButton>
            <IconButton label="Fit to width" onClick={() => setZoom(1)}>
              <Maximize2 className="h-3.5 w-3.5" />
            </IconButton>
          </div>
        </div>
      )}
      <div
        ref={wrapRef}
        className="scroll-thin min-h-0 flex-1 overflow-auto bg-desk px-6 py-6"
        style={{
          backgroundImage:
            "radial-gradient(circle at 1px 1px, rgba(17,24,39,0.05) 1px, transparent 0)",
          backgroundSize: "18px 18px",
        }}
      >
        <div className="relative mx-auto" style={{ width, height }}>
          <div
            ref={sheetRef}
            className="absolute left-0 top-0 origin-top-left shadow-sheet"
            style={{ transform: `scale(${scale})` }}
          >
            <TemplateRenderer id={inv.template} inv={inv} business={business} totals={totals} />
          </div>
        </div>
        <p className="mx-auto mt-4 text-center font-mono text-[10px] uppercase tracking-[0.12em] text-[#9aa1ab]">
          Page 1 · scroll for longer documents
        </p>
      </div>
    </div>
  );
}
