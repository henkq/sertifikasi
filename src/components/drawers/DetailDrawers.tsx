import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Camera,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';
import {
  AppDataState,
  DocumentAttachment,
  EmployeeCertification,
  MasterOrganTemplate,
  SKMemberAssignment,
} from '../../types/monitoring';
import {
  addMonthsToDate,
  evaluateSKDecree,
  findBestCertification,
  formatDateID,
  formatDaysRemainingLabel,
  getDaysRemaining,
  getValidityStatus,
  toISODate,
} from '../../utils/compliance';
import { readPhotoAsDataUrl } from '../../utils/fileHelpers';
import { DocumentUploadField } from '../shared/DocumentUploadField';
import { EmployeeAvatar } from '../shared/EmployeeAvatar';
import { EmployeeSearchSelect } from '../shared/EmployeeSearchSelect';
import {
  DaysCountdownText,
  SKComplianceText,
  ValidityStatusText,
} from '../shared/StatusIndicator';

function DrawerShell({
  title,
  subtitle,
  onClose,
  children,
}: {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true">
      <div
        className="fixed inset-0 bg-[#0F172A]/25 backdrop-blur-[1px] transition-opacity"
        onClick={onClose}
      />
      <aside className="relative z-10 w-full max-w-xl bg-white h-full border-l border-[#E2E7EE] flex flex-col shadow-xl">
        <div className="px-6 py-4 border-b border-[#E2E7EE] flex items-start justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-[#0F172A] leading-snug">
              {title}
            </h2>
            {subtitle && (
              <p className="text-xs font-mono text-[#64748B] mt-0.5 tabular-nums truncate">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panel"
            className="p-1.5 text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F4F8] rounded-md transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
      </aside>
    </div>
  );
}

/* ==================== CERTIFICATE DETAIL DRAWER ==================== */

export function CertificateDetailDrawer({
  cert,
  data,
  onClose,
  onRenew,
  onUpdateAttachment,
  onPreviewAttachment,
  onDelete,
  onOpenSK,
  onOpenEmployee,
}: {
  cert: EmployeeCertification;
  data: AppDataState;
  onClose: () => void;
  onRenew: (payload: {
    certId: string;
    newCertNumber: string;
    newIssueDate: string;
    newExpiryDate: string;
    issuer: string;
    note: string;
    attachment?: DocumentAttachment;
  }) => void;
  onUpdateAttachment: (certId: string, attachment: DocumentAttachment | undefined) => void;
  onPreviewAttachment: (cert: EmployeeCertification) => void;
  onDelete: (certId: string) => void;
  onOpenSK: (skId: string) => void;
  onOpenEmployee: (employeeId: string) => void;
}) {
  const employee = data.employees.find((e) => e.id === cert.employeeId);
  const scheme = data.schemes.find((s) => s.id === cert.schemeId);
  const unit = data.units.find((u) => u.id === employee?.unitId);
  const days = getDaysRemaining(cert.expiryDate);
  const status = getValidityStatus(cert.expiryDate);

  const linkedSKs = data.decrees
    .filter((sk) =>
      sk.members.some(
        (m) => m.employeeId === cert.employeeId && m.requiredSchemeId === cert.schemeId
      )
    )
    .map((sk) => ({
      sk,
      roles: sk.members
        .filter(
          (m) => m.employeeId === cert.employeeId && m.requiredSchemeId === cert.schemeId
        )
        .map((m) => m.roleTitle),
    }));

  const [showRenewForm, setShowRenewForm] = useState(status === 'expired' || status === 'critical');
  const todayStr = toISODate(new Date());
  const defaultNewExpiry = addMonthsToDate(todayStr, scheme?.validityMonths ?? 36);
  const [newCertNumber, setNewCertNumber] = useState(cert.certificateNumber);
  const [newIssueDate, setNewIssueDate] = useState(todayStr);
  const [newExpiryDate, setNewExpiryDate] = useState(defaultNewExpiry);
  const [issuer, setIssuer] = useState(cert.issuer);
  const [note, setNote] = useState('Perpanjangan masa berlaku sertifikasi keahlian.');
  const [renewAttachment, setRenewAttachment] = useState<DocumentAttachment | undefined>(undefined);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const handleRenewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCertNumber.trim() || !newExpiryDate) return;
    onRenew({
      certId: cert.id,
      newCertNumber: newCertNumber.trim(),
      newIssueDate,
      newExpiryDate,
      issuer: issuer.trim() || cert.issuer,
      note: note.trim(),
      attachment: renewAttachment,
    });
    setRenewAttachment(undefined);
    setShowRenewForm(false);
  };

  return (
    <DrawerShell
      title={scheme?.name ?? 'Detail Sertifikasi'}
      subtitle={cert.certificateNumber}
      onClose={onClose}
    >
      <div className="space-y-6">
        {/* Status header strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E2E7EE]">
          <div className="space-y-1">
            <ValidityStatusText status={status} />
            <div className="text-xs font-mono text-[#64748B] tabular-nums">
              {formatDaysRemainingLabel(days)}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowRenewForm((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#1E3A5F] hover:bg-[#152B47] rounded-lg transition-colors whitespace-nowrap"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{showRenewForm ? 'Tutup Form' : 'Perpanjang'}</span>
            </button>
          </div>
        </div>

        {/* Inline Renewal Form */}
        {showRenewForm && (
          <form
            onSubmit={handleRenewSubmit}
            className="bg-[#F6F8FA] border border-[#E2E7EE] rounded-lg p-4 space-y-3"
          >
            <h3 className="text-xs font-semibold text-[#0F172A]">
              Catat Perpanjangan Sertifikat
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-[#475569] mb-1">
                  Nomor Sertifikat Baru
                </label>
                <input
                  type="text"
                  required
                  value={newCertNumber}
                  onChange={(e) => setNewCertNumber(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs font-mono bg-white border border-[#CBD3DE] rounded-md focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[#475569] mb-1">
                  Lembaga Penerbit
                </label>
                <input
                  type="text"
                  required
                  value={issuer}
                  onChange={(e) => setIssuer(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs bg-white border border-[#CBD3DE] rounded-md focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[#475569] mb-1">
                  Tanggal Terbit Baru
                </label>
                <input
                  type="date"
                  required
                  value={newIssueDate}
                  onChange={(e) => setNewIssueDate(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs font-mono bg-white border border-[#CBD3DE] rounded-md focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[#475569] mb-1">
                  Tanggal Berakhir Baru
                </label>
                <input
                  type="date"
                  required
                  value={newExpiryDate}
                  onChange={(e) => setNewExpiryDate(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs font-mono bg-white border border-[#CBD3DE] rounded-md focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F]"
                />
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#475569] mb-1">
                Catatan Perpanjangan
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="w-full px-3 py-1.5 text-xs bg-white border border-[#CBD3DE] rounded-md focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F]"
              />
            </div>
            <DocumentUploadField
              label="Lampiran Sertifikat Baru (opsional)"
              attachment={renewAttachment}
              onChange={setRenewAttachment}
              compact
            />
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowRenewForm(false)}
                className="px-3 py-1.5 text-xs font-medium text-[#475569] hover:text-[#0F172A]"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-3.5 py-1.5 text-xs font-medium text-white bg-[#1E3A5F] hover:bg-[#152B47] rounded-md"
              >
                Simpan Perpanjangan
              </button>
            </div>
          </form>
        )}

        {/* Holder card */}
        {employee && (
          <div>
            <h3 className="text-xs font-medium text-[#64748B] mb-2">
              Pemegang Sertifikat
            </h3>
            <button
              type="button"
              onClick={() => onOpenEmployee(employee.id)}
              className="w-full flex items-center gap-3.5 p-3 border border-[#E2E7EE] rounded-lg hover:bg-[#F8FAFC] transition-colors text-left"
            >
              <EmployeeAvatar name={employee.name} avatarUrl={employee.avatarUrl} size="md" />
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold text-[#0F172A]">{employee.name}</div>
                <div className="text-xs text-[#64748B] truncate">
                  {employee.position} · {unit?.name ?? '—'}
                </div>
                <div className="text-[11px] font-mono text-[#64748B] tabular-nums mt-0.5">
                  NIP {employee.nip}
                </div>
              </div>
            </button>
          </div>
        )}

        {/* Metadata definition list */}
        <dl className="grid grid-cols-2 gap-x-4 gap-y-4 text-xs border-t border-[#E2E7EE] pt-5">
          <div>
            <dt className="text-[#64748B]">Kategori Skema</dt>
            <dd className="font-medium text-[#0F172A] mt-0.5">{scheme?.category ?? '—'}</dd>
          </div>
          <div>
            <dt className="text-[#64748B]">Lembaga Penerbit</dt>
            <dd className="font-medium text-[#0F172A] mt-0.5">{cert.issuer}</dd>
          </div>
          <div>
            <dt className="text-[#64748B]">Tanggal Terbit</dt>
            <dd className="font-mono font-medium text-[#0F172A] tabular-nums mt-0.5">
              {formatDateID(cert.issueDate)}
            </dd>
          </div>
          <div>
            <dt className="text-[#64748B]">Tanggal Berakhir</dt>
            <dd className="font-mono font-medium text-[#0F172A] tabular-nums mt-0.5">
              {formatDateID(cert.expiryDate)}
            </dd>
          </div>
          <div className="col-span-2">
            <dt className="text-[#64748B]">Dasar Regulasi</dt>
            <dd className="text-[#334155] mt-0.5">{scheme?.regulatoryBasis ?? '—'}</dd>
          </div>
          {cert.notes && (
            <div className="col-span-2">
              <dt className="text-[#64748B]">Catatan</dt>
              <dd className="text-[#334155] mt-0.5">{cert.notes}</dd>
            </div>
          )}
        </dl>

        {/* Lampiran Dokumen Sertifikat */}
        <div className="border-t border-[#E2E7EE] pt-5">
          <DocumentUploadField
            label="Lampiran Dokumen Sertifikasi"
            attachment={cert.attachment}
            onChange={(next) => onUpdateAttachment(cert.id, next)}
            onPreview={cert.attachment ? () => onPreviewAttachment(cert) : undefined}
          />
        </div>

        {/* Linked SK Organ dependencies */}
        <div className="border-t border-[#E2E7EE] pt-5">
          <h3 className="text-xs font-medium text-[#64748B] mb-2.5">
            Keterkaitan dengan SK Organ Pengelola Unit ({linkedSKs.length})
          </h3>
          {linkedSKs.length === 0 ? (
            <p className="text-xs text-[#64748B]">
              Sertifikat ini saat ini tidak menjadi syarat wajib pada SK Organ mana pun.
            </p>
          ) : (
            <div className="divide-y divide-[#E2E7EE] border border-[#E2E7EE] rounded-lg overflow-hidden">
              {linkedSKs.map(({ sk, roles }) => (
                <button
                  key={sk.id}
                  type="button"
                  onClick={() => onOpenSK(sk.id)}
                  className="w-full px-4 py-3 text-left hover:bg-[#F8FAFC] transition-colors flex items-start justify-between gap-3"
                >
                  <div>
                    <div className="text-xs font-semibold text-[#0F172A]">{sk.organName}</div>
                    <div className="text-[11px] font-mono text-[#64748B] tabular-nums mt-0.5">
                      {sk.skNumber}
                    </div>
                    <div className="text-[11px] text-[#475569] mt-1">
                      Peran: {roles.join(', ')}
                    </div>
                  </div>
                  <span className="text-xs font-medium text-[#1E3A5F] whitespace-nowrap">
                    Lihat SK
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Renewal history */}
        <div className="border-t border-[#E2E7EE] pt-5">
          <h3 className="text-xs font-medium text-[#64748B] mb-2.5">
            Riwayat Perpanjangan ({cert.renewalHistory.length})
          </h3>
          {cert.renewalHistory.length === 0 ? (
            <p className="text-xs text-[#64748B]">Belum ada riwayat perpanjangan tercatat.</p>
          ) : (
            <ul className="space-y-3">
              {cert.renewalHistory.map((h) => (
                <li
                  key={h.id}
                  className="text-xs border-b border-[#E2E7EE] pb-3 last:border-b-0 last:pb-0"
                >
                  <div className="flex items-center justify-between gap-2 font-mono text-[#0F172A] tabular-nums">
                    <span className="font-medium">{h.certificateNumber}</span>
                    <span className="text-[#64748B]">{formatDateID(h.renewedAt)}</span>
                  </div>
                  <div className="text-[11px] text-[#64748B] font-mono tabular-nums mt-0.5">
                    {formatDateID(h.previousExpiry)} → {formatDateID(h.newExpiry)}
                  </div>
                  {h.note && <div className="text-[#334155] mt-1">{h.note}</div>}
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Delete action */}
        <div className="border-t border-[#E2E7EE] pt-4 flex items-center justify-between">
          {confirmDelete ? (
            <div className="flex items-center gap-3 w-full justify-between">
              <span className="text-xs text-[#B91C1C]">Hapus catatan sertifikat ini?</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="px-3 py-1.5 text-xs text-[#475569] hover:text-[#0F172A]"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(cert.id)}
                  className="px-3 py-1.5 text-xs font-medium text-white bg-[#B91C1C] hover:bg-[#991B1B] rounded-md"
                >
                  Ya, Hapus
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="inline-flex items-center gap-1.5 text-xs text-[#64748B] hover:text-[#B91C1C] transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Hapus data sertifikasi</span>
            </button>
          )}
        </div>
      </div>
    </DrawerShell>
  );
}

/* ==================== SK ORGAN DETAIL DRAWER ==================== */

export function SKDetailDrawer({
  decree,
  data,
  organTemplates,
  onClose,
  onRenewSK,
  onUpdateAttachment,
  onPreviewAttachment,
  onAddMember,
  onRemoveMember,
  onOpenCert,
  onOpenEmployee,
}: {
  decree: AppDataState['decrees'][number];
  data: AppDataState;
  organTemplates: MasterOrganTemplate[];
  onClose: () => void;
  onRenewSK: (payload: {
    skId: string;
    newSkNumber: string;
    newIssueDate: string;
    newExpiryDate: string;
    attachment?: DocumentAttachment;
  }) => void;
  onUpdateAttachment: (skId: string, attachment: DocumentAttachment | undefined) => void;
  onPreviewAttachment: (decree: AppDataState['decrees'][number]) => void;
  onAddMember: (skId: string, member: Omit<SKMemberAssignment, 'id'>) => string | null;
  onRemoveMember: (skId: string, memberId: string) => void;
  onOpenCert: (certId: string) => void;
  onOpenEmployee: (employeeId: string) => void;
}) {
  const ev = evaluateSKDecree(decree, data.employees, data.schemes, data.certifications);
  const unit = data.units.find((u) => u.id === decree.unitId);
  const unitEmployees = data.employees.filter((e) => e.unitId === decree.unitId);

  const template = organTemplates.find(
    (t) => t.name.toLowerCase() === (decree.organType ?? decree.organName).toLowerCase()
  );

  const roleCounts = new Map<string, number>();
  for (const m of decree.members) {
    const k = m.roleTitle.toLowerCase();
    roleCounts.set(k, (roleCounts.get(k) ?? 0) + 1);
  }

  const firstAvailableRole = template?.roles.find(
    (r) => r.allowMultiple || (roleCounts.get(r.title.toLowerCase()) ?? 0) === 0
  );

  const [showRenewSK, setShowRenewSK] = useState(ev.skStatus === 'expired');
  const [newSkNumber, setNewSkNumber] = useState(decree.skNumber);
  const todayStr = toISODate(new Date());
  const [newIssueDate, setNewIssueDate] = useState(todayStr);
  const [newExpiryDate, setNewExpiryDate] = useState(addMonthsToDate(todayStr, 36));
  const [renewSkAttachment, setRenewSkAttachment] = useState<DocumentAttachment | undefined>(undefined);

  const [showAddMember, setShowAddMember] = useState(false);
  const [roleTitle, setRoleTitle] = useState(firstAvailableRole?.title ?? template?.roles[0]?.title ?? '');
  const [selectedEmpId, setSelectedEmpId] = useState(unitEmployees[0]?.id ?? '');
  const [selectedSchemeId, setSelectedSchemeId] = useState<string>('none');
  const [memberError, setMemberError] = useState<string | null>(null);

  const activeRoleRule = template?.roles.find(
    (r) => r.title.toLowerCase() === roleTitle.toLowerCase()
  );
  const existingInActiveRole = decree.members.filter(
    (m) => m.roleTitle.toLowerCase() === roleTitle.toLowerCase()
  );
  const activeRoleFull = Boolean(
    activeRoleRule && !activeRoleRule.allowMultiple && existingInActiveRole.length >= 1
  );
  const unitHeadEmployee = unit
    ? unitEmployees.find((e) => e.name.toLowerCase() === unit.headName.toLowerCase()) ?? null
    : null;

  // Live eligibility preview when assigning a member
  const previewCert =
    selectedSchemeId !== 'none' && selectedEmpId
      ? findBestCertification(selectedEmpId, selectedSchemeId, data.certifications)
      : undefined;
  const previewStatus = previewCert ? getValidityStatus(previewCert.expiryDate) : null;

  const handleRenewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSkNumber.trim() || !newExpiryDate) return;
    onRenewSK({
      skId: decree.id,
      newSkNumber: newSkNumber.trim(),
      newIssueDate,
      newExpiryDate,
      attachment: renewSkAttachment,
    });
    setRenewSkAttachment(undefined);
    setShowRenewSK(false);
  };

  const handleSelectRole = (nextRole: string) => {
    setRoleTitle(nextRole);
    setMemberError(null);
    const rule = template?.roles.find((r) => r.title.toLowerCase() === nextRole.toLowerCase());
    if (rule?.isUnitHead && unitHeadEmployee) {
      setSelectedEmpId(unitHeadEmployee.id);
    }
  };

  const handleOpenAssignSlot = (slotTitle: string) => {
    setRoleTitle(slotTitle);
    setMemberError(null);
    const rule = template?.roles.find((r) => r.title.toLowerCase() === slotTitle.toLowerCase());
    if (rule?.isUnitHead && unitHeadEmployee) {
      setSelectedEmpId(unitHeadEmployee.id);
    } else if (!unitEmployees.some((e) => e.id === selectedEmpId)) {
      setSelectedEmpId(unitEmployees[0]?.id ?? '');
    }
    setShowAddMember(true);
  };

  const handleAddMemberSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setMemberError(null);
    if (!roleTitle.trim() || !selectedEmpId) {
      setMemberError('Pilih jabatan dan karyawan terlebih dahulu.');
      return;
    }
    if (activeRoleFull) {
      setMemberError(`Jabatan ${roleTitle} hanya dapat diisi oleh 1 personel.`);
      return;
    }
    const err = onAddMember(decree.id, {
      roleTitle: roleTitle.trim(),
      employeeId: selectedEmpId,
      requiredSchemeId: selectedSchemeId === 'none' ? null : selectedSchemeId,
    });
    if (err) {
      setMemberError(err);
      return;
    }
    setSelectedSchemeId('none');
    setShowAddMember(false);
  };

  return (
    <DrawerShell title={decree.organName} subtitle={decree.skNumber} onClose={onClose}>
      <div className="space-y-6">
        {/* Status summary */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E2E7EE]">
          <div className="space-y-1">
            <SKComplianceText status={ev.complianceStatus} />
            <div className="text-xs text-[#64748B] font-mono tabular-nums">
              {ev.fulfilledRolesCount}/{ev.requiredRolesCount} syarat sertifikat · SK{' '}
              {formatDaysRemainingLabel(ev.skDaysRemaining)}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowRenewSK((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#1E3A5F] hover:bg-[#152B47] rounded-lg transition-colors whitespace-nowrap"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{showRenewSK ? 'Tutup' : 'Perbarui SK'}</span>
          </button>
        </div>

        {/* Inline Renew SK Form */}
        {showRenewSK && (
          <form
            onSubmit={handleRenewSubmit}
            className="bg-[#F6F8FA] border border-[#E2E7EE] rounded-lg p-4 space-y-3"
          >
            <h3 className="text-xs font-semibold text-[#0F172A]">
              Perbarui Nomor &amp; Masa Berlaku SK
            </h3>
            <div>
              <label className="block text-[11px] font-medium text-[#475569] mb-1">
                Nomor SK Baru
              </label>
              <input
                type="text"
                required
                value={newSkNumber}
                onChange={(e) => setNewSkNumber(e.target.value)}
                className="w-full px-3 py-1.5 text-xs font-mono bg-white border border-[#CBD3DE] rounded-md focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F]"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-[#475569] mb-1">
                  Tanggal Penetapan
                </label>
                <input
                  type="date"
                  required
                  value={newIssueDate}
                  onChange={(e) => setNewIssueDate(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs font-mono bg-white border border-[#CBD3DE] rounded-md"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[#475569] mb-1">
                  Berlaku Hingga
                </label>
                <input
                  type="date"
                  required
                  value={newExpiryDate}
                  onChange={(e) => setNewExpiryDate(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs font-mono bg-white border border-[#CBD3DE] rounded-md"
                />
              </div>
            </div>
            <DocumentUploadField
              label="Lampiran Dokumen SK Baru (opsional)"
              attachment={renewSkAttachment}
              onChange={setRenewSkAttachment}
              compact
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowRenewSK(false)}
                className="px-3 py-1.5 text-xs text-[#475569]"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-3.5 py-1.5 text-xs font-medium text-white bg-[#1E3A5F] hover:bg-[#152B47] rounded-md"
              >
                Simpan SK
              </button>
            </div>
          </form>
        )}

        {/* Decree details */}
        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-xs">
          <div>
            <dt className="text-[#64748B]">Unit Kerja</dt>
            <dd className="font-medium text-[#0F172A] mt-0.5">{unit?.name ?? '—'}</dd>
          </div>
          <div>
            <dt className="text-[#64748B]">Pejabat Penetap</dt>
            <dd className="font-medium text-[#0F172A] mt-0.5">{decree.issuedBy}</dd>
          </div>
          <div>
            <dt className="text-[#64748B]">Tanggal Penetapan</dt>
            <dd className="font-mono text-[#0F172A] tabular-nums mt-0.5">
              {formatDateID(decree.issueDate)}
            </dd>
          </div>
          <div>
            <dt className="text-[#64748B]">Berlaku Hingga</dt>
            <dd className="font-mono text-[#0F172A] tabular-nums mt-0.5">
              {formatDateID(decree.expiryDate)}
            </dd>
          </div>
          <div className="col-span-2">
            <dt className="text-[#64748B]">Dasar Hukum</dt>
            <dd className="text-[#334155] mt-0.5">{decree.legalBasis}</dd>
          </div>
          <div className="col-span-2">
            <dt className="text-[#64748B]">Ruang Lingkup</dt>
            <dd className="text-[#334155] mt-0.5 leading-relaxed">{decree.description}</dd>
          </div>
        </dl>

        {/* Lampiran Dokumen SK */}
        <div className="border-t border-[#E2E7EE] pt-5">
          <DocumentUploadField
            label="Lampiran Berkas SK Organ"
            attachment={decree.attachment}
            onChange={(next) => onUpdateAttachment(decree.id, next)}
            onPreview={decree.attachment ? () => onPreviewAttachment(decree) : undefined}
          />
        </div>

        {/* Members section */}
        <div className="border-t border-[#E2E7EE] pt-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-semibold text-[#0F172A]">
                Susunan Personel ({ev.memberEvaluations.length})
              </h3>
              <p className="text-[11px] text-[#64748B] mt-0.5">
                Khusus karyawan unit {unit?.name ?? '—'} ({unitEmployees.length} orang)
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setMemberError(null);
                if (!showAddMember) {
                  const nextRole =
                    template?.roles.find(
                      (r) => r.allowMultiple || (roleCounts.get(r.title.toLowerCase()) ?? 0) === 0
                    )?.title ?? roleTitle;
                  if (nextRole) handleSelectRole(nextRole);
                }
                setShowAddMember((v) => !v);
              }}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#1E3A5F] hover:underline shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{showAddMember ? 'Tutup Form' : 'Tambah Personel'}</span>
            </button>
          </div>

          {/* Master organ role slot coverage */}
          {template && (
            <div className="divide-y divide-[#E2E7EE] border border-[#E2E7EE] rounded-lg overflow-hidden bg-[#FAFBFD]">
              {template.roles.map((role) => {
                const count = roleCounts.get(role.title.toLowerCase()) ?? 0;
                const full = !role.allowMultiple && count >= 1;
                return (
                  <div
                    key={role.title}
                    className="px-3.5 py-2 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <span className="font-medium text-[#0F172A]">{role.title}</span>
                      <span className="text-[11px] text-[#64748B] ml-2">
                        {role.allowMultiple
                          ? 'Dapat >1 personel'
                          : role.isUnitHead
                            ? 'Kepala Unit Kerja · maks. 1'
                            : 'Maks. 1 personel'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2.5 shrink-0">
                      <span
                        className={`font-mono text-[11px] tabular-nums ${
                          count === 0 ? 'text-[#B45309]' : 'text-[#15803D] font-medium'
                        }`}
                      >
                        {role.allowMultiple ? `${count} personel` : `${count}/1`}
                      </span>
                      {!full && (
                        <button
                          type="button"
                          onClick={() => handleOpenAssignSlot(role.title)}
                          className="text-[11px] font-medium text-[#1E3A5F] hover:underline"
                        >
                          + Isi
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {showAddMember && (
            <form
              onSubmit={handleAddMemberSubmit}
              className="bg-[#F6F8FA] border border-[#E2E7EE] rounded-lg p-4 space-y-3"
            >
              <div>
                <label className="block text-[11px] font-medium text-[#475569] mb-1">
                  Jabatan / Peran dalam SK
                </label>
                {template ? (
                  <select
                    required
                    value={roleTitle}
                    onChange={(e) => handleSelectRole(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs bg-white border border-[#CBD3DE] rounded-md focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F]"
                  >
                    {template.roles.map((r) => {
                      const count = roleCounts.get(r.title.toLowerCase()) ?? 0;
                      const filled = !r.allowMultiple && count >= 1;
                      const ruleLabel = r.allowMultiple
                        ? 'dapat >1 personel'
                        : r.isUnitHead
                          ? 'Kepala Unit Kerja · maks. 1'
                          : 'maks. 1 personel';
                      return (
                        <option key={r.title} value={r.title} disabled={filled}>
                          {r.title} ({ruleLabel}{filled ? ' — sudah terisi' : ''})
                        </option>
                      );
                    })}
                  </select>
                ) : (
                  <input
                    type="text"
                    required
                    placeholder="cth. Anggota"
                    value={roleTitle}
                    onChange={(e) => setRoleTitle(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs bg-white border border-[#CBD3DE] rounded-md"
                  />
                )}
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="block text-[11px] font-medium text-[#475569]">
                    Pilih Karyawan ({unit?.name ?? '—'})
                  </label>
                  {activeRoleRule?.isUnitHead && unitHeadEmployee && (
                    <button
                      type="button"
                      onClick={() => setSelectedEmpId(unitHeadEmployee.id)}
                      className="text-[11px] font-medium text-[#1E3A5F] hover:underline"
                    >
                      Pilih Kepala Unit ({unitHeadEmployee.name})
                    </button>
                  )}
                </div>
                <EmployeeSearchSelect
                  employees={unitEmployees}
                  units={data.units}
                  value={selectedEmpId}
                  onChange={(id) => {
                    setSelectedEmpId(id);
                    setMemberError(null);
                  }}
                  placeholder={`Cari karyawan di ${unit?.name ?? 'unit ini'}...`}
                  compact
                />
                <p className="text-[10px] text-[#64748B]">
                  Tidak dapat lintas unit kerja · menampilkan {unitEmployees.length} karyawan dari{' '}
                  {unit?.name ?? 'unit ini'}.
                </p>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[#475569] mb-1">
                  Syarat Sertifikat Wajib (opsional)
                </label>
                <select
                  value={selectedSchemeId}
                  onChange={(e) => setSelectedSchemeId(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs bg-white border border-[#CBD3DE] rounded-md"
                >
                  <option value="none">Tidak disyaratkan</option>
                  {data.schemes.map((sch) => (
                    <option key={sch.id} value={sch.id}>
                      {sch.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Real-time competency validation feedback */}
              {selectedSchemeId !== 'none' && (
                <div className="text-xs pt-0.5 flex items-center gap-2">
                  {!previewCert && (
                    <span className="inline-flex items-center gap-1.5 text-[#B91C1C]">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>Karyawan ini belum memiliki sertifikat wajib tersebut.</span>
                    </span>
                  )}
                  {previewCert && previewStatus === 'expired' && (
                    <span className="inline-flex items-center gap-1.5 text-[#B91C1C]">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        Sertifikat ditemukan tetapi sudah kedaluwarsa ({formatDateID(previewCert.expiryDate)}).
                      </span>
                    </span>
                  )}
                  {previewCert && previewStatus !== 'expired' && (
                    <span className="inline-flex items-center gap-1.5 text-[#15803D]">
                      <span>
                        Memenuhi syarat · berlaku s.d. {formatDateID(previewCert.expiryDate)}.
                      </span>
                    </span>
                  )}
                </div>
              )}

              {memberError && (
                <p className="text-xs text-[#B91C1C] flex items-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{memberError}</span>
                </p>
              )}

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMemberError(null);
                    setShowAddMember(false);
                  }}
                  className="px-3 py-1.5 text-xs text-[#475569]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={activeRoleFull || unitEmployees.length === 0}
                  className="px-3.5 py-1.5 text-xs font-medium text-white bg-[#1E3A5F] hover:bg-[#152B47] disabled:opacity-50 rounded-md"
                >
                  Tambahkan ke SK
                </button>
              </div>
            </form>
          )}

          {ev.memberEvaluations.length === 0 ? (
            <div className="border border-dashed border-[#CBD3DE] rounded-lg px-4 py-6 text-center text-xs text-[#64748B]">
              Belum ada personel yang ditunjuk dalam SK ini.
            </div>
          ) : (
            <div className="divide-y divide-[#E2E7EE] border border-[#E2E7EE] rounded-lg overflow-hidden">
              {ev.memberEvaluations.map((m) => (
                <div key={m.assignment.id} className="p-3.5 bg-white space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#0F172A]">
                        {m.assignment.roleTitle}
                      </div>
                      {m.employee && (
                        <button
                          type="button"
                          onClick={() => onOpenEmployee(m.employee!.id)}
                          className="mt-1 flex items-center gap-2 text-left group"
                        >
                          <EmployeeAvatar
                            name={m.employee.name}
                            avatarUrl={m.employee.avatarUrl}
                            size="sm"
                          />
                          <div>
                            <div className="text-xs font-medium text-[#334155] group-hover:text-[#1E3A5F] group-hover:underline">
                              {m.employee.name}
                            </div>
                            <div className="text-[11px] font-mono text-[#64748B] tabular-nums">
                              {m.employee.nip}
                            </div>
                          </div>
                        </button>
                      )}
                      {m.isCrossUnit && (
                        <p className="mt-1 text-[11px] text-[#B91C1C]">
                          Pelanggaran: personel berasal dari unit kerja lain.
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <ValidityStatusText status={m.certStatus} compact />
                      <button
                        type="button"
                        onClick={() => onRemoveMember(decree.id, m.assignment.id)}
                        title="Hapus personel dari SK"
                        className="p-1 text-[#94A3B8] hover:text-[#B91C1C] transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {m.requiredScheme && (
                    <div className="pl-9 text-[11px] text-[#64748B] flex flex-wrap items-center justify-between gap-2">
                      <span>Syarat: {m.requiredScheme.name}</span>
                      {m.matchingCert ? (
                        <button
                          type="button"
                          onClick={() => onOpenCert(m.matchingCert!.id)}
                          className="font-mono text-[#1E3A5F] hover:underline tabular-nums inline-flex items-center gap-1.5"
                        >
                          <span>{formatDateID(m.matchingCert.expiryDate)}</span>
                          <span>·</span>
                          <DaysCountdownText days={m.daysRemaining} />
                        </button>
                      ) : (
                        <span className="text-[#B91C1C]">Sertifikat belum tercatat</span>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </DrawerShell>
  );
}

/* ==================== EMPLOYEE PROFILE DRAWER ==================== */

export function EmployeeDetailDrawer({
  employee,
  data,
  onClose,
  onUpdatePhoto,
  onOpenCert,
  onOpenSK,
  onAddCertForEmployee,
}: {
  employee: AppDataState['employees'][number];
  data: AppDataState;
  onClose: () => void;
  onUpdatePhoto: (employeeId: string, avatarUrl: string | undefined) => void;
  onOpenCert: (certId: string) => void;
  onOpenSK: (skId: string) => void;
  onAddCertForEmployee: (employeeId: string) => void;
}) {
  const photoInputRef = useRef<HTMLInputElement>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);

  const unit = data.units.find((u) => u.id === employee.unitId);
  const certs = data.certifications
    .filter((c) => c.employeeId === employee.id)
    .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate));

  const skRoles = data.decrees.flatMap((sk) => {
    const ev = evaluateSKDecree(sk, data.employees, data.schemes, data.certifications);
    return ev.memberEvaluations
      .filter((m) => m.assignment.employeeId === employee.id)
      .map((m) => ({ sk, evaluation: m }));
  });

  const handlePhotoFile = async (file: File | undefined) => {
    if (!file) return;
    setPhotoError(null);
    setPhotoBusy(true);
    try {
      const dataUrl = await readPhotoAsDataUrl(file);
      onUpdatePhoto(employee.id, dataUrl);
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : 'Gagal memuat foto.');
    } finally {
      setPhotoBusy(false);
      if (photoInputRef.current) photoInputRef.current.value = '';
    }
  };

  return (
    <DrawerShell
      title={employee.name}
      subtitle={`NIP ${employee.nip}`}
      onClose={onClose}
    >
      <div className="space-y-6">
        <div className="pb-5 border-b border-[#E2E7EE] space-y-3">
          <div className="flex items-center gap-4">
            <div className="relative group shrink-0">
              <EmployeeAvatar name={employee.name} avatarUrl={employee.avatarUrl} size="lg" />
              <button
                type="button"
                disabled={photoBusy}
                onClick={() => photoInputRef.current?.click()}
                title="Ubah foto karyawan"
                aria-label="Ubah foto karyawan"
                className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-white border border-[#CBD3DE] shadow-sm flex items-center justify-center text-[#334155] hover:text-[#1E3A5F] hover:border-[#1E3A5F] transition-colors"
              >
                <Camera className="w-3 h-3" />
              </button>
              <input
                ref={photoInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                onChange={(e) => handlePhotoFile(e.target.files?.[0])}
              />
            </div>

            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold text-[#0F172A]">{employee.position}</div>
              <div className="text-xs text-[#64748B] mt-0.5">
                {unit?.name ?? '—'} · {employee.grade}
                {employee.level ? ` (${employee.level})` : ''} · {employee.employmentStatus}
              </div>
              {(employee.email || employee.phone) && (
                <div className="text-xs text-[#475569] mt-1 font-mono truncate">
                  {[employee.email, employee.phone].filter(Boolean).join(' · ')}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 text-xs pl-16">
            <button
              type="button"
              disabled={photoBusy}
              onClick={() => photoInputRef.current?.click()}
              className="font-medium text-[#1E3A5F] hover:underline"
            >
              {photoBusy
                ? 'Memproses foto...'
                : employee.avatarUrl
                  ? 'Ganti foto profil'
                  : 'Unggah foto profil'}
            </button>
            {employee.avatarUrl && (
              <>
                <span className="text-[#CBD3DE]" aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => onUpdatePhoto(employee.id, undefined)}
                  className="text-[#64748B] hover:text-[#B91C1C]"
                >
                  Hapus foto
                </button>
              </>
            )}
          </div>
          {photoError && <p className="text-[11px] text-[#B91C1C] pl-16">{photoError}</p>}

          {/* Real CSV organizational & personal profile metadata */}
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-xs pt-3 border-t border-[#E2E7EE]">
            <div>
              <dt className="text-[#64748B]">Kelompok Unit Kerja</dt>
              <dd className="font-medium text-[#0F172A] mt-0.5">
                {employee.unitGroup ?? unit?.group ?? '—'}
              </dd>
            </div>
            <div>
              <dt className="text-[#64748B]">Fungsi Unit</dt>
              <dd className="font-medium text-[#0F172A] mt-0.5">
                {employee.unitFunction ?? unit?.unitFunction ?? '—'}
              </dd>
            </div>
            {employee.department && (
              <div className="col-span-2">
                <dt className="text-[#64748B]">Departemen / Divisi</dt>
                <dd className="font-medium text-[#0F172A] mt-0.5">{employee.department}</dd>
              </div>
            )}
            {employee.section && (
              <div className="col-span-2">
                <dt className="text-[#64748B]">Seksi / Area</dt>
                <dd className="font-medium text-[#0F172A] mt-0.5">{employee.section}</dd>
              </div>
            )}
            <div>
              <dt className="text-[#64748B]">Fungsi / Kelompok Jabatan</dt>
              <dd className="font-medium text-[#0F172A] mt-0.5">
                {[employee.jobFunction, employee.jobGroup].filter(Boolean).join(' · ') || '—'}
              </dd>
            </div>
            <div>
              <dt className="text-[#64748B]">Pendidikan</dt>
              <dd className="font-medium text-[#0F172A] mt-0.5">{employee.education || '—'}</dd>
            </div>
            <div>
              <dt className="text-[#64748B]">Tanggal Masuk Kerja</dt>
              <dd className="font-mono font-medium text-[#0F172A] tabular-nums mt-0.5">
                {employee.hireDate ? formatDateID(employee.hireDate) : '—'}
              </dd>
            </div>
            <div>
              <dt className="text-[#64748B]">Tanggal Lahir</dt>
              <dd className="font-mono font-medium text-[#0F172A] tabular-nums mt-0.5">
                {employee.birthDate ? formatDateID(employee.birthDate) : '—'}
              </dd>
            </div>
            {(employee.gender || employee.generation || employee.religion) && (
              <div className="col-span-2">
                <dt className="text-[#64748B]">Data Demografi</dt>
                <dd className="text-[#334155] mt-0.5">
                  {[employee.gender, employee.generation, employee.religion]
                    .filter(Boolean)
                    .join(' · ')}
                </dd>
              </div>
            )}
            {employee.recruitmentProgram && (
              <div>
                <dt className="text-[#64748B]">Program Penerimaan</dt>
                <dd className="font-medium text-[#0F172A] mt-0.5">
                  {employee.recruitmentProgram}
                </dd>
              </div>
            )}
            {employee.jobTitle && (
              <div>
                <dt className="text-[#64748B]">Job Family / Peran</dt>
                <dd className="font-medium text-[#0F172A] mt-0.5">{employee.jobTitle}</dd>
              </div>
            )}
          </dl>

          {employee.concurrentPositions && employee.concurrentPositions.length > 0 && (
            <div className="pt-3 border-t border-[#E2E7EE] space-y-2">
              <div className="text-xs font-semibold text-[#0F172A]">
                Jabatan Rangkap ({employee.concurrentPositions.length})
              </div>
              <div className="divide-y divide-[#E2E7EE] border border-[#E2E7EE] rounded-lg overflow-hidden bg-[#FAFBFD]">
                {employee.concurrentPositions.map((cp, idx) => (
                  <div key={idx} className="px-3.5 py-2.5 text-xs">
                    <div className="font-medium text-[#0F172A]">{cp.position}</div>
                    <div className="text-[11px] text-[#64748B] mt-0.5">
                      {cp.unitName} · {cp.grade}
                      {cp.level ? ` (${cp.level})` : ''}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Owned certifications */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs font-semibold text-[#0F172A]">
              Sertifikasi Dimiliki ({certs.length})
            </h3>
            <button
              type="button"
              onClick={() => onAddCertForEmployee(employee.id)}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#1E3A5F] hover:underline"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah Sertifikat</span>
            </button>
          </div>
          {certs.length === 0 ? (
            <p className="text-xs text-[#64748B]">
              Belum ada sertifikasi yang tercatat atas nama karyawan ini.
            </p>
          ) : (
            <div className="divide-y divide-[#E2E7EE] border border-[#E2E7EE] rounded-lg overflow-hidden">
              {certs.map((c) => {
                const scheme = data.schemes.find((s) => s.id === c.schemeId);
                const status = getValidityStatus(c.expiryDate);
                const days = getDaysRemaining(c.expiryDate);
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => onOpenCert(c.id)}
                    className="w-full px-4 py-3 text-left hover:bg-[#F8FAFC] transition-colors flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#0F172A]">
                        {scheme?.name ?? 'Sertifikasi'}
                      </div>
                      <div className="text-[11px] font-mono text-[#64748B] tabular-nums mt-0.5">
                        {c.certificateNumber} · {c.issuer}
                      </div>
                    </div>
                    <div className="text-right shrink-0 space-y-0.5">
                      <ValidityStatusText status={status} compact />
                      <div className="text-[11px] font-mono text-[#64748B] tabular-nums">
                        <DaysCountdownText days={days} />
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Assigned SK Organ roles */}
        <div className="border-t border-[#E2E7EE] pt-5">
          <h3 className="text-xs font-semibold text-[#0F172A] mb-3">
            Penugasan SK Organ Pengelola Unit ({skRoles.length})
          </h3>
          {skRoles.length === 0 ? (
            <p className="text-xs text-[#64748B]">
              Karyawan ini belum ditugaskan dalam SK organ pengelola unit.
            </p>
          ) : (
            <div className="divide-y divide-[#E2E7EE] border border-[#E2E7EE] rounded-lg overflow-hidden">
              {skRoles.map(({ sk, evaluation }) => (
                <button
                  key={`${sk.id}-${evaluation.assignment.id}`}
                  type="button"
                  onClick={() => onOpenSK(sk.id)}
                  className="w-full px-4 py-3 text-left hover:bg-[#F8FAFC] transition-colors flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#0F172A]">
                      {evaluation.assignment.roleTitle}
                    </div>
                    <div className="text-[11px] text-[#475569] mt-0.5">
                      {sk.organName}
                    </div>
                    <div className="text-[11px] font-mono text-[#64748B] tabular-nums mt-0.5">
                      {sk.skNumber}
                    </div>
                  </div>
                  <div className="shrink-0">
                    <ValidityStatusText status={evaluation.certStatus} compact />
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </DrawerShell>
  );
}
