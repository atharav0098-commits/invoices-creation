"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BadgePercent,
  Check,
  ChevronDown,
  FileDown,
  Calculator,
  FolderKanban,
  History,
  Menu,
  Receipt,
  ShieldCheck,
  Sparkles,
  UserRound,
  X,
} from "lucide-react";
import { Wordmark } from "@/components/brand/Logo";
import { SheetPeek } from "@/components/invoice/SheetPeek";
import { TemplateRenderer, TEMPLATES } from "@/components/templates";
import type { TemplateId } from "@/lib/types";
import { demoBusiness, demoInvoice, demoTotals } from "@/lib/demo";
import { Toaster } from "@/components/ui/overlays";
import { cx } from "@/lib/cn";

const NAV = [
  { href: "#top", label: "Home" },
  { href: "#features", label: "Features" },
  { href: "#templates", label: "Invoice Templates" },
  { href: "#about", label: "About" },
];

const STEPS = [
  { n: "01", title: "Add business details", body: "Enter your name, address, GSTIN and bank or UPI details once. They are reused on every document you create." },
  { n: "02", title: "Enter customer information", body: "Pick a saved customer or type their details inline. Their billing address and GSTIN are stored for reuse." },
  { n: "03", title: "Add products or services", body: "Build the line item table with quantity, rate, discount and tax. Totals, CGST, SGST and IGST recalculate as you type." },
  { n: "04", title: "Generate and download", body: "Preview the A4 sheet live, switch templates, then export a clean multi-page PDF with no watermark." },
];

const FEATURES = [
  { icon: Sparkles, title: "Professional templates", body: "Eight genuinely different layouts — from a boxed GST tax invoice to an editorial studio sheet." },
  { icon: Calculator, title: "Automatic calculations", body: "Subtotal, discounts, taxable value, CGST/SGST/IGST, shipping, paid and balance — all derived, never typed twice." },
  { icon: Receipt, title: "GST support", body: "HSN/SAC codes, place of supply, reverse charge, inclusive or exclusive pricing and intra/inter-state tax splits." },
  { icon: FileDown, title: "PDF downloads", body: "Vector text, real page breaks, repeated table headers and a logo — generated in your browser." },
  { icon: UserRound, title: "Customer management", body: "Search, edit and open any customer to see their invoices, totals billed and outstanding balance." },
  { icon: BadgePercent, title: "Payment tracking", body: "Record full or partial payments. Overdue invoices are detected from the due date, not typed in." },
  { icon: FolderKanban, title: "Products & services", body: "Save a rate card with SKU, HSN/SAC, unit and default tax, then drop items into any invoice." },
  { icon: History, title: "Invoice history", body: "Every document you save stays in this browser with search, filters, duplication and CSV export." },
];

const WHY = [
  "100% free — no paid tier, no limits",
  "No registration or account",
  "No watermarks on your PDFs",
  "Privacy-focused: nothing leaves your device",
  "Works offline, in your browser",
];

const FAQ = [
  {
    q: "Is INVOICELY really free?",
    a: "Yes. Every template, every calculation and every PDF export is free with no account, no trial and no premium tier. The application runs entirely in your browser, so there are no server costs to pass on to you.",
  },
  {
    q: "Where is my data stored?",
    a: "In your browser's IndexedDB storage. Invoices, customers, products and settings never leave your device — there is no analytics tracker and no upload. You can export everything as a JSON backup and import it later or on another machine.",
  },
  {
    q: "Does it calculate CGST, SGST and IGST correctly?",
    a: "You choose the tax mode (none, GST-exclusive or GST-inclusive) and the supply type. Intra-state supply splits tax equally into CGST and SGST; inter-state supply charges IGST. Line-level tax rates are supported, and tax-free invoices are first-class. INVOICELY helps you prepare documents — it does not provide tax or legal advice.",
  },
  {
    q: "Can I issue quotations, receipts and credit notes?",
    a: "Yes. The editor supports invoices, quotations, proforma invoices, receipts, credit notes, delivery notes and estimates using the same business and customer details.",
  },
  {
    q: "What happens if I clear my browser storage?",
    a: "Your local records would be removed. Export a JSON backup from Business Settings before clearing storage or switching devices, then import it to restore everything.",
  },
  {
    q: "Do I need an internet connection?",
    a: "After the page loads, all core functionality — editing, calculations, templates and PDF generation — works offline because nothing calls an external service.",
  },
];

