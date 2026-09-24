/* Customer Management — additions that sit alongside `customerTypes.ts`.
 *
 * `customerTypes.ts` is shared with another workstream, so everything this
 * update needed that was not already in there lives here instead:
 *
 *   • the Customer Analytics payload (GET /api/admin/insights/customers)
 *   • the extra columns the returns register returns (repairStage, source …)
 *   • the order "meta" convention, because the backend order table has no
 *     column for quotation no / expected delivery date / warranty / assigned
 *     job — see docs/NOTES-customer-orders.md.
 */

import { ProductReturn } from './customerTypes';

/* ==================== Customer Analytics ==================== */

/** One product in the month, as the analytics endpoint aggregates it. */
export interface ProductCount {
  productName: string;
  orders: number;
  units: number;
}

/** One customer in the month. `interactions` is orders + invoices + returns + communications. */
export interface CustomerCount {
  customerId: number;
  customerName: string | null;
  company: string | null;
  orders: number;
  units: number;
  interactions: number;
  lastOrderDate: string | null;
}

/** GET /api/admin/insights/customers?month=yyyy-MM */
export interface CustomerAnalyticsResponse {
  month: string;                     // yyyy-MM
  ordersInMonth: number;
  newCustomersInMonth: number;
  activeCustomersInMonth: number;
  unitsInMonth: number;
  monthProducts: ProductCount[];
  fastMoving: ProductCount[];
  lowestMoving: ProductCount[];
  topCustomers: CustomerCount[];
  highInteractive: CustomerCount[];
  lowInteractive: CustomerCount[];
}

/* ==================== returns register extras ==================== */

export type RepairStage = 'REPAIR_PENDING' | 'IN_PROGRESS' | 'COMPLETED';
export type ReturnSource = 'IT' | 'IT_ADMIN' | 'LOGISTICS' | 'CUSTOMER';

/**
 * A row from /api/admin/customers/returns or /api/returns.
 *
 * The backend serialises the whole `ProductReturn` entity, so the rows carry
 * more than the trimmed-down interface in customerTypes describes — the repair
 * workflow columns in particular, which the admin needs in order to see what
 * Logistics and IT logged. Everything extra is optional so a narrower payload
 * still type-checks.
 */
export interface ReturnRow extends ProductReturn {
  repairStage?: RepairStage | null;
  source?: ReturnSource | null;
  brand?: string | null;
  model?: string | null;
  itemCode?: string | null;
  assignedToId?: number | null;
  assignedToName?: string | null;
  diagnosis?: string | null;
  repairNotes?: string | null;
  partsUsed?: string | null;
  batchNo?: string | null;
  draft?: boolean;
  repairStartedAt?: string | null;
  repairCompletedAt?: string | null;
  completedByName?: string | null;
  customerText?: string | null;
}

export const REPAIR_STAGES: RepairStage[] = ['REPAIR_PENDING', 'IN_PROGRESS', 'COMPLETED'];

export const repairStageLabel = (s?: string | null) =>
  s === 'REPAIR_PENDING' ? 'Repair pending'
    : s === 'IN_PROGRESS' ? 'In progress'
    : s === 'COMPLETED' ? 'Completed'
    : '—';

/** `source` says which section put the unit on the register. */
export const returnSourceLabel = (s?: string | null) =>
  s === 'IT' ? 'IT'
    : s === 'IT_ADMIN' ? 'IT Admin'
    : s === 'LOGISTICS' ? 'Logistics'
    : s === 'CUSTOMER' ? 'Customer Mgmt'
    : '—';

/* ==================== order meta stored in `notes` ==================== */

/**
 * The client asked the order row to carry quotation no, expected delivery
 * date, warranty and the assigned job (IT / Logistics / Procurement).
 *
 * `customer_order` has real columns for the order no, order date, status,
 * delivery status, assigned employee and a 1000-character `notes` field — and
 * nothing else. Rather than invent endpoints, those four values are written
 * into `notes` as one tagged block that both this screen and a human reader
 * can parse:
 *
 *   Deliver to the Kandy branch.
 *   [QUOTATION: QTN-0042]
 *   [EXPECTED DELIVERY: 2026-10-05]
 *   [WARRANTY: 12 months]
 *   [ASSIGNED JOB: LOGISTICS]
 *
 * Documented in docs/NOTES-customer-orders.md together with the columns the
 * backend would need for these to be stored properly.
 */
export type AssignedJob = '' | 'IT' | 'LOGISTICS' | 'PROCUREMENT';

export const ASSIGNED_JOBS: { value: AssignedJob; label: string }[] = [
  { value: '', label: '— Not assigned —' },
  { value: 'IT', label: 'IT' },
  { value: 'LOGISTICS', label: 'Logistics' },
  { value: 'PROCUREMENT', label: 'Procurement' },
];

