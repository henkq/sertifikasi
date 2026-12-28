import {
  CertificationScheme,
  ConcurrentPosition,
  Employee,
  EmployeeCertification,
  MasterOrganTemplate,
  UnitKerja,
} from '../types/monitoring';

export const DAKAR_CSV_URL = '/assets/aistudio/Dakar_Nov26_a3f498bd.csv';
export const MASTER_ORGAN_CSV_URL = '/assets/aistudio/Master_organ_ad16b8e0.csv';
export const CERTIFICATIONS_CSV_URL =
  '/assets/aistudio/monitoring-sertifikasi-sertika_35f89586.csv';

/**
 * RFC-4180 CSV parser handling UTF-8 BOM, quoted fields, escaped quotes (""),
 * and commas/newlines inside quotes.
 */
function parseCSVRows(raw: string): string[][] {
  const text = raw.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field.trim());
      field = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(field.trim());
      field = '';
      if (row.some((cell) => cell.length > 0)) {
        rows.push(row);
      }
      row = [];
    } else {
      field += ch;
    }
  }

  row.push(field.trim());
  if (row.some((cell) => cell.length > 0)) {
    rows.push(row);
  }
  return rows;
}

function slugifyUnitId(name: string): string {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return `unit-${slug || 'umum'}`;
}

function makeUnitCode(name: string, usedCodes: Set<string>): string {
  const cleaned = name
    .replace(/^PT\s+/i, '')
    .replace(/\([^)]*\)/g, '')
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .trim();
  const words = cleaned.split(/\s+/).filter(Boolean);

  let base = '';
  if (words.length === 1) {
    base = words[0].slice(0, 5).toUpperCase();
  } else {
    base = words
      .filter((w) => !['dan', 'and', 'of', 'the'].includes(w.toLowerCase()))
      .map((w) => w[0])
      .join('')
      .toUpperCase()
      .slice(0, 6);
  }
  if (!base) base = 'UNIT';

  let candidate = base;
  let counter = 2;
  while (usedCodes.has(candidate)) {
    candidate = `${base.slice(0, 5)}${counter}`;
    counter++;
  }
  usedCodes.add(candidate);
  return candidate;
}

function normalizeUnitGroup(rawGroup: string): string {
  const val = rawGroup.trim();
  if (!val || val === '-') return 'Lainnya';
  if (val.toUpperCase() === 'P') return 'Proyek';
  return val;
}

function cleanField(val: string | undefined): string {
  const trimmed = (val ?? '').trim();
  return trimmed === '-' ? '' : trimmed;
}

export interface ParsedDakarData {
  units: UnitKerja[];
  employees: Employee[];
  totalRows: number;
  rangkapCount: number;
}

/**
 * Parses the attached Dakar Nov26 CSV into normalized UnitKerja and deduplicated
 * Employee records (preserving Rangkap concurrent positions on the primary employee).
 */
