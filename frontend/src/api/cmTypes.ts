/* ===== Customer Management types (match backend /api/cm entities) ===== */

export type IntakeStage = 'INTAKE' | 'DIAGNOSIS' | 'REPAIR' | 'READY' | 'DELIVERED';

<<<<<<< HEAD
/** One product line on the acceptance form. */
export interface IntakeItem {
  id?: number;
  itemName: string;
  details: string;
  quantity: number;
  warranty: string;
  /**
   * One serial per unit on this line, newline-separated — six units means up
   * to six serials. Kept per line because one job can bring in two different
   * products, each with its own serials.
   */
  serials: string;
}

=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
export interface Intake {
  id?: number;
  jobNo?: string;
  dateIn: string | null;
  timeIn: string | null;
  customerName: string; company: string; contactNo: string; email: string;
  productType: string; brandModel: string; serial: string; invoice: string;
  warranty: string;
  reportedIssue: string;
  adapterReceived: boolean; sealsIntact: boolean; visibleDamage: boolean; powersOn: boolean;
  accPower: boolean; accUsb: boolean; accNetwork: boolean;
  accDriver: boolean; accTray: boolean; accOther: boolean;
<<<<<<< HEAD
  damageNotes: string;
  /** Product lines — a job can bring in several units at once. */
  items: IntakeItem[];
  /** Signed when the unit is handed in. */
  collectedBy: string; customerSign: string; authorizedBy: string;
  /** Filled when the unit goes back out, so empty until then. */
  deliveryDate: string | null; deliveryTime: string | null;
  deliveryDetails: string; customerFeedback: string;
  deliveryCustomerSign: string; deliveryCollectedBy: string; deliveryAuthorizedBy: string;
=======
  damageNotes: string; collectedBy: string; customerSign: string;
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
  stage?: IntakeStage;
  createdAt?: string;
}

export interface ReplacedPart { id?: number; partName: string; quantity: string; }

export interface Diagnosis {
  id?: number;
  jobNo: string;
  dateReceived: string | null;
  technician: string;
  verSerial: boolean; verInvoice: boolean; verWarranty: boolean; verModel: boolean;
  customerName: string; deviceModel: string; serial: string; warrantyType: string;
  itemLocation: string; supplierName: string; sourcingStatus: string;
  supplierPo: string; supplierWarranty: string; actionPlan: string;
  problemFound: string; partsRequired: string;
  estCost: string; quoteDate: string | null; quoteVia: string;
  customerApproved: boolean; approvalDate: string | null;
  finalInvoice: string; billingDate: string | null;
  partsCost: string; laborFee: string; workPerformed: string;
  parts: ReplacedPart[];
  qcDiagnostics: boolean; qcInspection: boolean;
  techOfficer: string; signOffDate: string | null;
  accountsDept: string; acctApprovalDate: string | null;
  createdAt?: string;
}

export interface Delivery {
  id?: number;
  jobNo: string;
  deliveryDate: string | null; deliveryTime: string | null;
  scRepair: boolean; scTested: boolean; scDelivered: boolean;
  cvCondition: boolean; cvResolved: boolean; cvAccessories: boolean; cvBenchmark: boolean;
  remarks: string; customerName: string; deliveredBy: string;
  customerSign: string; employeeSign: string;
  createdAt?: string;
}

export interface Installation {
  id?: number;
  jobNo?: string;
  dateIn: string | null; timeIn: string | null;
  company: string; contactPerson: string; contactNo: string; email: string;
  productType: string; brandModel: string; serial: string; invoice: string;
  warranty: string;
  adapterReceived: boolean; sealsIntact: boolean; visibleDamage: boolean; powersOn: boolean;
  accPower: boolean; accUsb: boolean; accNetwork: boolean;
  accToner: boolean; accDriver: boolean; accTray: boolean;
  damageNotes: string;
  reportedIssue: string; troubleshooting: string; installDetails: string; remarks: string;
  cvCondition: boolean; cvResolved: boolean; cvAccessories: boolean;
  cvInstalled: boolean; cvBenchmark: boolean;
  customerName: string; deliveredBy: string;
  createdAt?: string;
}

export interface CmOverview {
  intakesTotal: number;
  stageIntake: number; stageDiagnosis: number; stageRepair: number;
  stageReady: number; stageDelivered: number;
  diagnosisRecords: number; deliveryRecords: number; installationSheets: number;
  recentIntakes: Intake[];
}

/** '' → null for optional date/time/number fields before sending to the API */
export const nn = (v: string | null | undefined) => (v === '' || v === undefined ? null : v);
