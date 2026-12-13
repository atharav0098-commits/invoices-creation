import { jsPDF } from "jspdf";
import type { Business, Invoice } from "./types";
import { DOC_LABELS } from "./types";
import { computeTotals, type InvoiceTotals } from "./calc";
import { amountInWords } from "@/components/templates/shared";
import { currencyMeta, formatDate } from "./format";

/**
 * Client-side PDF renderer.
 * Draws the document with real text (vector, selectable) — never a screenshot —
 * with repeated table headers and automatic page breaks.
 */

const PAGE_W = 210;
const PAGE_H = 297;
const M = 15;
const CONTENT_W = PAGE_W - M * 2; // 180mm
const FOOTER_RESERVE = 14;

type Accent = [number, number, number];

type TableKind = "line" | "filled" | "grid" | "none";

interface Theme {
  font: "helvetica" | "times" | "courier";
  accent: Accent;
  /** how the page head is composed */
  head: "rule" | "band" | "black" | "boxed" | "plain";
  table: TableKind;
  showGrid: boolean;
}

function hexToRgb(hex: string): Accent {
  const h = hex.replace("#", "").trim();
  if (h.length !== 6) return [37, 99, 235];
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function themeFor(inv: Invoice): Theme {
  const accent = hexToRgb(inv.accent);
  const base: Theme = { font: "helvetica", accent, head: "rule", table: "line", showGrid: false };
  switch (inv.template) {
    case "minimal":
      return { ...base, head: "plain", table: "line" };
    case "classic":
      return { ...base, font: "times", head: "boxed", table: "grid", showGrid: true };
    case "corporate":
      return { ...base, head: "band", table: "filled" };
    case "elegant":
      return { ...base, head: "black", table: "none" };
    case "creative":
      return { ...base, head: "rule", table: "none" };
    case "freelancer":
      return { ...base, head: "plain", table: "line" };
    case "gst":
      return { ...base, head: "boxed", table: "grid", showGrid: true };
    default:
      return base;
  }
}

const meta = (currency: string) => currencyMeta(currency);

/** jsPDF's built-in fonts are WinAnsi — strip glyphs they cannot encode. */
function safe(text: string): string {
  return String(text ?? "")
    .replace(/₹/g, "INR ")
    .replace(/[−–]/g, "-")
    .replace(/[’‘]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/·/g, "-")
    .replace(/…/g, "...")
    .replace(/→/g, "->")
    .replace(/×/g, "x")
    .replace(/[^\x20-\x7E\u00A0-\u00FF\n]/g, "");
}

function money(minor: number, currency: string): string {
  const v = Math.abs(minor) / 100;
  const body = new Intl.NumberFormat(meta(currency).locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(v);
  return minor < 0 ? `-${currency} ${body}` : `${currency} ${body}`;
}

export async function generateInvoicePdf(
  inv: Invoice,
  business: Business,
  opts?: { filename?: string },
): Promise<void> {
  const totals = computeTotals(inv);
  const theme = themeFor(inv);
  const logo = await loadLogo(business.logoDataUrl);
  const doc = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait" });

  let y = M;

  const font = (style: "normal" | "bold" | "italic" = "normal") => {
    doc.setFont(theme.font, style);
  };
  const size = (pt: number) => doc.setFontSize(pt);

  const ensure = (h: number) => {
    if (y + h > PAGE_H - M - FOOTER_RESERVE) newPage();
  };

  const newPage = () => {
    doc.addPage();
    y = M;
    if (theme.head === "band" || theme.head === "black" || theme.head === "boxed") {
      drawHeadBand();
    }
  };

  const line = (x1: number, yy: number, x2: number, color: Accent | null = null, w = 0.2) => {
    if (color) doc.setDrawColor(...color);
    else doc.setDrawColor(229, 231, 235);
    doc.setLineWidth(w);
    doc.line(x1, yy, x2, yy);
  };

  const text = (
    str: string,
    x: number,
    yy: number,
    opts?: { size?: number; style?: "normal" | "bold" | "italic"; color?: Accent; align?: "left" | "right" | "center"; width?: number },
  ) => {
    font(opts?.style ?? "normal");
    size(opts?.size ?? 10);
    if (opts?.color) doc.setTextColor(...opts.color);
    else doc.setTextColor(17, 24, 39);
    const align = opts?.align ?? "left";
    doc.text(safe(str), x, yy, { align, ...(opts?.width ? { maxWidth: opts.width } : {}) });
  };

  const wrap = (str: string, maxWidth: number, pt: number, style: "normal" | "bold" = "normal"): string[] => {
    font(style);
    size(pt);
    const lines = doc.splitTextToSize(safe(str), maxWidth) as string[];
    return lines.length ? lines : [""];
  };

  /* ------------------------------------------------------------------ head */

  function drawHeadBand() {
    const bandColor: Accent = theme.head === "black" ? [17, 24, 39] : theme.accent;
    doc.setFillColor(...bandColor);
    doc.rect(0, 0, PAGE_W, theme.head === "boxed" ? 16 : 30, "F");
    if (theme.head === "boxed") {
      text(DOC_LABELS[inv.docType], PAGE_W / 2, 10.6, { size: 13, style: "bold", color: [255, 255, 255], align: "center" });
      text(inv.number, PAGE_W - M, 10.6, { size: 9, color: [255, 255, 255], align: "right" });
      text(formatDate(inv.issueDate), M, 10.6, { size: 9, color: [255, 255, 255] });
      y = 16 + 8;
    } else {
      text(business.name || "Your business", M, 13, { size: 14, style: "bold", color: [255, 255, 255] });
      const sub = [business.address, business.city].filter(Boolean).join(", ");
      text(sub, M, 19, { size: 8.5, color: [255, 255, 255] });
      text([business.phone, business.email].filter(Boolean).join("  |  "), M, 23.5, { size: 8.5, color: [255, 255, 255] });
      text(DOC_LABELS[inv.docType], PAGE_W - M, 15, { size: 18, style: "bold", color: [255, 255, 255], align: "right" });
      text(inv.number, PAGE_W - M, 22, { size: 9.5, color: [255, 255, 255], align: "right" });
      y = 38;
    }
  }

  function drawHead() {
    if (theme.head === "band" || theme.head === "black" || theme.head === "boxed") {
      drawHeadBand();
      return;
    }

    // logo / monogram
    let leftX = M;
    if (logo) {
      const h = Math.min(14, logo.h);
      const w = (logo.w / logo.h) * h;
      doc.addImage(logo.data, logo.fmt, M, y, Math.min(w, 45), h);
      leftX = M;
      y += h + 4;
    } else if (business.name) {
      const initials = business.name
        .split(/\s+/)
        .slice(0, 2)
        .map((p) => p[0]?.toUpperCase() ?? "")
        .join("");
      doc.setFillColor(...theme.accent);
      doc.roundedRect(M, y, 13, 13, 1.5, 1.5, "F");
      text(initials, M + 6.5, y + 8.8, { size: 11, style: "bold", color: [255, 255, 255], align: "center" });
      y += 17;
    }

    text(business.name || "Your business", leftX, y, { size: theme.head === "plain" ? 11 : 13, style: "bold" });
    y += 5;
    const addr = [
      business.address,
      [business.city, business.pincode].filter(Boolean).join(" - "),
      [business.state, business.country].filter(Boolean).join(", "),
    ]
      .filter(Boolean)
      .join(", ");
    for (const l of wrap(addr, 74, 8.5)) {
      text(l, leftX, y, { size: 8.5, color: [107, 114, 128] });
      y += 4.2;
    }
    const contact = [business.phone, business.email, business.website].filter(Boolean).join("  |  ");
    if (contact) {
      text(contact, leftX, y, { size: 8.5, color: [107, 114, 128] });
      y += 4.2;
    }
    if (business.gstin) {
      text(`GSTIN: ${business.gstin}`, leftX, y, { size: 8.5, style: "bold", color: [17, 24, 39] });
      y += 4.2;
    }

    // right column: title + meta
    const titleY = logo ? M + 8 : M + 10;
    text(DOC_LABELS[inv.docType], PAGE_W - M, titleY, {
      size: theme.head === "plain" ? 22 : 20,
      style: "bold",
      align: "right",
    });
    text(inv.number, PAGE_W - M, titleY + 7, { size: 10, style: "bold", color: theme.accent, align: "right" });

    const metaRows: [string, string][] = [
      ["ISSUED", formatDate(inv.issueDate)],
      ["DUE", inv.dueDate ? formatDate(inv.dueDate) : "-"],
      ["TERMS", inv.paymentTerms || "-"],
    ];
    let my = titleY + 15;
    for (const [k, v] of metaRows) {
      text(k, PAGE_W - M - 40, my, { size: 7, color: [156, 163, 175] });
      text(v, PAGE_W - M, my, { size: 9, style: "bold", align: "right" });
      my += 5;
    }

    y = Math.max(y, my) + 4;
    if (theme.head === "plain") {
      line(M, y, PAGE_W - M, [17, 24, 39], 0.5);
    } else {
      line(M, y, PAGE_W - M, theme.accent, 1.1);
      line(M, y + 1.4, PAGE_W - M, null, 0.2);
    }
    y += 8;
  }

  /* ------------------------------------------------------------------ parties */

  function drawParties() {
    const colW = 84;
    const leftX = M;
    const rightX = M + CONTENT_W;

    const startY = y;
    text("BILLED TO", leftX, y, { size: 7, style: "bold", color: theme.accent });
    text("REFERENCE", M + 100, y, { size: 7, style: "bold", color: theme.accent });
    y += 5.5;

    let ly = y;
    const c = inv.customer;
    text(c.name || "-", leftX, ly, { size: 11, style: "bold" });
    ly += 5;
    const buyerLines = [
      c.address,
      [c.city, c.pincode].filter(Boolean).join(" - "),
      [c.state, c.country].filter(Boolean).join(", "),
      c.gstin ? `GSTIN: ${c.gstin}` : "",
      [c.phone, c.email].filter(Boolean).join("  |  "),
    ].filter(Boolean);
    for (const b of buyerLines) {
      for (const l of wrap(b, colW, 8.5)) {
        text(l, leftX, ly, { size: 8.5, color: [55, 65, 81] });
        ly += 4.3;
      }
    }

    const refs: [string, string][] = [
      ["Invoice no.", inv.number],
      ["Purchase order", inv.poNumber || "-"],
      ["Place of supply", inv.placeOfSupply || "-"],
      ["Reverse charge", inv.reverseCharge ? "Applicable" : "No"],
    ];
    let ry = y;
    for (const [k, v] of refs) {
      text(k, M + 100, ry, { size: 8, color: [107, 114, 128] });
      text(v, rightX, ry, { size: 9, style: "bold", align: "right" });
      ry += 5;
    }

    y = Math.max(ly, ry) + 6;
  }

  /* ------------------------------------------------------------------ table */

  interface Col {
    key: string;
    label: string;
    w: number;
    align: "left" | "right";
  }

  function columns(): Col[] {
    const gst = inv.template === "gst";
    if (gst) {
      const gstCols: Col[] = [
        { key: "hsn", label: "HSN/SAC", w: 16, align: "left" },
        { key: "desc", label: "Description", w: 44, align: "left" },
        { key: "qty", label: "Qty", w: 10, align: "right" },
        { key: "unit", label: "Unit", w: 9, align: "right" },
        { key: "rate", label: "Rate", w: 18, align: "right" },
        { key: "taxable", label: "Taxable", w: 20, align: "right" },
        { key: "ratepct", label: "GST%", w: 11, align: "right" },
        { key: "cgst", label: inv.supplyType === "interstate" ? "IGST" : "CGST", w: 16, align: "right" },
        ...(inv.supplyType === "interstate"
          ? []
          : [{ key: "sgst", label: "SGST", w: 16, align: "right" as const }]),
        { key: "total", label: "Total", w: 20, align: "right" as const },
      ];
      return gstCols;
    }
    const hasDisc = totals.lines.some((l) => l.discountPct > 0);
    const hasTax = inv.taxMode !== "none" && totals.lines.some((l) => l.taxRate > 0);
    const cols: Col[] = [
      { key: "idx", label: "#", w: 8, align: "left" },
      { key: "desc", label: "Description", w: 0, align: "left" },
      { key: "qty", label: "Qty", w: 13, align: "right" },
      { key: "unit", label: "Unit", w: 11, align: "right" },
      { key: "rate", label: "Rate", w: 21, align: "right" },
    ];
    if (hasDisc) cols.push({ key: "disc", label: "Disc", w: 13, align: "right" });
    if (hasTax) cols.push({ key: "tax", label: "Tax", w: 13, align: "right" });
    cols.push({ key: "amount", label: "Amount", w: 0, align: "right" });
    const fixed = cols.reduce((a, c) => a + c.w, 0);
    const desc = cols.find((c) => c.key === "desc")!;
    const amount = cols.find((c) => c.key === "amount")!;
    desc.w = Math.max(38, (CONTENT_W - fixed) * 0.68);
    amount.w = CONTENT_W - fixed - desc.w;
    return cols;
  }

  function cellValue(col: Col, l: InvoiceTotals["lines"][number], index: number): string {
    const cur = inv.currency;
    switch (col.key) {
      case "idx":
        return String(index + 1);
      case "hsn":
        return l.hsn || "-";
      case "desc":
        return l.description || "-";
      case "qty":
        return `${l.qty % 1 === 0 ? l.qty : l.qty.toFixed(2)}`;
      case "unit":
        return l.unit;
      case "rate":
        return money(l.rateMinor, cur).replace(`${cur} `, "");
      case "disc":
        return l.discountPct ? `${l.discountPct}%` : "-";
      case "tax":
      case "ratepct":
        return l.taxRate ? `${l.taxRate}%` : "-";
      case "taxable":
        return money(l.taxableMinor, cur).replace(`${cur} `, "");
      case "cgst":
        return inv.supplyType === "interstate"
          ? money(l.taxMinor, cur).replace(`${cur} `, "")
          : money(Math.round(l.taxMinor / 2), cur).replace(`${cur} `, "");
      case "sgst":
        return money(l.taxMinor - Math.round(l.taxMinor / 2), cur).replace(`${cur} `, "");
      case "amount":
      case "total":
        return money(
          inv.taxMode === "inclusive" ? l.totalMinor : l.taxableMinor + l.taxMinor,
          cur,
        ).replace(`${cur} `, "");
      default:
        return "";
    }
  }

  function drawTableHead(cols: Col[]) {
    const rowH = 7;
    if (theme.table === "filled") {
      doc.setFillColor(...theme.accent);
      doc.rect(M, y, CONTENT_W, rowH, "F");
    } else if (theme.table === "grid") {
      doc.setFillColor(243, 244, 246);
      doc.rect(M, y, CONTENT_W, rowH, "F");
    }
    let x = M;
    for (const c of cols) {
      const color: Accent =
        theme.table === "filled" ? [255, 255, 255] : [107, 114, 128];
      text(c.label, c.align === "right" ? x + c.w - 2 : x + 2, y + 4.6, {
        size: 7,
        style: "bold",
        color,
        align: c.align,
      });
      x += c.w;
    }
    y += rowH;
    if (theme.table === "grid" || theme.table === "filled") {
      // borders drawn per row instead
    } else if (theme.table === "line") {
      line(M, y, PAGE_W - M, theme.accent, 0.5);
    } else {
      line(M, y, PAGE_W - M, [17, 24, 39], 0.5);
    }
  }

  function drawTable() {
    const cols = columns();
    drawTableHead(cols);

    totals.lines.forEach((l, i) => {
      const descLines = wrap(cellValue(cols[1], l, i), cols[1].w - 4, 9);
      const hsnExtra = l.hsn ? 3.6 : 0;
      const rowH = Math.max(8, descLines.length * 4.4 + 4 + hsnExtra);

      if (y + rowH > PAGE_H - M - FOOTER_RESERVE) {
        newPage();
        if (theme.head !== "band" && theme.head !== "black" && theme.head !== "boxed") {
          // fresh page: no page head, table continues
        }
        drawTableHead(cols);
      }

      const topY = y;
      if (theme.table === "grid") {
        doc.setDrawColor(17, 24, 39);
        doc.setLineWidth(0.15);
        doc.rect(M, topY, CONTENT_W, rowH);
      }

      let x = M;
      cols.forEach((c, ci) => {
        const value = cellValue(c, l, i);
        if (c.key === "desc") {
          let ty = topY + 5.4;
          descLines.forEach((dl) => {
            text(dl, x + 2, ty, { size: 9, style: "normal", color: [17, 24, 39] });
            ty += 4.4;
          });
          if (l.hsn) {
            text(`HSN/SAC ${l.hsn}`, x + 2, ty, { size: 6.5, color: [156, 163, 175] });
          }
        } else {
          const align = c.align;
          text(value, align === "right" ? x + c.w - 2 : x + 2, topY + 5.4, {
            size: 8.5,
            style: c.key === "amount" || c.key === "total" ? "bold" : "normal",
            color: c.key === "idx" ? [156, 163, 175] : [17, 24, 39],
            align,
          });
        }
        x += c.w;
      });

      y = topY + rowH;
      if (theme.table === "grid") {
        doc.setDrawColor(17, 24, 39);
        doc.setLineWidth(0.15);
        // vertical separators
        let vx = M;
        cols.slice(0, -1).forEach((c) => {
          vx += c.w;
          doc.line(vx, topY, vx, y);
        });
      } else if (theme.table !== "filled") {
        line(M, y, PAGE_W - M, theme.table === "none" ? [238, 240, 243] : [229, 231, 235], 0.15);
      }
    });

    if (totals.lines.length === 0) {
      text("No line items", PAGE_W / 2, y + 6, { size: 9, color: [156, 163, 175], align: "center" });
      y += 14;
    }
    y += 2;
  }

  /* ------------------------------------------------------------------ totals */

  function drawTotals() {
    const rows: [string, string][] = [["Subtotal", money(totals.subtotalMinor, inv.currency)]];
    if (totals.lineDiscountMinor > 0)
      rows.push(["Item discounts", `-${money(totals.lineDiscountMinor, inv.currency)}`]);
    if (totals.overallDiscountMinor > 0)
      rows.push([`Discount ${inv.overallDiscountPct}%`, `-${money(totals.overallDiscountMinor, inv.currency)}`]);
    if (inv.taxMode !== "none" && totals.taxMinor > 0) {
      if (inv.supplyType === "interstate") rows.push(["IGST", money(totals.igstMinor, inv.currency)]);
      else {
        rows.push(["CGST", money(totals.cgstMinor, inv.currency)]);
        rows.push(["SGST", money(totals.sgstMinor, inv.currency)]);
      }
    }
    if (totals.shippingMinor > 0) rows.push(["Shipping", money(totals.shippingMinor, inv.currency)]);
    if (totals.extraMinor > 0)
      rows.push([inv.extraLabel || "Additional charges", money(totals.extraMinor, inv.currency)]);

    const boxW = 78;
    const boxX = PAGE_W - M - boxW;
    const rowH = 5.6;
    const headH = 8;
    const totalH = 11;
    const extra = (totals.paidMinor > 0 ? rowH * 2 : 0) + (inv.reverseCharge ? rowH : 0);
    const need = rows.length * rowH + headH + totalH + extra + 6;
    ensure(need);

    let ty = y;
    if (theme.table === "filled" || inv.template === "corporate") {
      doc.setFillColor(247, 249, 252);
      doc.rect(boxX - 4, y - 2, boxW + 4, need - 2, "F");
    }

    for (const [k, v] of rows) {
      text(k, boxX, ty + 4, { size: 8.5, color: [107, 114, 128] });
      text(v, PAGE_W - M, ty + 4, { size: 8.5, style: "bold", align: "right" });
      ty += rowH;
    }

    ty += 1;
    line(boxX - 4, ty, PAGE_W - M, theme.accent, 0.8);
    ty += 6;
    text("TOTAL", boxX, ty, { size: 9, style: "bold", color: [17, 24, 39] });
    text(money(totals.totalMinor, inv.currency), PAGE_W - M, ty + 1, {
      size: 14,
      style: "bold",
      color: theme.accent,
      align: "right",
    });
    ty += 9;

    if (totals.paidMinor > 0) {
      text("Paid", boxX, ty, { size: 8.5, color: [107, 114, 128] });
      text(`-${money(totals.paidMinor, inv.currency)}`, PAGE_W - M, ty, {
        size: 8.5,
        color: [22, 163, 74],
        align: "right",
      });
      ty += rowH;
      text("Balance due", boxX, ty, { size: 8.5, style: "bold" });
      text(money(totals.balanceMinor, inv.currency), PAGE_W - M, ty, {
        size: 9,
        style: "bold",
        align: "right",
      });
      ty += rowH;
    }
    if (inv.reverseCharge) {
      text("Reverse charge applicable", boxX, ty, { size: 7, color: [107, 114, 128] });
      ty += rowH;
    }

    y = Math.max(ty, y) + 4;
  }

  /* ------------------------------------------------------------------ lower half */

  function drawNotesAndPay(startY: number) {
    const leftW = CONTENT_W - 86;
    let ly = startY;

    text("AMOUNT IN WORDS", M, ly, { size: 7, style: "bold", color: theme.accent });
    ly += 5;
    for (const l of wrap(amountInWords(totals.totalMinor, inv.currency), CONTENT_W, 9)) {
      text(l, M, ly, { size: 9, style: "italic", color: [55, 65, 81] });
      ly += 4.6;
    }
    ly += 4;

    // payment details (left column)
    const payRows: [string, string][] = [];
    if (business.bankName) payRows.push(["Bank", business.bankName]);
    if (business.bankAccount) payRows.push(["A/C", business.bankAccount]);
    if (business.bankIfsc) payRows.push(["IFSC", business.bankIfsc]);
    if (business.upi) payRows.push(["UPI", business.upi]);

    if (payRows.length || inv.paymentInstructions) {
      text("PAYMENT DETAILS", M, ly, { size: 7, style: "bold", color: theme.accent });
      ly += 5;
      for (const [k, v] of payRows) {
        text(k, M, ly, { size: 7.5, color: [156, 163, 175] });
        text(v, M + 16, ly, { size: 8.5, color: [55, 65, 81] });
        ly += 4.6;
      }
      if (inv.paymentInstructions) {
        for (const l of wrap(inv.paymentInstructions, leftW, 8.5)) {
          text(l, M, ly, { size: 8.5, color: [55, 65, 81] });
          ly += 4.4;
        }
      }
      ly += 4;
    }

    if (inv.notes) {
      text("NOTES", M, ly, { size: 7, style: "bold", color: theme.accent });
      ly += 5;
      for (const l of wrap(inv.notes, leftW, 8.5)) {
        text(l, M, ly, { size: 8.5, color: [55, 65, 81] });
        ly += 4.4;
      }
      ly += 4;
    }

    let ry = startY;
    if (inv.terms) {
      text("TERMS & CONDITIONS", M + 94, ry, { size: 7, style: "bold", color: theme.accent });
      ry += 5;
      for (const l of wrap(inv.terms, CONTENT_W - 94, 8.5)) {
        text(l, M + 94, ry, { size: 8.5, color: [55, 65, 81] });
        ry += 4.4;
      }
    }

    y = Math.max(y, ly, ry) + 8;
  }

  function drawSignature() {
    ensure(24);
    const sx = PAGE_W - M - 60;
    line(sx, y + 16, PAGE_W - M, [17, 24, 39], 0.3);
    text("Authorised signatory", sx + 30, y + 20.5, {
      size: 7,
      color: [107, 114, 128],
      align: "center",
    });
    text(business.name || "-", sx + 30, y + 25.5, { size: 9, style: "bold", align: "center" });
    y += 30;
  }

  /* ------------------------------------------------------------------ build */

  drawHead();
  drawParties();
  drawTable();

  // keep the totals box and the notes column on the same page
  const totalsBlockH = 74;
  if (y + totalsBlockH > PAGE_H - M - FOOTER_RESERVE) newPage();
  const lowerStart = y;
  drawTotals();
  drawNotesAndPay(lowerStart);
  drawSignature();

  // footers
  const pages = doc.getNumberOfPages();
  for (let p = 1; p <= pages; p++) {
    doc.setPage(p);
    doc.setDrawColor(229, 231, 235);
    doc.setLineWidth(0.2);
    doc.line(M, PAGE_H - 13, PAGE_W - M, PAGE_H - 13);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(156, 163, 175);
    doc.text(safe(`${business.name || "Invoice"}  |  ${inv.number}`), M, PAGE_H - 9);
    doc.text(`Page ${p} of ${pages}`, PAGE_W - M, PAGE_H - 9, { align: "right" });
    doc.text(safe(DOC_LABELS[inv.docType]), PAGE_W / 2, PAGE_H - 9, { align: "center" });
  }

  const filename =
    opts?.filename ??
    `${(inv.number || "invoice").replace(/[^\w.-]+/g, "-")}${inv.customer.name ? `-${inv.customer.name.replace(/[^\w]+/g, "-")}` : ""}.pdf`;
  doc.save(filename);
}

/* ------------------------------------------------------------------ logo */

interface Logo {
  data: string;
  fmt: "PNG" | "JPEG";
  w: number;
  h: number;
}

async function loadLogo(dataUrl: string): Promise<Logo | null> {
  if (!dataUrl || !dataUrl.startsWith("data:image")) return null;
  const fmt: "PNG" | "JPEG" = /image\/jpe?g/i.test(dataUrl) ? "JPEG" : "PNG";
  try {
    const img = await new Promise<HTMLImageElement | null>((resolve) => {
      if (typeof Image === "undefined") return resolve(null);
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => resolve(null);
      el.src = dataUrl;
    });
    if (!img || !img.naturalWidth) return null;
    return { data: dataUrl, fmt, w: img.naturalWidth, h: img.naturalHeight };
  } catch {
    return null;
  }
}