export function parseDakarCSV(csvText: string): ParsedDakarData {
  const rows = parseCSVRows(csvText);
  if (rows.length < 2) {
    return { units: [], employees: [], totalRows: 0, rangkapCount: 0 };
  }

  const header = rows[0].map((h) => h.toUpperCase().trim());
  const idx = (colName: string) => header.indexOf(colName.toUpperCase());

  const cNpp = idx('NPP');
  const cNama = idx('NAMA');
  const cProgram = idx('PROGRAM PENERIMAAN');
  const cGrade = idx('GRADE');
  const cLevel = idx('LEVEL');
  const cJob = idx('JOB');
  const cJabatan = idx('JABATAN');
  const cSeksi = idx('SEKSI');
  const cDept = idx('DEPARTEMEN');
  const cUnit = idx('UNIT KERJA');
  const cBirth = idx('TANGGAL LAHIR');
  const cJobFunc = idx('FUNGSI JABATAN');
  const cJobGroup = idx('KELOMPOK JABATAN');
  const cGender = idx('GENDER');
  const cGen = idx('KATEGORI GENERASI');
  const cReligion = idx('AGAMA');
  const cUnitGroup = idx('KELOMPOK UNIT KERJA');
  const cUnitFunc = idx('FUNGSI UNIT KERJA');
  const cUnitDesc = idx('KETERANGAN UNIT KERJA');
  const cEdu = idx('PENDIDIKAN');
  const cHire = idx('TANGGAL MASUK KERJA');
  const cContract = idx('STATUS KONTRAK');

  const unitMap = new Map<string, { unit: UnitKerja; count: number }>();
  const usedCodes = new Set<string>();
  const employeeMap = new Map<string, Employee>();
  const rangkapByNpp = new Map<string, ConcurrentPosition[]>();
  const dataRows = rows.slice(1);
  let rangkapCount = 0;

  // Ensure unit helper
  const ensureUnit = (
    unitName: string,
    unitGroup: string,
    unitFunction: string,
    unitDescription: string
  ): string => {
    const label = unitName || 'Unit Belum Ditentukan';
    const unitId = slugifyUnitId(label);
    const existing = unitMap.get(unitId);
    if (existing) {
      existing.count += 1;
      return unitId;
    }
    const code = makeUnitCode(label, usedCodes);
    const location = unitDescription || unitGroup || '—';
    unitMap.set(unitId, {
      unit: {
        id: unitId,
        code,
        name: label,
        headName: '—',
        location,
        group: unitGroup,
        unitFunction: unitFunction || undefined,
        unitDescription: unitDescription || undefined,
      },
      count: 1,
    });
    return unitId;
  };

  for (const r of dataRows) {
    const npp = (r[cNpp] ?? '').trim();
    const name = (r[cNama] ?? '').trim();
    if (!npp || !name) continue;

    const unitName = (r[cUnit] ?? '').trim();
    const unitGroup = normalizeUnitGroup(r[cUnitGroup] ?? '');
    const unitFunction = cleanField(r[cUnitFunc]);
    const unitDescription = cleanField(r[cUnitDesc]);
    const statusKontrak = (r[cContract] ?? '').trim() || 'PKWTT';

    if (statusKontrak.toLowerCase() === 'rangkap') {
      rangkapCount += 1;
      const list = rangkapByNpp.get(npp) ?? [];
      list.push({
        position: cleanField(r[cJabatan]) || cleanField(r[cJob]) || '—',
        unitName: unitName || '—',
        department: cleanField(r[cDept]) || '—',
        section: cleanField(r[cSeksi]) || undefined,
        grade: (r[cGrade] ?? '').trim() || '—',
        level: (r[cLevel] ?? '').trim() || '—',
      });
      rangkapByNpp.set(npp, list);

      // Only create primary employee from a Rangkap row if no non-Rangkap row appears
      if (employeeMap.has(npp)) continue;
    }

    const existing = employeeMap.get(npp);
    // Upgrade a fallback Rangkap entry when the primary non-Rangkap row arrives
    if (existing && existing.employmentStatus.toLowerCase() !== 'rangkap') {
      continue;
    }

    const unitId = ensureUnit(unitName, unitGroup, unitFunction, unitDescription);
    const emp: Employee = {
      id: `emp-${npp}`,
      nip: npp,
      name,
      position: cleanField(r[cJabatan]) || cleanField(r[cJob]) || '—',
      grade: (r[cGrade] ?? '').trim() || '—',
      level: cleanField(r[cLevel]) || undefined,
      jobTitle: cleanField(r[cJob]) || undefined,
      jobFunction: cleanField(r[cJobFunc]) || undefined,
      jobGroup: cleanField(r[cJobGroup]) || undefined,
      section: cleanField(r[cSeksi]) || undefined,
      department: cleanField(r[cDept]) || undefined,
      unitId,
      unitGroup,
      unitFunction: unitFunction || undefined,
      unitDescription: unitDescription || undefined,
      birthDate: cleanField(r[cBirth]) || undefined,
      hireDate: cleanField(r[cHire]) || undefined,
      gender: cleanField(r[cGender]) || undefined,
      generation: cleanField(r[cGen]) || undefined,
      religion: cleanField(r[cReligion]) || undefined,
      education: cleanField(r[cEdu]) || undefined,
      recruitmentProgram: cleanField(r[cProgram]) || undefined,
      email: '',
      phone: '',
      employmentStatus: statusKontrak,
    };

    employeeMap.set(npp, emp);
  }

  // Attach Rangkap concurrent roles
  const employees = Array.from(employeeMap.values()).map((emp) => {
    const concurrent = rangkapByNpp.get(emp.nip);
    if (concurrent && concurrent.length > 0) {
      return { ...emp, concurrentPositions: concurrent };
    }
    return emp;
  });

  // Sort units by headcount descending, then name ascending
  const unitCounts = new Map<string, number>();
  const unitLeader = new Map<string, { name: string; rank: number }>();

  const gradeRank = (grade: string): number => {
    const g = grade.toUpperCase();
    if (g === 'BOC') return 0;
    if (g === 'BOD') return 1;
    if (g === 'BOD-1') return 2;
    if (g === 'BOD-2') return 3;
    if (g === 'BOD-3') return 4;
    if (g === 'BOD-4') return 5;
    if (g === 'BOD-5') return 6;
    return 9;
  };

  for (const emp of employees) {
    unitCounts.set(emp.unitId, (unitCounts.get(emp.unitId) ?? 0) + 1);
    const rank = gradeRank(emp.grade) + (emp.jobFunction === 'Struktural' ? 0 : 0.5);
    const prev = unitLeader.get(emp.unitId);
    if (!prev || rank < prev.rank) {
      unitLeader.set(emp.unitId, { name: emp.name, rank });
    }
  }

  // Build final units list containing every unit that has at least 1 employee
  const units = Array.from(unitMap.values())
    .map(({ unit }) => ({
      ...unit,
      headName: unitLeader.get(unit.id)?.name ?? '—',
    }))
    .filter((u) => (unitCounts.get(u.id) ?? 0) > 0)
    .sort((a, b) => {
      const diff = (unitCounts.get(b.id) ?? 0) - (unitCounts.get(a.id) ?? 0);
      return diff !== 0 ? diff : a.name.localeCompare(b.name, 'id');
    });

  // Sort employees by unit size? Keep alphabetical by name for predictable directory scanning
  employees.sort((a, b) => a.name.localeCompare(b.name, 'id'));

  return {
    units,
    employees,
    totalRows: dataRows.length,
    rangkapCount,
  };
}