export const assignedJobLabel = (v?: string | null) =>
  ASSIGNED_JOBS.find(j => j.value === v && j.value !== '')?.label ?? '—';

export interface OrderMeta {
  quotationNo: string;
  expectedDeliveryDate: string;   // yyyy-MM-dd, '' when unset
  warranty: string;
  assignedJob: AssignedJob;
  /** Whatever the officer actually typed. */
  freeNotes: string;
}

/**
 * Quotation no, expected delivery date, warranty and assigned job are REAL
 * columns on `customer_order`. They were briefly encoded into the order's
 * `notes` text while the backend had nowhere to put them; the backend now has
 * proper fields, so these two helpers are only a small adapter between the
 * form's flat `OrderMeta` shape and the order payload.
 *
 * `parseOrderMeta` still strips any legacy `[TAG: value]` block left in the
 * notes of orders saved by that earlier build, so old rows read correctly and
 * the tags disappear the next time the order is saved.
 */
const LEGACY_TAG_LINE = /\[(?:QUOTATION|EXPECTED DELIVERY|WARRANTY|ASSIGNED JOB):[^\]]*\]/gi;

const readLegacyTag = (notes: string, tag: string) => {
  const m = new RegExp(`\\[${tag}:\\s*([^\\]]*)\\]`, 'i').exec(notes);
  return m ? m[1].trim() : '';
};

/** Strip the legacy tagged block, leaving only what the officer typed. */
export const plainNotes = (notes?: string | null) =>
  (notes ?? '').replace(LEGACY_TAG_LINE, '')
    .split('\n').map(l => l.trimEnd())
    .filter((l, i, a) => !(l === '' && (i === 0 || a[i - 1] === '')))
    .join('\n').trim();

/** Read the four values off the order, falling back to legacy notes tags. */
export function parseOrderMeta(order?: OrderMetaSource | string | null): OrderMeta {
  // A bare string is an old call site that passed `order.notes`.
  const o: OrderMetaSource = typeof order === 'string' || order == null
    ? { notes: typeof order === 'string' ? order : null }
    : order;
  const raw = o.notes ?? '';
  const job = (o.assignedJob ?? readLegacyTag(raw, 'ASSIGNED JOB').toUpperCase()) as string;
  return {
    quotationNo: o.quotationNo ?? readLegacyTag(raw, 'QUOTATION'),
    expectedDeliveryDate: o.expectedDeliveryDate ?? readLegacyTag(raw, 'EXPECTED DELIVERY'),
    warranty: o.warranty ?? readLegacyTag(raw, 'WARRANTY'),
    assignedJob: (job === 'IT' || job === 'LOGISTICS' || job === 'PROCUREMENT' ? job : '') as AssignedJob,
    freeNotes: plainNotes(raw),
  };
}

/** The order fields the four values live on. */
export interface OrderMetaSource {
  quotationNo?: string | null;
  expectedDeliveryDate?: string | null;
  warranty?: string | null;
  assignedJob?: string | null;
  notes?: string | null;
}

/**
 * The four values as the order request expects them, ready to spread into the
 * POST / PUT body alongside `notes`.
 */
export function orderMetaFields(m: OrderMeta) {
  return {
    quotationNo: m.quotationNo.trim() || null,
    expectedDeliveryDate: m.expectedDeliveryDate.trim() || null,
    warranty: m.warranty.trim() || null,
    assignedJob: m.assignedJob || null,
  };
}

/** Notes to save: just what the officer typed — no tags any more. */
export function buildOrderNotes(m: OrderMeta): string {
  return m.freeNotes.trim();
}

/* ==================== month helpers ==================== */

/** Current month as yyyy-MM — the default for every month picker in the module. */
export const thisMonth = () => new Date().toISOString().slice(0, 7);

/**
 * yyyy-MM of any date the backend may send. Dates come through as either
 * `yyyy-MM-dd` or a full ISO timestamp (registeredDate is a LocalDateTime),
 * and both start with yyyy-MM, so a slice is enough and avoids timezone drift.
 */
export const monthOf = (v?: string | null) => (v ? String(v).slice(0, 7) : '');

/** "September 2026" for headings and CSV names. */
export const monthLabel = (m: string) => {
  const d = new Date(`${m}-01T00:00:00`);
  return isNaN(d.getTime()) ? m : d.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
};

/** Bar width as a whole percentage of the biggest value, divide-by-zero safe. */
export const barPct = (value: number, peak: number) =>
  peak > 0 ? Math.max(2, Math.round((value / peak) * 100)) : 0;
