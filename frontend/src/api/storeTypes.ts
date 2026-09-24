/* ===== Phase 8 — Store module types (match /api/store backend) ===== */
import { Item, Warehouse, StockTransaction } from './invTypes';

export interface MovementPoint { date: string; received: number; issued: number; }
export interface CategorySlice { category: string; quantity: number; }

export interface StoreDashboard {
  totalProducts: number;
  totalStockQuantity: number;
  lowStockItems: number;
  outOfStockItems: number;
  stockValue: number;
  todaysGoodsReceived: number;
  todaysGoodsIssued: number;
  pendingRequests: number;
  pendingTransfers: number;
  recentTransactions: StockTransaction[];
  movementGraph: MovementPoint[];
  categoryChart: CategorySlice[];
}

export type RequestStatus = 'PENDING' | 'APPROVED' | 'ISSUED' | 'REJECTED' | 'CANCELLED';
export interface StockRequest {
  id: number; requestNo: string; requestedBy: string | null; department: string | null;
  item: Item | null; warehouse: Warehouse | null; quantity: number; neededDate: string | null;
  status: RequestStatus; remarks: string | null; decidedBy: string | null; decidedAt: string | null; createdAt: string;
}

export type TransferStatus = 'PENDING' | 'COMPLETED' | 'CANCELLED';
export interface StockTransfer {
  id: number; transferNo: string; item: Item | null;
  fromWarehouse: Warehouse | null; toWarehouse: Warehouse | null; quantity: number;
  status: TransferStatus; requestedBy: string | null; remarks: string | null;
  completedAt: string | null; completedBy: string | null; createdAt: string;
}

export type DeliveryStatus = 'DRAFT' | 'ISSUED' | 'DELIVERED' | 'CANCELLED';
export interface DeliveryAdviceLine {
  id?: number; itemCode: string | null; description: string; serialNo: string | null;
  quantity: number; warranty: string | null; remarks: string | null;
}
export interface DeliveryAdvice {
  id: number; adviceNo: string; deliveryDate: string | null; customerName: string | null;
  address: string | null; contactNo: string | null; reference: string | null; vehicleNo: string | null;
  driverName: string | null; preparedBy: string | null; warehouse: Warehouse | null;
  status: DeliveryStatus; remarks: string | null; lines: DeliveryAdviceLine[]; createdAt: string;
}

export interface StickerData {
  serialId: number; serialNo: string; barcode: string | null; itemCode: string | null;
  itemName: string | null; category: string | null; brand: string | null; model: string | null;
  supplier: string | null; status: string | null;
  warrantyStartDate: string | null; warrantyEndDate: string | null; warehouse: string | null;
}

/* ---- helpers ---- */
export const money = (n: number | null | undefined) =>
  n == null ? '—' : 'LKR ' + Number(n).toLocaleString('en-LK', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const day = (d: string | null | undefined) => (d ? new Date(d).toLocaleDateString() : '—');
export const today = () => new Date().toISOString().slice(0, 10);

/** Months remaining until a warranty end date (can be negative if expired). */
export function monthsLeft(end: string | null | undefined): number | null {
  if (!end) return null;
  const now = new Date(); const e = new Date(end);
  return (e.getFullYear() - now.getFullYear()) * 12 + (e.getMonth() - now.getMonth()) + (e.getDate() >= now.getDate() ? 0 : -1);
}
/** Days a unit has spent in store since it was received. */
export function ageDays(created: string | null | undefined): number | null {
  if (!created) return null;
  return Math.max(0, Math.floor((Date.now() - new Date(created).getTime()) / 86400000));
}
/** Green(fresh) -> red as warranty shrinks from >=12 months to <=3 months. */
export function warrantyColor(end: string | null | undefined): string {
  const m = monthsLeft(end);
  if (m == null) return 'var(--muted)';
  if (m <= 3) return '#B3231F';                     // red
  if (m >= 12) return '#2F7A45';                    // green
  const t = (m - 3) / 9;                            // 0..1
  return lerpColor('#B3231F', '#2F7A45', t);
}
/** Green(new) -> red as stock age passes 30 days in store. */
export function ageColor(created: string | null | undefined): string {
  const d = ageDays(created);
  if (d == null) return 'var(--muted)';
  if (d >= 30) return '#B3231F';
  const t = 1 - d / 30;                              // 1 at day0 -> 0 at day30
  return lerpColor('#B3231F', '#2F7A45', t);
}
function lerpColor(a: string, b: string, t: number): string {
  const pa = [parseInt(a.slice(1, 3), 16), parseInt(a.slice(3, 5), 16), parseInt(a.slice(5, 7), 16)];
  const pb = [parseInt(b.slice(1, 3), 16), parseInt(b.slice(3, 5), 16), parseInt(b.slice(5, 7), 16)];
  const c = pa.map((x, i) => Math.round(x + (pb[i] - x) * Math.max(0, Math.min(1, t))));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}