/**
 * Parses Master_organ_ad16b8e0.csv into ordered organ templates with
 * per-role cardinality (single vs "Dapat lebih dari 1 personel") and unit-head flag.
 */
export function parseMasterOrganCSV(csvText: string): MasterOrganTemplate[] {
  const rows = parseCSVRows(csvText);
  if (rows.length < 2) return [];

  const header = rows[0].map((h) => h.toUpperCase().trim());
  const cSK = header.indexOf('SK');
  const cJabatan = header.indexOf('JABATAN');
  const cKet = header.indexOf('KETERANGAN');

  const map = new Map<string, MasterOrganTemplate>();

  for (const r of rows.slice(1)) {
    const organName = (r[cSK] ?? '').trim();
    const roleTitle = (r[cJabatan] ?? '').trim();
    const note = (r[cKet] ?? '').trim();
    if (!organName || !roleTitle) continue;

    const noteLower = note.toLowerCase();
    const allowMultiple = noteLower.includes('lebih dari 1');
    const isUnitHead = noteLower.includes('kepala unit kerja');

    const existing = map.get(organName);
    const role = { title: roleTitle, note, allowMultiple, isUnitHead };
    if (existing) {
      if (!existing.roles.some((x) => x.title.toLowerCase() === roleTitle.toLowerCase())) {
        existing.roles.push(role);
      }
    } else {
      map.set(organName, { name: organName, roles: [role] });
    }
  }

  return Array.from(map.values());
}

const KNOWN_SCHEME_META: Record<
  string,
  Pick<CertificationScheme, 'code' | 'category' | 'defaultIssuer' | 'validityMonths' | 'regulatoryBasis'>
> = {
  'qualified chief risk officer': {
    code: 'QCRO',
    category: 'Manajemen Risiko',
    defaultIssuer: 'BNSP',
    validityMonths: 36,
    regulatoryBasis: 'SNI ISO 31000:2018 / SKKNI Manajemen Risiko',
  },
  'qualified risk governance professional': {
    code: 'QRGP',
    category: 'Manajemen Risiko',
    defaultIssuer: 'BNSP',
    validityMonths: 36,
    regulatoryBasis: 'SNI ISO 31000:2018 / Tata Kelola Risiko',
  },
  'certified risk professional': {
    code: 'CRP',
    category: 'Manajemen Risiko',
    defaultIssuer: 'BNSP',
    validityMonths: 36,
    regulatoryBasis: 'SNI ISO 31000:2018 / SKKNI Manajemen Risiko',
  },
  'certified risk associate': {
    code: 'CRA',
    category: 'Manajemen Risiko',
    defaultIssuer: 'BNSP',
    validityMonths: 36,
    regulatoryBasis: 'SNI ISO 31000:2018 / SKKNI Manajemen Risiko',
  },
  'certified procurement officer': {
    code: 'CPO',
    category: 'Pengadaan & Hukum',
    defaultIssuer: 'BNSP',
    validityMonths: 36,
    regulatoryBasis: 'SKKNI Pengadaan Barang dan Jasa',
  },
  'professional evaluation and certication board (iso 22301 lead auditor)': {
    code: 'ISO22301-LA',
    category: 'Mutu & Audit',
    defaultIssuer: 'PECB',
    validityMonths: 36,
    regulatoryBasis: 'ISO 22301:2019 (Business Continuity)',
  },
  'human capital supervisor': {
    code: 'HC-SUP',
    category: 'SDM & Komunikasi',
    defaultIssuer: 'BNSP',
    validityMonths: 36,
    regulatoryBasis: 'SKKNI Manajemen Sumber Daya Manusia',
  },
  'public relation': {
    code: 'PR',
    category: 'SDM & Komunikasi',
    defaultIssuer: 'BNSP',
    validityMonths: 36,
    regulatoryBasis: 'SKKNI Hubungan Masyarakat',
  },
};

