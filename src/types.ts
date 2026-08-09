export type CurrencyCode = 'GBP' | 'EUR' | 'USD' | 'ILS' | 'CHF' | 'AUD' | 'CAD' | 'JPY';

export const CURRENCIES: { code: CurrencyCode; label: string }[] = [
  { code: 'GBP', label: 'GBP — British pound' },
  { code: 'EUR', label: 'EUR — Euro' },
  { code: 'USD', label: 'USD — US dollar' },
  { code: 'ILS', label: 'ILS — Israeli shekel' },
  { code: 'CHF', label: 'CHF — Swiss franc' },
  { code: 'AUD', label: 'AUD — Australian dollar' },
  { code: 'CAD', label: 'CAD — Canadian dollar' },
  { code: 'JPY', label: 'JPY — Japanese yen' },
];

export type VatMode = 'with' | 'without';
export type InvoiceStatus = 'draft' | 'sent' | 'partial' | 'paid' | 'overdue';
export type OfferStatus = 'draft' | 'sent' | 'accepted' | 'rejected' | 'expired';

export interface LineItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
  vatRate: number;
}

export interface CompanySettings {
  name: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  postcode: string;
  country: string;
  companyNumber: string;
  vatNumber: string;
  email: string;
  phone: string;
  website: string;
  bankName: string;
  bankBranch: string;
  bankAccountName: string;
  bankSortCode: string;
  bankAccountNumber: string;
  bankRouting: string;
  bankIban: string;
  bankBic: string;
  accentColor: string;
  theme: 'dark' | 'light';
  logoPath: string;
  invoicePrefix: string;
  offerPrefix: string;
  nextInvoiceNumber: number;
  nextOfferNumber: number;
  defaultNotes: string;
  defaultVatRate: number;
  defaultCurrency: CurrencyCode;
  pdfOutputDir: string;
}

export interface Client {
  id: string;
  name: string;
  contactName: string;
  email: string;
  phone: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  postcode: string;
  country: string;
  vatNumber: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface Invoice {
  id: string;
  number: string;
  clientId: string;
  status: InvoiceStatus;
  issueDate: string;
  dueDate: string;
  currency: CurrencyCode;
  roundTotals?: boolean;
  vatMode?: VatMode;
  items: LineItem[];
  notes: string;
  accentColor?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Offer {
  id: string;
  number: string;
  clientId: string;
  status: OfferStatus;
  issueDate: string;
  validUntil: string;
  currency: CurrencyCode;
  items: LineItem[];
  notes: string;
  terms: string;
  accentColor?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Payment {
  id: string;
  invoiceId: string;
  amount: number;
  date: string;
  method: string;
  reference: string;
  notes: string;
  createdAt: string;
}

export interface AppData {
  company: CompanySettings;
  clients: Client[];
  invoices: Invoice[];
  offers: Offer[];
  payments: Payment[];
}

export const ACCENT_PRESETS = [
  '#38bdf8',
  '#22d3ee',
  '#34d399',
  '#a78bfa',
  '#f472b6',
  '#fb923c',
  '#f87171',
  '#e2e8f0',
];

export function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

/** Payment / bank lines for invoices (any filled field counts). */
export function companyBankDetailLines(company: CompanySettings): string[] {
  return [
    company.bankName && `Bank: ${company.bankName}`,
    company.bankBranch && `Branch: ${company.bankBranch}`,
    company.bankAccountName && `Account name: ${company.bankAccountName}`,
    company.bankSortCode && `Sort code: ${company.bankSortCode}`,
    company.bankAccountNumber && `Account no: ${company.bankAccountNumber}`,
    company.bankRouting && `Routing: ${company.bankRouting}`,
    company.bankIban && `IBAN: ${company.bankIban}`,
    company.bankBic && `BIC: ${company.bankBic}`,
  ].filter(Boolean) as string[];
}

export function hasCompanyBankDetails(company: CompanySettings): boolean {
  return companyBankDetailLines(company).length > 0;
}

export function calcLineNet(item: LineItem): number {
  return round2(item.quantity * item.unitPrice);
}

export function calcLineVat(item: LineItem): number {
  return round2(calcLineNet(item) * item.vatRate);
}

export function calcTotals(items: LineItem[]) {
  const subtotal = round2(items.reduce((s, i) => s + calcLineNet(i), 0));
  const vat = round2(items.reduce((s, i) => s + calcLineVat(i), 0));
  const total = round2(subtotal + vat);
  return { subtotal, vat, total };
}

/** Totals with optional rounding of the final amount to whole currency units. */
export function invoiceTotals(items: LineItem[], roundTotals = false) {
  const { subtotal, vat, total } = calcTotals(items);
  if (!roundTotals) {
    return { subtotal, vat, total, displayTotal: total, roundingAdjustment: 0 };
  }
  const displayTotal = Math.round(total);
  return {
    subtotal,
    vat,
    total,
    displayTotal,
    roundingAdjustment: round2(displayTotal - total),
  };
}

export function formatMoney(n: number, currency: CurrencyCode = 'GBP'): string {
  const digits = currency === 'JPY' ? 0 : 2;
  return new Intl.NumberFormat('en-GB', {
    style: 'currency',
    currency,
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(n);
}

export function formatGbp(n: number): string {
  return formatMoney(n, 'GBP');
}

export function formatDateUk(iso: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat('en-GB').format(d);
}

export function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function addDaysIso(days: number, from = todayIso()): string {
  const d = new Date(from);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export function paidAmount(invoiceId: string, payments: Payment[]): number {
  return round2(payments.filter((p) => p.invoiceId === invoiceId).reduce((s, p) => s + p.amount, 0));
}

export function newId(): string {
  return crypto.randomUUID();
}

/** Normalize country names for comparison (UK aliases, casing, whitespace). */
export function normalizeCountry(country: string): string {
  const raw = (country || '').trim().toLowerCase().replace(/\s+/g, ' ');
  if (!raw) return '';
  const aliases: Record<string, string> = {
    uk: 'united kingdom',
    'u.k.': 'united kingdom',
    'u.k': 'united kingdom',
    gb: 'united kingdom',
    'great britain': 'united kingdom',
    britain: 'united kingdom',
    england: 'united kingdom',
    scotland: 'united kingdom',
    wales: 'united kingdom',
    'northern ireland': 'united kingdom',
    usa: 'united states',
    us: 'united states',
    'u.s.': 'united states',
    'u.s.a.': 'united states',
    'united states of america': 'united states',
  };
  return aliases[raw] ?? raw;
}

export function isSameCountry(a: string, b: string): boolean {
  const na = normalizeCountry(a);
  const nb = normalizeCountry(b);
  if (!na || !nb) return true; // incomplete data — keep default VAT
  return na === nb;
}

/**
 * VAT for line items: company default when client is in the same country,
 * otherwise 0% (cross-border / export).
 */
export function resolveVatRate(
  companyCountry: string,
  clientCountry: string | undefined,
  defaultVatRate: number
): number {
  if (!clientCountry) return defaultVatRate;
  return isSameCountry(companyCountry, clientCountry) ? defaultVatRate : 0;
}

export function applyVatRateToItems(items: LineItem[], vatRate: number): LineItem[] {
  return items.map((item) => ({ ...item, vatRate }));
}

