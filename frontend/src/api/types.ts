export interface LoginResponse {
  token: string;
  role: string;                 // role NAME e.g. SYSTEM_ADMIN, ADMIN, IT_OFFICER
  department: string | null;
  employeeId: number | null;
  fullName: string;
  designation: string | null;
<<<<<<< HEAD
  image: string | null;         // full data URL from AuthService.toDataUrl()
}

/** GET /api/me — the logged-in ACCOUNT's profile (not just the employee). */
export interface ProfileResponse {
  employeeId: number | null;
  fullName: string;
  firstName: string | null;
  lastName: string | null;
  nic: string | null;
  email: string | null;
  phone: string | null;
  mobile: string | null;
  designation: string | null;
  department: string | null;
  joinedDate: string | null;
  status: string | null;
  username: string;             // which account — one employee may hold several
  roleName: string | null;
  image: string | null;         // ready-to-use data URL, no client-side prefixing
}

/* ==================== Roles & portals ====================
 * The ERP has six sections, each with its own portal:
 *   SYSTEM_ADMIN / ADMIN  -> /admin
 *   IT_OFFICER            -> /          (employee portal)
 *   PROCUREMENT_OFFICER   -> /procurement
 *   LOGISTICS_OFFICER     -> /logistics (deliveries, mileage, delivery advice)
 *   STORE_OFFICER         -> /store     (stock, serials, transfers)
 * These strings must match the role names in the roles table exactly.
 */

/** Single source of truth for role names — SysRolesPage quick-add imports this. */
export const ROLE_NAMES = [
  'SYSTEM_ADMIN', 'ADMIN', 'IT_ADMIN', 'IT_OFFICER', 'SALES_OFFICER',
  'ACCOUNTS_OFFICER', 'PROCUREMENT_OFFICER', 'LOGISTICS_OFFICER', 'STORE_OFFICER'
] as const;
export type RoleName = typeof ROLE_NAMES[number];

/* ---------------------------------------------------------------------------
 * ROLE MATCHING
 *
 * Role names are typed by hand in the System Admin console, so the same team
 * turns up as "STORE_OFFICER", "Stores", "store keeper" or "Store Officer"
 * depending on who created the account. Comparing one exact spelling quietly
 * dropped those accounts onto the wrong portal, so every check below matches a
 * NORMALISED name (upper-cased, letters only) against a list of accepted
 * spellings for that team.
 *
 * The *_ROLES constants stay the canonical name — use those whenever a role is
 * being WRITTEN, so new accounts are all spelled the same way.
 * ------------------------------------------------------------------------- */

const normaliseRole = (role?: string) => (role ?? '').trim().toUpperCase().replace(/[^A-Z]/g, '');

/** True when the role is any accepted spelling for that team. */
const roleIn = (role: string | undefined, accepted: string[]) => {
  const r = normaliseRole(role);
  return r.length > 0 && accepted.includes(r);
};

/** Roles that can reach the admin console. */
export const FULL_ACCESS_ROLES = ['SYSTEM_ADMIN', 'ADMIN'];
export const isAdminRole = (role?: string) =>
  roleIn(role, ['SYSTEMADMIN', 'SYSADMIN', 'ADMIN', 'ADMINISTRATOR']);
export const isSystemAdminRole = (role?: string) =>
  roleIn(role, ['SYSTEMADMIN', 'SYSADMIN']);

/** IT Admin — runs the IT department from its own portal at /it-admin. */
export const isItAdminRole = (role?: string) =>
  roleIn(role, ['ITADMIN', 'ITADMINISTRATOR', 'ITMANAGER']);

/** Procurement & Sales share ONE portal; either officer role (or an admin) may enter. */
export const isProcurementRole = (role?: string) =>
  roleIn(role, ['PROCUREMENTOFFICER', 'PROCUREMENT', 'PURCHASING']);