function slugifySchemeId(name: string): string {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  return `sch-csv-${slug || 'umum'}`;
}

export interface ParsedCertificationsData {
  schemes: CertificationScheme[];
  certifications: EmployeeCertification[];
  totalRows: number;
  duplicateCount: number;
}

/**
 * Parses monitoring-sertifikasi-sertika_35f89586.csv into schemes and
 * deduplicated EmployeeCertification records linked to emp-<NIP>.
 */
export function parseCertificationsCSV(csvText: string): ParsedCertificationsData {
  const rows = parseCSVRows(csvText);
  if (rows.length < 2) {
    return { schemes: [], certifications: [], totalRows: 0, duplicateCount: 0 };
  }

  const header = rows[0].map((h) => h.toUpperCase().trim());
  const cNip = header.indexOf('NIP');
  const cScheme = header.indexOf('SKEMA SERTIFIKASI');
  const cNumber = header.indexOf('NO. SERTIFIKAT');
  const cIssuer = header.indexOf('LEMBAGA PENERBIT');
  const cIssue = header.indexOf('TANGGAL TERBIT');
  const cExpiry = header.indexOf('TANGGAL BERAKHIR');

  const schemeMap = new Map<string, CertificationScheme>();
  const seenKeys = new Set<string>();
  const certifications: EmployeeCertification[] = [];
  const dataRows = rows.slice(1);
  let duplicateCount = 0;

  for (let i = 0; i < dataRows.length; i++) {
    const r = dataRows[i];
    const nip = (r[cNip] ?? '').trim();
    const schemeName = (r[cScheme] ?? '').trim();
    const certificateNumber = (r[cNumber] ?? '').trim();
    const rawIssuer = (r[cIssuer] ?? '').trim();
    const issueDate = (r[cIssue] ?? '').trim();
    const expiryDate = (r[cExpiry] ?? '').trim();
    if (!nip || !schemeName || !expiryDate) continue;

    const dedupeKey = `${nip}|${schemeName.toLowerCase()}|${certificateNumber}|${issueDate}|${expiryDate}`;
    if (seenKeys.has(dedupeKey)) {
      duplicateCount += 1;
      continue;
    }
    seenKeys.add(dedupeKey);

    const schemeKey = schemeName.toLowerCase();
    let scheme = schemeMap.get(schemeKey);
    if (!scheme) {
      const meta = KNOWN_SCHEME_META[schemeKey];
      scheme = {
        id: slugifySchemeId(schemeName),
        code:
          meta?.code ??
          schemeName
            .replace(/[^a-zA-Z0-9\s]/g, ' ')
            .split(/\s+/)
            .filter(Boolean)
            .map((w) => w[0])
            .join('')
            .toUpperCase()
            .slice(0, 8),
        name: schemeName,
        category: meta?.category ?? 'Manajemen Risiko',
        defaultIssuer: rawIssuer || meta?.defaultIssuer || 'Lembaga Sertifikasi',
        validityMonths: meta?.validityMonths ?? 36,
        regulatoryBasis: meta?.regulatoryBasis ?? 'Standar Kompetensi Profesi',
      };
      schemeMap.set(schemeKey, scheme);
    }

    const certId = `cert-csv-${nip}-${scheme.code.toLowerCase()}-${issueDate || i}`;
    certifications.push({
      id: certId,
      employeeId: `emp-${nip}`,
      schemeId: scheme.id,
      certificateNumber: certificateNumber || '—',
      issuer: rawIssuer || scheme.defaultIssuer,
      issueDate: issueDate || expiryDate,
      expiryDate,
      renewalHistory: [],
    });
  }

  return {
    schemes: Array.from(schemeMap.values()),
    certifications,
    totalRows: dataRows.length,
    duplicateCount,
  };
}


