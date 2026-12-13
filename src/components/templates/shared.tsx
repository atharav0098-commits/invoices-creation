import type { CSSProperties, ReactNode } from "react";
import type { Invoice, Business } from "@/lib/types";
import { DOC_LABELS } from "@/lib/types";
import type { InvoiceTotals } from "@/lib/calc";
import { formatMoney, formatNumber, currencyMeta } from "@/lib/format";

export interface TProps {
  inv: Invoice;
  business: Business;
  totals: InvoiceTotals;
}

export const FONT_STACKS: Record<string, string> = {
  inter: 'var(--font-sans)',
  serif: 'Georgia, "Times New Roman", serif',
  mono: 'var(--font-mono)',
  display: 'var(--font-display)',
};

export const ACCENT_SWATCHES = [
  "#2563EB",
  "#0F766E",
  "#B45309",
  "#111827",
  "#7C3AED",
  "#BE123C",
  "#0369A1",
  "#4D7C0F",
];

export const FONT_OPTIONS = [
  { value: "inter", label: "Inter Tight" },
  { value: "serif", label: "Georgia" },
  { value: "mono", label: "IBM Plex Mono" },
  { value: "display", label: "Instrument Serif" },
];

export function sheetStyle(inv: Invoice): CSSProperties {
  return {
    fontFamily: FONT_STACKS[inv.font] ?? FONT_STACKS.inter,
    color: "#111827",
    backgroundColor: "#ffffff",
  };
}

export function docTitle(inv: Invoice): string {
  return DOC_LABELS[docTypeOf(inv)];
}

function docTypeOf(inv: Invoice) {
  return inv.docType;
}

/* ------------------------------------------------------------------ words */

const ONES = [
  "", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten",
  "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen",
];
const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

function belowHundred(n: number): string {
  if (n < 20) return ONES[n];
  const t = Math.floor(n / 10);
  const o = n % 10;
  return `${TENS[t]}${o ? ` ${ONES[o]}` : ""}`;
}

function belowThousand(n: number): string {
  const h = Math.floor(n / 100);
  const rest = n % 100;
  const parts: string[] = [];
  if (h) parts.push(`${ONES[h]} Hundred`);
  if (rest) parts.push(belowHundred(rest));
  return parts.join(" ");
}

function indianWords(n: number): string {
  if (n === 0) return "Zero";
  const parts: string[] = [];
  const crore = Math.floor(n / 10000000);
  const lakh = Math.floor((n % 10000000) / 100000);
  const thousand = Math.floor((n % 100000) / 1000);
  const rest = n % 1000;
  if (crore) parts.push(`${indianWords(crore)} Crore`);
  if (lakh) parts.push(`${belowThousand(lakh)} Lakh`);
  if (thousand) parts.push(`${belowThousand(thousand)} Thousand`);
  if (rest) parts.push(belowThousand(rest));
  return parts.join(" ");
}

function westernWords(n: number): string {
  if (n === 0) return "Zero";
  const parts: string[] = [];
  const million = Math.floor(n / 1000000);
  const thousand = Math.floor((n % 1000000) / 1000);
  const rest = n % 1000;
  if (million) parts.push(`${westernWords(million)} Million`);
  if (thousand) parts.push(`${belowThousand(thousand)} Thousand`);
  if (rest) parts.push(belowThousand(rest));
  return parts.join(" ");
}

const CURRENCY_WORDS: Record<string, { major: string; minor: string }> = {
  INR: { major: "Rupees", minor: "Paise" },
  USD: { major: "US Dollars", minor: "Cents" },
  EUR: { major: "Euros", minor: "Cents" },
  GBP: { major: "Pounds", minor: "Pence" },
};

export function amountInWords(minor: number, currency: string): string {
  const abs = Math.abs(Math.round(minor));
  const majorUnits = Math.floor(abs / 100);
  const minorUnits = abs % 100;
  const words = currency === "INR" ? indianWords(majorUnits) : westernWords(majorUnits);
  const names = CURRENCY_WORDS[currency] ?? CURRENCY_WORDS.INR;
  const head = `${names.major} ${words}`.replace(/\s+/g, " ").trim();
  const tail = minorUnits ? ` and ${belowHundred(minorUnits)} ${names.minor}` : "";
  return `${head}${tail} Only`;
}

