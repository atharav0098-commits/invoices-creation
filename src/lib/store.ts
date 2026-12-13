import { create } from "zustand";
import { clearState, loadState, saveState } from "./db";
import { computeTotals, nextInvoiceNumber, resolveStatus } from "./calc";
import { addDaysISO, todayISO } from "./format";
import type {
  AppData,
  Business,
  Customer,
  DocType,
  Invoice,
  LineItem,
  Payment,
  Product,
  Settings,
  TemplateId,
} from "./types";

export const uid = (): string =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;

export const emptyBusiness: Business = {
  name: "",
  tagline: "",
  email: "",
  phone: "",
  address: "",
  city: "",
  state: "",
  country: "India",
  pincode: "",
  gstin: "",
  website: "",
  logoDataUrl: "",
  bankName: "",
  bankAccount: "",
  bankIfsc: "",
  upi: "",
};

export const defaultSettings: Settings = {
  currency: "INR",
  taxMode: "exclusive",
  supplyType: "intrastate",
  defaultTaxRate: 18,
  paymentTerms: "Due within 15 days",
  numberPrefix: "INV-",
  numberPadding: 4,
  nextNumber: 1,
  defaultNotes: "Thank you for your business.",
  defaultTerms:
    "Payment is due within the stated terms. Late payments may attract interest at 1.5% per month.",
  defaultTemplate: "modern",
  accent: "#2563EB",
  font: "inter",
  lowStockAlerts: true,
};

const emptyData: AppData = {
  business: emptyBusiness,
  settings: defaultSettings,
  customers: [],
  products: [],
  invoices: [],
};

/* ------------------------------------------------------------------ persistence */

let saveTimer: ReturnType<typeof setTimeout> | null = null;
function schedulePersist(get: () => AppData) {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    void saveState(get());
  }, 250);
}

interface AppState {
  data: AppData;
  hydrated: boolean;
  storageWarning: string;
  hydrate: () => Promise<void>;
  setBusiness: (patch: Partial<Business>) => void;
  setSettings: (patch: Partial<Settings>) => void;
  upsertCustomer: (c: Customer) => void;
  removeCustomer: (id: string) => void;
  upsertProduct: (p: Product) => void;
  removeProduct: (id: string) => void;
  upsertInvoice: (i: Invoice) => void;
  removeInvoice: (id: string) => void;
  addPayment: (invoiceId: string, payment: Payment) => void;
  removePayment: (invoiceId: string, paymentId: string) => void;
  setStatus: (invoiceId: string, status: Invoice["status"]) => void;
  replaceAll: (data: AppData) => void;
  clearAll: () => void;
  loadSample: () => void;
}

const persist = (get: () => AppData) => schedulePersist(get);

