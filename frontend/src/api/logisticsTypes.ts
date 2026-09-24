/* Logistics module — shapes returned by /api/logistics and /api/admin/delivery-jobs. */

import { DashboardPeriod, TodoItem } from './types';

export type DeliveryMode = 'VEHICLE' | 'PICK_ME';
export type DeliveryJobStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'REJECTED';
export type DeliveryJobSource = 'ADMIN' | 'SYSTEM_ADMIN' | 'IT_DEPARTMENT' | 'EMERGENCY';

export const DELIVERY_MODES: { value: DeliveryMode; label: string }[] = [
  { value: 'VEHICLE', label: 'Vehicle' },
  { value: 'PICK_ME', label: 'Pick me' },
];

/** The tick-box delay reasons, and the DeliveryJob field each one maps to. */
export const DELAY_REASONS = [
  { key: 'delayTraffic',             label: 'Traffic' },
  { key: 'delayVehicleIssue',        label: 'Vehicle issue' },
  { key: 'delayStoresBusy',          label: 'Stores busy' },
  { key: 'delayCustomerStaffOff',    label: 'Customer staff off' },
  { key: 'delaySecurityCheck',       label: 'Security check' },
  { key: 'delaySupplierUnavailable', label: 'Supplier unavailable' },
  { key: 'delayOther',               label: 'Other' },
] as const;

export type DelayReasonKey = typeof DELAY_REASONS[number]['key'];

export interface DeliveryJobRec {
  pickupDetails: string;
  id: number;
  jobNo: string;
  customerName: string;
  address: string | null;
  productDetails: string | null;
  quantity: number | null;
  /** One serial per unit, up to `quantity` of them. */
  serials: string[];
  invoice: string | null;
  deliveryOfficerName: string | null;
  deliveryOfficerId: number | null;
  deliveryMode: DeliveryMode | null;
  issueDate: string | null;
  handoverDate: string | null;
  completedAt: string | null;
  status: DeliveryJobStatus;
  source: DeliveryJobSource | null;
  requestedByName: string | null;
  draft: boolean;
  delayTraffic: boolean;
  delayVehicleIssue: boolean;
  delayStoresBusy: boolean;
  delayCustomerStaffOff: boolean;
  delaySecurityCheck: boolean;
  delaySupplierUnavailable: boolean;
  delayOther: boolean;
  delayReason: string | null;
  rejectReason: string | null;
  createdAt: string;
  hoursOpen: number;
  /** GREEN under the warn threshold, AMBER up to danger, RED past it, DONE when closed. */
  urgency: 'GREEN' | 'AMBER' | 'RED' | 'DONE';
  /** 0 = on time, ramping to 100 as the job passes the late thresholds. */
  latePercent: number;
}

/** One month on the dashboard graph. */
export interface MonthPoint { month: string; completed: number; pending: number }

/** GET /api/logistics/dashboard */
export interface LogisticsDashboard {
  pendingDeliveries: number;
  completedDeliveries: number;
  latePendingDeliveries: number;
  todayCompleted: number;
  todayPending: number;
  /** Always all-time — it drives the sidebar badge, not the dashboard. */
  newFromAdminOrIt: number;
  pendingList: DeliveryJobRec[];
  todos: TodoItem[];
  monthlyGraph: MonthPoint[];
  /** Echoed back by the server — the window the figures above cover. */
  period: DashboardPeriod;
}

/** POST/PUT body for a delivery job — every field is optional. */
export interface DeliveryJobReq {
  /** One serial per unit; the backend stores them against this one job. */
  serials?: string[];
  customerName?: string;
  address?: string;
  productDetails?: string;
  quantity?: number;
  invoice?: string;
  deliveryMode?: DeliveryMode;
  issueDate?: string | null;
  handoverDate?: string | null;
  assignEmployeeId?: number | null;
  source?: DeliveryJobSource;
  status?: DeliveryJobStatus;
  draft?: boolean;
  delayTraffic?: boolean;
  delayVehicleIssue?: boolean;
  delayStoresBusy?: boolean;
  delayCustomerStaffOff?: boolean;
  delaySecurityCheck?: boolean;
  delaySupplierUnavailable?: boolean;
  delayOther?: boolean;
  delayReason?: string;
}

export interface MileageRec {
  id: number;
  day: string;
  startKm: number | null;
  endKm: number | null;
  vehicleNo: string | null;
  remarks: string | null;
  totalKm: number;
  createdAt: string;
}

export interface MileageReq {
  day: string;
  startKm?: number | null;
  endKm?: number | null;
  vehicleNo?: string;
  remarks?: string;
}
