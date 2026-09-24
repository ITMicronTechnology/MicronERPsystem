/* ===== IT portal & IT Admin types =====
 *
 * Shapes for the screens the IT department owns: the returns register
 * (/api/cm/returns), emergency jobs (/api/jobs/emergency) and the repair-item
 * lists the IT Admin console reads from /api/admin/repair-items.
 *
 * RepairHistory already lives in ./types — it is reused here rather than
 * re-declared, so the returns detail panel and the product page agree.
 */

import { JobCard, RepairHistory } from './types';
import { DeliveryJobRec, DeliveryJobReq } from './logisticsTypes';

/* ==================== Returns ==================== */

export type ProductCondition = 'NEW' | 'USED' | 'DAMAGED' | 'FAULTY';
export type ReturnStatus = 'RECEIVED' | 'INSPECTING' | 'APPROVED' | 'REJECTED' | 'COMPLETED';
export type ReplacementStatus = 'NOT_REQUIRED' | 'PENDING' | 'ISSUED';

export const PRODUCT_CONDITIONS: ProductCondition[] = ['NEW', 'USED', 'DAMAGED', 'FAULTY'];
export const RETURN_STATUSES: ReturnStatus[] =
  ['RECEIVED', 'INSPECTING', 'APPROVED', 'REJECTED', 'COMPLETED'];
export const REPLACEMENT_STATUSES: ReplacementStatus[] = ['NOT_REQUIRED', 'PENDING', 'ISSUED'];

/** GET /api/cm/returns — the register row, customer flattened onto it. */
export interface ProductReturn {
  id: number;
  returnNo: string;
  productName: string | null;
  serial: string | null;
  quantity: number | null;
  returnReason: string;
  returnDate: string | null;
  productCondition: ProductCondition;
  status: ReturnStatus;
  replacementStatus: ReplacementStatus;
  relatedJobNo: string | null;
  createdAt: string | null;
  customerId: number | null;
  customerName: string | null;
  orderId: number | null;
  orderNo: string | null;
}

/** POST/PUT body. clientId and returnReason are required by the backend. */
export interface ProductReturnRequest {
  clientId: number | null;
  orderId?: number | null;
  productName: string;
  serial: string;
  quantity: number;
  returnReason: string;
  returnDate: string | null;
  productCondition: ProductCondition;
  status: ReturnStatus;
  replacementStatus: ReplacementStatus;
  relatedJobNo: string;
}

/** GET /api/cm/returns/{id} — the return, who sent it back, and the unit's repairs. */
export interface ReturnDetailResponse {
  productReturn: ProductReturn;
  customerName: string | null;
  company: string | null;
  contactNo: string | null;
  repairHistory: RepairHistory[];
}

/** Customer options for the returns form, harvested from the register itself. */
/** GET /api/cm/clients — the flat client lookup the IT portal may call. */
export interface CmClient {
  id: number;
  customerName: string;
  company: string | null;
  contactNo: string | null;
}

export interface ReturnCustomerOption {
  id: number;
  name: string;
}

export const returnBadge = (s: ReturnStatus) =>
  s === 'COMPLETED' || s === 'APPROVED' ? 'badge b-COMPLETED'
    : s === 'REJECTED' ? 'badge b-red'
      : s === 'INSPECTING' ? 'badge b-IN_PROGRESS'
        : 'badge b-PENDING';

export const replacementBadge = (s: ReplacementStatus) =>
  s === 'ISSUED' ? 'badge b-COMPLETED'
    : s === 'PENDING' ? 'badge b-PENDING'
      : 'badge b-IN_PROGRESS';

/* ==================== Emergency jobs ==================== */

export type SupportTypeValue = 'PHYSICAL' | 'REMOTE';

/**
 * JobCard as /api/jobs returns it today, plus the emergency flag the backend
 * now sends. Declared here rather than in types.ts so the shared type stays
 * untouched.
 */
export type JobCardWithEmergency = JobCard & { emergency: boolean };

/**
 * POST /api/jobs/emergency. Send customerId, or customerName + contactNo for a
 * walk-in; the server flags the job emergency and assigns it to the caller, so
 * assignEmployeeId / emergency are left off.
 */
export interface CreateJobRequest {
  customerId: number | null;
  customerName: string;
  company: string;
  contactNo: string;
  email: string;
  contactPerson: string;
  reportedIssue: string;
  productType: string;
  productName: string;
  serial: string;
  invoice: string;
  supportType: SupportTypeValue;
}

/* ==================== IT Admin — repair items ==================== */

/** GET /api/admin/repair-items and /api/admin/repair-items/history. */
export interface RepairItemDto {
  jobId: number;
  jobNo: string;
  customerName: string | null;
  company: string | null;
  contactNo: string | null;
  productType: string | null;
  productName: string | null;
  serial: string | null;
  invoice: string | null;
  reportedIssue: string | null;
  problemFound: string | null;
  givenSolution: string | null;
  status: string;
  emergency: boolean;
  assignedToName: string | null;
  createdAt: string | null;
  completedAt: string | null;
}

