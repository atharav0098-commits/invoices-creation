"use client";

import { useLayoutEffect, useRef, useState } from "react";
import type { Business, Invoice } from "@/lib/types";
import type { InvoiceTotals } from "@/lib/calc";
import { TemplateRenderer } from "@/components/templates";

const A4_W = 794;

/**
 * A clipped peek at a real A4 sheet: measures its own width and scales the
 * document to fit exactly, so nothing is ever cut off horizontally.
 */
export function SheetPeek({
  inv,
  business,
  totals,
  height = 430,
  className,
  overlay,
}: {
  inv: Invoice;
  business: Business;
  totals: InvoiceTotals;
  height?: number;
  className?: string;
  overlay?: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.5);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      const w = el.clientWidth;
      if (w > 0) setScale(Math.min(1, Math.max(0.2, w / A4_W)));
    };
    update();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div ref={ref} className={`relative overflow-hidden ${className ?? ""}`} style={{ height }}>
      <div
        className="absolute left-0 top-0 origin-top-left"
        style={{ transform: `scale(${scale})`, pointerEvents: "none" }}
      >
        <TemplateRenderer id={inv.template} inv={inv} business={business} totals={totals} />
      </div>
      {overlay}
    </div>
  );
}