/* ------------------------------------------------------------------ atoms */

export function Micro({ children, color = "#6B7280", className }: { children: ReactNode; color?: string; className?: string }) {
  return (
    <span
      className={className}
      style={{
        fontSize: 9.5,
        letterSpacing: "0.12em",
        textTransform: "uppercase",
        color,
        fontFamily: "var(--font-mono)",
      }}
    >
      {children}
    </span>
  );
}

export function LogoBlock({
  business,
  accent,
  size = "md",
}: {
  business: Business;
  accent: string;
  size?: "sm" | "md" | "lg";
}) {
  const dims = size === "lg" ? { h: 46 } : size === "sm" ? { h: 28 } : { h: 36 };
  if (business.logoDataUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={business.logoDataUrl}
        alt={business.name}
        style={{ maxHeight: dims.h, maxWidth: 190, objectFit: "contain", display: "block" }}
      />
    );
  }
  const initials = (business.name || "IN")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
  return (
    <div className="flex items-center gap-2.5">
      <span
        className="flex items-center justify-center font-semibold text-white"
        style={{
          height: dims.h,
          minWidth: dims.h,
          paddingInline: 6,
          background: accent,
          fontSize: dims.h * 0.42,
          letterSpacing: "0.04em",
          borderRadius: 3,
        }}
      >
        {initials || "IN"}
      </span>
    </div>
  );
}

export function AddressLines({ business, color = "#6B7280" }: { business: Business; color?: string }) {
  const line = [business.address, [business.city, business.pincode].filter(Boolean).join(" - "), [business.state, business.country].filter(Boolean).join(", ")]
    .filter(Boolean)
    .join(", ");
  return (
    <div style={{ fontSize: 11, lineHeight: 1.6, color }} className="whitespace-pre-line">
      {line}
      {business.phone ? (
        <>
          <br />
          {business.phone}
        </>
      ) : null}
      {business.email ? (
        <>
          <br />
          {business.email}
        </>
      ) : null}
      {business.website ? (
        <>
          <br />
          {business.website}
        </>
      ) : null}
    </div>
  );
}

export function BillTo({ inv, accent, label = "Billed To" }: { inv: Invoice; accent: string; label?: string }) {
  const c = inv.customer;
  const empty = !c.name;
  return (
    <div>
      <Micro color={accent}>{label}</Micro>
      <div style={{ marginTop: 7 }}>
        <div style={{ fontSize: 13.5, fontWeight: 600, letterSpacing: "-0.01em" }}>
          {empty ? "—" : c.name}
        </div>
        <div style={{ fontSize: 11, lineHeight: 1.65, color: "#4B5563", marginTop: 3 }}>
          {c.address && (
            <>
              {c.address}
              <br />
            </>
          )}
          {[c.city, c.pincode].filter(Boolean).join(" - ")}
          {c.city || c.pincode ? <br /> : null}
          {[c.state, c.country].filter(Boolean).join(", ")}
          {c.state || c.country ? <br /> : null}
          {c.gstin && (
            <span style={{ fontFamily: "var(--font-mono)", fontSize: 10.5 }}>
              GSTIN: {c.gstin}
              <br />
            </span>
          )}
          {c.phone && (
            <>
              {c.phone}
              <br />
            </>
          )}
          {c.email}
        </div>
      </div>
    </div>
  );
}