/* ==================== Job level (priority) ====================
 * The client's "Job level ( Priority , medium or law must be show )". The
 * backend stores an enum, so the wire value is the enum name and the label is
 * what the officer reads. `pill-HIGH|MEDIUM|LOW` already exist in app.css.
 */

export type JobPriority = 'HIGH' | 'MEDIUM' | 'LOW';

export const JOB_PRIORITIES: { value: JobPriority; label: string }[] = [
  { value: 'HIGH', label: 'High' },
  { value: 'MEDIUM', label: 'Medium' },
  { value: 'LOW', label: 'Low' },
];

export const priorityLabel = (p: string | null | undefined) =>
  p === 'HIGH' ? 'High' : p === 'LOW' ? 'Low' : p === 'MEDIUM' ? 'Medium' : '—';

/* ==================== Serial suggestions ====================
 * GET /api/admin/lookup/serials?q=&limit= — units the store has issued out
 * come back first, so typing a serial on the job form finds the unit that
 * actually left the store and fills the product details from the stock record.
 * GET /api/admin/lookup/items?q= returns the same shape for products that
 * carry no serial.
 */

export type SerialStatus = 'IN_STOCK' | 'OUT' | 'SOLD' | 'IN_SERVICE' | 'RETURNED';

export interface SerialSuggestion {
  serial: string | null;
  itemId: number | null;
  itemCode: string | null;
  productName: string | null;
  brand: string | null;
  category: string | null;
  /** Goes straight into the job's "Product type" box. */
  productType: string | null;
  modelNo: string | null;
  invoice: string | null;
  warehouseName: string | null;
  serialStatus: SerialStatus | string | null;
  warrantyEndDate: string | null;
  /** The customer the store recorded the unit against, when there is one. */
  customerName: string | null;
}

/** IN_STOCK is still in the store; everything else has been issued out. */
export const serialStatusPill = (s: string | null | undefined) =>
  s === 'IN_STOCK' ? 'pill-green'
    : s === 'RETURNED' ? 'pill-amber'
      : s === 'IN_SERVICE' ? 'pill-blue'
        : 'pill-red';

/* ==================== Admin customer lookup ====================
 * GET /api/admin/customers returns the full Client row. types.ts's CustomerRec
 * only names the handful of columns the old job form used, so the extra
 * columns the auto-fill needs (contact person, mobile, addresses) are declared
 * here rather than by touching the shared type.
 */

export interface CustomerLookup {
  id: number;
  customerName: string;
  company: string | null;
  contactNo: string | null;
  contactPerson: string | null;
  mobile: string | null;
  email: string | null;
  address: string | null;
  city: string | null;
  deliveryAddress: string | null;
  billingAddress: string | null;
  priority: string | null;
}

/* ==================== Admin IT jobs ====================
 * /api/admin/jobs now also carries customerId, contactNo and priority.
 */

export type AdminJobCard = Omit<JobCard, 'customerName' | 'company' | 'contactPerson'> & {
  customerId: number | null;
  customerName: string | null;
  company: string | null;
  contactPerson: string | null;
  contactNo: string | null;
  priority: JobPriority | null;
  emergency: boolean;
};

/** POST/PUT /api/admin/jobs. Every box on the admin job form, flattened. */
export interface AdminJobForm {
  customerId: number | null;
  customerName: string;
  company: string;
  contactNo: string;
  email: string;
  contactPerson: string;
  reportedIssue: string;
  productType: string;
  productName: string;
  serial: string;
  /** Units the job covers; the serial list cannot grow past it. */
  quantity: string;
  /** One serial per unit. The first is mirrored into `serial` by the backend. */
  serials: string[];
  invoice: string;
  supportType: SupportTypeValue;
  assignEmployeeId: number | null;
  priority: JobPriority;
}

/* ==================== Admin logistics jobs ====================
 * /api/admin/delivery-jobs now also carries customerId, priority,
 * expectedDeliveryDate and officerLocked.
 */

export type AdminDeliveryJob = DeliveryJobRec & {
  customerId: number | null;
  priority: JobPriority | null;
  /** yyyy-MM-dd, the date promised to the customer. */
  expectedDeliveryDate: string | null;
  officerLocked: boolean;
};

export type AdminDeliveryJobReq = DeliveryJobReq & {
  customerId?: number | null;
  priority?: JobPriority;
  expectedDeliveryDate?: string | null;
  officerLocked?: boolean;
};

/* ==================== shared helpers ==================== */

/** "14/08/2026, 09:12" — blank dates render as an em dash. */
export const dateTime = (v: string | null | undefined) =>
  v ? new Date(v).toLocaleString('en-GB') : '—';

/** Date only, for LocalDate fields that arrive as "2026-08-14". */
export const dateOnly = (v: string | null | undefined) =>
  v ? new Date(v).toLocaleDateString('en-GB') : '—';

export const today = () => new Date().toISOString().slice(0, 10);
