import { useEffect, useRef, useState } from 'react';
import { Camera, X } from 'lucide-react';
import {
  AppDataState,
  DocumentAttachment,
  Employee,
  EmployeeCertification,
  EmploymentStatus,
  MasterOrganTemplate,
  SKMemberAssignment,
  SKOrganDecree,
} from '../../types/monitoring';
import { addMonthsToDate, toISODate } from '../../utils/compliance';
import { readPhotoAsDataUrl } from '../../utils/fileHelpers';
import { DocumentUploadField } from '../shared/DocumentUploadField';
import { EmployeeAvatar } from '../shared/EmployeeAvatar';
import { EmployeeSearchSelect } from '../shared/EmployeeSearchSelect';

function ModalShell({
  title,
  onClose,
  wide = false,
  children,
}: {
  title: string;
  onClose: () => void;
  wide?: boolean;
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
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div
        className="fixed inset-0 bg-[#0F172A]/30 backdrop-blur-[1px]"
        onClick={onClose}
      />
      <div
        className={`relative z-10 w-full ${wide ? 'max-w-2xl' : 'max-w-lg'} bg-white border border-[#E2E7EE] rounded-xl shadow-xl overflow-hidden`}
      >
        <div className="px-6 py-4 border-b border-[#E2E7EE] flex items-center justify-between">
          <h2 className="text-base font-semibold text-[#0F172A]">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog"
            className="p-1.5 text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F4F8] rounded-md"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="px-6 py-5 max-h-[80vh] overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

/* ==================== CREATE CERTIFICATION MODAL ==================== */

export function NewCertificationModal({
  data,
  defaultEmployeeId,
  onClose,
  onCreate,
}: {
  data: AppDataState;
  defaultEmployeeId?: string;
  onClose: () => void;
  onCreate: (cert: Omit<EmployeeCertification, 'id' | 'renewalHistory'>) => void;
}) {
  const todayStr = toISODate(new Date());
  const [employeeId, setEmployeeId] = useState(defaultEmployeeId ?? data.employees[0]?.id ?? '');
  const [schemeId, setSchemeId] = useState(data.schemes[0]?.id ?? '');
  const defaultScheme = data.schemes.find((s) => s.id === schemeId);
  const [certificateNumber, setCertificateNumber] = useState('');
  const [issuer, setIssuer] = useState(defaultScheme?.defaultIssuer ?? '');
  const [issueDate, setIssueDate] = useState(todayStr);
  const [expiryDate, setExpiryDate] = useState(
    addMonthsToDate(todayStr, defaultScheme?.validityMonths ?? 36)
  );
  const [notes, setNotes] = useState('');
  const [attachment, setAttachment] = useState<DocumentAttachment | undefined>(undefined);

  const handleSchemeChange = (id: string) => {
    setSchemeId(id);
    const s = data.schemes.find((x) => x.id === id);
    if (s) {
      setIssuer(s.defaultIssuer);
      setExpiryDate(addMonthsToDate(issueDate, s.validityMonths));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!employeeId || !schemeId || !certificateNumber.trim()) return;
    onCreate({
      employeeId,
      schemeId,
      certificateNumber: certificateNumber.trim(),
      issuer: issuer.trim() || 'Lembaga Sertifikasi',
      issueDate,
      expiryDate,
      notes: notes.trim() || undefined,
      attachment,
    });
    onClose();
  };

  return (
    <ModalShell title="Catat Sertifikasi Karyawan" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-[#334155] mb-1">
            Nama Karyawan
          </label>
          <EmployeeSearchSelect
            employees={data.employees}
            units={data.units}
            value={employeeId}
            onChange={setEmployeeId}
            placeholder="Cari nama atau NPP karyawan..."
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-[#334155] mb-1">
            Skema Sertifikasi Keahlian
          </label>
          <select
            required
            value={schemeId}
            onChange={(e) => handleSchemeChange(e.target.value)}
            className="w-full px-3 py-2 text-sm bg-white border border-[#CBD3DE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F]"
          >
            {data.schemes.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.code})
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-[#334155] mb-1">
              Nomor Sertifikat
            </label>
            <input
              type="text"
              required
              placeholder="cth. KEP.512/BINWASK3/2026"
              value={certificateNumber}
              onChange={(e) => setCertificateNumber(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono bg-white border border-[#CBD3DE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#334155] mb-1">
              Lembaga Penerbit
            </label>
            <input
              type="text"
              required
              value={issuer}
              onChange={(e) => setIssuer(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-[#CBD3DE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F]"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-[#334155] mb-1">
              Tanggal Terbit
            </label>
            <input
              type="date"
              required
              value={issueDate}
              onChange={(e) => setIssueDate(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono bg-white border border-[#CBD3DE] rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#334155] mb-1">
              Tanggal Berakhir
            </label>
            <input
              type="date"
              required
              value={expiryDate}
              onChange={(e) => setExpiryDate(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono bg-white border border-[#CBD3DE] rounded-lg"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#334155] mb-1">
            Catatan (opsional)
          </label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Catatan pelaksanaan asesmen atau nomor registrasi..."
            className="w-full px-3 py-2 text-sm bg-white border border-[#CBD3DE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F]"
          />
        </div>

        <DocumentUploadField
          label="Lampiran Sertifikat (opsional)"
          attachment={attachment}
          onChange={setAttachment}
          compact
        />

        <div className="pt-2 flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-[#475569] hover:text-[#0F172A]"
          >
            Batal
          </button>
          <button
            type="submit"
            className="px-4 py-2 text-xs font-medium text-white bg-[#1E3A5F] hover:bg-[#152B47] rounded-lg"
          >
            Simpan Sertifikasi
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

/* ==================== CREATE EMPLOYEE MODAL ==================== */

export function NewEmployeeModal({
  data,
  onClose,
  onCreate,
}: {
  data: AppDataState;
  onClose: () => void;
  onCreate: (emp: Omit<Employee, 'id'>) => void;
}) {
  const [name, setName] = useState('');
  const [nip, setNip] = useState('');
  const [position, setPosition] = useState('');
  const [grade, setGrade] = useState('BOD-5');
  const [unitId, setUnitId] = useState(data.units[0]?.id ?? '');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [employmentStatus, setEmploymentStatus] = useState<EmploymentStatus>('PKWTT');
  const [avatarUrl, setAvatarUrl] = useState<string | undefined>(undefined);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const photoRef = useRef<HTMLInputElement>(null);

  const handlePhotoChange = async (file: File | undefined) => {
    if (!file) return;
    setPhotoError(null);
    try {
      const url = await readPhotoAsDataUrl(file);
      setAvatarUrl(url);
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : 'Gagal membaca foto.');
    } finally {
      if (photoRef.current) photoRef.current.value = '';
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !nip.trim() || !position.trim()) return;
    const selectedUnit = data.units.find((u) => u.id === unitId);
    onCreate({
      name: name.trim(),
      nip: nip.trim(),
      position: position.trim(),
      grade: grade.trim() || '—',
      unitId,
      unitGroup: selectedUnit?.group,
      unitFunction: selectedUnit?.unitFunction,
      email: email.trim(),
      phone: phone.trim(),
      employmentStatus,
      avatarUrl,
    });
    onClose();
  };

  return (
    <ModalShell title="Tambah Data Karyawan" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Foto Profil Karyawan */}
        <div className="flex items-center gap-4 pb-3 border-b border-[#E2E7EE]">
          <EmployeeAvatar name={name || 'Karyawan'} avatarUrl={avatarUrl} size="lg" />
          <div className="space-y-1">
            <div className="text-xs font-medium text-[#334155]">Foto Karyawan (opsional)</div>
            <div className="flex items-center gap-2.5 text-xs">
              <button
                type="button"
                onClick={() => photoRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 font-medium text-[#1E3A5F] bg-[#EEF3F8] hover:bg-[#E1EAF3] rounded-md transition-colors"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>{avatarUrl ? 'Ganti Foto' : 'Unggah Foto'}</span>
              </button>
              {avatarUrl && (
                <button
                  type="button"
                  onClick={() => setAvatarUrl(undefined)}
                  className="text-[#64748B] hover:text-[#B91C1C]"
                >
                  Hapus
                </button>
              )}
            </div>
            {photoError && <p className="text-[11px] text-[#B91C1C]">{photoError}</p>}
            <input
              ref={photoRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              onChange={(e) => handlePhotoChange(e.target.files?.[0])}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-[#334155] mb-1">
              Nama Lengkap
            </label>
            <input
              type="text"
              required
              placeholder="cth. Rizky Pratama"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-[#CBD3DE] rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#334155] mb-1">
              NPP / ID Karyawan
            </label>
            <input
              type="text"
              required
              placeholder="cth. 12345"
              value={nip}
              onChange={(e) => setNip(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono bg-white border border-[#CBD3DE] rounded-lg"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#334155] mb-1">
            Jabatan
          </label>
          <input
            type="text"
            required
            placeholder="cth. Engineer K3 Operasional"
            value={position}
            onChange={(e) => setPosition(e.target.value)}
            className="w-full px-3 py-2 text-sm bg-white border border-[#CBD3DE] rounded-lg"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-[#334155] mb-1">
              Unit Kerja
            </label>
            <select
              value={unitId}
              onChange={(e) => setUnitId(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-[#CBD3DE] rounded-lg"
            >
              {data.units.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#334155] mb-1">
              Status Kepegawaian
            </label>
            <select
              value={employmentStatus}
              onChange={(e) => setEmploymentStatus(e.target.value as EmploymentStatus)}
              className="w-full px-3 py-2 text-sm bg-white border border-[#CBD3DE] rounded-lg"
            >
              <option value="PKWTT">PKWTT</option>
              <option value="PKWT">PKWT</option>
              <option value="Perbantuan AP">Perbantuan AP</option>
              <option value="Komite">Komite</option>
              <option value="Direksi">Direksi</option>
              <option value="Komisaris">Komisaris</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-medium text-[#334155] mb-1">
              Grade
            </label>
            <input
              type="text"
              value={grade}
              onChange={(e) => setGrade(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-[#CBD3DE] rounded-lg"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[#334155] mb-1">
              Email Kantor (opsional)
            </label>
            <input
              type="email"
              placeholder="nama@perusahaan.co.id"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-[#CBD3DE] rounded-lg"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#334155] mb-1">
            No. Telepon (opsional)
          </label>
          <input
            type="text"
            placeholder="0812-xxxx-xxxx"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="w-full px-3 py-2 text-sm font-mono bg-white border border-[#CBD3DE] rounded-lg"
          />
        </div>

        <div className="pt-2 flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-[#475569]"
          >
            Batal
          </button>
          <button
            type="submit"
            className="px-4 py-2 text-xs font-medium text-white bg-[#1E3A5F] hover:bg-[#152B47] rounded-lg"
          >
            Simpan Karyawan
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

/* ==================== CREATE SK ORGAN MODAL ==================== */

export function NewSKModal({
  data,
  organTemplates,
  onClose,
  onCreate,
}: {
  data: AppDataState;
  organTemplates: MasterOrganTemplate[];
  onClose: () => void;
  onCreate: (sk: Omit<SKOrganDecree, 'id' | 'lastUpdated'>) => void;
}) {
  const todayStr = toISODate(new Date());
  const defaultTemplate = organTemplates[0]?.name ?? '';
  const defaultUnitId = data.units[0]?.id ?? '';

  const buildInitialAssignments = (nextOrganType: string, nextUnitId: string): Record<string, string[]> => {
    const tpl = organTemplates.find((t) => t.name === nextOrganType);
    const unit = data.units.find((u) => u.id === nextUnitId);
    const emps = data.employees.filter((e) => e.unitId === nextUnitId);
    const headEmp = unit
      ? emps.find((e) => e.name.toLowerCase() === unit.headName.toLowerCase()) ?? null
      : null;

    const map: Record<string, string[]> = {};
    if (tpl) {
      for (const role of tpl.roles) {
        map[role.title] = role.isUnitHead && headEmp ? [headEmp.id] : [];
      }
    }
    return map;
  };

  const [skNumber, setSkNumber] = useState('');
  const [organType, setOrganType] = useState(defaultTemplate);
  const [unitId, setUnitId] = useState(defaultUnitId);
  const [roleAssignments, setRoleAssignments] = useState<Record<string, string[]>>(() =>
    buildInitialAssignments(defaultTemplate, defaultUnitId)
  );
  const [issuedBy, setIssuedBy] = useState('Direktur Utama');
  const [issueDate, setIssueDate] = useState(todayStr);
  const [expiryDate, setExpiryDate] = useState(addMonthsToDate(todayStr, 36));
  const [legalBasis, setLegalBasis] = useState('');
  const [description, setDescription] = useState('');
  const [attachment, setAttachment] = useState<DocumentAttachment | undefined>(undefined);

  const activeTemplate = organTemplates.find((t) => t.name === organType);
  const selectedUnit = data.units.find((u) => u.id === unitId);
  const unitEmployees = data.employees.filter((e) => e.unitId === unitId);
  const unitEmployeeMap = new Map(unitEmployees.map((e) => [e.id, e]));
  const unitHeadEmployee = selectedUnit
    ? unitEmployees.find(
        (e) => e.name.toLowerCase() === selectedUnit.headName.toLowerCase()
      ) ?? null
    : null;

  const handleOrganChange = (nextOrgan: string) => {
    setOrganType(nextOrgan);
    setRoleAssignments(buildInitialAssignments(nextOrgan, unitId));
  };

  const handleUnitChange = (nextUnit: string) => {
    setUnitId(nextUnit);
    setRoleAssignments(buildInitialAssignments(organType, nextUnit));
  };

  const handleSetSingleEmployee = (roleTitle: string, employeeId: string) => {
    setRoleAssignments((prev) => ({
      ...prev,
      [roleTitle]: employeeId ? [employeeId] : [],
    }));
  };

  const handleAddMultiEmployee = (roleTitle: string, employeeId: string) => {
    if (!employeeId) return;
    setRoleAssignments((prev) => {
      const current = prev[roleTitle] ?? [];
      if (current.includes(employeeId)) return prev;
      return {
        ...prev,
        [roleTitle]: [...current, employeeId],
      };
    });
  };

  const handleRemoveEmployee = (roleTitle: string, employeeId: string) => {
    setRoleAssignments((prev) => ({
      ...prev,
      [roleTitle]: (prev[roleTitle] ?? []).filter((id) => id !== employeeId),
    }));
  };

  const totalAssigned = Object.values(roleAssignments).reduce((acc, list) => acc + list.length, 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!skNumber.trim() || !organType || !unitId) return;

    const initialMembers: SKMemberAssignment[] = [];
    const now = Date.now();
    let seq = 0;

    if (activeTemplate) {
      for (const role of activeTemplate.roles) {
        const ids = roleAssignments[role.title] ?? [];
        const limitedIds = role.allowMultiple ? ids : ids.slice(0, 1);
        for (const empId of limitedIds) {
          // Strict same-unit guard
          if (!unitEmployeeMap.has(empId)) continue;
          initialMembers.push({
            id: `m-${now}-${seq++}`,
            roleTitle: role.title,
            employeeId: empId,
            requiredSchemeId: null,
            appointedNote: role.isUnitHead ? 'Kepala Unit Kerja' : undefined,
          });
        }
      }
    }

    onCreate({
      skNumber: skNumber.trim(),
      organName: organType,
      organType,
      unitId,
      issuedBy: issuedBy.trim() || 'Direktur Utama',
      issueDate,
      expiryDate,
      legalBasis: legalBasis.trim() || 'Kebijakan Tata Kelola Internal',
      description:
        description.trim() ||
        `${organType} pada unit kerja ${selectedUnit?.name ?? '—'}.`,
      attachment,
      members: initialMembers,
    });
    onClose();
  };

  return (
    <ModalShell title="Terbitkan SK Organ Pengelola Unit" onClose={onClose} wide>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-[#334155] mb-1">
            Jenis Organ SK (Master Organ)
          </label>
          <select
            required
            value={organType}
            onChange={(e) => handleOrganChange(e.target.value)}
            className="w-full px-3 py-2 text-sm bg-white border border-[#CBD3DE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F]"
          >
            {organTemplates.map((t) => (
              <option key={t.name} value={t.name}>
                {t.name}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-[#334155] mb-1">
              Nomor SK
            </label>
            <input
              type="text"
              required
              placeholder="SK-088/DIR-OPS/XII/2026"
              value={skNumber}
              onChange={(e) => setSkNumber(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono bg-white border border-[#CBD3DE] rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#334155] mb-1">
              Unit Kerja
            </label>
            <select
              required
              value={unitId}
              onChange={(e) => handleUnitChange(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-[#CBD3DE] rounded-lg"
            >
              {data.units.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Per-role employee assignment strictly scoped to selected unit */}
        {activeTemplate && (
          <div className="bg-[#F6F8FA] border border-[#E2E7EE] rounded-lg p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <div className="font-semibold text-[#0F172A]">
                  Struktur Jabatan &amp; Pilihan Karyawan — {activeTemplate.name}
                </div>
                <div className="text-[11px] text-[#64748B] mt-0.5">
                  Hanya menampilkan karyawan dari{' '}
                  <span className="font-medium text-[#334155]">
                    {selectedUnit?.name ?? 'unit terpilih'}
                  </span>{' '}
                  ({unitEmployees.length} orang, tidak dapat lintas unit).
                </div>
              </div>
              <span className="text-[11px] font-mono text-[#334155] tabular-nums">
                {totalAssigned} dipilih
              </span>
            </div>

            <div className="space-y-3 pt-1">
              {activeTemplate.roles.map((role) => {
                const assignedIds = roleAssignments[role.title] ?? [];
                const availableMultiEmployees = unitEmployees.filter(
                  (e) => !assignedIds.includes(e.id)
                );

                return (
                  <div
                    key={role.title}
                    className="bg-white border border-[#E2E7EE] rounded-lg p-3 space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-xs">
                        <span className="font-semibold text-[#0F172A]">{role.title}</span>
                        <span className="text-[11px] text-[#64748B] ml-2">
                          {role.allowMultiple
                            ? 'Dapat lebih dari 1 personel'
                            : role.isUnitHead
                              ? '1 personel · Kepala Unit Kerja'
                              : 'Maks. 1 personel'}
                        </span>
                      </div>

                      {!role.allowMultiple && assignedIds.length > 0 && (
                        <button
                          type="button"
                          onClick={() => handleSetSingleEmployee(role.title, '')}
                          className="text-[11px] text-[#64748B] hover:text-[#B91C1C]"
                        >
                          Kosongkan
                        </button>
                      )}

                      {role.isUnitHead &&
                        unitHeadEmployee &&
                        assignedIds[0] !== unitHeadEmployee.id && (
                          <button
                            type="button"
                            onClick={() =>
                              handleSetSingleEmployee(role.title, unitHeadEmployee.id)
                            }
                            className="text-[11px] font-medium text-[#1E3A5F] hover:underline"
                          >
                            Pilih Kepala Unit ({unitHeadEmployee.name})
                          </button>
                        )}
                    </div>

                    {role.allowMultiple ? (
                      <div className="space-y-2">
                        {assignedIds.length > 0 && (
                          <div className="divide-y divide-[#E2E7EE] border border-[#E2E7EE] rounded-md overflow-hidden">
                            {assignedIds.map((empId) => {
                              const emp = unitEmployeeMap.get(empId);
                              if (!emp) return null;
                              return (
                                <div
                                  key={empId}
                                  className="px-2.5 py-1.5 flex items-center justify-between gap-2 text-xs bg-[#FAFBFD]"
                                >
                                  <div className="min-w-0 truncate">
                                    <span className="font-medium text-[#0F172A]">
                                      {emp.name}
                                    </span>
                                    <span className="font-mono text-[11px] text-[#64748B] ml-1.5 tabular-nums">
                                      {emp.nip}
                                    </span>
                                  </div>
                                  <button
                                    type="button"
                                    aria-label={`Hapus ${emp.name} dari ${role.title}`}
                                    onClick={() => handleRemoveEmployee(role.title, empId)}
                                    className="p-0.5 text-[#94A3B8] hover:text-[#B91C1C] shrink-0"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        )}

                        <EmployeeSearchSelect
                          employees={availableMultiEmployees}
                          units={data.units}
                          value=""
                          onChange={(empId) => handleAddMultiEmployee(role.title, empId)}
                          placeholder={`+ Tambah personel ${role.title}...`}
                          compact
                        />
                      </div>
                    ) : (
                      <EmployeeSearchSelect
                        employees={unitEmployees}
                        units={data.units}
                        value={assignedIds[0] ?? ''}
                        onChange={(empId) => handleSetSingleEmployee(role.title, empId)}
                        placeholder={`Pilih 1 personel untuk ${role.title}...`}
                        compact
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-[#334155] mb-1">
              Tanggal Penetapan
            </label>
            <input
              type="date"
              required
              value={issueDate}
              onChange={(e) => setIssueDate(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono bg-white border border-[#CBD3DE] rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#334155] mb-1">
              Berlaku Hingga
            </label>
            <input
              type="date"
              required
              value={expiryDate}
              onChange={(e) => setExpiryDate(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono bg-white border border-[#CBD3DE] rounded-lg"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-[#334155] mb-1">
              Pejabat Penetap
            </label>
            <input
              type="text"
              value={issuedBy}
              onChange={(e) => setIssuedBy(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-[#CBD3DE] rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#334155] mb-1">
              Dasar Hukum
            </label>
            <input
              type="text"
              placeholder="cth. Pedoman Tata Kelola"
              value={legalBasis}
              onChange={(e) => setLegalBasis(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-[#CBD3DE] rounded-lg"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#334155] mb-1">
            Ruang Lingkup &amp; Tugas (opsional)
          </label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Jelaskan tugas utama organ pengelola unit..."
            className="w-full px-3 py-2 text-sm bg-white border border-[#CBD3DE] rounded-lg"
          />
        </div>

        <DocumentUploadField
          label="Lampiran Berkas SK Organ (opsional)"
          attachment={attachment}
          onChange={setAttachment}
          compact
        />

        <div className="pt-2 flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-[#475569]"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={!organType || !unitId}
            className="px-4 py-2 text-xs font-medium text-white bg-[#1E3A5F] hover:bg-[#152B47] disabled:opacity-50 rounded-lg"
          >
            Terbitkan SK
          </button>
        </div>
      </form>
    </ModalShell>
  );
}
