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

/* ================================================================ 5. ELEGANT */

export function ElegantTemplate({ inv, business, totals }: TProps) {
  const accent = inv.accent;
  return (
    <Sheet inv={inv}>
      <div style={{ background: "#111827", color: "#fff", padding: "40px 56px 34px" }}>
        <div className="flex items-end justify-between gap-10">
          <div>
            <div style={{ fontSize: 15, fontWeight: 600, letterSpacing: "0.26em", textTransform: "uppercase" }}>
              {business.name || "Your business"}
            </div>
            <div style={{ fontSize: 11, letterSpacing: "0.14em", textTransform: "uppercase", color: "#9CA3AF", marginTop: 8 }}>
              {business.tagline || business.city || ""}
            </div>
            <div style={{ fontSize: 11.5, color: "#D1D5DB", marginTop: 10, lineHeight: 1.6 }}>
              {[business.address, business.city + " " + business.pincode].filter(Boolean).join(", ")}
              <br />
              {[business.phone, business.email].filter(Boolean).join("   ·   ")}
            </div>
          </div>
          <div style={{ textAlign: "right" }}>
            <div
              style={{
                fontSize: 40,
                fontStyle: "italic",
                fontFamily: "var(--font-display)",
                lineHeight: 1,
                letterSpacing: "-0.01em",
              }}
            >
              {docTitle(inv)}
            </div>
            <div style={{ fontFamily: "var(--font-mono)", fontSize: 12, marginTop: 12, color: accent }}>
              {inv.number}
            </div>
          </div>
        </div>
      </div>
      <div style={{ height: 4, background: accent }} />

      <div style={{ padding: "38px 56px 44px" }}>
        <div className="grid gap-10" style={{ gridTemplateColumns: "1.2fr 1fr" }}>
          <BillTo inv={inv} accent="#111827" />
          <div>
            <MetaList
              accent="#111827"
              rows={[
                { k: "Issued", v: inv.issueDate },
                { k: "Due", v: inv.dueDate || "—" },
                { k: "Terms", v: inv.paymentTerms || "—", mono: false },
                ...(inv.poNumber ? [{ k: "P.O.", v: inv.poNumber }] : []),
              ]}
            />
          </div>
        </div>

        <ItemsTable inv={inv} totals={totals} accent={accent} style="borderless" />
        <div style={{ height: 1, background: "#111827" }} />

        <div className="flex items-start justify-between gap-10" style={{ marginTop: 24 }}>
          <div style={{ flex: 1, maxWidth: 340 }}>
            <PaymentBox inv={inv} business={business} accent="#111827" />
            <div style={{ marginTop: 16 }}>
              <AmountWords minor={totals.totalMinor} currency={inv.currency} accent="#111827" />
            </div>
          </div>
          <TotalsList inv={inv} totals={totals} accent={accent} variant="plain" />
        </div>

        <div style={{ marginTop: 30 }}>
          <NotesBlock inv={inv} accent="#111827" />
        </div>

        <div className="flex items-end justify-between" style={{ marginTop: 36 }}>
          <div style={{ fontFamily: "var(--font-display)", fontStyle: "italic", fontSize: 20, color: accent }}>
            Thank you.
          </div>
          <Signature business={business} />
        </div>
      </div>
    </Sheet>
  );
}

/* ================================================================ 6. CREATIVE */

