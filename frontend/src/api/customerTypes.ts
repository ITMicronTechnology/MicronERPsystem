/* Customer Management module — shapes returned by /api/admin/customers.
 *
 * Mirrors the backend DTOs one-for-one. Note that invoices deliberately carry
 * no money fields: the spec keeps invoice *reference* information only. */

export type CustomerType = 'KEY' | 'REGULAR';
export type CustomerStatus = 'Active' | 'Inactive';
/** Priority on the Customers register — the client's "Law / Medium / High". */
export type CustomerPriority = 'HIGH' | 'MEDIUM' | 'LOW';
export type OrderStatus = 'NEW' | 'CONFIRMED' | 'PROCESSING' | 'DELIVERED' | 'CANCELLED';
export type DeliveryStatus = 'PENDING' | 'DISPATCHED' | 'DELIVERED' | 'RETURNED';
export type InvoiceStatus = 'DRAFT' | 'ISSUED' | 'SENT' | 'CANCELLED';
export type ProductCondition = 'NEW' | 'USED' | 'DAMAGED' | 'FAULTY';
export type ReturnStatus = 'RECEIVED' | 'INSPECTING' | 'APPROVED' | 'REJECTED' | 'COMPLETED';
export type ReplacementStatus = 'NOT_REQUIRED' | 'PENDING' | 'ISSUED';
export type CommunicationType = 'EMAIL' | 'PHONE_CALL' | 'FOLLOW_UP' | 'COMPLAINT' | 'NOTE' | 'REMINDER';

/* ==================== records ==================== */

/** A customer. GET /api/admin/customers, /{id}. */
export interface Client {
  id: number;
  customerCode: string | null;
  customerName: string;
  company: string | null;
  contactPerson: string | null;
  contactNo: string;
  mobile: string | null;
  email: string | null;
  address: string | null;
  city: string | null;
  billingAddress: string | null;
  deliveryAddress: string | null;
  /** @deprecated Corporate/Individual was removed from the screen — never render or send it. */
  clientType: string | null;
  priority: CustomerPriority | null;
  customerType: CustomerType;
  taxVatNo: string | null;
  notes: string | null;
  status: CustomerStatus;
  assignedOfficer: string | null;
  registeredDate: string | null;   // yyyy-MM-dd
  lastOrderDate: string | null;    // yyyy-MM-dd
}

/** The employee an order is assigned to (trimmed down server side). */
export interface AssignedRef {
  id: number;
  fullName: string;
  designation: string | null;
}

export interface CustomerOrderLine {
  id: number;
  productName: string;
  quantity: number;
  remarks: string | null;
  /** Warranty on this product, when it differs from the order's. */
  warranty: string | null;
}

export interface CustomerOrder {
  id: number;
  orderNo: string;
  orderDate: string;               // yyyy-MM-dd
  /* Real columns on customer_order — these were briefly encoded inside
     `notes`; they are proper fields now, so they can be filtered and sorted. */
  quotationNo: string | null;
  expectedDeliveryDate: string | null;   // yyyy-MM-dd
  warranty: string | null;
  assignedJob: 'IT' | 'LOGISTICS' | 'PROCUREMENT' | null;
  status: OrderStatus;
  deliveryStatus: DeliveryStatus;
  assignedTo: AssignedRef | null;
  notes: string | null;
  lines: CustomerOrderLine[];
  createdAt: string;               // ISO datetime
  customerId: number | null;
  customerName: string | null;
  customerCompany: string | null;
}

/** Reference information only — there are no amounts anywhere on an invoice. */
export interface CustomerInvoice {
  id: number;
  invoiceNo: string;
  invoiceDate: string;             // yyyy-MM-dd
  status: InvoiceStatus;
  documentUrl: string | null;
  customerId: number | null;
  customerName: string | null;
  orderId: number | null;
  orderNo: string | null;
}

export interface ProductReturn {
  id: number;
  returnNo: string;
  productName: string | null;
  serial: string | null;
  quantity: number;
  returnReason: string | null;
  returnDate: string | null;       // yyyy-MM-dd
  productCondition: ProductCondition;
  status: ReturnStatus;
  replacementStatus: ReplacementStatus;
  relatedJobNo: string | null;
  createdAt: string;               // ISO datetime
  customerId: number | null;
  customerName: string | null;
  orderId: number | null;
  orderNo: string | null;
}

export interface CustomerCommunication {
  id: number;
  type: CommunicationType;
  subject: string | null;
  details: string | null;
  communicatedOn: string | null;   // ISO datetime
  handledBy: string | null;
  followUpDate: string | null;     // yyyy-MM-dd
  createdAt: string;               // ISO datetime
  customerId: number | null;
  customerName: string | null;
}

/* ==================== dashboard / profile / reports ==================== */

export interface ActivityRec {
  when: string;                    // ISO datetime
  customerName: string | null;
  kind: string;
  detail: string | null;
}

export interface TopCustomer {
  customerId: number;
  customerName: string | null;
  company: string | null;
  orders: number;
  units: number;
  lastOrderDate: string | null;
}

