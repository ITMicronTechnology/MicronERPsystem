import { CsvColumn, csvDate, csvDateTime } from '../lib/csv';

/**
 * Types for the shared return register (/api/returns).
 *
 * One register, three doors: IT, IT Admin and Logistics all read and write the
 * same rows — `source` only records which desk logged the item, it is never a
 * filter on the list. The repair lifecycle is the `repairStage` field:
 * REPAIR_PENDING -> IN_PROGRESS -> COMPLETED, with `draft` marking work that
 * has been saved but not finished.
 */

export type RepairStage = 'REPAIR_PENDING' | 'IN_PROGRESS' | 'COMPLETED';
export type ReturnSource = 'IT' | 'IT_ADMIN' | 'LOGISTICS' | 'CUSTOMER';
export type ProductCondition = 'NEW' | 'USED' | 'DAMAGED' | 'FAULTY';

export const REPAIR_STAGES: RepairStage[] = ['REPAIR_PENDING', 'IN_PROGRESS', 'COMPLETED'];
export const PRODUCT_CONDITIONS: ProductCondition[] = ['NEW', 'USED', 'DAMAGED', 'FAULTY'];

/** Flat JSON as the backend serialises ProductReturn (transient getters flattened). */
export interface ProductReturn {
  id: number;
  returnNo: string | null;
  customerId: number | null;
  customerName: string | null;
  orderId: number | null;
  orderNo: string | null;
  productName: string | null;
  serial: string | null;
  brand: string | null;
  model: string | null;
  itemCode: string | null;
  quantity: number | null;
  returnReason: string | null;
  returnDate: string | null;
  productCondition: ProductCondition | null;
  status: string | null;
  replacementStatus: string | null;
  relatedJobNo: string | null;
  repairStage: RepairStage;
  source: ReturnSource | null;
  assignedToId: number | null;
  assignedToName: string | null;
  diagnosis: string | null;
  repairNotes: string | null;
  partsUsed: string | null;
  draft: boolean;
  repairStartedAt: string | null;
  repairCompletedAt: string | null;
  completedByName: string | null;
  batchNo: string | null;
  createdAt: string | null;
}

/** GET /api/returns/summary */
export interface ReturnSummary {
  repairPending: number;
  inProgress: number;
  completed: number;
  unassigned: number;
  total: number;
}

/** POST / PUT body. `serials` drives one-row-per-serial creation. */
export interface ReturnRequest {
  productName: string;
  brand: string;
  model: string;
  itemCode: string;
  quantity: number;
  serials: string[];
  returnReason: string;
  returnDate: string | null;
  productCondition: ProductCondition;
  customerId: number | null;
  customerText: string;
  orderId: number | null;
  relatedJobNo: string;
  source: Exclude<ReturnSource, 'CUSTOMER'>;
  assignedToId: number | null;
}

/** Body for /start-draft-complete — the bench's findings. */
export interface RepairWork {
  diagnosis: string;
  repairNotes: string;
  partsUsed: string;
}

/** GET /api/returns/technicians — IT department employees only. */
export interface Technician {
  id: number;
  fullName: string;
  designation: string | null;
}

export const STAGE_PILL: Record<RepairStage, string> = {
  REPAIR_PENDING: 'pill-REPAIR_PENDING',
  IN_PROGRESS: 'pill-IN_PROGRESS',
  COMPLETED: 'pill-COMPLETED',
};

export const STAGE_LABEL: Record<RepairStage, string> = {
  REPAIR_PENDING: 'Repair Pending',
  IN_PROGRESS: 'In Progress',
  COMPLETED: 'Completed',
};

/**
 * One column set shared by IT, IT Admin and Logistics, so however the export
 * was started the file has identical headers.
 */
export const RETURN_CSV_COLUMNS: CsvColumn<ProductReturn>[] = [
  { header: 'Return No', value: r => r.returnNo },
  { header: 'Batch No', value: r => r.batchNo },
  { header: 'Product', value: r => r.productName },
  { header: 'Brand', value: r => r.brand },
  { header: 'Model', value: r => r.model },
  { header: 'Item Code', value: r => r.itemCode },
  { header: 'Serial', value: r => r.serial },
  { header: 'Quantity', value: r => r.quantity },
  { header: 'Customer', value: r => r.customerName },
  { header: 'Order No', value: r => r.orderNo },
  { header: 'Return Reason', value: r => r.returnReason },
  { header: 'Condition', value: r => r.productCondition },
  { header: 'Stage', value: r => STAGE_LABEL[r.repairStage] },
  { header: 'Draft', value: r => (r.draft ? 'Yes' : '') },
  { header: 'Source', value: r => r.source },
  { header: 'Assigned To', value: r => r.assignedToName },
  { header: 'Related Job No', value: r => r.relatedJobNo },
  { header: 'Diagnosis', value: r => r.diagnosis },
  { header: 'Repair Notes', value: r => r.repairNotes },
  { header: 'Parts Used', value: r => r.partsUsed },
  { header: 'Repair Started', value: r => csvDateTime(r.repairStartedAt) },
  { header: 'Repair Completed', value: r => csvDateTime(r.repairCompletedAt) },
  { header: 'Completed By', value: r => r.completedByName },
  { header: 'Return Date', value: r => csvDate(r.returnDate) },
  { header: 'Logged', value: r => csvDate(r.createdAt) },
];
