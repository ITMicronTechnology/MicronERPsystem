/* Accounts jobs — Admin / System Admin assign them (/api/admin/accounts-jobs),
 * the accounts officer works them from My Jobs (/api/accounts/jobs). */

export type AccountsJobStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'REJECTED';

export const ACC_JOB_TYPES: { value: string; label: string }[] = [
  { value: 'INVOICE', label: 'Raise invoice' },
  { value: 'PAYMENT_FOLLOW_UP', label: 'Payment follow-up' },
  { value: 'PAYMENT', label: 'Make / record payment' },
  { value: 'RECONCILIATION', label: 'Reconciliation' },
  { value: 'STOCK_VALUATION', label: 'Stock valuation' },
  { value: 'REPORT', label: 'Report' },
  { value: 'OTHER', label: 'Other' },
];
export const accJobTypeLabel = (t: string | null | undefined) => ACC_JOB_TYPES.find(x => x.value === t)?.label ?? '—';

export const ACC_STATUS_LABEL: Record<AccountsJobStatus, string> = {
  PENDING: 'Pending', IN_PROGRESS: 'In progress', COMPLETED: 'Completed', REJECTED: 'Rejected',
};
export const accStatusBadge = (s: string) =>
  s === 'COMPLETED' ? 'badge b-COMPLETED' : s === 'REJECTED' ? 'badge b-red' : s === 'IN_PROGRESS' ? 'badge b-IN_PROGRESS' : 'badge b-PENDING';

export interface AccountsJob {
  id: number;
  jobNo: string;
  title: string;
  jobType: string | null;
  customerName: string | null;
  reference: string | null;
  amount: number | null;
  description: string | null;
  priority: 'HIGH' | 'MEDIUM' | 'LOW' | null;
  dueDate: string | null;
  assignedToId: number | null;
  assignedToName: string | null;
  status: AccountsJobStatus;
  source: string | null;
  requestedByName: string | null;
  draft: boolean;
  workNotes: string | null;
  completionNotes: string | null;
  rejectReason: string | null;
  startedAt: string | null;
  completedAt: string | null;
  updatedAt: string | null;
  createdAt: string;
  overdue: boolean;
}

export const ADMIN_ACC_JOBS_URL = '/api/admin/accounts-jobs';
export const MY_ACC_JOBS_URL = '/api/accounts/jobs';
export const isOpenAccJob = (j: AccountsJob) => j.status === 'PENDING' || j.status === 'IN_PROGRESS';
