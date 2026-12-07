/* ===========================================================================
   Quotation printing, status workflow and the procurement dashboard.

   These shapes mirror the backend records added for the printed-letter feature:
   QuotationPrintResponse, ProcurementDashboardResponse and QuoteCustomerRequest.
   The stock half of the dashboard reuses the inventory module's types verbatim
   (`ItemStockSummary` on the server is the same record as `StockSummary` here)
   so there is exactly one definition of a stock row in the frontend.
   =========================================================================== */
import { StockSummary, StockTransaction } from './invTypes';
import { Quotation, QuotationLine } from './commercialTypes';

/** The server's `ItemStockSummary` — identical to the inventory `StockSummary`. */
export type ItemStockSummary = StockSummary;
export type { StockSummary, StockTransaction };

/* ---------------------------------------------------------------- statuses */

export type QuotationStatus = 'DRAFT' | 'SENT' | 'PENDING' | 'WON' | 'LOST' | 'CANCELLED';

/** Options for every quotation-status dropdown, in workflow order. */
export const QUOTATION_STATUSES: QuotationStatus[] = ['DRAFT', 'SENT', 'PENDING', 'WON', 'LOST', 'CANCELLED'];

/** Pill class for a status, using the procurement palette already in app.css. */
export const statusPill = (s: string | null | undefined): string => {
  switch ((s ?? '').toUpperCase()) {
    case 'WON': return 'pill-green';
    case 'LOST': return 'pill-red';
    case 'SENT': return 'pill-blue';
    case 'CANCELLED': return 'pill-soft';
    case 'PENDING':
    case 'DRAFT':
    default: return 'pill-amber';
  }
};

/** Letterhead entity the "Our Ref" number is issued under. */
export type EntityCode = 'MT' | 'MTH';
export const ENTITY_CODES: EntityCode[] = ['MT', 'MTH'];

/* ------------------------------------------------- quotation, extended ---- */

/**
 * Columns the printed letter added to `Quotation`. They are declared here
 * rather than folded into commercialTypes so the original list/edit screens
 * keep compiling untouched; use `QuotationFull` wherever the new fields matter.
 */
export interface QuotationPrintFields {
  ourReference: string | null;
  entityCode: string | null;            // 'MT' | 'MTH'
  customerAddress: string | null;
  letterDate: string | null;            // yyyy-MM-dd
  subject: string | null;
  paymentTerms: string | null;
  vatPercent: number | null;
  vatNo: string | null;
  currencyNote: string | null;
  signatoryName: string | null;
  signatoryTitle: string | null;
  signatoryContact: string | null;
  subTotal: number | null;
}

/** Per-line columns the printed letter added. */
export interface QuotationLinePrintFields {
  description: string | null;
  pageYield: string | null;
  imageBase64: string | null;
}

export type QuotationLineFull = QuotationLine & Partial<QuotationLinePrintFields>;
export type QuotationFull =
  Omit<Quotation, 'lines'> & Partial<QuotationPrintFields> & { lines: QuotationLineFull[] };

/* -------------------------------------------------------------- printing -- */

/** One row of the items / price table on the printed letter. */
export interface QuotationPrintLine {
  no: number;
  description: string | null;
  pageYield: string | null;
  imageBase64: string | null;           // data URL or raw base64
  qty: number | null;
  unitPrice: number | null;
  totalPrice: number | null;
}

export interface QuotationPrintTerms {
  validity: string | null;
  payment: string | null;
  delivery: string | null;
  warranty: string | null;
}

export interface QuotationPrintSignatory {
  name: string | null;
  title: string | null;
  contact: string | null;
}

/** Static letterhead block — the same on every quotation. */
export interface QuotationPrintCompany {
  name: string | null;
  address: string | null;
  hotline: string | null;
  email: string | null;
  web: string | null;
}

/** GET {apiBase}/{id}/print */
export interface QuotationPrintResponse {
  id: number;
  quotationNo: string | null;
  ourReference: string | null;
  quotationStatus: string | null;
  letterDate: string | null;
  letterDateText: string | null;        // "31st July 2026"
  closingText: string | null;           // "5th of August 2026 at 10.00 A.M." — may be null
  customerName: string | null;
  customerAddressLines: string[] | null;
  subject: string | null;
  customerRefNo: string | null;
  lines: QuotationPrintLine[];
  subTotal: number | null;
  vatPercent: number | null;
  totalVat: number | null;
  grandTotal: number | null;
  vatNo: string | null;
  currencyNote: string | null;
  terms: QuotationPrintTerms | null;
  signatory: QuotationPrintSignatory | null;
  company: QuotationPrintCompany | null;
}

/* ------------------------------------------------------------- dashboard -- */

/** One row of the dashboard's "pending quotations" worklist. */
export interface PendingQuotationRow {
  id: number;
  quotationNo: string | null;
  ourReference: string | null;
  customerName: string | null;
  subject: string | null;
  closingDate: string | null;
  quotationStatus: string | null;
  grandTotal: number | null;
}

/** GET /api/proc/dashboard */
export interface ProcurementDashboardResponse {
  pendingQuotations: number;
  quotationsThisMonth: number;
  wonThisMonth: number;
  lostThisMonth: number;
  totalTenders: number;
  openTenders: number;
  activeBonds: number;
  pendingList: PendingQuotationRow[];
  stock: ItemStockSummary[];
  stockHistory: StockTransaction[];
}

export const PROC_DASHBOARD_URL = '/api/proc/dashboard';

/* -------------------------------------------------------------- customer -- */

/** POST /api/proc/customers | /api/sales/customers — customerName + contactNo required. */
export interface QuoteCustomerReq {
  customerName: string;
  company: string;
  contactNo: string;
  email: string;
  address: string;
  city: string;
  /** 'KEY' registers the customer as a key customer. */
  customerType?: 'KEY';
}

export const emptyCustomerReq = (): QuoteCustomerReq =>
  ({ customerName: '', company: '', contactNo: '', email: '', address: '', city: '' });

/* --------------------------------------------------------------- helpers -- */

/**
 * The print endpoint lives under `/quotations` on both controllers, while the
 * Promise screen lists from `/api/proc/promises`. Map a list base onto the base
 * that serves `{base}/{id}/print`.
 */
export const printApiBase = (listApiBase: string): string =>
  listApiBase.replace(/\/promises$/, '/quotations');

/** The status endpoint sits on the list base itself: {base}/{id}/status. */
export const statusUrl = (listApiBase: string, id: number): string => `${listApiBase}/${id}/status`;

/** Plain thousands-separated money for the printed letter (no currency prefix). */
export const printMoney = (n: number | null | undefined): string =>
  n == null ? '' : Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Accept either a full data URL or bare base64 from the server / a FileReader. */
export const imageSrc = (v: string | null | undefined): string | null => {
  if (!v) return null;
  return v.startsWith('data:') ? v : `data:image/png;base64,${v}`;
};