export const useApp = create<AppState>((set, get) => ({
  data: emptyData,
  hydrated: false,
  storageWarning: "",

  hydrate: async () => {
    if (get().hydrated) return;
    const stored = await loadState();
    if (stored) {
      set({
        data: {
          business: { ...emptyBusiness, ...stored.business },
          settings: { ...defaultSettings, ...stored.settings },
          customers: stored.customers ?? [],
          products: stored.products ?? [],
          invoices: stored.invoices ?? [],
        },
        hydrated: true,
      });
    } else {
      set({ hydrated: true, storageWarning: "" });
      persist(() => get().data);
    }
  },

  setBusiness: (patch) => {
    set({ data: { ...get().data, business: { ...get().data.business, ...patch } } });
    persist(() => get().data);
  },

  setSettings: (patch) => {
    set({ data: { ...get().data, settings: { ...get().data.settings, ...patch } } });
    persist(() => get().data);
  },

  upsertCustomer: (c) => {
    const list = get().data.customers;
    const exists = list.some((x) => x.id === c.id);
    set({
      data: {
        ...get().data,
        customers: exists ? list.map((x) => (x.id === c.id ? c : x)) : [c, ...list],
      },
    });
    persist(() => get().data);
  },

  removeCustomer: (id) => {
    set({ data: { ...get().data, customers: get().data.customers.filter((c) => c.id !== id) } });
    persist(() => get().data);
  },

  upsertProduct: (p) => {
    const list = get().data.products;
    const exists = list.some((x) => x.id === p.id);
    set({
      data: {
        ...get().data,
        products: exists ? list.map((x) => (x.id === p.id ? p : x)) : [p, ...list],
      },
    });
    persist(() => get().data);
  },

  removeProduct: (id) => {
    set({ data: { ...get().data, products: get().data.products.filter((p) => p.id !== id) } });
    persist(() => get().data);
  },

  upsertInvoice: (inv) => {
    const list = get().data.invoices;
    const exists = list.some((x) => x.id === inv.id);
    const stamped: Invoice = { ...inv, updatedAt: Date.now() };
    set({
      data: {
        ...get().data,
        invoices: exists ? list.map((x) => (x.id === inv.id ? stamped : x)) : [stamped, ...list],
      },
    });
    persist(() => get().data);
  },

  removeInvoice: (id) => {
    set({ data: { ...get().data, invoices: get().data.invoices.filter((i) => i.id !== id) } });
    persist(() => get().data);
  },

  addPayment: (invoiceId, payment) => {
    const list = get().data.invoices;
    set({
      data: {
        ...get().data,
        invoices: list.map((i) =>
          i.id === invoiceId
            ? {
                ...i,
                payments: [...i.payments, payment],
                status: resolveStatus({ ...i, payments: [...i.payments, payment] }),
                updatedAt: Date.now(),
              }
            : i,
        ),
      },
    });
    persist(() => get().data);
  },

  removePayment: (invoiceId, paymentId) => {
    const list = get().data.invoices;
    set({
      data: {
        ...get().data,
        invoices: list.map((i) =>
          i.id === invoiceId
            ? {
                ...i,
                payments: i.payments.filter((p) => p.id !== paymentId),
                updatedAt: Date.now(),
              }
            : i,
        ),
      },
    });
    persist(() => get().data);
  },

  setStatus: (invoiceId, status) => {
    set({
      data: {
        ...get().data,
        invoices: get().data.invoices.map((i) =>
          i.id === invoiceId ? { ...i, status, updatedAt: Date.now() } : i,
        ),
      },
    });
    persist(() => get().data);
  },

  replaceAll: (data) => {
    set({
      data: {
        business: { ...emptyBusiness, ...data.business },
        settings: { ...defaultSettings, ...data.settings },
        customers: data.customers ?? [],
        products: data.products ?? [],
        invoices: data.invoices ?? [],
      },
    });
    persist(() => get().data);
  },

  clearAll: () => {
    set({ data: emptyData });
    void clearState();
  },

  loadSample: () => {
    set({ data: buildSampleData() });
    persist(() => get().data);
  },
}));

/* ------------------------------------------------------------------ editor draft */

interface DraftState {
  draft: Invoice | null;
  dirty: boolean;
  start: (inv: Invoice) => void;
  patch: (p: Partial<Invoice>) => void;
  setItems: (items: LineItem[]) => void;
  reset: () => void;
  markSaved: () => void;
}

export const useDraft = create<DraftState>((set, get) => ({
  draft: null,
  dirty: false,
  start: (inv) => set({ draft: inv, dirty: false }),
  patch: (p) => {
    const cur = get().draft;
    if (!cur) return;
    set({ draft: { ...cur, ...p, updatedAt: Date.now() }, dirty: true });
  },
  setItems: (items) => {
    const cur = get().draft;
    if (!cur) return;
    set({ draft: { ...cur, items, updatedAt: Date.now() }, dirty: true });
  },
  reset: () => set({ draft: null, dirty: false }),
  markSaved: () => set({ dirty: false }),
}));

/* ------------------------------------------------------------------ factories */

