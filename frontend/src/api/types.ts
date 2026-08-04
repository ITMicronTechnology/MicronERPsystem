export interface LoginResponse {
  token: string;
  role: string;                 // role NAME e.g. SYSTEM_ADMIN, ADMIN, IT_OFFICER
  department: string | null;
  employeeId: number | null;
  fullName: string;
  designation: string | null;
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

/** Landing route after login, by role. */
export const homePathFor = (role?: string) =>
  isAdminRole(role) ? '/admin'
    : isStoreRole(role) ? '/store'
    : isCommercialRole(role) ? '/procurement'
    : '/';

export interface TodoItem { id: number; text: string; done: boolean; createdAt: string; }

export interface DashboardResponse {
  jobsCompletedThisMonth: number;
  jobsPending: number;
  performancePercent: number;
  pieChart: { completed: number; pending: number };
  todos: TodoItem[];
}

export type Urgency = 'GREEN' | 'AMBER' | 'RED' | 'DONE';
export type JobStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED';

export interface JobCard {
  id: number; jobNo: string; customerName: string; company: string;
  contactPerson: string; reportedIssue: string; productType: string;
  productName: string; serial: string; invoice: string; supportType: string;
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
}

export interface UserView {
  id: number; username: string; roleName: string | null;
  employeeId: number | null; employeeName: string | null;
}

export interface UserReq {
  username: string; password: string; roleName: string; employeeId: number | null;
}

export interface ClientRec {
  id: number; customerName: string; company: string | null;
  contactNo: string; email: string | null;
  mobile: string | null; address: string | null; city: string | null;
  clientType: string | null; status: string; registeredDate: string;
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
  completedThisMonth: number; pending: number;
}

export interface AdminDashboard {
  totalJobs: number; pendingJobs: number; inProgressJobs: number; completedJobs: number;
  employees: number; customers: number; items: number;
  employeeStats: EmployeeStat[];
  recentJobs: JobCard[];
}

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
  username: string; password: string; role: string;   // role NAME (must exist)
  image: string;
}