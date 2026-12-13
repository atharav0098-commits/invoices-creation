import type { TProps } from "./shared";
import {
  AddressLines,
  AmountWords,
  BillTo,
  ItemsTable,
  LogoBlock,
  MetaList,
  Micro,
  NotesBlock,
  PaymentBox,
  Sheet,
  Signature,
  TotalsList,
  amountInWords,
  docTitle,
} from "./shared";

/* ================================================================ 1. MODERN */

export function ModernTemplate({ inv, business, totals }: TProps) {
  const accent = inv.accent;
  return (
    <Sheet inv={inv}>
      <div style={{ padding: "48px 56px 40px" }}>
        <div className="flex items-start justify-between gap-10">
          <div>
            <LogoBlock business={business} accent={accent} />
            <div style={{ marginTop: 12, fontSize: 16, fontWeight: 600, letterSpacing: "-0.015em" }}>
              {business.name || "Your business"}
            </div>
            <div style={{ marginTop: 6, maxWidth: 300 }}>
              <AddressLines business={business} />
            </div>
          </div>
          <div style={{ textAlign: "right" }}>
            <div
              style={{
                fontSize: 34,
                fontWeight: 700,
                letterSpacing: "-0.035em",
                lineHeight: 1,
                textTransform: "uppercase",
              }}
            >
              {docTitle(inv)}
            </div>
            <div style={{ marginTop: 10, fontSize: 13, fontWeight: 600, fontFamily: "var(--font-mono)", color: accent }}>
              {inv.number}
            </div>
            <div style={{ marginTop: 14 }}>
              <MetaList
                accent={accent}
                rows={[
                  { k: "Issued", v: inv.issueDate },
                  { k: "Due", v: inv.dueDate || "—" },
                  { k: "Terms", v: inv.paymentTerms || "—", mono: false },
                ]}
              />
            </div>
          </div>
        </div>

        <div style={{ height: 3, background: accent, marginTop: 26 }} />
        <div style={{ height: 1, background: "#E5E7EB", marginTop: 3 }} />

        <div className="grid gap-8" style={{ gridTemplateColumns: "1.2fr 1fr", marginTop: 26 }}>
          <BillTo inv={inv} accent={accent} />
          <div>
            <Micro color={accent}>Reference</Micro>
            <div style={{ marginTop: 7, display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px 18px" }}>
              {[
                { k: "Invoice no.", v: inv.number },
                { k: "Purchase order", v: inv.poNumber || "—" },
                { k: "Place of supply", v: inv.placeOfSupply || "—" },
                { k: "Reverse charge", v: inv.reverseCharge ? "Applicable" : "No" },
              ].map((r) => (
                <div key={r.k}>
                  <div
                    style={{
                      fontSize: 9.5,
                      fontFamily: "var(--font-mono)",
                      letterSpacing: "0.1em",
                      textTransform: "uppercase",
                      color: "#9CA3AF",
                    }}
                  >
                    {r.k}
                  </div>
                  <div style={{ fontSize: 12, fontWeight: 500, marginTop: 3, fontFamily: "var(--font-mono)" }}>{r.v}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <ItemsTable inv={inv} totals={totals} accent={accent} style="underline" />

        <div className="flex items-start justify-between gap-10" style={{ marginTop: 22 }}>
          <div style={{ flex: 1 }}>
            <PaymentBox inv={inv} business={business} accent={accent} />
            <div style={{ marginTop: 16 }}>
              <AmountWords minor={totals.totalMinor} currency={inv.currency} accent={accent} />
            </div>
          </div>
          <TotalsList inv={inv} totals={totals} accent={accent} variant="plain" />
        </div>

        <div style={{ marginTop: 26 }}>
          <NotesBlock inv={inv} accent={accent} />
        </div>

        <div className="flex items-end justify-between" style={{ marginTop: 34 }}>
          <div style={{ fontSize: 10, color: "#9CA3AF", fontFamily: "var(--font-mono)", letterSpacing: "0.06em" }}>
            {business.gstin ? `GSTIN ${business.gstin}` : business.website || ""}
          </div>
          <Signature business={business} />
        </div>
      </div>
    </Sheet>
  );
}

/* ================================================================ 2. MINIMAL */

export function MinimalTemplate({ inv, business, totals }: TProps) {
  const accent = inv.accent;
  return (
    <Sheet inv={inv} style={{ padding: "58px 66px 46px" }}>
      <div className="flex items-start justify-between gap-10">
        <div>
          <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: "0.2em", textTransform: "uppercase" }}>
            {business.name || "Your business"}
          </div>
          <div style={{ marginTop: 10, maxWidth: 280 }}>
            <AddressLines business={business} color="#9CA3AF" />
          </div>
        </div>
        <div style={{ textAlign: "right" }}>
          <div style={{ fontSize: 44, fontWeight: 300, letterSpacing: "-0.04em", lineHeight: 0.95 }}>{docTitle(inv)}</div>
          <div style={{ marginTop: 12, fontFamily: "var(--font-mono)", fontSize: 11.5, color: accent }}>
            {inv.number}
          </div>
        </div>
      </div>

      <div style={{ height: 1, background: "#111827", marginTop: 34 }} />

      <div className="grid gap-10" style={{ gridTemplateColumns: "1.3fr 1fr", marginTop: 26 }}>
        <BillTo inv={inv} accent="#111827" />
        <div className="grid gap-4" style={{ alignContent: "start" }}>
          {[
            { k: "Issue date", v: inv.issueDate },
            { k: "Due date", v: inv.dueDate || "—" },
            { k: "Payment terms", v: inv.paymentTerms || "—" },
            ...(inv.poNumber ? [{ k: "PO number", v: inv.poNumber }] : []),
          ].map((r) => (
            <div key={r.k} className="flex items-baseline justify-between gap-4" style={{ borderBottom: "1px solid #F3F4F6", paddingBottom: 7 }}>
              <span
                style={{
                  fontSize: 9.5,
                  fontFamily: "var(--font-mono)",
                  letterSpacing: "0.12em",
                  textTransform: "uppercase",
                  color: "#9CA3AF",
                }}
              >
                {r.k}
              </span>
              <span style={{ fontSize: 12.5, fontFamily: "var(--font-mono)", fontWeight: 500 }}>{r.v}</span>
            </div>
          ))}
        </div>
      </div>

      <ItemsTable inv={inv} totals={totals} accent={accent} style="underline" />

      <div className="flex items-start justify-between gap-10" style={{ marginTop: 26 }}>
        <div style={{ flex: 1, maxWidth: 330 }}>
          <PaymentBox inv={inv} business={business} accent="#111827" />
        </div>
        <TotalsList inv={inv} totals={totals} accent={accent} variant="plain" />
      </div>

      <div style={{ marginTop: 30 }}>
        <NotesBlock inv={inv} accent="#111827" />
      </div>

      <div style={{ position: "absolute", left: 66, right: 66, bottom: 40 }}>
        <div style={{ height: 1, background: "#E5E7EB" }} />
        <div
          className="flex items-center justify-between"
          style={{ marginTop: 10, fontSize: 10, color: "#9CA3AF", fontFamily: "var(--font-mono)", letterSpacing: "0.06em" }}
        >
          <span>{business.email}</span>
          <span>{business.phone}</span>
        </div>
      </div>
    </Sheet>
  );
}

/* ================================================================ 3. CLASSIC */

export function ClassicTemplate({ inv, business, totals }: TProps) {
  const accent = inv.accent;
  const serif = inv.font === "inter" ? 'Georgia, "Times New Roman", serif' : undefined;
  const cell = { border: "1px solid #111827", padding: "7px 9px", fontSize: 11.5, verticalAlign: "top" as const };
  const head = {
    ...cell,
    background: "#F3F4F6",
    fontSize: 9.5,
    fontFamily: "var(--font-mono)",
    letterSpacing: "0.1em",
    textTransform: "uppercase" as const,
    fontWeight: 600,
  };
  const right = { textAlign: "right" as const, fontVariantNumeric: "tabular-nums" as const, fontFamily: "var(--font-mono)" };

  return (
    <Sheet inv={inv} style={{ padding: "44px 52px 40px", fontFamily: serif }}>
      <div style={{ textAlign: "center" }}>
        <div style={{ fontSize: 22, fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase" }}>
          {business.name || "Your business"}
        </div>
        {business.tagline && (
          <div style={{ fontSize: 11, letterSpacing: "0.16em", textTransform: "uppercase", color: "#6B7280", marginTop: 5 }}>
            {business.tagline}
          </div>
        )}
        <div style={{ fontSize: 11, color: "#4B5563", marginTop: 8, lineHeight: 1.6 }}>
          {[business.address, business.city, business.state, business.pincode].filter(Boolean).join(", ")}
          <br />
          {[business.phone, business.email].filter(Boolean).join("  ·  ")}
        </div>
        {business.gstin && (
          <div style={{ fontSize: 11, fontFamily: "var(--font-mono)", marginTop: 4 }}>GSTIN: {business.gstin}</div>
        )}
      </div>

      <div style={{ borderTop: "3px solid #111827", marginTop: 16, paddingTop: 3 }}>
        <div style={{ borderTop: "1px solid #111827" }} />
      </div>

      <div className="flex items-center justify-between" style={{ marginTop: 18 }}>
        <div style={{ fontSize: 12, fontFamily: "var(--font-mono)" }}>
          No. <strong>{inv.number}</strong>
        </div>
        <div
          style={{
            border: "1px solid #111827",
            padding: "5px 26px",
            fontSize: 13,
            fontWeight: 700,
            letterSpacing: "0.22em",
            textTransform: "uppercase",
          }}
        >
          {docTitle(inv)}
        </div>
        <div style={{ fontSize: 12, fontFamily: "var(--font-mono)" }}>Date {inv.issueDate}</div>
      </div>

      <div className="grid" style={{ gridTemplateColumns: "1fr 1fr", marginTop: 20 }}>
        <div style={{ ...cell, borderTop: "none", borderLeft: "none" }}>
          <div style={{ fontSize: 9.5, letterSpacing: "0.14em", textTransform: "uppercase", color: "#6B7280", marginBottom: 6 }}>
            Buyer / Billed to
          </div>
          <div style={{ fontSize: 13, fontWeight: 700 }}>{inv.customer.name || "—"}</div>
          <div style={{ fontSize: 11, lineHeight: 1.65, marginTop: 3, color: "#374151" }}>
            {inv.customer.address && (
              <>
                {inv.customer.address}
                <br />
              </>
            )}
            {[inv.customer.city, inv.customer.pincode].filter(Boolean).join(" - ")}
            <br />
            {[inv.customer.state, inv.customer.country].filter(Boolean).join(", ")}
            {inv.customer.gstin && (
              <>
                <br />
                <span style={{ fontFamily: "var(--font-mono)" }}>GSTIN: {inv.customer.gstin}</span>
              </>
            )}
          </div>
        </div>
        <div style={{ ...cell, borderTop: "none", borderRight: "none" }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <tbody>
              {[
                { k: "Invoice date", v: inv.issueDate },
                { k: "Due date", v: inv.dueDate || "—" },
                { k: "Payment terms", v: inv.paymentTerms || "—" },
                { k: "Place of supply", v: inv.placeOfSupply || "—" },
                ...(inv.poNumber ? [{ k: "P.O. no.", v: inv.poNumber }] : []),
              ].map((r) => (
                <tr key={r.k}>
                  <td style={{ fontSize: 10, textTransform: "uppercase", letterSpacing: "0.08em", color: "#6B7280", paddingBottom: 5 }}>
                    {r.k}
                  </td>
                  <td style={{ ...right, fontSize: 11.5, paddingBottom: 5, textAlign: "right" }}>{r.v}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <table style={{ width: "100%", borderCollapse: "collapse", marginTop: 0 }}>
        <thead>
          <tr>
            <th style={{ ...head, width: 30, textAlign: "left" }}>#</th>
            <th style={{ ...head, textAlign: "left" }}>Description of goods / services</th>
            <th style={{ ...head, ...right, width: 60 }}>Qty</th>
            <th style={{ ...head, ...right, width: 84 }}>Rate</th>
            <th style={{ ...head, ...right, width: 80 }}>Amount</th>
          </tr>
        </thead>
        <tbody>
          {totals.lines.map((l, i) => (
            <tr key={l.id}>
              <td style={{ ...cell, fontFamily: "var(--font-mono)", color: "#6B7280" }}>{i + 1}</td>
              <td style={cell}>
                <strong style={{ fontWeight: 600 }}>{l.description || "—"}</strong>
                {l.hsn && (
                  <div style={{ fontSize: 10, color: "#6B7280", marginTop: 2, fontFamily: "var(--font-mono)" }}>
                    HSN/SAC {l.hsn}
                  </div>
                )}
              </td>
              <td style={{ ...cell, ...right }}>
                {l.qty} {l.unit}
              </td>
              <td style={{ ...cell, ...right }}>{l.rateMinor / 100}</td>
              <td style={{ ...cell, ...right, fontWeight: 600 }}>
                {(inv.taxMode === "inclusive" ? l.totalMinor : l.taxableMinor + l.taxMinor) / 100}
              </td>
            </tr>
          ))}
          {totals.lines.length === 0 && (
            <tr>
              <td style={{ ...cell, textAlign: "center", color: "#9CA3AF", padding: 20 }} colSpan={5}>
                No line items yet
              </td>
            </tr>
          )}
        </tbody>
      </table>

      <div className="grid" style={{ gridTemplateColumns: "1.15fr 1fr", marginTop: 18 }}>
        <div style={{ border: "1px solid #111827", padding: "12px 14px" }}>
          <div style={{ fontSize: 9.5, letterSpacing: "0.14em", textTransform: "uppercase", color: "#6B7280" }}>
            Amount in words
          </div>
          <div style={{ fontSize: 12, fontStyle: "italic", marginTop: 6 }}>
            {amountInWords(totals.totalMinor, inv.currency)}
          </div>
          <div style={{ marginTop: 12 }}>
            <PaymentBox inv={inv} business={business} accent="#111827" />
          </div>
        </div>
        <div style={{ border: "1px solid #111827", borderTop: "none" }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <tbody>
              <tr>
                <td style={{ ...cell, border: "none", borderBottom: "1px solid #111827" }}>Subtotal</td>
                <td style={{ ...cell, ...right, border: "none", borderBottom: "1px solid #111827" }}>
                  {totals.subtotalMinor / 100}
                </td>
              </tr>
              {totals.discountTotalMinor > 0 && (
                <tr>
                  <td style={{ ...cell, border: "none", borderBottom: "1px solid #111827" }}>Discount</td>
                  <td style={{ ...cell, ...right, border: "none", borderBottom: "1px solid #111827" }}>
                    −{(totals.discountTotalMinor / 100).toFixed(2)}
                  </td>
                </tr>
              )}
              {totals.taxMinor > 0 && (
                <tr>
                  <td style={{ ...cell, border: "none", borderBottom: "1px solid #111827" }}>
                    {inv.supplyType === "interstate" ? "IGST" : "CGST + SGST"}
                  </td>
                  <td style={{ ...cell, ...right, border: "none", borderBottom: "1px solid #111827" }}>
                    {(totals.taxMinor / 100).toFixed(2)}
                  </td>
                </tr>
              )}
              <tr>
                <td style={{ ...cell, border: "none", background: "#F3F4F6", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", fontSize: 11 }}>
                  Total payable
                </td>
                <td
                  style={{
                    ...cell,
                    ...right,
                    border: "none",
                    background: "#F3F4F6",
                    fontWeight: 700,
                    fontSize: 15,
                    color: accent,
                  }}
                >
                  {inv.currency} {(totals.totalMinor / 100).toFixed(2)}
                </td>
              </tr>
              {totals.paidMinor > 0 && (
                <tr>
                  <td style={{ ...cell, border: "none" }}>Received</td>
                  <td style={{ ...cell, ...right, border: "none", color: "#16A34A" }}>
                    −{(totals.paidMinor / 100).toFixed(2)}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div style={{ marginTop: 26 }}>
        <NotesBlock inv={inv} accent="#111827" />
      </div>

      <div className="flex items-end justify-between" style={{ marginTop: 30 }}>
        <div style={{ fontSize: 10.5, color: "#6B7280" }}>
          E. &amp; O.E. · {business.website}
        </div>
        <Signature business={business} />
      </div>
    </Sheet>
  );
}

/* ================================================================ 4. CORPORATE */

export function CorporateTemplate({ inv, business, totals }: TProps) {
  const accent = inv.accent;
  const metaCell = { padding: "12px 16px", borderRight: "1px solid #E5E7EB" };
  return (
    <Sheet inv={inv}>
      <div style={{ background: accent, color: "#fff", padding: "34px 56px 30px" }}>
        <div className="flex items-start justify-between gap-10">
          <div className="flex items-start gap-4">
            <div
              className="flex items-center justify-center"
              style={{ background: "rgba(255,255,255,0.16)", borderRadius: 4, padding: "8px 12px", fontWeight: 700, fontSize: 18, letterSpacing: "0.04em" }}
            >
              {(business.name || "IN").slice(0, 2).toUpperCase()}
            </div>
            <div>
              <div style={{ fontSize: 17, fontWeight: 600, letterSpacing: "-0.01em" }}>{business.name || "Your business"}</div>
              <div style={{ fontSize: 11.5, opacity: 0.82, marginTop: 5, lineHeight: 1.6, maxWidth: 330 }}>
                {[business.address, business.city, business.state + " " + business.pincode].filter(Boolean).join(", ")}
                <br />
                {[business.phone, business.email].filter(Boolean).join("  ·  ")}
                {business.gstin ? (
                  <>
                    <br />
                    <span style={{ fontFamily: "var(--font-mono)" }}>GSTIN {business.gstin}</span>
                  </>
                ) : null}
              </div>
            </div>
          </div>
          <div style={{ textAlign: "right" }}>
            <div style={{ fontSize: 30, fontWeight: 700, letterSpacing: "-0.03em", textTransform: "uppercase", lineHeight: 1 }}>
              {docTitle(inv)}
            </div>
            <div style={{ fontFamily: "var(--font-mono)", fontSize: 13, marginTop: 9, opacity: 0.92 }}>{inv.number}</div>
          </div>
        </div>
      </div>

      <div style={{ padding: "30px 56px 40px" }}>
        <div className="grid" style={{ gridTemplateColumns: "1.25fr 1fr", gap: 26 }}>
          <div style={{ background: "#F7F9FC", borderLeft: `3px solid ${accent}`, padding: "16px 20px" }}>
            <BillTo inv={inv} accent={accent} label="Billed to" />
          </div>
          <div className="grid" style={{ gridTemplateColumns: "1fr 1fr", gap: 0, border: "1px solid #E5E7EB" }}>
            {[
              { k: "Issue date", v: inv.issueDate },
              { k: "Due date", v: inv.dueDate || "—" },
              { k: "Terms", v: inv.paymentTerms || "—" },
              { k: "Place of supply", v: inv.placeOfSupply || "—" },
            ].map((r) => (
              <div key={r.k} style={{ ...metaCell, borderBottom: "1px solid #E5E7EB" }}>
                <div style={{ fontSize: 9.5, fontFamily: "var(--font-mono)", letterSpacing: "0.1em", textTransform: "uppercase", color: "#9CA3AF" }}>
                  {r.k}
                </div>
                <div style={{ fontSize: 12.5, fontWeight: 600, marginTop: 4, fontFamily: "var(--font-mono)" }}>{r.v}</div>
              </div>
            ))}
          </div>
        </div>

        <ItemsTable inv={inv} totals={totals} accent={accent} style="filled" />

        <div className="flex items-start justify-between gap-10" style={{ marginTop: 24 }}>
          <div style={{ flex: 1 }}>
            <PaymentBox inv={inv} business={business} accent={accent} />
            <div style={{ marginTop: 16 }}>
              <AmountWords minor={totals.totalMinor} currency={inv.currency} accent={accent} />
            </div>
          </div>
          <TotalsList inv={inv} totals={totals} accent={accent} variant="tinted" />
        </div>

        <div style={{ marginTop: 26 }}>
          <NotesBlock inv={inv} accent={accent} />
        </div>

        <div className="flex items-end justify-between" style={{ marginTop: 30 }}>
          <div style={{ fontSize: 10.5, color: "#9CA3AF", fontFamily: "var(--font-mono)" }}>
            {business.website || business.email}
          </div>
          <Signature business={business} />
        </div>
      </div>

      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 6, background: accent }} />
    </Sheet>
  );
}