export function CreativeTemplate({ inv, business, totals }: TProps) {
  const accent = inv.accent;
  const num = String(inv.number).replace(/\D/g, "").slice(-3) || "001";
  return (
    <Sheet inv={inv}>
      <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 12, background: accent }} />
      <div style={{ padding: "52px 56px 44px 74px" }}>
        <div className="flex items-start justify-between gap-8">
          <div className="flex items-center gap-3.5">
            <LogoBlock business={business} accent={accent} />
            <div>
              <div style={{ fontSize: 15, fontWeight: 700, letterSpacing: "-0.01em" }}>{business.name || "Your business"}</div>
              <div style={{ fontSize: 11, color: "#6B7280", marginTop: 3 }}>
                {[business.city, business.country].filter(Boolean).join(", ")} · {business.email}
              </div>
            </div>
          </div>
          <div style={{ textAlign: "right", position: "relative" }}>
            <div style={{ fontSize: 9.5, fontFamily: "var(--font-mono)", letterSpacing: "0.16em", textTransform: "uppercase", color: "#9CA3AF" }}>
              {docTitle(inv)}
            </div>
            <div style={{ fontSize: 58, fontWeight: 700, lineHeight: 0.95, color: accent, fontFamily: "var(--font-mono)", letterSpacing: "-0.05em" }}>
              {num}
            </div>
            <div style={{ fontSize: 10.5, fontFamily: "var(--font-mono)", color: "#6B7280", marginTop: 4 }}>
              {inv.issueDate} → {inv.dueDate || "on receipt"}
            </div>
          </div>
        </div>

        <div className="grid gap-10" style={{ gridTemplateColumns: "1.3fr 1fr", marginTop: 40 }}>
          <div>
            <Micro color={accent}>Prepared for</Micro>
            <div style={{ fontSize: 26, fontWeight: 600, letterSpacing: "-0.025em", marginTop: 10, lineHeight: 1.2 }}>
              {inv.customer.name || "Your client"}
            </div>
            <div style={{ fontSize: 12, color: "#4B5563", marginTop: 8, lineHeight: 1.7, maxWidth: 330 }}>
              {[inv.customer.address, inv.customer.city + " " + inv.customer.pincode].filter(Boolean).join(", ")}
              <br />
              {[inv.customer.state, inv.customer.country].filter(Boolean).join(", ")}
              {inv.customer.gstin ? (
                <>
                  <br />
                  <span style={{ fontFamily: "var(--font-mono)", fontSize: 11 }}>GSTIN {inv.customer.gstin}</span>
                </>
              ) : null}
            </div>
          </div>
          <div>
            <Micro color={accent}>Reference</Micro>
            <div style={{ marginTop: 10 }}>
              <MetaList
                accent="#111827"
                align="left"
                rows={[
                  { k: "No.", v: inv.number },
                  { k: "Supply", v: inv.placeOfSupply || "—" },
                  { k: "Terms", v: inv.paymentTerms || "—", mono: false },
                ]}
              />
            </div>
          </div>
        </div>

        {/* items as editorial rows */}
        <div style={{ marginTop: 34, borderTop: `2px solid #111827` }}>
          {totals.lines.map((l, i) => (
            <div
              key={l.id}
              className="flex items-start justify-between gap-8"
              style={{ padding: "14px 0", borderBottom: "1px solid #F3F4F6" }}
            >
              <div className="flex gap-4" style={{ minWidth: 0 }}>
                <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "#9CA3AF", paddingTop: 3 }}>
                  {String(i + 1).padStart(2, "0")}
                </span>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 14, fontWeight: 600, letterSpacing: "-0.01em" }}>{l.description || "—"}</div>
                  <div style={{ fontSize: 11, color: "#6B7280", marginTop: 4, fontFamily: "var(--font-mono)" }}>
                    {l.qty} {l.unit} × {(l.rateMinor / 100).toFixed(2)}
                    {l.discountPct ? ` · ${l.discountPct}% off` : ""}
                    {l.taxRate && inv.taxMode !== "none" ? ` · GST ${l.taxRate}%` : ""}
                    {l.hsn ? ` · HSN ${l.hsn}` : ""}
                  </div>
                </div>
              </div>
              <div style={{ fontFamily: "var(--font-mono)", fontSize: 15, fontWeight: 600, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>
                {((inv.taxMode === "inclusive" ? l.totalMinor : l.taxableMinor + l.taxMinor) / 100).toFixed(2)}
              </div>
            </div>
          ))}
          {totals.lines.length === 0 && (
            <div style={{ padding: "26px 0", color: "#9CA3AF", fontSize: 12.5, borderBottom: "1px solid #F3F4F6" }}>
              No line items yet
            </div>
          )}
        </div>

        <div className="grid gap-10" style={{ gridTemplateColumns: "1fr 320px", marginTop: 26 }}>
          <div>
            <PaymentBox inv={inv} business={business} accent={accent} />
            <div style={{ marginTop: 16 }}>
              <AmountWords minor={totals.totalMinor} currency={inv.currency} accent={accent} />
            </div>
          </div>
          <TotalsList inv={inv} totals={totals} accent={accent} variant="plain" />
        </div>

        <div style={{ marginTop: 28 }}>
          <NotesBlock inv={inv} accent={accent} />
        </div>

        <div className="flex items-end justify-between" style={{ marginTop: 34 }}>
          <div style={{ fontSize: 10.5, color: "#9CA3AF", fontFamily: "var(--font-mono)" }}>
            {business.gstin ? `GSTIN ${business.gstin}` : business.website}
          </div>
          <Signature business={business} />
        </div>
      </div>
    </Sheet>
  );
}