export default function LandingPage() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div id="top" className="min-h-screen bg-chrome text-ink">
      <Toaster />

      {/* ---------------------------------------------------------------- nav */}
      <header
        className={cx(
          "sticky top-0 z-40 border-b transition-colors duration-200",
          scrolled ? "border-line bg-paper/90 backdrop-blur" : "border-transparent bg-transparent",
        )}
      >
        <div className="mx-auto flex h-16 max-w-[1180px] items-center justify-between px-5 sm:px-8">
          <Link href="/" aria-label="INVOICELY home">
            <Wordmark />
          </Link>

          <nav className="hidden items-center gap-8 md:flex">
            {NAV.map((n) => (
              <a
                key={n.label}
                href={n.href}
                className="text-[13.5px] font-medium text-ink-soft transition-colors hover:text-ink"
              >
                {n.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <Link
              href="/app"
              className="hidden h-9 items-center gap-1.5 rounded-[7px] border border-line bg-paper px-3.5 text-[13px] font-medium text-ink transition-colors hover:bg-faint sm:inline-flex"
            >
              Open dashboard
            </Link>
            <Link
              href="/app/invoices/new"
              className="inline-flex h-9 items-center gap-1.5 rounded-[7px] bg-brand px-3.5 text-[13px] font-semibold text-white transition-colors hover:bg-brand-dark"
            >
              Create Invoice
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <button
              type="button"
              aria-label="Toggle menu"
              onClick={() => setMenuOpen((v) => !v)}
              className="rounded-[7px] p-2 text-ink-soft hover:bg-faint md:hidden"
            >
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {menuOpen && (
          <div className="border-t border-line bg-paper px-5 py-3 md:hidden">
            <div className="flex flex-col gap-1">
              {NAV.map((n) => (
                <a
                  key={n.label}
                  href={n.href}
                  onClick={() => setMenuOpen(false)}
                  className="rounded-[7px] px-2 py-2 text-[14px] font-medium text-ink-soft hover:bg-faint"
                >
                  {n.label}
                </a>
              ))}
              <Link
                href="/app"
                onClick={() => setMenuOpen(false)}
                className="rounded-[7px] px-2 py-2 text-[14px] font-medium text-ink-soft hover:bg-faint"
              >
                Open dashboard
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* --------------------------------------------------------------- hero */}
      <section className="relative overflow-hidden">
        <div className="mx-auto grid max-w-[1180px] items-start gap-12 px-5 pb-16 pt-14 sm:px-8 lg:grid-cols-[1fr_470px] lg:gap-14 lg:pb-24 lg:pt-20">
          <div className="max-w-[560px]">
            <span className="inline-flex items-center gap-2 rounded-full border border-line bg-paper px-3 py-1 font-mono text-[10.5px] uppercase tracking-[0.12em] text-muted">
              <ShieldCheck className="h-3.5 w-3.5 text-ok" />
              Free · No signup · No watermark
            </span>

            <h1 className="mt-6 text-[42px] font-semibold leading-[1.04] tracking-[-0.035em] text-ink sm:text-[54px] lg:text-[60px]">
              Create Professional Invoices.{" "}
              <span className="font-display italic font-normal text-brand">Get Paid Faster.</span>
            </h1>

            <p className="mt-5 max-w-[500px] text-[15.5px] leading-relaxed text-muted">
              Create beautiful, professional invoices in seconds. Manage your customers, track payments and download PDF
              invoices. Completely free, forever.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/app/invoices/new"
                className="inline-flex h-11 items-center gap-2 rounded-[7px] bg-brand px-5 text-[14px] font-semibold text-white shadow-[0_2px_10px_rgba(37,99,235,0.28)] transition-colors hover:bg-brand-dark"
              >
                Create Free Invoice
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="#templates"
                className="inline-flex h-11 items-center gap-2 rounded-[7px] border border-line bg-paper px-5 text-[14px] font-medium text-ink transition-colors hover:bg-faint"
              >
                Explore Templates
              </Link>
            </div>

            <dl className="mt-12 grid max-w-[520px] grid-cols-2 gap-x-6 gap-y-5 border-t border-line pt-7 sm:grid-cols-3">
              {[
                { k: "Document types", v: "7", s: "invoice, quote, receipt & more" },
                { k: "Invoice templates", v: "8", s: "each with its own layout" },
                { k: "Setup time", v: "0s", s: "no account, no onboarding" },
              ].map((s) => (
                <div key={s.k}>
                  <dt className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted">{s.k}</dt>
                  <dd className="mt-1.5 font-mono text-[26px] font-semibold leading-none tnum text-ink">{s.v}</dd>
                  <dd className="mt-1.5 text-[12px] leading-snug text-muted">{s.s}</dd>
                </div>
              ))}
            </dl>
          </div>

          {/* live sheet */}
          <div className="relative">
            <div
              className="relative mx-auto max-w-[470px] overflow-hidden rounded-t-[10px] border border-line bg-white p-5 pb-0 shadow-sheet sm:p-6 sm:pb-0"
              style={{
                backgroundImage:
                  "radial-gradient(circle at 1px 1px, rgba(17,24,39,0.05) 1px, transparent 0)",
                backgroundSize: "16px 16px",
              }}
            >
              <div className="mb-4 flex items-center justify-between">
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
                  Live document · A4
                </span>
                <span className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-ok">
                  <span className="h-1.5 w-1.5 rounded-full bg-ok" />
                  Auto-calculated
                </span>
              </div>
              <SheetPeek
                inv={{ ...demoInvoice, template: "modern" }}
                business={demoBusiness}
                totals={demoTotals}
                height={430}
                overlay={
                  <div
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-24"
                    style={{ background: "linear-gradient(to bottom, rgba(255,255,255,0), #ffffff)" }}
                  />
                }
              />
            </div>
            <p className="mt-3 text-center font-mono text-[10px] uppercase tracking-[0.12em] text-[#9aa1ab]">
              {demoInvoice.number} · {demoInvoice.customer.name}
            </p>
          </div>
        </div>
      </section>

      {/* -------------------------------------------------------- how it works */}
      <section id="how" className="border-y border-line bg-paper">
        <div className="mx-auto grid max-w-[1180px] gap-10 px-5 py-16 sm:px-8 lg:grid-cols-[400px_1fr] lg:gap-14 lg:py-20">
          <div className="relative order-2 min-h-[300px] overflow-hidden rounded-[12px] bg-desk lg:order-1 lg:min-h-[440px]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="images/desk.jpg"
              alt="Printed invoice sheets, a calculator and a pen on a desk"
              className="h-full w-full object-cover"
              loading="lazy"
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  "linear-gradient(180deg, rgba(255,255,255,0.55) 0%, rgba(255,255,255,0) 35%, rgba(17,24,39,0.28) 100%)",
              }}
            />
            <div className="absolute inset-x-0 bottom-0 p-5">
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-white/85">
                Same document, from screen to print
              </p>
            </div>
          </div>

          <div className="order-1 lg:order-2">
            <SectionHead
              eyebrow="How it works"
              title="Four steps from blank page to downloaded PDF."
              body="No onboarding wizard. The editor opens ready to type into."
            />
            <ol className="mt-8 grid gap-px overflow-hidden rounded-[12px] border border-line bg-line sm:grid-cols-2">
              {STEPS.map((s) => (
                <li key={s.n} className="bg-paper p-5">
                  <span className="font-mono text-[11px] font-medium tracking-[0.14em] text-brand">{s.n}</span>
                  <h3 className="mt-2.5 text-[14.5px] font-semibold tracking-tight text-ink">{s.title}</h3>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-muted">{s.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* ----------------------------------------------------------- features */}
      <section id="features" className="bg-chrome">
        <div className="mx-auto max-w-[1180px] px-5 py-16 sm:px-8 lg:py-20">
          <SectionHead
            eyebrow="Key features"
            title="Everything a working invoice needs."
            body="Built for freelancers, shops, agencies and contractors who invoice every week."
          />
          <div className="mt-10 grid gap-px overflow-hidden rounded-[12px] border border-line bg-line md:grid-cols-2">
            {FEATURES.map((f) => {
              const Icon = f.icon;
              return (
                <article key={f.title} className="group bg-paper p-6 transition-colors hover:bg-[#fcfcfd]">
                  <div className="flex items-start gap-4">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] border border-line bg-chrome text-brand transition-colors group-hover:border-brand/30 group-hover:bg-brand-tint">
                      <Icon className="h-4 w-4" />
                    </span>
                    <div>
                      <h3 className="text-[14.5px] font-semibold tracking-tight text-ink">{f.title}</h3>
                      <p className="mt-1.5 text-[13px] leading-relaxed text-muted">{f.body}</p>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* --------------------------------------------------------------- about */}
      <section id="about" className="border-y border-line bg-paper">
        <div className="mx-auto grid max-w-[1180px] items-stretch gap-0 px-0 lg:grid-cols-2">
          <div className="px-5 py-16 sm:px-8 lg:py-20">
            <SectionHead
              eyebrow="Why INVOICELY"
              title="A tool, not a funnel."
              body="Most invoice generators want your email address first. This one opens straight into the editor."
            />
            <ul className="mt-8 space-y-0">
              {WHY.map((w) => (
                <li key={w} className="flex items-center gap-3 border-b border-line py-3.5 text-[14px] text-ink-soft">
                  <Check className="h-4 w-4 shrink-0 text-ok" />
                  {w}
                </li>
              ))}
            </ul>
            <p className="mt-6 max-w-[460px] text-[13px] leading-relaxed text-muted">
              Because everything runs locally, INVOICELY keeps working when your connection does not — and your customer
              records are never sent to a server. Export a backup whenever you want your data elsewhere.
            </p>
            <Link
              href="/app/settings"
              className="mt-6 inline-flex h-10 items-center gap-2 rounded-[7px] border border-line bg-paper px-4 text-[13px] font-medium text-ink transition-colors hover:bg-faint"
            >
              Manage your data
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div
            className="relative min-h-[320px] bg-desk bg-cover bg-center"
            style={{ backgroundImage: "url('images/counter.jpg')" }}
            role="img"
            aria-label="A neighbourhood shop counter with an open invoice book"
          >
            <div
              className="absolute inset-0"
              style={{ background: "linear-gradient(100deg, rgba(255,255,255,0.92) 0%, rgba(255,255,255,0.35) 45%, rgba(17,24,39,0.12) 100%)" }}
            />
            <div className="absolute inset-0 flex items-end p-8 lg:p-10">
              <blockquote className="max-w-[330px]">
                <p className="font-display text-[26px] leading-[1.2] text-ink">
                  “The invoice book, minus the book.”
                </p>
                <footer className="mt-3 font-mono text-[10.5px] uppercase tracking-[0.12em] text-ink-soft">
                  Built for shops, studios and consultants
                </footer>
              </blockquote>
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------ templates */}
      <section id="templates" className="bg-chrome">
        <div className="mx-auto max-w-[1180px] px-5 py-16 sm:px-8 lg:py-20">
          <SectionHead
            eyebrow="Invoice templates"
            title="Eight layouts. Not eight colour swatches."
            body="Every template is a different document structure — change one and your invoice data stays exactly as it is."
          />
          <div className="mt-10 grid gap-6 [grid-template-columns:repeat(auto-fill,minmax(240px,1fr))]">
            {TEMPLATES.map((t) => (
              <Link
                key={t.id}
                href={`/app/templates?focus=${t.id}`}
                className="group block"
                aria-label={`Preview ${t.name} template`}
              >
                <div className="relative mx-auto aspect-[794/1123] w-[240px] overflow-hidden rounded-[8px] border border-line bg-white shadow-[0_1px_2px_rgba(17,24,39,0.05)] transition-all duration-200 group-hover:-translate-y-1 group-hover:shadow-pop">
                  <div className="absolute left-0 top-0 origin-top" style={{ transform: "scale(0.3023)" }}>
                    <TemplateRenderer
                      id={t.id}
                      inv={{ ...demoInvoice, template: t.id as TemplateId }}
                      business={demoBusiness}
                      totals={demoTotals}
                    />
                  </div>
                  <div className="absolute inset-0 bg-brand/0 transition-colors duration-200 group-hover:bg-brand/[0.06]" />
                </div>
                <div className="mx-auto mt-3 w-[240px]">
                  <h3 className="text-[13.5px] font-semibold text-ink transition-colors group-hover:text-brand">
                    {t.name}
                  </h3>
                  <p className="mt-1 text-[12px] leading-snug text-muted">{t.blurb}</p>
                </div>
              </Link>
            ))}
          </div>
          <div className="mt-10 flex justify-center">
            <Link
              href="/app/templates"
              className="inline-flex h-11 items-center gap-2 rounded-[7px] border border-line bg-paper px-5 text-[14px] font-medium text-ink transition-colors hover:bg-faint"
            >
              Compare all templates side by side
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* ----------------------------------------------------------------- faq */}
      <section id="faq" className="border-t border-line bg-paper">
        <div className="mx-auto grid max-w-[1180px] gap-10 px-5 py-16 sm:px-8 lg:grid-cols-[380px_1fr] lg:py-20">
          <div>
            <p className="micro">FAQ</p>
            <h2 className="mt-3 text-[30px] font-semibold leading-[1.1] tracking-[-0.03em] text-ink">
              Questions people actually ask.
            </h2>
            <p className="mt-3 text-[13.5px] leading-relaxed text-muted">
              Still unsure about something? Everything runs locally, so you can try it without handing over any details.
            </p>
            <Link
              href="/app/invoices/new"
              className="mt-6 inline-flex h-10 items-center gap-2 rounded-[7px] bg-brand px-4 text-[13px] font-semibold text-white transition-colors hover:bg-brand-dark"
            >
              Create Free Invoice
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="divide-y divide-line border-y border-line">
            {FAQ.map((f) => (
              <details key={f.q} className="group">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-[14.5px] font-medium text-ink transition-colors hover:text-brand">
                  {f.q}
                  <ChevronDown className="h-4 w-4 shrink-0 text-muted transition-transform duration-200 group-open:rotate-180" />
                </summary>
                <p className="pb-5 pr-8 text-[13.5px] leading-relaxed text-muted">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* --------------------------------------------------------------- cta */}
      <section className="border-t border-line bg-ink">
        <div className="mx-auto flex max-w-[1180px] flex-col items-start justify-between gap-6 px-5 py-14 sm:px-8 lg:flex-row lg:items-center">
          <div>
            <h2 className="text-[28px] font-semibold leading-tight tracking-[-0.03em] text-white">
              Your next invoice is four fields away.
            </h2>
            <p className="mt-2 text-[14px] text-[#9CA3AF]">
              No account. No card. No watermark on the PDF.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/app/invoices/new"
              className="inline-flex h-11 items-center gap-2 rounded-[7px] bg-brand px-5 text-[14px] font-semibold text-white transition-colors hover:bg-brand-dark"
            >
              Create Free Invoice
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/app"
              className="inline-flex h-11 items-center gap-2 rounded-[7px] border border-white/25 px-5 text-[14px] font-medium text-white transition-colors hover:bg-white/10"
            >
              Open dashboard
            </Link>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------- footer */}
      <footer className="bg-chrome">
        <div className="mx-auto max-w-[1180px] px-5 py-12 sm:px-8">
          <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
            <div>
              <Wordmark />
              <p className="mt-3 max-w-[300px] text-[13px] leading-relaxed text-muted">
                A free, privacy-first invoice generator and manager for freelancers, small businesses and shops.
              </p>
            </div>
            {[
              { h: "Product", links: [["Features", "#features"], ["Templates", "#templates"], ["How it works", "#how"], ["FAQ", "#faq"]] },
              { h: "Application", links: [["Dashboard", "/app"], ["Create invoice", "/app/invoices/new"], ["Customers", "/app/customers"], ["Reports", "/app/reports"]] },
              { h: "Data", links: [["Backup & restore", "/app/settings"], ["Business settings", "/app/settings"], ["Privacy", "#about"]] },
            ].map((col) => (
              <div key={col.h}>
                <p className="micro">{col.h}</p>
                <ul className="mt-3 space-y-2">
                  {col.links.map(([label, href]) => (
                    <li key={label}>
                      <a href={href} className="text-[13px] text-ink-soft transition-colors hover:text-brand">
                        {label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className="mt-10 flex flex-col gap-3 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[12px] text-muted">
              © {new Date().getFullYear()} INVOICELY · Data stored locally in your browser · No trackers.
            </p>
            <p className="max-w-[560px] text-[11.5px] leading-relaxed text-muted sm:text-right">
              INVOICELY helps you prepare documents and does not provide tax, accounting or legal advice. Confirm your
              obligations with a qualified professional.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}

function SectionHead({ eyebrow, title, body }: { eyebrow: string; title: string; body?: string }) {
  return (
    <div className="max-w-[640px]">
      <p className="micro">{eyebrow}</p>
      <h2 className="mt-3 text-[30px] font-semibold leading-[1.12] tracking-[-0.03em] text-ink sm:text-[34px]">
        {title}
      </h2>
      {body && <p className="mt-3 text-[14.5px] leading-relaxed text-muted">{body}</p>}
    </div>
  );
}


