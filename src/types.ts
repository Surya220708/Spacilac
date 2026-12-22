export const WORKSPACE_ID = 'spacilac-in' as const;

export type UserRole = 'RM' | 'ASM' | 'MR';
export type IndiaZone = 'Northeast' | 'West' | 'North' | 'South' | 'East';
export type RepStatus = 'In Call' | 'On Field' | 'In Transit' | 'Break' | 'On Leave';
export type DoctorCategory = 'Core A+' | 'Core A' | 'Non-Core';
export type RiskLevel = 'Low' | 'Medium' | 'High';
export type DcrStatus = 'Pending' | 'Approved' | 'Query';
export type TourPlanStatus = 'Pending' | 'Approved' | 'Revision Requested';
export type ExpenseStatus = 'Pending' | 'Approved' | 'On Hold';
export type SampleStatus = 'In Stock' | 'Low Stock' | 'Refill Requested';
export type VoiceLanguage = 'English / Hinglish' | 'Hindi' | 'Assamese';

export interface UserProfile {
  uid: string;
  displayName: string;
  role: UserRole;
  territoryHq: string;
  division: string;
  employeeCode?: string;
  photoURL?: string;
  workspaceId: typeof WORKSPACE_ID;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface FieldRep {
  id: string;
  workspaceId: typeof WORKSPACE_ID;
  name: string;
  role: 'MR' | 'ASM';
  hq: string;
  zone: IndiaZone;
  beat: string;
  status: RepStatus;
  lat: number;
  lng: number;
  callsCompleted: number;
  callsTarget: number;
  dwellMin: number;
  speedKmh: number;
  battery: number;
  gpsVerified: boolean;
  mockGpsAlert: boolean;
  lastCallDoctor: string;
  lastCallTime: string;
  monthlyTargetL: number;
  monthlyAchievedL: number;
  fieldScore: number;
  tier: 'Gold Elite' | 'Gold Tier' | 'Silver Tier' | 'Bronze Tier';
  updatedByUid?: string;
  updatedAt?: unknown;
}

export interface Doctor {
  id: string;
  workspaceId: typeof WORKSPACE_ID;
  name: string;
  specialty: string;
  clinic: string;
  city: string;
  hq: string;
  beat: string;
  category: DoctorCategory;
  focusBrand: string;
  monthlyCallsDone: number;
  monthlyCallsTarget: number;
  annualPacksDispensed: number;
  annualQuota: number;
  lastVisitDate: string;
  daysIdle: number;
  riskLevel: RiskLevel;
  competitorThreat: string;
  lastCallNote: string;
  keyTalkingPoints: string;
  assignedRepId: string;
  assignedRepName: string;
  lat: number;
  lng: number;
  createdByUid?: string;
  updatedAt?: unknown;
}

export interface DcrReport {
  id: string;
  workspaceId: typeof WORKSPACE_ID;
  repId: string;
  repName: string;
  hq: string;
  beat: string;
  doctorId: string;
  doctorName: string;
  clinic: string;
  specialty: string;
  brandsDetailed: string[];
  samplesDispensed: number;
  sampleBrand: string;
  transcript: string;
  language: VoiceLanguage;
  dwellMin: number;
  gpsVerified: boolean;
  status: DcrStatus;
  followUpNote: string;
  followUpDate: string;
  managerNote?: string;
  createdByUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ComplianceLog {
  id: string;
  workspaceId: typeof WORKSPACE_ID;
  type: 'Hard-Stop Intercept' | 'Warning' | 'Consent Share' | 'Audit Export' | 'Joint Visit Scheduled';
  doctorName: string;
  brand: string;
  repName: string;
  hq: string;
  attemptedPacks: number;
  currentPacks: number;
  message: string;
  createdByUid: string;
  createdAt?: unknown;
}

export interface TourPlan {
  id: string;
  workspaceId: typeof WORKSPACE_ID;
  repId: string;
  repName: string;
  hq: string;
  dateRange: string;
  beat: string;
  travelClass: 'HQ Allowance' | 'Ex-HQ Allowance' | 'Outstation Allowance';
  type: 'Monthly Plan' | 'Deviation Request';
  status: TourPlanStatus;
  distanceKm: number;
  estimatedExpense: number;
  doctorsPlanned: number;
  notes: string;
  createdByUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface RcpaAudit {
  id: string;
  workspaceId: typeof WORKSPACE_ID;
  chemistName: string;
  city: string;
  hq: string;
  beat: string;
  repName: string;
  auditedBrands: string;
  spacilacShare: number;
  topCompetitor: string;
  competitorShare: number;
  invoiceNo: string;
  invoiceTotal: number;
  stockistMatchPct: number;
  stockistName: string;
  verificationMethod: 'OCR Verified' | 'Manual Log';
  auditDate: string;
  lat: number;
  lng: number;
  createdByUid: string;
  createdAt?: unknown;
}

export interface SampleBatch {
  id: string;
  workspaceId: typeof WORKSPACE_ID;
  brandName: string;
  packLabel: string;
  batchNo: string;
  received: number;
  dispensed: number;
  inHand: number;
  expiryDate: string;
  status: SampleStatus;
  updatedAt?: unknown;
}

export interface ExpenseClaim {
  id: string;
  workspaceId: typeof WORKSPACE_ID;
  repId: string;
  repName: string;
  hq: string;
  claimPeriod: string;
  expenseType: string;
  amount: number;
  gpsDistanceKm: number;
  gpsMatchPct: number;
  doctorsCalled: number;
  chemistsAudited: number;
  status: ExpenseStatus;
  createdByUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface FieldAlert {
  id: string;
  workspaceId: typeof WORKSPACE_ID;
  title: string;
  message: string;
  targetHq: string;
  priority: 'Info' | 'Urgent';
  sentByName: string;
  createdByUid: string;
  createdAt?: unknown;
}

export interface SkuMetric {
  brandName: string;
  molecule: string;
  therapy: 'Hepatology' | 'Gastroenterology' | 'Clinical Nutrition';
  targetMtdL: number;
  achievedMtdL: number;
  volumePacks: number;
  brandSampleCap: number;
  samplesDispensed: number;
  mrTargetL: number;
  mrAchievedL: number;
  mrPacksSold: number;
}
