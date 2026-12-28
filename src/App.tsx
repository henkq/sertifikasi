/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  CalendarClock,
  CheckCircle2,
  FileText,
  LayoutDashboard,
  Loader2,
  Menu,
  Plus,
  RotateCcw,
  Users,
  X,
} from 'lucide-react';
import { DEFAULT_SCHEMES } from './data/seedData';
import {
  AppDataState,
  CertFilterPreset,
  CertificationScheme,
  DocumentAttachment,
  Employee,
  EmployeeCertification,
  MasterOrganTemplate,
  NavTab,
  SKMemberAssignment,
  SKOrganDecree,
  UnitKerja,
} from './types/monitoring';
import { evaluateSKDecree, toISODate } from './utils/compliance';
import {
  CERTIFICATIONS_CSV_URL,
  DAKAR_CSV_URL,
  MASTER_ORGAN_CSV_URL,
  parseCertificationsCSV,
  parseDakarCSV,
  parseMasterOrganCSV,
} from './utils/csvLoader';
import { DashboardView } from './components/views/DashboardView';
import { CertificationsView } from './components/views/CertificationsView';
import { SKOrganView } from './components/views/SKOrganView';
import { EmployeesView } from './components/views/EmployeesView';
import { ScheduleView } from './components/views/ScheduleView';
import {
  CertificateDetailDrawer,
  EmployeeDetailDrawer,
  SKDetailDrawer,
} from './components/drawers/DetailDrawers';
import {
  NewCertificationModal,
  NewEmployeeModal,
  NewSKModal,
} from './components/modals/CreateModals';
import {
  DocumentPreviewModal,
  PreviewTarget,
} from './components/modals/DocumentPreviewModal';
import { EmployeeAvatar } from './components/shared/EmployeeAvatar';

const STORAGE_KEY = 'sertika_monitoring_data_v3';

interface PersistedUserData {
  certifications: EmployeeCertification[];
  certOverrides: Record<string, EmployeeCertification>;
  deletedCertIds: string[];
  decrees: SKOrganDecree[];
  addedEmployees: Employee[];
  photoOverrides: Record<string, string>;
}

const EMPTY_USER_DATA: PersistedUserData = {
  certifications: [],
  certOverrides: {},
  deletedCertIds: [],
  decrees: [],
  addedEmployees: [],
  photoOverrides: {},
};

function loadPersistedUserData(): PersistedUserData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedUserData>;
      return {
        certifications: Array.isArray(parsed.certifications) ? parsed.certifications : [],
        certOverrides:
          parsed.certOverrides && typeof parsed.certOverrides === 'object'
            ? parsed.certOverrides
            : {},
        deletedCertIds: Array.isArray(parsed.deletedCertIds) ? parsed.deletedCertIds : [],
        decrees: Array.isArray(parsed.decrees) ? parsed.decrees : [],
        addedEmployees: Array.isArray(parsed.addedEmployees) ? parsed.addedEmployees : [],
        photoOverrides:
          parsed.photoOverrides && typeof parsed.photoOverrides === 'object'
            ? parsed.photoOverrides
            : {},
      };
    }
  } catch {
    // Fallback to clean state if storage is inaccessible or corrupted
  }
  return EMPTY_USER_DATA;
}

const NAV_ITEMS: { id: NavTab; label: string; Icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Ringkasan', Icon: LayoutDashboard },
  { id: 'certifications', label: 'Sertifikasi', Icon: Award },
  { id: 'sk_organ', label: 'SK Organ Unit', Icon: FileText },
  { id: 'employees', label: 'Data Karyawan', Icon: Users },
  { id: 'schedule', label: 'Jadwal Berakhir', Icon: CalendarClock },
];

const VIEW_META: Record<NavTab, { title: string; breadcrumb: string; ctaLabel: string }> = {
  dashboard: {
    title: 'Ringkasan Kepatuhan',
    breadcrumb: 'Beranda / Ringkasan',
    ctaLabel: 'Catat Sertifikasi',
  },
  certifications: {
    title: 'Monitoring Sertifikasi',
    breadcrumb: 'Monitoring / Sertifikasi Keahlian',
    ctaLabel: 'Catat Sertifikasi',
  },
  sk_organ: {
    title: 'SK Organ Pengelola Unit',
    breadcrumb: 'Tata Kelola / SK Organ Unit',
    ctaLabel: 'Terbitkan SK Baru',
  },
  employees: {
    title: 'Data Karyawan & Kompetensi',
    breadcrumb: 'Master Data / Karyawan',
    ctaLabel: 'Tambah Karyawan',
  },
  schedule: {
    title: 'Jadwal Jatuh Tempo',
    breadcrumb: 'Monitoring / Kalender Berakhir',
    ctaLabel: 'Catat Sertifikasi',
  },
};

