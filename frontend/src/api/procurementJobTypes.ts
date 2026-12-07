/* Procurement jobs — created and assigned by Admin / System Admin
 * (/api/admin/procurement-jobs), worked by the officer from My Jobs on the
 * procurement portal (/api/proc/jobs). */

export type ProcurementJobStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'REJECTED';

export type ProcurementJobType =
  | 'QUOTATION' | 'KEY_CUSTOMER_QUOTATION' | 'EMAIL_POST_QUOTATION'
  | 'TENDER' | 'PURCHASE_ORDER' | 'BID_BOND' | 'SOURCING' | 'OTHER';

/** Each job type, and the procurement page the work is done on. */
export const JOB_TYPES: { value: ProcurementJobType; label: string; page: string | null; pageLabel: string | null }[] = [
  { value: 'QUOTATION',              label: 'Quotation (Promise)',     page: '/procurement/promise',                       pageLabel: 'Promise' },
  { value: 'KEY_CUSTOMER_QUOTATION', label: 'Key customer quotation',  page: '/procurement/key-customers?view=quotations', pageLabel: 'Key Customers' },
  { value: 'EMAIL_POST_QUOTATION',   label: 'Email & post quotation',  page: '/procurement/email-post',                    pageLabel: 'Email & Post' },
  { value: 'TENDER',                 label: 'Tender',                  page: '/procurement/tenders',                       pageLabel: 'Tender Management' },
  { value: 'PURCHASE_ORDER',         label: 'Purchase order',          page: '/procurement/pos',                           pageLabel: 'Purchase Orders' },
  { value: 'BID_BOND',               label: 'Bid bond',                page: '/procurement/bonds',                         pageLabel: 'Bid Bonds' },
  { value: 'SOURCING',               label: 'Sourcing / stock check',  page: '/procurement/stock',                         pageLabel: 'Stock' },
  { value: 'OTHER',                  label: 'Other',                   page: null,                                         pageLabel: null },
];

export const jobTypeOf = (t: string | null | undefined) => JOB_TYPES.find(x => x.value === t) ?? null;
export const jobTypeLabel = (t: string | null | undefined) => jobTypeOf(t)?.label ?? '—';

export const STATUS_LABEL: Record<ProcurementJobStatus, string> = {
  PENDING: 'Pending', IN_PROGRESS: 'In progress', COMPLETED: 'Completed', REJECTED: 'Rejected',
};

/** Same badge classes the IT and Logistics job lists use. */
export const statusBadge = (s: string) =>
  s === 'COMPLETED' ? 'badge b-COMPLETED'
    : s === 'REJECTED' ? 'badge b-red'
    : s === 'IN_PROGRESS' ? 'badge b-IN_PROGRESS'
    : 'badge b-PENDING';

export interface ProcurementJob {
  id: number;
  jobNo: string;
  title: string;
  jobType: ProcurementJobType | null;
  customerId: number | null;
  customerName: string | null;
  description: string | null;
  itemDetails: string | null;
  quantity: number | null;
  customerReference: string | null;
  priority: 'HIGH' | 'MEDIUM' | 'LOW' | null;
  dueDate: string | null;          // yyyy-MM-dd
  assignedToId: number | null;
  assignedToName: string | null;
  status: ProcurementJobStatus;
  source: 'ADMIN' | 'SYSTEM_ADMIN' | null;
  requestedByName: string | null;
  draft: boolean;
  workNotes: string | null;
  supplierName: string | null;
  quotedAmount: number | null;
  linkedReference: string | null;
  completionNotes: string | null;
  rejectReason: string | null;
  startedAt: string | null;
  completedAt: string | null;
  updatedAt: string | null;
  createdAt: string;
  hoursOpen: number;
  overdue: boolean;
}

/** Admin create / update. Every field optional on update. */
export interface ProcurementJobReq {
  title?: string;
  jobType?: string;
  customerId?: number | null;
  customerName?: string;
  description?: string;
  itemDetails?: string;
  quantity?: number | null;
  customerReference?: string;
  priority?: string;
  dueDate?: string | null;
  assignEmployeeId?: number | null;
  source?: string;
  status?: string;
}

/** Officer update from My Jobs. */
export interface ProcurementJobWorkReq {
  draft?: boolean;
  status?: 'IN_PROGRESS' | 'COMPLETED';
  workNotes?: string;
  supplierName?: string;
  quotedAmount?: number | null;
  linkedReference?: string;
  completionNotes?: string;
}

export const ADMIN_JOBS_URL = '/api/admin/procurement-jobs';
export const MY_JOBS_URL = '/api/proc/jobs';

/** A job that still needs the officer: assigned, not completed, not rejected. */
export const isOpenJob = (j: ProcurementJob) => j.status === 'PENDING' || j.status === 'IN_PROGRESS';