export const isSalesRole = (role?: string) =>
  roleIn(role, ['SALESOFFICER', 'SALES']);
export const isCommercialRole = (role?: string) => isProcurementRole(role) || isSalesRole(role);

/** Store keeper — runs the stores/stock module. */
export const STORE_ROLES = ['STORE_OFFICER'];
export const isStoreRole = (role?: string) =>
  roleIn(role, ['STOREOFFICER', 'STORE', 'STORES', 'STOREKEEPER', 'STOREMANAGER']);

/** Accounts — read-only stock visibility, CSV exports, own leave and profile. */
export const ACCOUNTS_ROLES = ['ACCOUNTS_OFFICER'];
export const isAccountsRole = (role?: string) =>
  roleIn(role, ['ACCOUNTSOFFICER', 'ACCOUNTS', 'ACCOUNT', 'ACCOUNTANT', 'FINANCE']);

/** Delivery officer — runs the Logistics portal. */
export const LOGISTICS_ROLES = ['LOGISTICS_OFFICER'];
export const isLogisticsRole = (role?: string) =>
  roleIn(role, ['LOGISTICSOFFICER', 'LOGISTICS', 'DELIVERYOFFICER', 'DELIVERY']);

/** IT officer — the default employee portal at /. */
export const isItRole = (role?: string) =>
  roleIn(role, ['ITOFFICER', 'IT', 'ITSUPPORT', 'ITTECHNICIAN']);
=======
  image: string | null;
}

/** Roles that can reach the admin console. */
export const FULL_ACCESS_ROLES = ['SYSTEM_ADMIN', 'ADMIN'];
export const isAdminRole = (role?: string) => !!role && FULL_ACCESS_ROLES.includes(role);

/** Procurement & Sales share ONE portal; either officer role (or an admin) may enter. */
export const isProcurementRole = (role?: string) => role === 'PROCUREMENT_OFFICER';
export const isSalesRole = (role?: string) => role === 'SALES_OFFICER';
export const isCommercialRole = (role?: string) => isProcurementRole(role) || isSalesRole(role);

/** Store keeper roles — anyone assigned to run the stores/stock module.
 *  ⚠️ Confirm 'STORE_OFFICER' below matches EXACTLY (spelling + case) the
 *  role name you created in the admin panel (SysRolesPage). If it differs,
 *  replace the string in STORE_ROLES with the exact value.
 */
export const STORE_ROLES = ['LOGISTICS_OFFICER', 'STORE_OFFICER'];
export const isStoreRole = (role?: string) => !!role && STORE_ROLES.includes(role);
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07

/** Landing route after login, by role. */
export const homePathFor = (role?: string) =>
  isAdminRole(role) ? '/admin'
<<<<<<< HEAD
    : isItAdminRole(role) ? '/it-admin'
    : isLogisticsRole(role) ? '/logistics'
    : isStoreRole(role) ? '/store'
    : isCommercialRole(role) ? '/procurement'
    : isAccountsRole(role) ? '/accounts'
=======
    : isStoreRole(role) ? '/store'
    : isCommercialRole(role) ? '/procurement'
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
    : '/';

export interface TodoItem { id: number; text: string; done: boolean; createdAt: string; }

<<<<<<< HEAD
/** Window the dashboard figures are built from. */
export type DashboardPeriod = 'WEEK' | 'MONTH' | 'YEAR' | 'ALL';