export default function App() {
  const [baseUnits, setBaseUnits] = useState<UnitKerja[]>([]);
  const [baseEmployees, setBaseEmployees] = useState<Employee[]>([]);
  const [baseSchemes, setBaseSchemes] = useState<CertificationScheme[]>([]);
  const [baseCertifications, setBaseCertifications] = useState<EmployeeCertification[]>([]);
  const [organTemplates, setOrganTemplates] = useState<MasterOrganTemplate[]>([]);
  const [csvLoading, setCsvLoading] = useState(true);
  const [csvError, setCsvError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  const [userData, setUserData] = useState<PersistedUserData>(loadPersistedUserData);
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [certPreset, setCertPreset] = useState<CertFilterPreset | undefined>(undefined);
  const [certViewKey, setCertViewKey] = useState(0);
  const [skExpandedId, setSkExpandedId] = useState<string | null>(null);

  // Slide-over drawer selections
  const [selectedCertId, setSelectedCertId] = useState<string | null>(null);
  const [selectedSKId, setSelectedSKId] = useState<string | null>(null);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string | null>(null);

  // Creation & preview modals
  const [newCertModalOpen, setNewCertModalOpen] = useState(false);
  const [newCertEmployeeId, setNewCertEmployeeId] = useState<string | undefined>(undefined);
  const [newEmployeeModalOpen, setNewEmployeeModalOpen] = useState(false);
  const [newSKModalOpen, setNewSKModalOpen] = useState(false);
  const [previewTarget, setPreviewTarget] = useState<PreviewTarget | null>(null);

  // Subtle toast notification
  const [toast, setToast] = useState<string | null>(null);

  // Clear older v2 mock storage so it never lingers
  useEffect(() => {
    try {
      window.localStorage.removeItem('sertika_monitoring_data_v2');
      window.localStorage.removeItem('sertika_monitoring_data_v1');
    } catch {
      // Ignore
    }
  }, []);

  // Load canonical employee roster, master organ templates & certifications from attached CSVs
  useEffect(() => {
    let cancelled = false;
    setCsvLoading(true);
    setCsvError(null);

    Promise.all([
      fetch(DAKAR_CSV_URL).then((res) => {
        if (!res.ok) throw new Error(`Gagal memuat berkas data karyawan (${res.status}).`);
        return res.text();
      }),
      fetch(MASTER_ORGAN_CSV_URL).then((res) => {
        if (!res.ok) throw new Error(`Gagal memuat berkas master organ (${res.status}).`);
        return res.text();
      }),
      fetch(CERTIFICATIONS_CSV_URL).then((res) => {
        if (!res.ok) throw new Error(`Gagal memuat berkas data sertifikasi (${res.status}).`);
        return res.text();
      }),
    ])
      .then(([dakarText, organText, certsText]) => {
        if (cancelled) return;
        const parsed = parseDakarCSV(dakarText);
        const templates = parseMasterOrganCSV(organText);
        const parsedCerts = parseCertificationsCSV(certsText);
        setBaseUnits(parsed.units);
        setBaseEmployees(parsed.employees);
        setOrganTemplates(templates);
        setBaseSchemes(parsedCerts.schemes);
        setBaseCertifications(parsedCerts.certifications);
        setCsvLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setCsvError(err instanceof Error ? err.message : 'Gagal membaca lampiran CSV.');
        setCsvLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [reloadNonce]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(userData));
    } catch {
      // Ignore storage quota errors in sandboxed iframes
    }
  }, [userData]);

  // Combine CSV baselines with user additions, edits, deletions, and photo overrides
  const data = useMemo<AppDataState>(() => {
    const mergedEmployees = [...userData.addedEmployees, ...baseEmployees].map((emp) => {
      const override = userData.photoOverrides[emp.id];
      if (override !== undefined) {
        return { ...emp, avatarUrl: override || undefined };
      }
      return emp;
    });

    const csvSchemeNames = new Set(baseSchemes.map((s) => s.name.toLowerCase()));
    const mergedSchemes = [
      ...baseSchemes,
      ...DEFAULT_SCHEMES.filter((s) => !csvSchemeNames.has(s.name.toLowerCase())),
    ];

    const deletedSet = new Set(userData.deletedCertIds);
    const activeBaseCerts = baseCertifications
      .filter((c) => !deletedSet.has(c.id))
      .map((c) => userData.certOverrides[c.id] ?? c);
    const seenCertIds = new Set(activeBaseCerts.map((c) => c.id));
    const userAddedCerts = userData.certifications.filter(
      (c) => !seenCertIds.has(c.id) && !deletedSet.has(c.id)
    );

    return {
      units: baseUnits,
      schemes: mergedSchemes,
      employees: mergedEmployees,
      certifications: [...userAddedCerts, ...activeBaseCerts],
      decrees: userData.decrees,
    };
  }, [baseUnits, baseEmployees, baseSchemes, baseCertifications, userData]);

  const showToast = (message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 3200);
  };

  const skEvaluations = useMemo(
    () =>
      data.decrees.map((decree) =>
        evaluateSKDecree(decree, data.employees, data.schemes, data.certifications)
      ),
    [data.decrees, data.employees, data.schemes, data.certifications]
  );

  const selectedCert = useMemo(
    () => data.certifications.find((c) => c.id === selectedCertId) ?? null,
    [data.certifications, selectedCertId]
  );

  const selectedSK = useMemo(
    () => data.decrees.find((d) => d.id === selectedSKId) ?? null,
    [data.decrees, selectedSKId]
  );

  const selectedEmployee = useMemo(
    () => data.employees.find((e) => e.id === selectedEmployeeId) ?? null,
    [data.employees, selectedEmployeeId]
  );

  const openOnlyCert = (id: string) => {
    setSelectedSKId(null);
    setSelectedEmployeeId(null);
    setSelectedCertId(id);
  };

  const openOnlySK = (id: string) => {
    setSelectedCertId(null);
    setSelectedEmployeeId(null);
    setSelectedSKId(id);
  };

  const openOnlyEmployee = (id: string) => {
    setSelectedCertId(null);
    setSelectedSKId(null);
    setSelectedEmployeeId(id);
  };

  const handleNavigateCerts = (preset?: CertFilterPreset) => {
    setCertPreset(preset);
    setCertViewKey((k) => k + 1);
    setActiveTab('certifications');
  };

  const handleNavigateSK = (skId?: string) => {
    setSkExpandedId(skId ?? null);
    setActiveTab('sk_organ');
  };

  const handlePrimaryCTA = () => {
    if (activeTab === 'sk_organ') {
      setNewSKModalOpen(true);
    } else if (activeTab === 'employees') {
      setNewEmployeeModalOpen(true);
    } else {
      setNewCertEmployeeId(undefined);
      setNewCertModalOpen(true);
    }
  };

  // Mutations
  const handleCreateCert = (
    payload: Omit<EmployeeCertification, 'id' | 'renewalHistory'>
  ) => {
    const newCert: EmployeeCertification = {
      ...payload,
      id: `cert-${Date.now()}`,
      renewalHistory: [],
    };
    setUserData((prev) => ({
      ...prev,
      certifications: [newCert, ...prev.certifications],
    }));
    showToast('Sertifikasi baru berhasil dicatat.');
  };

  const handleRenewCert = (payload: {
    certId: string;
    newCertNumber: string;
    newIssueDate: string;
    newExpiryDate: string;
    issuer: string;
    note: string;
    attachment?: DocumentAttachment;
  }) => {
    const applyRenewal = (c: EmployeeCertification): EmployeeCertification => ({
      ...c,
      certificateNumber: payload.newCertNumber,
      issueDate: payload.newIssueDate,
      expiryDate: payload.newExpiryDate,
      issuer: payload.issuer,
      attachment: payload.attachment ?? c.attachment,
      renewalHistory: [
        {
          id: `ren-${Date.now()}`,
          renewedAt: toISODate(new Date()),
          previousExpiry: c.expiryDate,
          newExpiry: payload.newExpiryDate,
          certificateNumber: payload.newCertNumber,
          note: payload.note,
        },
        ...c.renewalHistory,
      ],
    });

    setUserData((prev) => {
      const inUserList = prev.certifications.some((c) => c.id === payload.certId);
      if (inUserList) {
        return {
          ...prev,
          certifications: prev.certifications.map((c) =>
            c.id === payload.certId ? applyRenewal(c) : c
          ),
        };
      }
      const existing =
        prev.certOverrides[payload.certId] ??
        baseCertifications.find((c) => c.id === payload.certId);
      if (!existing) return prev;
      return {
        ...prev,
        certOverrides: {
          ...prev.certOverrides,
          [payload.certId]: applyRenewal(existing),
        },
      };
    });
    showToast('Masa berlaku sertifikat dan evaluasi SK berhasil diperbarui.');
  };

  const handleUpdateCertAttachment = (
    certId: string,
    attachment: DocumentAttachment | undefined
  ) => {
    setUserData((prev) => {
      const inUserList = prev.certifications.some((c) => c.id === certId);
      if (inUserList) {
        return {
          ...prev,
          certifications: prev.certifications.map((c) =>
            c.id === certId ? { ...c, attachment } : c
          ),
        };
      }
      const existing =
        prev.certOverrides[certId] ??
        baseCertifications.find((c) => c.id === certId);
      if (!existing) return prev;
      return {
        ...prev,
        certOverrides: {
          ...prev.certOverrides,
          [certId]: { ...existing, attachment },
        },
      };
    });
    showToast(attachment ? 'Lampiran sertifikasi diperbarui.' : 'Lampiran sertifikasi dihapus.');
  };

  const handleDeleteCert = (certId: string) => {
    setUserData((prev) => {
      const isBase = baseCertifications.some((c) => c.id === certId);
      const nextOverrides = { ...prev.certOverrides };
      delete nextOverrides[certId];
      return {
        ...prev,
        certifications: prev.certifications.filter((c) => c.id !== certId),
        certOverrides: nextOverrides,
        deletedCertIds:
          isBase && !prev.deletedCertIds.includes(certId)
            ? [...prev.deletedCertIds, certId]
            : prev.deletedCertIds,
      };
    });
    setSelectedCertId(null);
    showToast('Data sertifikasi dihapus.');
  };

  const handleCreateEmployee = (payload: Omit<Employee, 'id'>) => {
    const newEmp: Employee = {
      ...payload,
      id: `emp-custom-${Date.now()}`,
    };
    setUserData((prev) => ({
      ...prev,
      addedEmployees: [newEmp, ...prev.addedEmployees],
    }));
    showToast(`Karyawan ${newEmp.name} berhasil ditambahkan.`);
  };

  const handleUpdateEmployeePhoto = (
    employeeId: string,
    avatarUrl: string | undefined
  ) => {
    setUserData((prev) => ({
      ...prev,
      photoOverrides: {
        ...prev.photoOverrides,
        [employeeId]: avatarUrl ?? '',
      },
    }));
    showToast(avatarUrl ? 'Foto profil karyawan diperbarui.' : 'Foto profil karyawan dihapus.');
  };

  const handleCreateSK = (payload: Omit<SKOrganDecree, 'id' | 'lastUpdated'>) => {
    const newSK: SKOrganDecree = {
      ...payload,
      id: `sk-${Date.now()}`,
      lastUpdated: toISODate(new Date()),
    };
    setUserData((prev) => ({
      ...prev,
      decrees: [newSK, ...prev.decrees],
    }));
    setSelectedSKId(newSK.id);
    showToast('SK Organ baru berhasil diterbitkan.');
  };

  const handleRenewSK = (payload: {
    skId: string;
    newSkNumber: string;
    newIssueDate: string;
    newExpiryDate: string;
    attachment?: DocumentAttachment;
  }) => {
    setUserData((prev) => ({
      ...prev,
      decrees: prev.decrees.map((d) =>
        d.id === payload.skId
          ? {
              ...d,
              skNumber: payload.newSkNumber,
              issueDate: payload.newIssueDate,
              expiryDate: payload.newExpiryDate,
              attachment: payload.attachment ?? d.attachment,
              lastUpdated: toISODate(new Date()),
            }
          : d
      ),
    }));
    showToast('Nomor dan masa berlaku SK berhasil diperbarui.');
  };

  const handleUpdateSKAttachment = (
    skId: string,
    attachment: DocumentAttachment | undefined
  ) => {
    setUserData((prev) => ({
      ...prev,
      decrees: prev.decrees.map((d) =>
        d.id === skId
          ? { ...d, attachment, lastUpdated: toISODate(new Date()) }
          : d
      ),
    }));
    showToast(attachment ? 'Lampiran berkas SK diperbarui.' : 'Lampiran berkas SK dihapus.');
  };

  const handleAddSKMember = (
    skId: string,
    member: Omit<SKMemberAssignment, 'id'>
  ): string | null => {
    const decree = userData.decrees.find((d) => d.id === skId);
    if (!decree) return 'SK tidak ditemukan.';

    const emp = data.employees.find((e) => e.id === member.employeeId);
    if (!emp) return 'Data karyawan tidak ditemukan.';

    if (emp.unitId !== decree.unitId) {
      const unitName = data.units.find((u) => u.id === decree.unitId)?.name ?? 'unit terpilih';
      return `Tidak dapat menambahkan karyawan lintas unit kerja. Pilih karyawan dari ${unitName}.`;
    }

    const template = organTemplates.find(
      (t) =>
        t.name.toLowerCase() === (decree.organType ?? decree.organName).toLowerCase()
    );
    const roleRule = template?.roles.find(
      (r) => r.title.toLowerCase() === member.roleTitle.toLowerCase()
    );

    if (roleRule && !roleRule.allowMultiple) {
      const alreadyFilled = decree.members.some(
        (m) => m.roleTitle.toLowerCase() === member.roleTitle.toLowerCase()
      );
      if (alreadyFilled) {
        return `Jabatan ${member.roleTitle} hanya dapat diisi oleh 1 personel.`;
      }
    }

    const duplicateSameRole = decree.members.some(
      (m) =>
        m.employeeId === member.employeeId &&
        m.roleTitle.toLowerCase() === member.roleTitle.toLowerCase()
    );
    if (duplicateSameRole) {
      return `${emp.name} sudah ditunjuk pada jabatan ${member.roleTitle}.`;
    }

    setUserData((prev) => ({
      ...prev,
      decrees: prev.decrees.map((d) =>
        d.id === skId
          ? {
              ...d,
              lastUpdated: toISODate(new Date()),
              members: [
                ...d.members,
                { ...member, id: `m-${Date.now()}` },
              ],
            }
          : d
      ),
    }));
    showToast('Personel berhasil ditambahkan ke susunan SK.');
    return null;
  };

  const handleRemoveSKMember = (skId: string, memberId: string) => {
    setUserData((prev) => ({
      ...prev,
      decrees: prev.decrees.map((d) =>
        d.id === skId
          ? {
              ...d,
              lastUpdated: toISODate(new Date()),
              members: d.members.filter((m) => m.id !== memberId),
            }
          : d
      ),
    }));
    showToast('Personel dihapus dari susunan SK.');
  };

  const handleResetToCSV = () => {
    setUserData(EMPTY_USER_DATA);
    setSelectedCertId(null);
    setSelectedSKId(null);
    setSelectedEmployeeId(null);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
    setReloadNonce((n) => n + 1);
    showToast('Data dikembalikan ke lampiran Dakar Nov26.');
  };

  const meta = VIEW_META[activeTab];
  const skNonCompliantCount = skEvaluations.filter(
    (ev) => ev.complianceStatus === 'non_compliant'
  ).length;

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-[#E2E7EE]">
      {/* Brand header — single wordmark */}
      <div className="h-16 px-6 flex items-center justify-between border-b border-[#E2E7EE] shrink-0">
        <button
          type="button"
          onClick={() => {
            setActiveTab('dashboard');
            setMobileNavOpen(false);
          }}
          className="text-lg font-bold tracking-tight text-[#1E3A5F] whitespace-nowrap"
        >
          Sertika
        </button>
        <button
          type="button"
          onClick={() => setMobileNavOpen(false)}
          aria-label="Tutup navigasi"
          className="lg:hidden p-1.5 text-[#64748B] hover:text-[#0F172A] rounded-md"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Primary navigation */}
      <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto" aria-label="Navigasi utama">
        {NAV_ITEMS.map(({ id, label, Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                setActiveTab(id);
                setMobileNavOpen(false);
              }}
              className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-[13px] font-medium transition-colors whitespace-nowrap ${
                active
                  ? 'bg-[#EEF3F8] text-[#1E3A5F]'
                  : 'text-[#475569] hover:bg-[#F6F8FA] hover:text-[#0F172A]'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{label}</span>
              </span>
              {id === 'sk_organ' && skNonCompliantCount > 0 && (
                <span className="font-mono text-[11px] font-semibold text-[#B91C1C] tabular-nums">
                  {skNonCompliantCount}
                </span>
              )}
              {id === 'employees' && data.employees.length > 0 && (
                <span className="font-mono text-[11px] text-[#64748B] tabular-nums">
                  {data.employees.length.toLocaleString('id-ID')}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Sidebar footer: reload CSV baseline & neutral admin profile */}
      <div className="p-4 border-t border-[#E2E7EE] space-y-3 shrink-0">
        <button
          type="button"
          onClick={handleResetToCSV}
          className="w-full flex items-center gap-2 px-2 py-1.5 text-xs text-[#64748B] hover:text-[#0F172A] transition-colors rounded-md hover:bg-[#F6F8FA]"
        >
          <RotateCcw className="w-3.5 h-3.5 shrink-0" />
          <span>Muat ulang data CSV</span>
        </button>

        <div className="flex items-center gap-3 px-2 pt-2 border-t border-[#E2E7EE]">
          <EmployeeAvatar name="Admin Sertika" size="sm" />
          <div className="min-w-0">
            <div className="text-xs font-semibold text-[#0F172A] truncate">
              Pengelola Sertifikasi
            </div>
            <div className="text-[11px] text-[#64748B] truncate">
              Sumber: Dakar Nov26
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F6F8FA] text-[#0F172A]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-60 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#0F172A]/30"
            onClick={() => setMobileNavOpen(false)}
          />
          <div className="relative z-10 w-64 h-full">{sidebarContent}</div>
        </div>
      )}

      {/* Main Content Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar Contract: Breadcrumb on left + 1 primary action button on right */}
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-sm border-b border-[#E2E7EE] px-4 sm:px-8 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Buka navigasi"
              className="lg:hidden p-2 -ml-2 text-[#475569] hover:text-[#0F172A] hover:bg-[#F1F4F8] rounded-lg"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="text-[11px] text-[#64748B] truncate hidden sm:block">
                {meta.breadcrumb}
              </div>
              <h1 className="text-base sm:text-[17px] font-semibold tracking-tight text-[#0F172A] truncate leading-tight">
                {meta.title}
              </h1>
            </div>
          </div>

          <button
            type="button"
            disabled={csvLoading || data.employees.length === 0}
            onClick={handlePrimaryCTA}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#1E3A5F] hover:bg-[#152B47] disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{meta.ctaLabel}</span>
          </button>
        </header>

        {/* Active View Content */}
        <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-8 py-6">
          {csvLoading ? (
            <div className="bg-white border border-[#E2E7EE] rounded-xl py-20 flex flex-col items-center justify-center gap-3 text-sm text-[#475569]">
              <Loader2 className="w-5 h-5 text-[#1E3A5F] animate-spin" />
              <span>Memuat data karyawan dari lampiran Dakar Nov26...</span>
            </div>
          ) : csvError ? (
            <div className="bg-white border border-[#E2E7EE] rounded-xl py-16 px-6 text-center space-y-3">
              <AlertTriangle className="w-6 h-6 text-[#B91C1C] mx-auto" />
              <p className="text-sm font-semibold text-[#0F172A]">Data karyawan gagal dimuat</p>
              <p className="text-xs text-[#64748B] max-w-md mx-auto">{csvError}</p>
              <button
                type="button"
                onClick={() => setReloadNonce((n) => n + 1)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#1E3A5F] hover:bg-[#152B47] rounded-lg"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Coba Lagi</span>
              </button>
            </div>
          ) : (
            <>
              {activeTab === 'dashboard' && (
                <DashboardView
                  data={data}
                  skEvaluations={skEvaluations}
                  onNavigateCerts={handleNavigateCerts}
                  onNavigateSK={handleNavigateSK}
                  onSelectCert={openOnlyCert}
                  onSelectSK={openOnlySK}
                  onOpenNewCert={() => {
                    setNewCertEmployeeId(undefined);
                    setNewCertModalOpen(true);
                  }}
                  onOpenNewSK={() => setNewSKModalOpen(true)}
                />
              )}

              {activeTab === 'certifications' && (
                <CertificationsView
                  key={certViewKey}
                  data={data}
                  initialPreset={certPreset}
                  onSelectCert={openOnlyCert}
                  onPreviewCertAttachment={(cert) => {
                    if (cert.attachment) {
                      setPreviewTarget({ kind: 'cert', cert, attachment: cert.attachment });
                    }
                  }}
                  onOpenNewCert={() => {
                    setNewCertEmployeeId(undefined);
                    setNewCertModalOpen(true);
                  }}
                />
              )}

              {activeTab === 'sk_organ' && (
                <SKOrganView
                  data={data}
                  organTemplates={organTemplates}
                  skEvaluations={skEvaluations}
                  initialExpandedId={skExpandedId}
                  onSelectSK={openOnlySK}
                  onPreviewSKAttachment={(decree) => {
                    if (decree.attachment) {
                      setPreviewTarget({ kind: 'sk', decree, attachment: decree.attachment });
                    }
                  }}
                  onSelectCert={openOnlyCert}
                  onSelectEmployee={openOnlyEmployee}
                  onOpenNewSK={() => setNewSKModalOpen(true)}
                />
              )}

              {activeTab === 'employees' && (
                <EmployeesView
                  data={data}
                  onSelectEmployee={openOnlyEmployee}
                  onSelectCert={openOnlyCert}
                />
              )}

              {activeTab === 'schedule' && (
                <ScheduleView
                  data={data}
                  onSelectCert={openOnlyCert}
                  onSelectSK={openOnlySK}
                  onOpenNewCert={() => {
                    setNewCertEmployeeId(undefined);
                    setNewCertModalOpen(true);
                  }}
                  onOpenNewSK={() => setNewSKModalOpen(true)}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* Slide-over Detail Drawers */}
      {selectedCert && (
        <CertificateDetailDrawer
          key={selectedCert.id}
          cert={selectedCert}
          data={data}
          onClose={() => setSelectedCertId(null)}
          onRenew={handleRenewCert}
          onUpdateAttachment={handleUpdateCertAttachment}
          onPreviewAttachment={(cert) => {
            if (cert.attachment) {
              setPreviewTarget({ kind: 'cert', cert, attachment: cert.attachment });
            }
          }}
          onDelete={handleDeleteCert}
          onOpenSK={openOnlySK}
          onOpenEmployee={openOnlyEmployee}
        />
      )}

      {selectedSK && (
        <SKDetailDrawer
          key={selectedSK.id}
          decree={selectedSK}
          data={data}
          organTemplates={organTemplates}
          onClose={() => setSelectedSKId(null)}
          onRenewSK={handleRenewSK}
          onUpdateAttachment={handleUpdateSKAttachment}
          onPreviewAttachment={(decree) => {
            if (decree.attachment) {
              setPreviewTarget({ kind: 'sk', decree, attachment: decree.attachment });
            }
          }}
          onAddMember={handleAddSKMember}
          onRemoveMember={handleRemoveSKMember}
          onOpenCert={openOnlyCert}
          onOpenEmployee={openOnlyEmployee}
        />
      )}

      {selectedEmployee && (
        <EmployeeDetailDrawer
          key={selectedEmployee.id}
          employee={selectedEmployee}
          data={data}
          onClose={() => setSelectedEmployeeId(null)}
          onUpdatePhoto={handleUpdateEmployeePhoto}
          onOpenCert={openOnlyCert}
          onOpenSK={openOnlySK}
          onAddCertForEmployee={(empId) => {
            setNewCertEmployeeId(empId);
            setNewCertModalOpen(true);
          }}
        />
      )}

      {/* Creation Modals */}
      {newCertModalOpen && (
        <NewCertificationModal
          data={data}
          defaultEmployeeId={newCertEmployeeId}
          onClose={() => setNewCertModalOpen(false)}
          onCreate={handleCreateCert}
        />
      )}

      {newEmployeeModalOpen && (
        <NewEmployeeModal
          data={data}
          onClose={() => setNewEmployeeModalOpen(false)}
          onCreate={handleCreateEmployee}
        />
      )}

      {newSKModalOpen && (
        <NewSKModal
          data={data}
          organTemplates={organTemplates}
          onClose={() => setNewSKModalOpen(false)}
          onCreate={handleCreateSK}
        />
      )}

      {/* Document Attachment Preview Lightbox */}
      {previewTarget && (
        <DocumentPreviewModal
          target={previewTarget}
          data={data}
          onClose={() => setPreviewTarget(null)}
        />
      )}

      {/* Subtle Toast Confirmation */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-[60] bg-[#0F172A] text-white text-xs font-medium px-4 py-2.5 rounded-lg shadow-lg flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 text-[#4ADE80] shrink-0" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
