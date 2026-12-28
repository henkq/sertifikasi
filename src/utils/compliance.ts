import {
  CertificationScheme,
  Employee,
  EmployeeCertification,
  SKComplianceStatus,
  SKDecreeEvaluation,
  SKMemberEvaluation,
  SKOrganDecree,
  ValidityStatus,
} from '../types/monitoring';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function getTodayMidnight(): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

export function parseISODate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function toISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysToToday(offsetDays: number): string {
  const base = getTodayMidnight();
  const target = new Date(base.getTime() + offsetDays * MS_PER_DAY);
  return toISODate(target);
}

export function addMonthsToDate(dateStr: string, months: number): string {
  const date = parseISODate(dateStr);
  date.setMonth(date.getMonth() + months);
  return toISODate(date);
}

export function getDaysRemaining(expiryDateStr: string): number {
  const today = getTodayMidnight().getTime();
  const expiry = parseISODate(expiryDateStr).getTime();
  return Math.round((expiry - today) / MS_PER_DAY);
}

export function getValidityStatus(expiryDateStr: string): ValidityStatus {
  const days = getDaysRemaining(expiryDateStr);
  if (days < 0) return 'expired';
  if (days <= 30) return 'critical';
  if (days <= 90) return 'warning';
  return 'active';
}

const MONTH_SHORT_ID = [
  'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
  'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
];

const MONTH_LONG_ID = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

export function formatDateID(dateStr: string): string {
  if (!dateStr) return '—';
  const d = parseISODate(dateStr);
  return `${d.getDate()} ${MONTH_SHORT_ID[d.getMonth()]} ${d.getFullYear()}`;
}

export function formatMonthYearID(year: number, monthIndex: number): string {
  return `${MONTH_LONG_ID[monthIndex]} ${year}`;
}

export function formatDaysRemainingLabel(days: number): string {
  if (days < 0) {
    return `Lewat ${Math.abs(days)} hari`;
  }
  if (days === 0) {
    return 'Berakhir hari ini';
  }
  return `${days} hari lagi`;
}

export function getValidityLabel(status: ValidityStatus): string {
  switch (status) {
    case 'expired':
      return 'Kedaluwarsa';
    case 'critical':
      return 'Kritis (≤30 hr)';
    case 'warning':
      return 'Segera Berakhir';
    case 'active':
      return 'Berlaku';
  }
}

export function getSKComplianceLabel(status: SKComplianceStatus): string {
  switch (status) {
    case 'compliant':
      return 'Memenuhi Syarat';
    case 'attention':
      return 'Perlu Perhatian';
    case 'non_compliant':
      return 'Tidak Memenuhi';
  }
}

/**
 * Selects the strongest (latest-expiry) certification held by an employee for a given scheme.
 */
export function findBestCertification(
  employeeId: string,
  schemeId: string,
  certifications: EmployeeCertification[]
): EmployeeCertification | undefined {
  const matches = certifications.filter(
    (c) => c.employeeId === employeeId && c.schemeId === schemeId
  );
  if (matches.length === 0) return undefined;
  return matches.sort((a, b) => b.expiryDate.localeCompare(a.expiryDate))[0];
}

/**
 * Evaluates a single SK Organ decree live against current employee & certification records.
 */
export function evaluateSKDecree(
  decree: SKOrganDecree,
  employees: Employee[],
  schemes: CertificationScheme[],
  certifications: EmployeeCertification[]
): SKDecreeEvaluation {
  const skDaysRemaining = getDaysRemaining(decree.expiryDate);
  const skStatus = getValidityStatus(decree.expiryDate);

  const memberEvaluations: SKMemberEvaluation[] = decree.members.map((assignment) => {
    const employee = employees.find((e) => e.id === assignment.employeeId);
    const isCrossUnit = Boolean(employee && employee.unitId !== decree.unitId);
    const requiredScheme = assignment.requiredSchemeId
      ? schemes.find((s) => s.id === assignment.requiredSchemeId)
      : undefined;

    if (!assignment.requiredSchemeId) {
      return {
        assignment,
        employee,
        requiredScheme: undefined,
        matchingCert: undefined,
        certStatus: 'not_required',
        daysRemaining: null,
        meetsRequirement: Boolean(employee) && !isCrossUnit,
        isCrossUnit,
      };
    }

    const matchingCert = findBestCertification(
      assignment.employeeId,
      assignment.requiredSchemeId,
      certifications
    );

    if (!matchingCert) {
      return {
        assignment,
        employee,
        requiredScheme,
        matchingCert: undefined,
        certStatus: 'missing',
        daysRemaining: null,
        meetsRequirement: false,
        isCrossUnit,
      };
    }

    const daysRemaining = getDaysRemaining(matchingCert.expiryDate);
    const certStatus = getValidityStatus(matchingCert.expiryDate);

    return {
      assignment,
      employee,
      requiredScheme,
      matchingCert,
      certStatus,
      daysRemaining,
      meetsRequirement: certStatus !== 'expired' && !isCrossUnit,
      isCrossUnit,
    };
  });

  const requiredRoles = memberEvaluations.filter((m) => m.assignment.requiredSchemeId !== null);
  const fulfilledRoles = requiredRoles.filter((m) => m.meetsRequirement);
  const missingOrExpiredCount = requiredRoles.filter(
    (m) => m.certStatus === 'missing' || m.certStatus === 'expired'
  ).length;
  const crossUnitCount = memberEvaluations.filter((m) => m.isCrossUnit).length;
  const warningCertCount = requiredRoles.filter(
    (m) => m.certStatus === 'critical' || m.certStatus === 'warning'
  ).length;

  let complianceStatus: SKComplianceStatus = 'compliant';
  if (skStatus === 'expired' || missingOrExpiredCount > 0 || crossUnitCount > 0) {
    complianceStatus = 'non_compliant';
  } else if (skStatus === 'critical' || skStatus === 'warning' || warningCertCount > 0) {
    complianceStatus = 'attention';
  }

  return {
    decree,
    skStatus,
    skDaysRemaining,
    memberEvaluations,
    requiredRolesCount: requiredRoles.length,
    fulfilledRolesCount: fulfilledRoles.length,
    missingOrExpiredCount,
    warningCertCount,
    complianceStatus,
  };
}

export function getInitials(name: string): string {
  const cleaned = name.replace(/^(Ir\.|Dr\.|Drs\.|H\.|Hj\.)\s*/gi, '').trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function exportToCSV(filename: string, headers: string[], rows: (string | number)[][]) {
  const escape = (val: string | number) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csvContent = [
    headers.map(escape).join(','),
    ...rows.map((r) => r.map(escape).join(',')),
  ].join('\n');

  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