/* ================================================================ 7. FREELANCER */

export function FreelancerTemplate({ inv, business, totals }: TProps) {
  const accent = inv.accent;
  const initials = (business.name || "ME")
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
  return (
    <Sheet inv={inv} style={{ padding: "46px 56px 42px" }}>
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          {business.logoDataUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={business.logoDataUrl} alt="" style={{ height: 40, borderRadius: 6 }} />
          ) : (
            <span
              className="flex items-center justify-center text-white"
              style={{ height: 40, width: 40, borderRadius: 6, background: accent, fontWeight: 700, fontSize: 15 }}
            >
              {initials}
            </span>
          )}
          <div>
            <div style={{ fontSize: 14.5, fontWeight: 700 }}>{business.name || "Your name"}</div>
            <div style={{ fontSize: 11, color: "#6B7280" }}>{business.tagline || business.email}</div>
          </div>
        </div>
        <div style={{ textAlign: "right" }}>
          <div style={{ fontSize: 9.5, fontFamily: "var(--font-mono)", letterSpacing: "0.16em", textTransform: "uppercase", color: "#9CA3AF" }}>
            {docTitle(inv)}
          </div>
          <div style={{ fontSize: 15, fontWeight: 700, fontFamily: "var(--font-mono)", marginTop: 5 }}>{inv.number}</div>
        </div>
      </div>

      <div style={{ marginTop: 40 }}>
        <div style={{ fontSize: 30, fontWeight: 600, letterSpacing: "-0.03em", lineHeight: 1.15 }}>
          Invoice for {inv.customer.name || "your client"}
        </div>
        <div style={{ fontSize: 12.5, color: "#6B7280", marginTop: 8 }}>
          {inv.paymentTerms || "Due on receipt"}
          {inv.poNumber ? ` · PO ${inv.poNumber}` : ""} · Supply of {inv.placeOfSupply || "services"}
        </div>
      </div>

      <div className="grid" style={{ gridTemplateColumns: "repeat(3, 1fr)", gap: 0, marginTop: 28 }}>
        {[
          { k: "Issued", v: inv.issueDate },
          { k: "Due", v: inv.dueDate || "—" },
          { k: "Amount due", v: `${inv.currency} ${(totals.balanceMinor / 100).toFixed(2)}` },
        ].map((r, i) => (
          <div key={r.k} style={{ borderTop: `2px solid ${i === 2 ? accent : "#111827"}`, paddingTop: 10, paddingRight: 16 }}>
            <div style={{ fontSize: 9.5, fontFamily: "var(--font-mono)", letterSpacing: "0.12em", textTransform: "uppercase", color: "#9CA3AF" }}>
              {r.k}
            </div>
            <div style={{ fontSize: 15, fontWeight: 600, marginTop: 5, fontFamily: "var(--font-mono)" }}>{r.v}</div>
          </div>
        ))}
      </div>

      <div style={{ marginTop: 34 }}>
        <div className="flex" style={{ borderBottom: "1px solid #111827", paddingBottom: 7 }}>
          <span style={{ flex: 1, fontSize: 9.5, fontFamily: "var(--font-mono)", letterSpacing: "0.12em", textTransform: "uppercase", color: "#6B7280" }}>
            Work
          </span>
          <span style={{ width: 70, textAlign: "right", fontSize: 9.5, fontFamily: "var(--font-mono)", letterSpacing: "0.12em", textTransform: "uppercase", color: "#6B7280" }}>
            Qty
          </span>
          <span style={{ width: 90, textAlign: "right", fontSize: 9.5, fontFamily: "var(--font-mono)", letterSpacing: "0.12em", textTransform: "uppercase", color: "#6B7280" }}>
            Rate
          </span>
          <span style={{ width: 100, textAlign: "right", fontSize: 9.5, fontFamily: "var(--font-mono)", letterSpacing: "0.12em", textTransform: "uppercase", color: "#6B7280" }}>
            Amount
          </span>
        </div>
        {totals.lines.map((l) => (
          <div key={l.id} className="flex items-baseline" style={{ padding: "13px 0", borderBottom: "1px solid #F3F4F6" }}>
            <div style={{ flex: 1, minWidth: 0, paddingRight: 16 }}>
              <div style={{ fontSize: 13.5, fontWeight: 500 }}>{l.description || "—"}</div>
              {l.hsn && (
                <div style={{ fontSize: 10, color: "#9CA3AF", fontFamily: "var(--font-mono)", marginTop: 3 }}>SAC {l.hsn}</div>
              )}
            </div>
            <div style={{ width: 70, textAlign: "right", fontFamily: "var(--font-mono)", fontSize: 12.5 }}>
              {l.qty} {l.unit}
            </div>
            <div style={{ width: 90, textAlign: "right", fontFamily: "var(--font-mono)", fontSize: 12.5, color: "#6B7280" }}>
              {(l.rateMinor / 100).toFixed(2)}
            </div>
            <div style={{ width: 100, textAlign: "right", fontFamily: "var(--font-mono)", fontSize: 13.5, fontWeight: 600 }}>
              {((inv.taxMode === "inclusive" ? l.totalMinor : l.taxableMinor + l.taxMinor) / 100).toFixed(2)}
            </div>
          </div>
        ))}
        {totals.lines.length === 0 && (
          <div style={{ padding: "22px 0", color: "#9CA3AF", fontSize: 12.5, borderBottom: "1px solid #F3F4F6" }}>
            No line items yet
          </div>
        )}
      </div>

      <div className="grid gap-10" style={{ gridTemplateColumns: "1fr 300px", marginTop: 26 }}>
        <div>
          <div style={{ border: `1px solid ${accent}`, background: "#F7F9FC", padding: "14px 16px", borderRadius: 6 }}>
            <div style={{ fontSize: 9.5, fontFamily: "var(--font-mono)", letterSpacing: "0.12em", textTransform: "uppercase", color: accent }}>
              How to pay
            </div>
            <div style={{ fontSize: 13, marginTop: 8, lineHeight: 1.7, color: "#374151" }}>
              {business.upi && (
                <div style={{ fontFamily: "var(--font-mono)", fontSize: 14, fontWeight: 600, color: "#111827" }}>
                  {business.upi}
                </div>
              )}
              {business.bankName && (
                <div>
                  {business.bankName} · A/C {business.bankAccount} · IFSC {business.bankIfsc}
                </div>
              )}
              {inv.paymentInstructions && <div style={{ marginTop: 6, whiteSpace: "pre-line" }}>{inv.paymentInstructions}</div>}
              {!business.upi && !business.bankName && !inv.paymentInstructions && (
                <span style={{ color: "#9CA3AF" }}>Add bank or UPI details in Business Settings.</span>
              )}
            </div>
          </div>
          <div style={{ marginTop: 16 }}>
            <AmountWords minor={totals.totalMinor} currency={inv.currency} accent="#111827" />
          </div>
        </div>
        <TotalsList inv={inv} totals={totals} accent={accent} variant="tinted" />
      </div>

      <div style={{ marginTop: 26 }}>
        <NotesBlock inv={inv} accent="#111827" />
      </div>

      <div className="flex items-end justify-between" style={{ marginTop: 30 }}>
        <AddressLines business={business} color="#9CA3AF" />
        <Signature business={business} />
      </div>
    </Sheet>
  );
}

