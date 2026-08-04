/* ===== Phase 3 (Procurement) + Phase 4 (Sales) types ===== */
import { ClientRec } from './types';

export type QuoteChannel = 'PROMISE' | 'KEY_CUSTOMER' | 'EMAIL_POST';
export type TenderOutcome = 'OPEN' | 'SUBMITTED' | 'WON' | 'LOST' | 'CANCELLED';
export type BondStatus = 'ACTIVE' | 'RELEASED' | 'EXPIRED' | 'CLAIMED' | 'RETURNED';
export type PoStatus = 'PENDING' | 'PARTIAL' | 'DELIVERED' | 'INVOICED' | 'CANCELLED';

export interface QuotationLine {
  id?: number; item: string; qty: number; vendor: string | null; brand: string | null;
  model: string | null; warranty: string | null;
  costPrice: number; quotedPrice: number; vatPercent: number;
  totalPrice: number; lineMargin: number;
}
export interface Quotation {
  id: number; quotationNo: string; channel: QuoteChannel;
  enterDate: string | null; receivedDate: string | null; receivedMode: string | null;
  enteredBy: string | null; contactNo: string | null; closingDate: string | null;
  closingTime: string | null; sendingMethod: string | null; quotationStatus: string | null;
  jobComplete: boolean;
  type: string | null; action: string | null; version: string | null; entity: string | null;
  title: string | null; referenceNo: string | null; column1: string | null; column2: string | null;
  location: string | null;
  customerReference: string | null; customer: ClientRec | null; customerName: string | null;
  salesPerson: string | null; contactPerson: string | null;
  delivery: string | null; validity: string | null; warrantyToCustomer: string | null;
  totalCost: number; totalQuoted: number; totalVat: number; grandTotal: number; profitMargin: number;
  completedDate: string | null; completedBy: string | null; remark: string | null;
  orderConfirmation: boolean; commission: boolean; complementary: string | null;
  lines: QuotationLine[]; createdAt: string;
}

export interface TenderReading {
  id: number; tenderReference: string | null; purchaser: string | null; closingDate: string | null;
  itemName: string | null; companyName: string; qty: number | null; make: string | null;
  model: string | null; unitPrice: number | null; vat: number | null; usdRate: number | null;
  sample: string | null; bidBond: number | null; salesPerson: string | null;
}
export interface Tender {
  id: number; tenderNo: string; advertiseDate: string | null; closingDate: string | null;
  closingTime: string | null; customer: string | null; salesPerson: string | null;
  cityLocation: string | null; referenceNo: string | null; itemDescription: string | null;
  qty: number | null; tenderDocAmount: number | null; bidBondValue: number | null;
  sample: string | null; sampleCost: number | null; pca3: string | null; authorization: string | null;
  validityUpTo: string | null; preBidMeeting: string | null; preBidMeetingParticipation: boolean;
  due: string | null; outcome: TenderOutcome; depositedBy: string | null;
  totalValueWithoutVat: number | null; totalValueWithVat: number | null; ifNoReason: string | null;
  bidBondLetterSent: boolean; commission: boolean; complementary: string | null;
  readings: TenderReading[]; createdBy: string | null; createdAt: string;
}

export interface BidBond {
  id: number; bondNo: string; bondDate: string | null; beneficiary: string | null; item: string | null;
  bondReference: string | null; company: string | null; bondType: string | null;
  amount: number | null; bondCharges: number | null; expiryDate: string | null;
  status: BondStatus; bondAccount: string | null; createdBy: string | null; createdAt: string;
}

export interface PurchaseOrderSummary {
  id: number; entity: string | null; orderReceivedDate: string | null; orderNo: string | null;
  customer: ClientRec | null; customerName: string | null; itemCode: string | null;
  itemDescription: string | null; qty: number | null; unitPrice: number | null;
  vatPercent: number | null; totalPrice: number | null; deliveryDate: string | null;
  warranty: string | null; paymentTerm: string | null; paymentMode: string | null; due: string | null;
  status: PoStatus; stockAvailability: string | null; partiallyDeliveredQty: number;
  actualDeliveryDate: string | null; deliveryAdviceNo: string | null; invoiceNo: string | null;
  deliveredBy: string | null; createdBy: string | null; createdAt: string;
}

export interface Commission {
  id: number; commissionNo: string; date: string | null; poNumber: string | null;
  salesPerson: string | null; beneficiaryDate: string | null; invoiceNo: string | null;
  item: string | null; qty: number | null; quotedPrice: number | null; revisedPrice: number | null;
  commissionPerUnit: number | null; commission: number | null; paidMethod: string | null;
  paymentDate: string | null; reference: string | null; createdBy: string | null; createdAt: string;
}

export interface CommercialSummary {
  promiseCount: number; keyCustomerCount: number; emailPostCount: number;
  openTenders: number; wonTenders: number; lostTenders: number;
  activeBonds: number; activeBondValue: number;
  poPending: number; poDelivered: number;
  commissionsPending: number; commissionsPendingValue: number;
}

/* ---- shared helpers ---- */
export const money = (n: number | null | undefined) =>
  n == null ? '—' : 'LKR ' + Number(n).toLocaleString('en-LK', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const amt = (n: number | null | undefined) =>
  n == null ? '' : Number(n).toLocaleString('en-LK', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const day = (d: string | null | undefined) => (d ? new Date(d).toLocaleDateString() : '—');
export const today = () => new Date().toISOString().slice(0, 10);
export const num = (v: string): number | null => (v === '' ? null : Number(v));
