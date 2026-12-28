export type ValidityStatus = 'expired' | 'critical' | 'warning' | 'active';

export type SKComplianceStatus = 'compliant' | 'attention' | 'non_compliant';

export type NavTab = 'dashboard' | 'certifications' | 'sk_organ' | 'employees' | 'schedule';

export type EmploymentStatus = string;

export interface UnitKerja {
  id: string;
  code: string;
  name: string;
  headName: string;
  location: string;
  group?: string;
  unitFunction?: string;
  unitDescription?: string;
}

export interface CertificationScheme {
  id: string;
  code: string;
  name: string;
  category:
    | 'K3 & Keselamatan'
    | 'Mutu & Audit'
    | 'Lingkungan'
    | 'Manajemen Risiko'
    | 'Pengadaan & Hukum'
    | 'Teknologi & Keamanan'
    | 'Teknik & Aset'
    | 'SDM & Komunikasi';
  defaultIssuer: string;
  validityMonths: number;
  regulatoryBasis: string;
}

export interface ConcurrentPosition {
  position: string;
  unitName: string;
  department: string;
  section?: string;
  grade: string;
  level: string;
}

export interface Employee {
  id: string;
  nip: string;
  name: string;
  position: string;
  grade: string;
  level?: string;
  jobTitle?: string;
  jobFunction?: string;
  jobGroup?: string;
  section?: string;
  department?: string;
  unitId: string;
  unitGroup?: string;
  unitFunction?: string;
  unitDescription?: string;
  birthDate?: string;
  hireDate?: string;
  gender?: string;
  generation?: string;
  religion?: string;
  education?: string;
  recruitmentProgram?: string;
  email: string;
  phone: string;
  employmentStatus: EmploymentStatus;
  avatarUrl?: string;
  concurrentPositions?: ConcurrentPosition[];
}

export interface DocumentAttachment {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  uploadedAt: string; // YYYY-MM-DD
  dataUrl?: string; // base64 Data URL for user-uploaded files
  isSample?: boolean; // true for seeded mock documents rendered with formal preview sheet
}

export interface RenewalRecord {
  id: string;
  renewedAt: string;
  previousExpiry: string;
  newExpiry: string;
  certificateNumber: string;
  note: string;
}

export interface EmployeeCertification {
  id: string;
  employeeId: string;
  schemeId: string;
  certificateNumber: string;
  issuer: string;
  issueDate: string; // YYYY-MM-DD
  expiryDate: string; // YYYY-MM-DD
  level?: string;
  notes?: string;
  attachment?: DocumentAttachment;
  renewalHistory: RenewalRecord[];
}

export interface SKMemberAssignment {
  id: string;
  roleTitle: string;
  employeeId: string;
  requiredSchemeId: string | null; // null if role has no mandatory cert
  appointedNote?: string;
}

export interface MasterOrganRole {
  title: string;
  note: string;
  allowMultiple: boolean;
  isUnitHead: boolean;
}

export interface MasterOrganTemplate {
  name: string;
  roles: MasterOrganRole[];
}

export interface SKOrganDecree {
  id: string;
  skNumber: string;
  organName: string;
  organType?: string;
  unitId: string;
  issuedBy: string;
  issueDate: string; // YYYY-MM-DD
  expiryDate: string; // YYYY-MM-DD
  legalBasis: string;
  description: string;
  attachment?: DocumentAttachment;
  members: SKMemberAssignment[];
  lastUpdated: string;
}

export interface SKMemberEvaluation {
  assignment: SKMemberAssignment;
  employee: Employee | undefined;
  requiredScheme: CertificationScheme | undefined;
  matchingCert: EmployeeCertification | undefined;
  certStatus: ValidityStatus | 'missing' | 'not_required';
  daysRemaining: number | null;
  meetsRequirement: boolean;
  isCrossUnit?: boolean;
}

export interface SKDecreeEvaluation {
  decree: SKOrganDecree;
  skStatus: ValidityStatus;
  skDaysRemaining: number;
  memberEvaluations: SKMemberEvaluation[];
  requiredRolesCount: number;
  fulfilledRolesCount: number;
  missingOrExpiredCount: number;
  warningCertCount: number;
  complianceStatus: SKComplianceStatus;
}

export interface AppDataState {
  units: UnitKerja[];
  schemes: CertificationScheme[];
  employees: Employee[];
  certifications: EmployeeCertification[];
  decrees: SKOrganDecree[];
}

export interface CertFilterPreset {
  status?: ValidityStatus | 'all' | 'expiring_90';
  unitId?: string;
  schemeId?: string;
  search?: string;
}