/* ================================================================ 8. GST */

export function GSTTemplate({ inv, business, totals }: TProps) {
  const accent = inv.accent;
  const interstate = inv.supplyType === "interstate";
  const box = { border: "1px solid #D1D5DB" };
  const cellPad = "10px 12px";

  return (
    <Sheet inv={inv} style={{ padding: "26px 30px 32px" }}>
      <div style={{ border: "1px solid #9CA3AF" }}>
        {/* title bar */}
        <div
          className="flex items-center justify-between"
          style={{ background: accent, color: "#fff", padding: "10px 16px" }}
        >
          <span style={{ fontSize: 12, fontFamily: "var(--font-mono)", letterSpacing: "0.1em" }}>
            {inv.number}
          </span>
          <span style={{ fontSize: 15, fontWeight: 700, letterSpacing: "0.24em", textTransform: "uppercase" }}>
            {docTitle(inv)}
          </span>
          <span style={{ fontSize: 11, fontFamily: "var(--font-mono)" }}>{inv.issueDate}</span>
        </div>

        {/* seller / buyer */}
        <div className="grid" style={{ gridTemplateColumns: "1fr 1fr" }}>
          <div style={{ ...box, borderRight: "none", padding: cellPad }}>
            <div style={{ fontSize: 9, fontFamily: "var(--font-mono)", letterSpacing: "0.14em", textTransform: "uppercase", color: "#6B7280" }}>
              Supplier details
            </div>
            <div style={{ fontSize: 14, fontWeight: 700, marginTop: 6 }}>{business.name || "Your business"}</div>
            <div style={{ fontSize: 11, lineHeight: 1.6, color: "#374151", marginTop: 3 }}>
              {[business.address, business.city + " " + business.pincode].filter(Boolean).join(", ")}
              <br />
              {[business.state, business.country].filter(Boolean).join(", ")}
            </div>
            <div style={{ fontSize: 11, fontFamily: "var(--font-mono)", marginTop: 6 }}>
              GSTIN: {business.gstin || "—"}
            </div>
            <div style={{ fontSize: 11, color: "#6B7280", marginTop: 3 }}>
              {[business.phone, business.email].filter(Boolean).join(" · ")}
            </div>
          </div>
          <div style={box}>
            <div style={{ padding: cellPad, borderBottom: "1px solid #E5E7EB" }}>
              <div style={{ fontSize: 9, fontFamily: "var(--font-mono)", letterSpacing: "0.14em", textTransform: "uppercase", color: "#6B7280" }}>
                Bill to
              </div>
              <div style={{ fontSize: 14, fontWeight: 700, marginTop: 6 }}>{inv.customer.name || "—"}</div>
              <div style={{ fontSize: 11, lineHeight: 1.6, color: "#374151", marginTop: 3 }}>
                {[inv.customer.address, inv.customer.city + " " + inv.customer.pincode].filter(Boolean).join(", ")}
                <br />
                {[inv.customer.state, inv.customer.country].filter(Boolean).join(", ")}
              </div>
            </div>
            <div className="grid" style={{ gridTemplateColumns: "1fr 1fr" }}>
              <div style={{ padding: cellPad, borderRight: "1px solid #E5E7EB" }}>
                <div style={{ fontSize: 9, fontFamily: "var(--font-mono)", letterSpacing: "0.12em", textTransform: "uppercase", color: "#6B7280" }}>
                  GSTIN
                </div>
                <div style={{ fontSize: 11.5, fontFamily: "var(--font-mono)", marginTop: 5 }}>
                  {inv.customer.gstin || "Unregistered"}
                </div>
              </div>
              <div style={{ padding: cellPad }}>
                <div style={{ fontSize: 9, fontFamily: "var(--font-mono)", letterSpacing: "0.12em", textTransform: "uppercase", color: "#6B7280" }}>
                  Place of supply
                </div>
                <div style={{ fontSize: 11.5, marginTop: 5 }}>{inv.placeOfSupply || "—"}</div>
              </div>
            </div>
          </div>
        </div>

        {/* meta strip */}
        <div className="grid" style={{ gridTemplateColumns: "repeat(4, 1fr)", borderTop: "1px solid #D1D5DB" }}>
          {[
            { k: "Invoice no.", v: inv.number },
            { k: "Due date", v: inv.dueDate || "—" },
            { k: "Terms", v: inv.paymentTerms || "—" },
            { k: "Reverse charge", v: inv.reverseCharge ? "Yes" : "No" },
          ].map((r, i) => (
            <div key={r.k} style={{ padding: cellPad, borderRight: i < 3 ? "1px solid #E5E7EB" : "none" }}>
              <div style={{ fontSize: 9, fontFamily: "var(--font-mono)", letterSpacing: "0.12em", textTransform: "uppercase", color: "#6B7280" }}>
                {r.k}
              </div>
              <div style={{ fontSize: 11.5, fontWeight: 600, marginTop: 5, fontFamily: "var(--font-mono)" }}>{r.v}</div>
            </div>
          ))}
        </div>

        {/* tax table */}
        <div style={{ borderTop: "1px solid #D1D5DB" }}>
          <ItemsTable inv={inv} totals={totals} accent={accent} style="gst" />
        </div>

        {/* words + totals */}
        <div className="grid" style={{ gridTemplateColumns: "1.35fr 1fr", borderTop: "1px solid #D1D5DB" }}>
          <div style={{ ...box, borderRight: "none", borderTop: "none", padding: cellPad }}>
            <div style={{ fontSize: 9, fontFamily: "var(--font-mono)", letterSpacing: "0.14em", textTransform: "uppercase", color: "#6B7280" }}>
              Total amount in words
            </div>
            <div style={{ fontSize: 12, fontStyle: "italic", marginTop: 6, color: "#111827" }}>
              {amountInWords(totals.totalMinor, inv.currency)}
            </div>
            <div style={{ marginTop: 14 }}>
              <PaymentBox inv={inv} business={business} accent={accent} />
            </div>
            {totals.taxMinor > 0 && (
              <div style={{ fontSize: 10.5, color: "#6B7280", marginTop: 12, lineHeight: 1.6 }}>
                Tax is {interstate ? "charged as IGST (inter-state supply)" : "split equally into CGST and SGST (intra-state supply)"}
                {inv.taxMode === "inclusive" ? " and is included in the line item values." : "."}
              </div>
            )}
          </div>
          <div style={{ borderTop: "none" }}>
            <TotalsList inv={inv} totals={totals} accent={accent} variant="grid" />
          </div>
        </div>

        {/* footer */}
        <div className="grid" style={{ gridTemplateColumns: "1fr 1fr", borderTop: "1px solid #D1D5DB" }}>
          <div style={{ ...box, borderRight: "none", borderTop: "none", padding: cellPad, minHeight: 96 }}>
            <NotesBlock inv={inv} accent={accent} />
          </div>
          <div style={{ borderTop: "none", padding: cellPad, display: "flex", flexDirection: "column", justifyContent: "flex-end" }}>
            <Signature business={business} label="For authorised signatory" />
          </div>
        </div>
      </div>

      <div
        className="flex items-center justify-between"
        style={{ marginTop: 10, fontSize: 9.5, color: "#9CA3AF", fontFamily: "var(--font-mono)", letterSpacing: "0.08em" }}
      >
        <span>This is a computer-generated document.</span>
        <span>{business.website}</span>
      </div>
    </Sheet>
  );
}
