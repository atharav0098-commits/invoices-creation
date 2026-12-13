export type DocType =
  | "invoice"
  | "quotation"
  | "proforma"
  | "receipt"
  | "credit_note"
  | "delivery_note"
  | "estimate";

export type PaymentStatus =
  | "draft"
  | "unpaid"
  | "partially_paid"
  | "paid"
  | "overdue"
  | "cancelled";

export type TemplateId =
  | "modern"
  | "minimal"
  | "classic"
  | "corporate"
  | "elegant"
  | "creative"
  | "freelancer"
  | "gst";

export type TaxMode = "none" | "exclusive" | "inclusive";
export type SupplyType = "intrastate" | "interstate";

export interface Business {
  name: string;
  tagline: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  country: string;
  pincode: string;
  gstin: string;
  website: string;
  logoDataUrl: string;
  bankName: string;
  bankAccount: string;
  bankIfsc: string;
  upi: string;
}

export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  country: string;
  pincode: string;
  gstin: string;
  createdAt: number;
  updatedAt: number;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  sku: string;
  hsn: string;
  unit: string;
  price: number;
  taxRate: number;
  createdAt: number;
  updatedAt: number;
}

export interface LineItem {
  id: string;
  description: string;
  hsn: string;
  qty: number;
  unit: string;
  rate: number;
  discountPct: number;
  taxRate: number;
}

export interface Payment {
  id: string;
  date: string;
  amount: number;
  method: string;
  note: string;
}

export interface Invoice {
  id: string;
  docType: DocType;
  number: string;
  customerId: string;
  /** Snapshot of billing details at issue time so history never drifts. */
  customer: Omit<Customer, "id" | "createdAt" | "updatedAt">;
  issueDate: string;
  dueDate: string;
  paymentTerms: string;
  currency: string;
  poNumber: string;
  placeOfSupply: string;
  items: LineItem[];
  overallDiscountPct: number;
  shipping: number;
  extraLabel: string;
  extraAmount: number;
  taxMode: TaxMode;
  supplyType: SupplyType;
  reverseCharge: boolean;
  template: TemplateId;
  accent: string;
  font: string;
  notes: string;
  terms: string;
  paymentInstructions: string;
  status: PaymentStatus;
  payments: Payment[];
  createdAt: number;
  updatedAt: number;
}

export interface Settings {
  currency: string;
  taxMode: TaxMode;
  supplyType: SupplyType;
  defaultTaxRate: number;
  paymentTerms: string;
  numberPrefix: string;
  numberPadding: number;
  nextNumber: number;
  defaultNotes: string;
  defaultTerms: string;
  defaultTemplate: TemplateId;
  accent: string;
  font: string;
  lowStockAlerts: boolean;
}

export interface AppData {
  business: Business;
  settings: Settings;
  customers: Customer[];
  products: Product[];
  invoices: Invoice[];
}

export const DOC_LABELS: Record<DocType, string> = {
  invoice: "Tax Invoice",
  quotation: "Quotation",
  proforma: "Proforma Invoice",
  receipt: "Receipt",
  credit_note: "Credit Note",
  delivery_note: "Delivery Note",
  estimate: "Estimate",
};

export const STATUS_LABELS: Record<PaymentStatus, string> = {
  draft: "Draft",
  unpaid: "Unpaid",
  partially_paid: "Partially Paid",
  paid: "Paid",
  overdue: "Overdue",
  cancelled: "Cancelled",
};

export const TAX_RATES = [0, 5, 12, 18, 28];
export const UNITS = ["Nos", "Hrs", "Days", "Kg", "Mtr", "Set", "Pcs", "Month", "Job", "Box"];