export interface DashboardResponse {
  jobsCompleted: number;
=======
export interface DashboardResponse {
  jobsCompletedThisMonth: number;
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
  jobsPending: number;
  performancePercent: number;
  pieChart: { completed: number; pending: number };
  todos: TodoItem[];
<<<<<<< HEAD
  /** Echoed back by the server — what the figures above actually cover. */
  period: DashboardPeriod;
=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
}

export type Urgency = 'GREEN' | 'AMBER' | 'RED' | 'DONE';
export type JobStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED';

export interface JobCard {
  id: number; jobNo: string; customerName: string; company: string;
<<<<<<< HEAD
  contactPerson: string;
  /** Customer phone the technician calls — falls back to the customer record. */
  contactNo: string | null;
  reportedIssue: string; productType: string;
  productName: string; serial: string;
  /** Units the job covers, and one serial per unit. */
  quantity: number; serials: string[];
  invoice: string; supportType: string;
=======
  contactPerson: string; reportedIssue: string; productType: string;
  productName: string; serial: string; invoice: string; supportType: string;
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
  status: JobStatus; createdAt: string; hoursOpen: number; urgency: Urgency;
  assignedToName: string | null;
}

export interface JobPortalResponse {
  totalJobs: number; assignedJobs: number; pendingJobs: number;
  availableJobs: JobCard[];
}

export interface TechnicalResponse {
  id: number;
  problemFound: string | null; givenSolution: string | null;
  updatedParts: string | null; serialNumbers: string | null;
  invoice: string | null; testing: string | null;
  qcPass: boolean | null; jobCompleted: boolean | null;
  draft: boolean; updatedAt: string;
}

export interface JobDetail { job: JobCard; response: TechnicalResponse | null; }

export interface ResponseForm {
  problemFound: string; givenSolution: string; updatedParts: string;
  serialNumbers: string; invoice: string; testing: string;
  qcPass: boolean | null; jobCompleted: boolean | null;
  fromLocation: string; toLocation: string; collectionRemarks: string;
}

export type SourceType = 'SUPPLIER' | 'CUSTOMER' | 'THIRD_PARTY';

export interface Item {
  id: number; category: string | null; brand: string | null; name: string;
  warrantyYears: number | null; warrantyMonths: number | null;
  serial: string | null; emi: string | null; invoice: string | null;
  modelNo: string | null; description: string | null;
  productType: string | null; quantity: number;
  sourceType: SourceType | null; sourceName: string | null;
  invoiceLocked: boolean; createdAt: string;
}

export interface RepairHistory {
  jobNo: string; reportedIssue: string; problemFound: string | null;
  givenSolution: string | null; completedByOfficer: string | null;
  completedAt: string | null;
}

export interface ItemDetail { item: Item; warrantySummary: string; repairHistory: RepairHistory[]; }

export interface Department { id: number; departmentName: string; description: string | null; }
export interface Role { id: number; roleName: string; description: string | null; status: string; }

export interface Employee {
  id: number; firstName: string; lastName: string; nic: string | null;
  phone: string | null; mobile: string | null; email: string | null;
  designation: string | null; joinedDate: string | null; status: string;
  department: Department | null;
  fullName: string;
  image: string | null;
<<<<<<< HEAD
  /** Optional: how many login accounts this employee holds. Backend may omit it. */
  accountCount?: number;
=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
}

export interface UserView {
  id: number; username: string; roleName: string | null;
  employeeId: number | null; employeeName: string | null;
}

export interface UserReq {
<<<<<<< HEAD
  username: string;
  /** Blank on edit means "keep the existing password". */
  password: string;
  roleName: string;
  /** No longer unique across users — one employee may have several accounts. */
  employeeId: number | null;
=======
  username: string; password: string; roleName: string; employeeId: number | null;
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
}

export interface ClientRec {
  id: number; customerName: string; company: string | null;
  contactNo: string; email: string | null;
  mobile: string | null; address: string | null; city: string | null;
  clientType: string | null; status: string; registeredDate: string;
<<<<<<< HEAD
  /** KEY | REGULAR — the admin panel's customer type. */
  customerType?: string;
=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
}

export interface ClientContact {
  id?: number; contactName: string; designation: string;
  mobile: string; email: string;
}

export interface DesignCreation { id?: number; designType: string; remarks: string; dateTime?: string; }
export interface SocialMediaTask { id?: number; contentCreation: string; designing: string; accountHandling: string; remarks?: string; dateTime?: string; }
export interface InternalSupportEntry { id?: number; departmentAttended: string; productType: string; itemName: string; serial: string; issue: string; solution: string; testing: string; jobStatus: JobStatus; dateTime?: string; }
export interface SoftwareJob { id?: number; softwareInstallation: string; softwareTesting: string; programming: string; usedLanguages: string; createdDetails: string; remarks: string; dateTime?: string; }
export interface SoftwareUpdate { id?: number; softwareName: string; version: string; itemSerial: string; remarks: string; dateTime?: string; }
export interface HardwareUpdate { id?: number; hardwareName: string; updatedParts: string; itemSerial: string; remarks: string; dateTime?: string; }

/* ==================== Admin ==================== */

export interface CustomerRec {
  id: number; customerName: string; company: string | null;
  contactNo: string; email: string | null; registeredDate: string;
}

export interface SupplierRec {
  id: number; supplierName: string; contactPerson: string | null;
  phone: string | null; mobile: string | null; email: string | null;
  address: string | null; warrantyMonths: number | null;
}

export interface EmployeeStat {
  id: number; name: string; designation: string | null;
<<<<<<< HEAD
  /** Department name — lets a single-team console filter to its own people. */
  department: string | null;
  /** Ready-to-use data URL, or null when no photo is on file. */
  image: string | null;
  /** Both counted over the dashboard's selected period. */
  completed: number; pending: number;
  /** Procurement and logistics jobs over the same window (admin dashboard only). */
  procurementCompleted?: number; procurementPending?: number;
  logisticsCompleted?: number; logisticsPending?: number;
}

/** Live counts for one department's job queue (admin dashboard). */
export interface DeptJobSummary {
  total: number; pending: number; inProgress: number; completed: number;
  rejected: number; overdue: number; unassigned: number; drafts: number;
}

export interface AdminDashboard {
  /** Live queue totals — not affected by the period filter. */
=======
  completedThisMonth: number; pending: number;
}

export interface AdminDashboard {
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
  totalJobs: number; pendingJobs: number; inProgressJobs: number; completedJobs: number;
  employees: number; customers: number; items: number;
  employeeStats: EmployeeStat[];
  recentJobs: JobCard[];
<<<<<<< HEAD
  /** Newest completed jobs, closed-date first. */
  recentCompleted: JobCard[];
  /** Last 6 calendar months: jobs raised vs jobs closed. */
  monthlyGraph: AdminMonthPoint[];
  /** Echoed back by the server — the window employeeStats was built from. */
  period: DashboardPeriod;
  /** Procurement-department jobs — live queue, like the IT totals. */
  procurement?: DeptJobSummary;
  /** Newest procurement jobs (ProcurementJob shape from procurementJobTypes). */
  recentProcurementJobs?: import('./procurementJobTypes').ProcurementJob[];
  /** Logistic-department delivery jobs — live queue. */
  logistics?: DeptJobSummary;
  /** Newest delivery jobs. */
  recentDeliveryJobs?: import('./itTypes').AdminDeliveryJob[];
}

/** One column on the admin dashboard's six-month trend chart. */
export interface AdminMonthPoint { month: string; raised: number; completed: number; }

=======
}

>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
export interface CreateJobReq {
  customerId: number | null;
  customerName?: string; company?: string; contactNo?: string; email?: string;
  contactPerson: string; reportedIssue: string;
  productType: string; productName: string; serial: string; invoice: string;
  supportType: string; assignEmployeeId: number | null;
}

export interface EmployeeReq {
  firstName: string; lastName: string; nic: string; phone: string; mobile: string;
  email: string; designation: string; joinedDate: string; status: string;
  departmentId: number | null;
<<<<<<< HEAD
  /** Creates the employee's FIRST account. Extra accounts are added from the Users page. */
=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
  username: string; password: string; role: string;   // role NAME (must exist)
  image: string;
}