export function MetaList({
  rows,
  accent,
  align = "right",
}: {
  rows: { k: string; v: ReactNode; mono?: boolean }[];
  accent: string;
  align?: "right" | "left";
}) {
  return (
    <div style={{ textAlign: align }}>
      <Micro color={accent}>Details</Micro>
      <table style={{ marginTop: 7, marginLeft: align === "right" ? "auto" : 0 }}>
        <tbody>
          {rows.map((r) => (
            <tr key={r.k}>
              <td
                style={{
                  fontSize: 10.5,
                  color: "#6B7280",
                  paddingRight: 14,
                  paddingBottom: 3.5,
                  textTransform: "uppercase",
                  letterSpacing: "0.06em",
                  whiteSpace: "nowrap",
                  fontFamily: "var(--font-mono)",
                }}
              >
                {r.k}
              </td>
              <td
                style={{
                  fontSize: 12,
                  fontWeight: 600,
                  textAlign: "right",
                  paddingBottom: 3.5,
                  fontFamily: r.mono === false ? undefined : "var(--font-mono)",
                  fontVariantNumeric: "tabular-nums",
                  whiteSpace: "nowrap",
                }}
              >
                {r.v}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function AmountWords({ minor, currency, accent }: { minor: number; currency: string; accent: string }) {
  return (
    <div style={{ marginTop: 10 }}>
      <Micro color={accent}>Amount in words</Micro>
      <div style={{ fontSize: 11.5, fontStyle: "italic", marginTop: 4, color: "#374151" }}>
        {amountInWords(minor, currency)}
      </div>
    </div>
  );
}

export function PaymentBox({ inv, business, accent }: { inv: Invoice; business: Business; accent: string }) {
  const rows: { k: string; v: string }[] = [];
  if (business.bankName) rows.push({ k: "Bank", v: business.bankName });
  if (business.bankAccount) rows.push({ k: "A/C No", v: business.bankAccount });
  if (business.bankIfsc) rows.push({ k: "IFSC", v: business.bankIfsc });
  if (business.upi) rows.push({ k: "UPI", v: business.upi });
  if (!rows.length && !inv.paymentInstructions) return null;
  return (
    <div>
      <Micro color={accent}>Payment details</Micro>
      <div style={{ marginTop: 7, fontSize: 11, lineHeight: 1.7, color: "#374151" }}>
        {rows.map((r) => (
          <div key={r.k} className="flex gap-2">
            <span style={{ color: "#9CA3AF", minWidth: 54, fontFamily: "var(--font-mono)", fontSize: 10, textTransform: "uppercase", letterSpacing: "0.06em" }}>
              {r.k}
            </span>
            <span style={{ fontFamily: "var(--font-mono)", fontSize: 10.5 }}>{r.v}</span>
          </div>
        ))}
        {inv.paymentInstructions && <div style={{ marginTop: 4, whiteSpace: "pre-line" }}>{inv.paymentInstructions}</div>}
      </div>
    </div>
  );
}

export function NotesBlock({ inv, accent }: { inv: Invoice; accent: string }) {
  if (!inv.notes && !inv.terms) return null;
  return (
    <div className="grid" style={{ gridTemplateColumns: inv.terms ? "1fr 1.3fr" : "1fr", gap: 22 }}>
      {inv.notes && (
        <div>
          <Micro color={accent}>Notes</Micro>
          <div style={{ fontSize: 10.5, lineHeight: 1.7, color: "#4B5563", marginTop: 6, whiteSpace: "pre-line" }}>
            {inv.notes}
          </div>
        </div>
      )}
      {inv.terms && (
        <div>
          <Micro color={accent}>Terms &amp; conditions</Micro>
          <div style={{ fontSize: 10.5, lineHeight: 1.7, color: "#4B5563", marginTop: 6, whiteSpace: "pre-line" }}>
            {inv.terms}
          </div>
        </div>
      )}
    </div>
  );
}

export function TotalsList({
  totals,
  inv,
  accent,
  variant = "plain",
}: {
  totals: InvoiceTotals;
  inv: Invoice;
  accent: string;
  variant?: "plain" | "tinted" | "grid";
}) {
  const cur = inv.currency;
  const showTax = inv.taxMode !== "none" && totals.taxMinor !== 0;
  const rows: { k: string; v: string; strong?: boolean }[] = [
    { k: "Subtotal", v: formatMoney(totals.subtotalMinor, cur) },
  ];
  if (totals.lineDiscountMinor > 0)
    rows.push({ k: "Item discounts", v: `− ${formatMoney(totals.lineDiscountMinor, cur)}` });
  if (totals.overallDiscountMinor > 0)
    rows.push({ k: `Discount ${inv.overallDiscountPct}%`, v: `− ${formatMoney(totals.overallDiscountMinor, cur)}` });
  if (showTax) {
    if (inv.supplyType === "interstate") rows.push({ k: `IGST`, v: formatMoney(totals.igstMinor, cur) });
    else {
      rows.push({ k: "CGST", v: formatMoney(totals.cgstMinor, cur) });
      rows.push({ k: "SGST", v: formatMoney(totals.sgstMinor, cur) });
    }
  }
  if (totals.shippingMinor > 0) rows.push({ k: "Shipping", v: formatMoney(totals.shippingMinor, cur) });
  if (totals.extraMinor > 0) rows.push({ k: inv.extraLabel || "Additional charges", v: formatMoney(totals.extraMinor, cur) });

  const isTint = variant === "tinted";
  const isGrid = variant === "grid";

  return (
    <div
      style={{
        minWidth: 250,
        marginLeft: "auto",
        border: isGrid ? "1px solid #E5E7EB" : "none",
        background: isTint ? "#F7F9FC" : "transparent",
        padding: isGrid ? 0 : isTint ? 14 : 0,
        borderRadius: isTint ? 4 : 0,
      }}
    >
      {rows.map((r) => (
        <div
          key={r.k}
          className="flex items-baseline justify-between gap-6"
          style={{
            padding: isGrid ? "6px 12px" : "5px 0",
            borderBottom: isGrid ? "1px solid #EEF0F3" : "none",
            fontSize: 12,
          }}
        >
          <span style={{ color: "#6B7280" }}>{r.k}</span>
          <span style={{ fontFamily: "var(--font-mono)", fontVariantNumeric: "tabular-nums", fontWeight: 500 }}>
            {r.v}
          </span>
        </div>
      ))}
      <div
        className="flex items-baseline justify-between gap-6"
        style={{
          marginTop: isTint || isGrid ? 6 : 8,
          paddingTop: 9,
          borderTop: `2px solid ${accent}`,
          padding: isGrid ? "9px 12px" : undefined,
        }}
      >
        <span style={{ fontSize: 11, letterSpacing: "0.1em", textTransform: "uppercase", fontFamily: "var(--font-mono)", color: "#111827" }}>
          Total {cur}
        </span>
        <span style={{ fontSize: 19, fontWeight: 700, fontFamily: "var(--font-mono)", fontVariantNumeric: "tabular-nums", color: accent }}>
          {formatMoney(totals.totalMinor, cur)}
        </span>
      </div>
      {totals.paidMinor > 0 && (
        <>
          <div className="flex items-baseline justify-between gap-6" style={{ padding: "6px 0 0", fontSize: 12 }}>
            <span style={{ color: "#6B7280" }}>Paid</span>
            <span style={{ fontFamily: "var(--font-mono)", fontVariantNumeric: "tabular-nums", color: "#16A34A" }}>
              − {formatMoney(totals.paidMinor, cur)}
            </span>
          </div>
          <div className="flex items-baseline justify-between gap-6" style={{ padding: "6px 0 0", fontSize: 12 }}>
            <span style={{ color: "#111827", fontWeight: 600 }}>Balance due</span>
            <span style={{ fontFamily: "var(--font-mono)", fontVariantNumeric: "tabular-nums", fontWeight: 700 }}>
              {formatMoney(totals.balanceMinor, cur)}
            </span>
          </div>
        </>
      )}
      {inv.reverseCharge && (
        <div style={{ marginTop: 8, fontSize: 10, color: "#6B7280", textTransform: "uppercase", letterSpacing: "0.08em", fontFamily: "var(--font-mono)" }}>
          Reverse charge applicable
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ items table */

export type TableStyle = "underline" | "filled" | "grid" | "borderless" | "gst";

export function ItemsTable({
  inv,
  totals,
  accent,
  style = "underline",
}: {
  inv: Invoice;
  totals: InvoiceTotals;
  accent: string;
  style?: TableStyle;
}) {
  const cur = inv.currency;
  const showHsn = totals.lines.some((l) => l.hsn);
  const showDiscount = totals.lines.some((l) => l.discountPct > 0);
  const showTaxCol = inv.taxMode !== "none" && totals.lines.some((l) => l.taxRate > 0);
  const gst = style === "gst";
  const interstate = inv.supplyType === "interstate";

  const th: CSSProperties = {
    fontSize: 9.5,
    letterSpacing: "0.1em",
    textTransform: "uppercase",
    fontFamily: "var(--font-mono)",
    fontWeight: 500,
    padding: "8px 8px",
    verticalAlign: "bottom",
  };
  const td: CSSProperties = {
    fontSize: 11.5,
    padding: "9px 8px",
    verticalAlign: "top",
    lineHeight: 1.45,
  };
  const num: CSSProperties = { textAlign: "right", fontVariantNumeric: "tabular-nums", fontFamily: "var(--font-mono" + ")" };

  const headBg = style === "filled" ? accent : style === "grid" || gst ? "#F3F4F6" : "transparent";
  const headColor = style === "filled" ? "#FFFFFF" : "#6B7280";
  const rowBorder =
    style === "underline"
      ? "1px solid #EEF0F3"
      : style === "borderless"
        ? "none"
        : style === "filled"
          ? "1px solid rgba(255,255,255,0.22)"
          : "1px solid #E5E7EB";

  return (
    <table style={{ width: "100%", borderCollapse: "collapse", marginTop: 18 }}>
      <thead>
        <tr style={{ background: headBg, color: headColor }}>
          <th style={{ ...th, width: 26, textAlign: "left", color: headColor }}>#</th>
          {gst && <th style={{ ...th, width: 66, textAlign: "left", color: headColor }}>HSN/SAC</th>}
          <th style={{ ...th, textAlign: "left", color: headColor }}>Description</th>
          <th style={{ ...th, ...num, width: 48, color: headColor }}>Qty</th>
          <th style={{ ...th, ...num, width: 44, color: headColor }}>Unit</th>
          <th style={{ ...th, ...num, width: 74, color: headColor }}>Rate</th>
          {showDiscount && <th style={{ ...th, ...num, width: 48, color: headColor }}>Disc</th>}
          {gst ? (
            <>
              <th style={{ ...th, ...num, width: 74, color: headColor }}>Taxable</th>
              <th style={{ ...th, ...num, width: 54, color: headColor }}>GST%</th>
              <th style={{ ...th, ...num, width: 74, color: headColor }}>
                {interstate ? "IGST" : "CGST"}
              </th>
              {!interstate && <th style={{ ...th, ...num, width: 74, color: headColor }}>SGST</th>}
            </>
          ) : (
            <>
              {showTaxCol && <th style={{ ...th, ...num, width: 52, color: headColor }}>Tax</th>}
              <th style={{ ...th, ...num, width: 86, color: headColor }}>Amount</th>
            </>
          )}
          {gst && <th style={{ ...th, ...num, width: 86, color: headColor }}>Total</th>}
        </tr>
      </thead>
      <tbody>
        {totals.lines.map((l, i) => {
          const isLast = i === totals.lines.length - 1;
          const bg =
            style === "filled"
              ? i % 2
                ? "rgba(255,255,255,0.06)"
                : "transparent"
              : style === "grid" || style === "gst"
                ? i % 2
                  ? "#FAFAFB"
                  : "transparent"
                : "transparent";
          const base: CSSProperties = { ...td, background: bg, borderBottom: isLast && style !== "borderless" ? rowBorder : rowBorder };
          return (
            <tr key={l.id}>
              <td style={{ ...base, fontFamily: "var(--font-mono)", color: "#9CA3AF", fontSize: 10.5 }}>{i + 1}</td>
              {gst && (
                <td style={{ ...base, fontFamily: "var(--font-mono)", fontSize: 10.5, color: "#4B5563" }}>
                  {l.hsn || "—"}
                </td>
              )}
              <td style={{ ...base }}>
                <span style={{ fontWeight: 500, color: style === "filled" ? "#FFFFFF" : "#111827" }}>
                  {l.description || "—"}
                </span>
                {l.hsn && !gst && (
                  <span style={{ display: "block", fontSize: 9.5, color: "#9CA3AF", fontFamily: "var(--font-mono)", marginTop: 3 }}>
                    HSN/SAC {l.hsn}
                  </span>
                )}
                {showDiscount && l.discountPct > 0 && (
                  <span style={{ display: "block", fontSize: 9.5, color: accent, fontFamily: "var(--font-mono)", marginTop: 3 }}>
                    {l.discountPct}% discount applied
                  </span>
                )}
              </td>
              <td style={{ ...base, ...num }}>{formatNumber(l.qty, l.qty % 1 === 0 ? 0 : 2)}</td>
              <td style={{ ...base, ...num, color: "#6B7280", fontSize: 10.5 }}>{l.unit}</td>
              <td style={{ ...base, ...num }}>{formatMoney(l.rateMinor, cur, { decimals: 2 })}</td>
              {showDiscount && (
                <td style={{ ...base, ...num, color: l.discountPct ? accent : "#D1D5DB" }}>
                  {l.discountPct ? `${l.discountPct}%` : "—"}
                </td>
              )}
              {gst ? (
                <>
                  <td style={{ ...base, ...num }}>{formatMoney(l.taxableMinor, cur)}</td>
                  <td style={{ ...base, ...num, color: "#6B7280" }}>{l.taxRate ? `${l.taxRate}%` : "—"}</td>
                  <td style={{ ...base, ...num }}>
                    {interstate ? formatMoney(l.taxMinor, cur) : formatMoney(Math.round(l.taxMinor / 2), cur)}
                  </td>
                  {!interstate && (
                    <td style={{ ...base, ...num }}>
                      {formatMoney(l.taxMinor - Math.round(l.taxMinor / 2), cur)}
                    </td>
                  )}
                </>
              ) : (
                <>
                  {showTaxCol && (
                    <td style={{ ...base, ...num, color: "#6B7280" }}>
                      {l.taxRate ? `${l.taxRate}%` : "—"}
                    </td>
                  )}
                  <td style={{ ...base, ...num, fontWeight: 600 }}>
                    {formatMoney(inv.taxMode === "inclusive" ? l.totalMinor : l.taxableMinor + l.taxMinor, cur)}
                  </td>
                </>
              )}
              {gst && (
                <td style={{ ...base, ...num, fontWeight: 600 }}>{formatMoney(l.totalMinor, cur)}</td>
              )}
            </tr>
          );
        })}
        {totals.lines.length === 0 && (
          <tr>
            <td colSpan={gst ? 11 : showDiscount ? 8 : 7} style={{ ...td, color: "#9CA3AF", textAlign: "center", padding: "22px 8px" }}>
              No line items yet
            </td>
          </tr>
        )}
      </tbody>
    </table>
  );
}

export function Signature({ label = "Authorised signatory", business }: { label?: string; business: Business }) {
  return (
    <div style={{ textAlign: "right", minWidth: 190 }}>
      <div style={{ borderTop: "1px solid #111827", paddingTop: 6, display: "inline-block", minWidth: 180, textAlign: "center" }}>
        <div style={{ fontSize: 9.5, letterSpacing: "0.1em", textTransform: "uppercase", fontFamily: "var(--font-mono)", color: "#6B7280" }}>
          {label}
        </div>
        <div style={{ fontSize: 11, fontWeight: 600, marginTop: 3 }}>
          {business.name || "—"}
        </div>
      </div>
    </div>
  );
}

export function currencySymbolOf(currency: string) {
  return currencyMeta(currency).symbol;
}

/** The physical A4 sheet: 794 × 1123 px at 96dpi. */
export function Sheet({
  inv,
  children,
  className,
  style,
}: {
  inv: Invoice;
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <div
      className={className}
      style={{
        width: 794,
        minHeight: 1123,
        backgroundColor: "#ffffff",
        position: "relative",
        overflow: "hidden",
        ...sheetStyle(inv),
        ...style,
      }}
    >
      {children}
    </div>
  );
}