/** GET /api/admin/customers/dashboard */
export interface CustomerDashboardResponse {
  totalCustomers: number;
  activeCustomers: number;
  inactiveCustomers: number;
  newCustomers: number;
  keyCustomers: number;
  regularCustomers: number;
  recentActivities: ActivityRec[];
  topMonthly: TopCustomer[];
  topAnnually: TopCustomer[];
}

/** GET /api/admin/customers/{id}/profile */
export interface CustomerProfileResponse {
  customer: Client;
  orders: CustomerOrder[];
  invoices: CustomerInvoice[];
  returns: ProductReturn[];
  communications: CustomerCommunication[];
  timeline: ActivityRec[];
}

/** GET /api/admin/customers/reports */
export interface CustomerReportsResponse {
  totalCustomers: number;
  newCustomers: number;
  activeCustomers: number;
  inactiveCustomers: number;
  keyCustomers: number;
  regularCustomers: number;
  totalOrders: number;
  deliveredOrders: number;
  cancelledOrders: number;
  totalReturns: number;
  customers: Client[];
  newCustomerList: Client[];
  activeCustomerList: Client[];
  inactiveCustomerList: Client[];
  keyCustomerList: Client[];
  regularCustomerList: Client[];
  topMonthly: TopCustomer[];
  topAnnually: TopCustomer[];
  orderHistory: CustomerOrder[];
  deliveryHistory: CustomerOrder[];
  returnHistory: ProductReturn[];
}

/* ==================== request bodies ==================== */

/** POST /api/admin/customers, PUT /{id}. Blank customerCode auto-generates. */
export interface CustomerRequest {
  customerCode: string;
  customerName: string;
  company: string;
  contactPerson: string;
  contactNo: string;
  mobile: string;
  email: string;
  address: string;
  city: string;
  billingAddress: string;
  deliveryAddress: string;
  /**
   * @deprecated The backend record no longer carries Corporate/Individual.
   * Kept optional only so older screens still compile — do not send it.
   */
  clientType?: string;
  /** HIGH | MEDIUM | LOW. */
  priority?: CustomerPriority;
  customerType: string;
  taxVatNo: string;
  notes: string;
  status: string;
  assignedOfficer: string;
  /** yyyy-MM-dd or null — the server parses it as a date, so never send ''. */
  lastOrderDate?: string | null;
}

/* ==================== suppliers ==================== */

/**
 * A supplier. GET/POST/PUT /api/admin/suppliers — the endpoint takes and
 * returns the entity, so the request body is this same shape.
 *
 * The three warranty columns still exist on the table for historic rows but
 * were dropped from the screen on the client's request, so they are not part
 * of this type at all.
 */
export interface Supplier {
  id: number;
  supplierCode: string | null;
  supplierName: string;
  contactPerson: string | null;
  phone: string | null;
  mobile: string | null;
  email: string | null;
  address: string | null;
  vatNo: string | null;
  brNo: string | null;
  storeAddress: string | null;
  officeAddress: string | null;
  status: string | null;
}

/** Everything the supplier form edits. Sent as the request body as-is. */
export interface SupplierRequest {
  supplierName: string;
  contactPerson: string;
  phone: string;
  mobile: string;
  email: string;
  address: string;
  vatNo: string;
  brNo: string;
  storeAddress: string;
  officeAddress: string;
  status: string;
}

export interface CustomerOrderLineRequest {
  productName: string;
  quantity: number;
  remarks: string;
  /** Warranty on this product, when it differs from the order's. */
  warranty?: string | null;
}

/** Lines fully replace the existing ones on PUT. */
export interface CustomerOrderRequest {
  clientId: number | null;
  orderDate: string;
  status: string;
  deliveryStatus: string;
  assignedEmployeeId: number | null;
  /* Real columns on customer_order — see orderMetaFields() in customerExtras. */
  quotationNo?: string | null;
  expectedDeliveryDate?: string | null;
  warranty?: string | null;
  assignedJob?: string | null;
  notes: string;
  lines: CustomerOrderLineRequest[];
}

export interface CustomerInvoiceRequest {
  clientId: number | null;
  orderId: number | null;
  invoiceDate: string;
  status: string;
  documentUrl: string;
}

export interface ProductReturnRequest {
  clientId: number | null;
  orderId: number | null;
  productName: string;
  serial: string;
  /**
   * One serial per returned unit. Sending six serials logs six rows — one per
   * unit — sharing a batch number, because each unit is repaired, replaced and
   * closed on its own. Leave empty to log a single row carrying the quantity.
   */
  serials: string[];
  quantity: number;
  returnReason: string;
  returnDate: string;
  productCondition: string;
  status: string;
  replacementStatus: string;
  relatedJobNo: string;
}

export interface CommunicationRequest {
  clientId: number | null;
  type: string;
  subject: string;
  details: string;
  communicatedOn: string;
  handledBy: string;
  followUpDate: string;
}

/* ==================== dropdown options ==================== */

/** "Law" on the client's note means Low. */
export const CUSTOMER_PRIORITIES: { value: CustomerPriority; label: string }[] = [
  { value: 'HIGH', label: 'High' },
  { value: 'MEDIUM', label: 'Medium' },
  { value: 'LOW', label: 'Low' },
];

