"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  FileText,
  LayoutDashboard,
  LayoutTemplate,
  Menu,
  Package,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Users,
  X,
  HelpCircle,
} from "lucide-react";
import { cx } from "@/lib/cn";
import { useApp } from "@/lib/store";
import { computeTotals } from "@/lib/calc";
import { formatMoney, initials } from "@/lib/format";
import { Mark, Wordmark } from "@/components/brand/Logo";
import { ConfirmDialog, Modal, Toaster } from "@/components/ui/overlays";
import { Button, IconButton, StatusPill } from "@/components/ui/primitives";

const NAV = [
  { href: "/app", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/app/invoices", label: "Invoices", icon: FileText },
  { href: "/app/customers", label: "Customers", icon: Users },
  { href: "/app/products", label: "Products & Services", icon: Package },
  { href: "/app/templates", label: "Invoice Templates", icon: LayoutTemplate },
  { href: "/app/reports", label: "Reports & Analytics", icon: BarChart3 },
  { href: "/app/settings", label: "Business Settings", icon: Settings },
];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const hydrated = useApp((s) => s.hydrated);
  const data = useApp((s) => s.data);
  const hydrate = useApp((s) => s.hydrate);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [clearOpen, setClearOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  useEffect(() => {
    setMobileOpen(false);
    setSearchOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) setSearchOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return { invoices: [], customers: [], products: [] };
    return {
      invoices: data.invoices
        .filter(
          (i) =>
            i.number.toLowerCase().includes(q) ||
            i.customer.name.toLowerCase().includes(q) ||
            i.customer.email.toLowerCase().includes(q),
        )
        .slice(0, 5),
      customers: data.customers
        .filter((c) => c.name.toLowerCase().includes(q) || c.email.toLowerCase().includes(q))
        .slice(0, 4),
      products: data.products
        .filter((p) => p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q))
        .slice(0, 4),
    };
  }, [query, data]);

  const nav = (
    <nav className="flex flex-col gap-0.5 px-3">
      {NAV.map((item) => {
        const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cx(
              "group relative flex items-center gap-2.5 rounded-[7px] px-3 py-2 text-[13px] transition-colors duration-150",
              active
                ? "bg-brand-tint font-semibold text-brand-dark"
                : "font-medium text-ink-soft hover:bg-faint hover:text-ink",
            )}
          >
            <span
              className={cx(
                "absolute left-0 top-1/2 h-5 w-[2px] -translate-y-1/2 rounded-full bg-brand transition-opacity duration-150",
                active ? "opacity-100" : "opacity-0",
              )}
            />
            <Icon className={cx("h-4 w-4 shrink-0", active ? "text-brand" : "text-muted group-hover:text-ink-soft")} />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-chrome">
      <Toaster />

      {/* sidebar (desktop) */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[228px] flex-col border-r border-line bg-paper lg:flex">
        <div className="flex h-14 items-center border-b border-line px-5">
          <Link href="/" className="transition-opacity hover:opacity-80">
            <Wordmark size="sm" />
          </Link>
        </div>
        <div className="flex-1 overflow-y-auto py-4 scroll-thin">
          {nav}
          <div className="mx-4 mt-5 border-t border-line pt-4">
            <Link
              href="/app/invoices/new"
              className="flex items-center justify-center gap-2 rounded-[7px] bg-brand px-3 py-2.5 text-[13px] font-semibold text-white shadow-[0_1px_2px_rgba(37,99,235,0.3)] transition-colors hover:bg-brand-dark"
            >
              <Plus className="h-4 w-4" />
              New invoice
            </Link>
          </div>
        </div>
        <div className="border-t border-line px-4 py-3.5">
          <div className="flex items-start gap-2 text-[11px] leading-relaxed text-muted">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ok" />
            <span>Data stays in this browser. Nothing is uploaded.</span>
          </div>
        </div>
      </aside>

      {/* mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-[#111827]/40" onClick={() => setMobileOpen(false)} />
          <div className="absolute inset-y-0 left-0 flex w-[264px] flex-col bg-paper shadow-pop">
            <div className="flex h-14 items-center justify-between border-b border-line px-5">
              <Wordmark size="sm" />
              <IconButton label="Close menu" onClick={() => setMobileOpen(false)}>
                <X className="h-4 w-4" />
              </IconButton>
            </div>
            <div className="flex-1 overflow-y-auto py-4 scroll-thin">
              {nav}
              <div className="mx-4 mt-5 border-t border-line pt-4">
                <Link
                  href="/app/invoices/new"
                  className="flex items-center justify-center gap-2 rounded-[7px] bg-brand px-3 py-2.5 text-[13px] font-semibold text-white"
                >
                  <Plus className="h-4 w-4" />
                  New invoice
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* top bar */}
      <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-line bg-paper/95 px-4 backdrop-blur lg:ml-[228px] lg:px-6">
        <button
          type="button"
          aria-label="Open menu"
          onClick={() => setMobileOpen(true)}
          className="rounded-[7px] p-1.5 text-muted hover:bg-faint hover:text-ink lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>
        <Link href="/" className="lg:hidden">
          <Mark size={22} />
        </Link>

        <div ref={searchRef} className="relative ml-auto w-full max-w-[380px] lg:ml-0">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSearchOpen(true);
            }}
            onFocus={() => setSearchOpen(true)}
            placeholder="Search invoices, customers, products…"
            aria-label="Search"
            className="h-9 w-full rounded-[7px] border border-line bg-chrome pl-9 pr-3 text-[13px] outline-none transition-[border-color,box-shadow] placeholder:text-[#9aa1ab] focus:border-brand focus:bg-paper focus:ring-[3px] focus:ring-brand/12"
          />
          {searchOpen && query.trim().length >= 2 && (
            <div className="absolute left-0 right-0 top-11 overflow-hidden rounded-[10px] border border-line bg-paper shadow-pop">
              {results.invoices.length === 0 &&
                results.customers.length === 0 &&
                results.products.length === 0 && (
                  <p className="px-4 py-3.5 text-[13px] text-muted">No matches for “{query}”.</p>
                )}
              {results.invoices.length > 0 && (
                <div className="border-b border-line py-1.5">
                  <p className="micro px-3 pb-1">Invoices</p>
                  {results.invoices.map((i) => (
                    <Link
                      key={i.id}
                      href={`/app/invoices/${i.id}`}
                      className="flex items-center justify-between gap-3 px-3 py-1.5 text-[13px] hover:bg-faint"
                    >
                      <span className="truncate font-medium">{i.number}</span>
                      <span className="truncate text-muted">{i.customer.name}</span>
                      <span className="shrink-0 font-mono text-[12px] tnum">
                        {formatMoney(computeTotals(i).totalMinor, i.currency)}
                      </span>
                    </Link>
                  ))}
                </div>
              )}
              {results.customers.length > 0 && (
                <div className="border-b border-line py-1.5">
                  <p className="micro px-3 pb-1">Customers</p>
                  {results.customers.map((c) => (
                    <Link
                      key={c.id}
                      href="/app/customers"
                      className="block truncate px-3 py-1.5 text-[13px] hover:bg-faint"
                    >
                      {c.name}
                    </Link>
                  ))}
                </div>
              )}
              {results.products.length > 0 && (
                <div className="py-1.5">
                  <p className="micro px-3 pb-1">Products</p>
                  {results.products.map((p) => (
                    <Link
                      key={p.id}
                      href="/app/products"
                      className="block truncate px-3 py-1.5 text-[13px] hover:bg-faint"
                    >
                      {p.name}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="ml-auto flex items-center gap-1.5">
          <IconButton label="Help" onClick={() => setHelpOpen(true)}>
            <HelpCircle className="h-4 w-4" />
          </IconButton>
          <Link
            href="/app/invoices/new"
            className="hidden h-9 items-center gap-1.5 rounded-[7px] bg-brand px-3 text-[13px] font-semibold text-white transition-colors hover:bg-brand-dark sm:inline-flex"
          >
            <Plus className="h-4 w-4" />
            New invoice
          </Link>
          <Link
            href="/app/settings"
            title="Business profile"
            className="ml-1 flex h-8 w-8 items-center justify-center rounded-full bg-ink text-[11px] font-semibold text-white transition-transform hover:scale-105"
          >
            {initials(data.business.name || "IN")}
          </Link>
        </div>
      </header>

      <main className="lg:ml-[228px]">{hydrated ? children : <LoadingScreen />}</main>

      <Modal open={helpOpen} onClose={() => setHelpOpen(false)} title="Help & shortcuts">
        <div className="space-y-4 text-[13px] leading-relaxed text-ink-soft">
          <div>
            <p className="micro mb-2">Getting started</p>
            <ol className="ml-4 list-decimal space-y-1.5">
              <li>
                Add your business once in{" "}
                <Link href="/app/settings" className="font-medium text-brand hover:underline">
                  Business Settings
                </Link>
                . It is reused on every document.
              </li>
              <li>Create customers and products, or type details straight into the invoice.</li>
              <li>Pick a template, then download the PDF — it renders as a real document.</li>
            </ol>
          </div>
          <div className="border-t border-line pt-4">
            <p className="micro mb-2">Keyboard</p>
            <ul className="space-y-1.5">
              <li>
                <kbd className="rounded border border-line bg-faint px-1.5 py-0.5 font-mono text-[11px]">Esc</kbd>{" "}
                closes dialogs and search
              </li>
              <li>
                <kbd className="rounded border border-line bg-faint px-1.5 py-0.5 font-mono text-[11px]">Tab</kbd>{" "}
                moves through every field in order
              </li>
            </ul>
          </div>
          <div className="rounded-[8px] border border-line bg-faint p-3.5">
            <p className="text-[12.5px] text-muted">
              INVOICELY runs entirely in your browser. Clearing browser storage or switching device removes your data
              unless you export a backup first. This tool helps you prepare documents — it does not provide tax or legal
              advice.
            </p>
            <div className="mt-3 flex gap-2">
              <Button size="sm" onClick={() => { setHelpOpen(false); setClearOpen(true); }}>
                Data & backup options
              </Button>
              <Button size="sm" variant="ghost" onClick={() => { setHelpOpen(false); router.push("/app/settings"); }}>
                Open settings
              </Button>
            </div>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={clearOpen}
        title="Open data & backup options?"
        message="You can export a full JSON backup, import a previous one, or clear everything from Business Settings."
        confirmLabel="Go to settings"
        danger={false}
        onConfirm={() => { setClearOpen(false); router.push("/app/settings"); }}
        onCancel={() => setClearOpen(false)}
      />
    </div>
  );
}

function LoadingScreen() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 text-center">
      <Mark size={34} className="animate-pulse" />
      <p className="micro">Loading your local workspace…</p>
    </div>
  );
}