export function blankCustomer(): Customer {
  return {
    id: uid(),
    name: "",
    email: "",
    phone: "",
    address: "",
    city: "",
    state: "",
    country: "India",
    pincode: "",
    gstin: "",
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
}

export function blankProduct(): Product {
  return {
    id: uid(),
    name: "",
    description: "",
    sku: "",
    hsn: "",
    unit: "Nos",
    price: 0,
    taxRate: 18,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
}

export function blankItem(taxRate = 18): LineItem {
  return { id: uid(), description: "", hsn: "", qty: 1, unit: "Nos", rate: 0, discountPct: 0, taxRate };
}

export function createInvoice(opts?: {
  settings?: Settings;
  business?: Business;
  docType?: DocType;
  customer?: Customer;
  template?: TemplateId;
}): Invoice {
  const s = opts?.settings ?? defaultSettings;
  const b = opts?.business ?? emptyBusiness;
  const today = todayISO();
  return {
    id: uid(),
    docType: opts?.docType ?? "invoice",
    number: nextInvoiceNumber(s.numberPrefix, s.numberPadding, s.nextNumber),
    customerId: opts?.customer?.id ?? "",
    customer: opts?.customer
      ? {
          name: opts.customer.name,
          email: opts.customer.email,
          phone: opts.customer.phone,
          address: opts.customer.address,
          city: opts.customer.city,
          state: opts.customer.state,
          country: opts.customer.country,
          pincode: opts.customer.pincode,
          gstin: opts.customer.gstin,
        }
      : {
          name: "",
          email: "",
          phone: "",
          address: "",
          city: "",
          state: "",
          country: "India",
          pincode: "",
          gstin: "",
        },
    issueDate: today,
    dueDate: addDaysISO(today, 15),
    paymentTerms: s.paymentTerms,
    currency: s.currency,
    poNumber: "",
    placeOfSupply: b.state || "",
    items: [blankItem(s.defaultTaxRate)],
    overallDiscountPct: 0,
    shipping: 0,
    extraLabel: "",
    extraAmount: 0,
    taxMode: s.taxMode,
    supplyType: s.supplyType,
    reverseCharge: false,
    template: opts?.template ?? s.defaultTemplate,
    accent: s.accent,
    font: s.font,
    notes: s.defaultNotes,
    terms: s.defaultTerms,
    paymentInstructions: b.upi
      ? `UPI: ${b.upi}`
      : b.bankAccount
        ? `Bank: ${b.bankName} · A/C ${b.bankAccount} · IFSC ${b.bankIfsc}`
        : "",
    status: "draft",
    payments: [],
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
}

/* ------------------------------------------------------------------ sample data */

const DAY = 86400000;
function isoDaysAgo(days: number): string {
  return new Date(Date.now() - days * DAY).toISOString().slice(0, 10);
}

export function buildSampleData(): AppData {
  const business: Business = {
    ...emptyBusiness,
    name: "Meera Studio",
    tagline: "Brand & Product Design",
    email: "hello@meerastudio.in",
    phone: "+91 98450 22119",
    address: "4th Floor, 12th Main, Indiranagar",
    city: "Bengaluru",
    state: "Karnataka",
    country: "India",
    pincode: "560038",
    gstin: "29ABCDE1234F1Z5",
    website: "meerastudio.in",
    bankName: "HDFC Bank",
    bankAccount: "50200041882317",
    bankIfsc: "HDFC0000123",
    upi: "meerastudio@okhdfcbank",
  };

  const customers: Customer[] = [
    {
      id: "c1",
      name: "Nandi Foods Pvt Ltd",
      email: "accounts@nandifoods.in",
      phone: "+91 80 4123 8890",
      address: "Unit 7, Peenya Industrial Area",
      city: "Bengaluru",
      state: "Karnataka",
      country: "India",
      pincode: "560058",
      gstin: "29AABCN4521K1ZP",
      createdAt: Date.now() - 200 * DAY,
      updatedAt: Date.now() - 10 * DAY,
    },
    {
      id: "c2",
      name: "Aranya Retail LLP",
      email: "finance@aranayaretail.com",
      phone: "+91 98200 41122",
      address: "22 Linking Road, Bandra West",
      city: "Mumbai",
      state: "Maharashtra",
      country: "India",
      pincode: "400050",
      gstin: "27AAFFA9910M1Z2",
      createdAt: Date.now() - 150 * DAY,
      updatedAt: Date.now() - 22 * DAY,
    },
    {
      id: "c3",
      name: "Kavya Menon",
      email: "kavya.menon@gmail.com",
      phone: "+91 94470 66120",
      address: "18B Marine Drive",
      city: "Kochi",
      state: "Kerala",
      country: "India",
      pincode: "682031",
      gstin: "",
      createdAt: Date.now() - 90 * DAY,
      updatedAt: Date.now() - 4 * DAY,
    },
    {
      id: "c4",
      name: "Helix Labs Inc.",
      email: "ap@helixlabs.io",
      phone: "+1 415 555 0134",
      address: "548 Market Street",
      city: "San Francisco",
      state: "California",
      country: "United States",
      pincode: "94104",
      gstin: "",
      createdAt: Date.now() - 60 * DAY,
      updatedAt: Date.now() - 60 * DAY,
    },
  ];

  const products: Product[] = [
    { id: "p1", name: "Brand Identity Package", description: "Logo, type system, colour palette and brand guide.", sku: "SRV-BRAND", hsn: "998391", unit: "Job", price: 145000, taxRate: 18, createdAt: Date.now() - 200 * DAY, updatedAt: Date.now() - 200 * DAY },
    { id: "p2", name: "Website Design (per page)", description: "UI design incl. two revision rounds.", sku: "SRV-WEB", hsn: "998314", unit: "Nos", price: 22000, taxRate: 18, createdAt: Date.now() - 200 * DAY, updatedAt: Date.now() - 200 * DAY },
    { id: "p3", name: "Design Retainer", description: "40 hours of design support per month.", sku: "SRV-RET", hsn: "998391", unit: "Month", price: 85000, taxRate: 18, createdAt: Date.now() - 190 * DAY, updatedAt: Date.now() - 190 * DAY },
    { id: "p4", name: "Packaging Artwork", description: "Dieline artwork and print-ready files.", sku: "SRV-PACK", hsn: "998391", unit: "Nos", price: 36000, taxRate: 18, createdAt: Date.now() - 180 * DAY, updatedAt: Date.now() - 180 * DAY },
    { id: "p5", name: "Photography Day", description: "One shoot day, 25 retouched images.", sku: "SRV-PHOTO", hsn: "998383", unit: "Days", price: 48000, taxRate: 18, createdAt: Date.now() - 170 * DAY, updatedAt: Date.now() - 170 * DAY },
    { id: "p6", name: "Print Consultation", description: "Advisory hours on print production.", sku: "SRV-CONS", hsn: "998397", unit: "Hrs", price: 4500, taxRate: 18, createdAt: Date.now() - 160 * DAY, updatedAt: Date.now() - 160 * DAY },
  ];

  type Spec = {
    n: number;
    c: Customer;
    days: number;
    due: number;
    items: { p: Product; qty: number; disc?: number }[];
    /** fraction of the invoice total settled by an existing payment */
    paidRatio?: number;
    status?: Invoice["status"];
    currency?: string;
    /** foreign-currency documents use a scaled rate card */
    scale?: number;
    supply?: "intrastate" | "interstate";
    tax?: "exclusive" | "none";
    template?: TemplateId;
    docType?: DocType;
  };

  const specs: Spec[] = [
    { n: 1, c: customers[0], days: 168, due: 153, items: [{ p: products[0], qty: 1 }], paidRatio: 1 },
    { n: 2, c: customers[1], days: 141, due: 126, items: [{ p: products[1], qty: 6 }, { p: products[5], qty: 4 }], paidRatio: 1 },
    { n: 3, c: customers[2], days: 120, due: 110, items: [{ p: products[3], qty: 2 }], paidRatio: 1 },
    { n: 4, c: customers[0], days: 96, due: 81, items: [{ p: products[2], qty: 2 }], paidRatio: 1 },
    { n: 5, c: customers[3], days: 78, due: 63, items: [{ p: products[1], qty: 8 }], paidRatio: 1, currency: "USD", tax: "none", scale: 80 },
    { n: 6, c: customers[1], days: 64, due: 49, items: [{ p: products[4], qty: 1 }, { p: products[5], qty: 6 }], paidRatio: 1 },
    { n: 7, c: customers[2], days: 51, due: 41, items: [{ p: products[1], qty: 3 }, { p: products[5], qty: 2 }], status: "unpaid" },
    { n: 8, c: customers[0], days: 40, due: 25, items: [{ p: products[0], qty: 1, disc: 10 }], paidRatio: 1 },
    { n: 9, c: customers[1], days: 31, due: 21, items: [{ p: products[2], qty: 1 }], paidRatio: 0.5, status: "partially_paid" },
    { n: 10, c: customers[3], days: 26, due: 16, items: [{ p: products[5], qty: 12 }], status: "unpaid", currency: "USD", tax: "none", scale: 80 },
    { n: 11, c: customers[2], days: 18, due: 13, items: [{ p: products[3], qty: 1 }, { p: products[5], qty: 3 }], status: "unpaid" },
    { n: 12, c: customers[0], days: 9, due: 24, items: [{ p: products[2], qty: 1 }], status: "unpaid" },
    { n: 13, c: customers[1], days: 4, due: 19, items: [{ p: products[1], qty: 4 }, { p: products[4], qty: 1 }], status: "draft", template: "gst" },
    { n: 14, c: customers[0], days: 2, due: 17, items: [{ p: products[5], qty: 8 }], paidRatio: 1 },
  ];

  const invoices: Invoice[] = specs.map((s) => {
    const items: LineItem[] = s.items.map(({ p, qty, disc }) => ({
      id: uid(),
      description: p.name,
      hsn: p.hsn,
      qty,
      unit: p.unit,
      rate: s.scale ? Math.round((p.price / s.scale) * 100) / 100 : p.price,
      discountPct: disc ?? 0,
      taxRate: p.taxRate,
    }));
    const inv: Invoice = {
      id: uid(),
      docType: s.docType ?? "invoice",
      number: nextInvoiceNumber("INV-", 4, s.n),
      customerId: s.c.id,
      customer: {
        name: s.c.name,
        email: s.c.email,
        phone: s.c.phone,
        address: s.c.address,
        city: s.c.city,
        state: s.c.state,
        country: s.c.country,
        pincode: s.c.pincode,
        gstin: s.c.gstin,
      },
      issueDate: isoDaysAgo(s.days),
      dueDate: isoDaysAgo(s.due),
      paymentTerms: "Due within 15 days",
      currency: s.currency ?? "INR",
      poNumber: s.n % 3 === 0 ? `PO-${4200 + s.n}` : "",
      placeOfSupply: s.c.state,
      items,
      overallDiscountPct: 0,
      shipping: 0,
      extraLabel: "",
      extraAmount: 0,
      taxMode: s.tax ?? "exclusive",
      supplyType: s.supply ?? "intrastate",
      reverseCharge: false,
      template: s.template ?? (s.n % 4 === 0 ? "gst" : s.n % 3 === 0 ? "corporate" : "modern"),
      accent: "#2563EB",
      font: "inter",
      notes: "Thank you for your business.",
      terms: "Payment is due within the stated terms. Late payments may attract interest at 1.5% per month.",
      paymentInstructions: `UPI: ${business.upi}`,
      status: s.status ?? "unpaid",
      payments: [],
      createdAt: Date.now() - s.days * DAY,
      updatedAt: Date.now() - Math.max(0, s.days - 1) * DAY,
    };
    const totals = computeTotals(inv);
    if (s.paidRatio && s.paidRatio > 0 && totals.totalMinor > 0) {
      inv.payments = [
        {
          id: uid(),
          date: isoDaysAgo(Math.max(0, s.due + 2)),
          amount: Math.round(totals.totalMinor * Math.min(1, s.paidRatio)) / 100,
          method: s.currency === "USD" ? "Wire transfer" : "Bank transfer",
          note: "",
        },
      ];
    }
    if (totals.totalMinor === 0) inv.status = "draft";
    else if (inv.status !== "draft") inv.status = resolveStatus(inv);
    return inv;
  });

  const settings: Settings = {
    ...defaultSettings,
    nextNumber: specs.length + 1,
  };

  return { business, settings, customers, products, invoices };
}
