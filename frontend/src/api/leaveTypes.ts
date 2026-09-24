/* Leave module — shapes returned by /api/leaves and /api/admin/leaves. */

export type LeaveType =
  'CASUAL' | 'MEDICAL' | 'MATERNITY' | 'PARENTS' | 'SHORT' | 'ANNUAL' | 'NO_PAY';
export type LeaveStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';

/** Options for the "Leave type" dropdown, in the order the form shows them. */
export const LEAVE_TYPES: { value: LeaveType; label: string }[] = [
  { value: 'CASUAL',    label: 'Casual' },
  { value: 'MEDICAL',   label: 'Medical' },
  { value: 'MATERNITY', label: 'Maternity' },
  { value: 'PARENTS',   label: 'Parents' },
  { value: 'SHORT',     label: 'Short leave' },
  { value: 'ANNUAL',    label: 'Annual' },
  { value: 'NO_PAY',    label: 'No pay' },
];

/* ===== Remaining leaves — GET /api/admin/leaves/balances?year=&q= ==========
 *
 * Yearly entitlements the backend applies: casual 7, medical 7, maternity 84,
 * parents 3. SHORT, ANNUAL and NO_PAY come back with entitlementTracked:false
 * and no entitlement figure — they are reported, not capped. Short leaves and
 * half days are deducted as fractions of a day, which is why every figure is
 * a number rather than a whole count.
 */

/** The four types that carry a fixed yearly entitlement, in column order. */
export const TRACKED_LEAVE_TYPES: { type: LeaveType; label: string; entitled: number }[] = [
  { type: 'CASUAL',    label: 'Casual',    entitled: 7 },
  { type: 'MEDICAL',   label: 'Medical',   entitled: 7 },
  { type: 'MATERNITY', label: 'Maternity', entitled: 84 },
  { type: 'PARENTS',   label: 'Parents',   entitled: 3 },
];

export interface LeaveTypeBalance {
  leaveType: string;
  entitled: number;
  taken: number;
  pending: number;
  remaining: number;
  /** False for SHORT / ANNUAL / NO_PAY, which carry no fixed entitlement. */
  entitlementTracked: boolean;
}

export interface LeaveBalanceRow {
  employeeId: number | null;
  employeeName: string;
  department: string | null;
  designation: string | null;
  year: number;
  balances: LeaveTypeBalance[];
  totalEntitled: number;
  totalTaken: number;
  totalRemaining: number;
  pendingDays: number;
  /** Short leaves and half days taken in the year, counted separately. */
  shortLeaveDays: number;
  halfDayCount: number;
}

/** Pull one type out of a balance row. Missing type = nothing taken yet. */
export const balanceFor = (row: LeaveBalanceRow, type: LeaveType): LeaveTypeBalance =>
  row.balances.find(b => b.leaveType === type) ?? {
    leaveType: type,
    entitled: TRACKED_LEAVE_TYPES.find(t => t.type === type)?.entitled ?? 0,
    taken: 0, pending: 0,
    remaining: TRACKED_LEAVE_TYPES.find(t => t.type === type)?.entitled ?? 0,
    entitlementTracked: TRACKED_LEAVE_TYPES.some(t => t.type === type),
  };

/** Days come back as doubles — 0.5 for a half day. Show them without noise. */
export const leaveDays = (n: number | null | undefined) =>
  n == null ? '0' : Number.isInteger(n) ? String(n) : n.toFixed(1);

export const leaveTypeLabel = (v?: string | null) =>
  LEAVE_TYPES.find(t => t.value === v)?.label ?? v ?? '—';

export interface LeaveRec {
  id: number;
  employeeId: number | null;
  employeeName: string;
  designation: string | null;
  department: string | null;
  leaveType: LeaveType;
  fromDate: string;            // yyyy-MM-dd
  toDate: string;
  halfDay: boolean;
  days: number;                // 0.5 for a half day
  reason: string;
  contactDuringLeave: string | null;
  status: LeaveStatus;
  decidedByName: string | null;
  decidedAt: string | null;
  decisionRemarks: string | null;
  createdAt: string;
}

/** GET /api/leaves — the logged-in employee's own view. */
export interface MyLeaves {
  monthlyEntitlement: number;
  takenThisMonth: number;
  remainingThisMonth: number;
  pendingCount: number;
  approvedCount: number;
  rejectedCount: number;
  leaves: LeaveRec[];
}

/** GET /api/admin/leaves — approval console. */
export interface AdminLeaves {
  pending: number;
  approvedThisMonth: number;
  rejectedThisMonth: number;
  onLeaveToday: number;
  onLeaveTodayList: LeaveRec[];
  leaves: LeaveRec[];
}

/** POST /api/leaves */
export interface LeaveApplyReq {
  leaveType: LeaveType;
  fromDate: string;
  toDate: string;
  halfDay: boolean;
  reason: string;
  contactDuringLeave: string;
}