export const CUSTOMER_TYPES: { value: CustomerType; label: string }[] = [
  { value: 'KEY', label: 'Key customer' },
  { value: 'REGULAR', label: 'Regular customer' },
];

export const ORDER_STATUSES: OrderStatus[] =
  ['NEW', 'CONFIRMED', 'PROCESSING', 'DELIVERED', 'CANCELLED'];

export const DELIVERY_STATUSES: DeliveryStatus[] =
  ['PENDING', 'DISPATCHED', 'DELIVERED', 'RETURNED'];

export const INVOICE_STATUSES: InvoiceStatus[] =
  ['DRAFT', 'ISSUED', 'SENT', 'CANCELLED'];

export const PRODUCT_CONDITIONS: ProductCondition[] =
  ['NEW', 'USED', 'DAMAGED', 'FAULTY'];

export const RETURN_STATUSES: ReturnStatus[] =
  ['RECEIVED', 'INSPECTING', 'APPROVED', 'REJECTED', 'COMPLETED'];

export const REPLACEMENT_STATUSES: ReplacementStatus[] =
  ['NOT_REQUIRED', 'PENDING', 'ISSUED'];

export const COMMUNICATION_TYPES: { value: CommunicationType; label: string }[] = [
  { value: 'EMAIL', label: 'Email' },
  { value: 'PHONE_CALL', label: 'Phone call' },
  { value: 'FOLLOW_UP', label: 'Follow-up' },
  { value: 'COMPLAINT', label: 'Complaint' },
  { value: 'NOTE', label: 'Note' },
  { value: 'REMINDER', label: 'Reminder' },
];

/* ==================== labels & badges ==================== */

export const customerPriorityLabel = (v?: string | null) =>
  CUSTOMER_PRIORITIES.find(p => p.value === v)?.label ?? 'Medium';

export const customerTypeLabel = (v?: string | null) =>
  CUSTOMER_TYPES.find(t => t.value === v)?.label ?? v ?? '—';

export const communicationTypeLabel = (v?: string | null) =>
  COMMUNICATION_TYPES.find(t => t.value === v)?.label ?? v ?? '—';

export const statusBadge = (s?: string | null) =>
  s === 'Active' ? 'badge b-COMPLETED' : 'badge b-PENDING';

export const orderBadge = (s: OrderStatus) =>
  s === 'DELIVERED' ? 'badge b-COMPLETED'
    : s === 'CANCELLED' ? 'badge b-red'
    : s === 'PROCESSING' || s === 'CONFIRMED' ? 'badge b-IN_PROGRESS'
    : 'badge b-PENDING';

export const deliveryBadge = (s: DeliveryStatus) =>
  s === 'DELIVERED' ? 'badge b-COMPLETED'
    : s === 'RETURNED' ? 'badge b-red'
    : s === 'DISPATCHED' ? 'badge b-IN_PROGRESS'
    : 'badge b-PENDING';

export const invoiceBadge = (s: InvoiceStatus) =>
  s === 'SENT' ? 'badge b-COMPLETED'
    : s === 'CANCELLED' ? 'badge b-red'
    : s === 'ISSUED' ? 'badge b-IN_PROGRESS'
    : 'badge b-PENDING';

export const returnBadge = (s: ReturnStatus) =>
  s === 'COMPLETED' || s === 'APPROVED' ? 'badge b-COMPLETED'
    : s === 'REJECTED' ? 'badge b-red'
    : s === 'INSPECTING' ? 'badge b-IN_PROGRESS'
    : 'badge b-PENDING';

export const replacementBadge = (s: ReplacementStatus) =>
  s === 'ISSUED' ? 'badge b-COMPLETED'
    : s === 'PENDING' ? 'badge b-PENDING'
    : 'badge b-IN_PROGRESS';

/* ==================== small helpers ==================== */

export const today = () => new Date().toISOString().slice(0, 10);

/** yyyy-MM-dd (or anything Date can parse) → 14/08/2026. */
export const fmtDate = (v?: string | null) => {
  if (!v) return '—';
  const d = new Date(v);
  return isNaN(d.getTime()) ? v : d.toLocaleDateString('en-GB');
};

/** ISO datetime → 14/08/2026, 09:12:00. */
export const fmtDateTime = (v?: string | null) => {
  if (!v) return '—';
  const d = new Date(v);
  return isNaN(d.getTime()) ? v : d.toLocaleString('en-GB');
};

/** One line of "3 × Laptop" summarising an order's products. */
export const lineSummary = (lines: CustomerOrderLine[]) =>
  lines.length === 0 ? '—' : lines.map(l => `${l.quantity} × ${l.productName}`).join(', ');

export const totalUnits = (lines: CustomerOrderLine[]) =>
  lines.reduce((n, l) => n + (l.quantity || 0), 0);

/** Label for a customer in dropdowns / tables. */
export const clientLabel = (c: Client) =>
  c.company ? `${c.customerName} — ${c.company}` : c.customerName;
