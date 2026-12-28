import { useEffect } from 'react';
import { Award, Download, FileText, Printer, X } from 'lucide-react';
import {
  AppDataState,
  DocumentAttachment,
  EmployeeCertification,
  SKOrganDecree,
} from '../../types/monitoring';
import {
  evaluateSKDecree,
  formatDateID,
  getValidityLabel,
  getValidityStatus,
} from '../../utils/compliance';
import { formatFileSize, triggerDownloadDataUrl } from '../../utils/fileHelpers';

export type PreviewTarget =
  | {
      kind: 'cert';
      cert: EmployeeCertification;
      attachment: DocumentAttachment;
    }
  | {
      kind: 'sk';
      decree: SKOrganDecree;
      attachment: DocumentAttachment;
    };

export function DocumentPreviewModal({
  target,
  data,
  onClose,
}: {
  target: PreviewTarget;
  data: AppDataState;
  onClose: () => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const { attachment } = target;
  const hasRealFile = Boolean(attachment.dataUrl);
  const isPdf = attachment.mimeType === 'application/pdf';

  const handleDownload = () => {
    if (attachment.dataUrl) {
      triggerDownloadDataUrl(attachment.dataUrl, attachment.fileName);
    } else {
      window.print();
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div
        className="fixed inset-0 bg-[#0F172A]/45 backdrop-blur-[1px]"
        onClick={onClose}
      />
      <div className="relative z-10 w-full max-w-3xl max-h-[90vh] bg-white border border-[#E2E7EE] rounded-xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header bar */}
        <div className="px-5 py-3.5 border-b border-[#E2E7EE] flex items-center justify-between gap-4 shrink-0 bg-white">
          <div className="flex items-center gap-2.5 min-w-0">
            {target.kind === 'sk' ? (
              <FileText className="w-4 h-4 text-[#1E3A5F] shrink-0" />
            ) : (
              <Award className="w-4 h-4 text-[#1E3A5F] shrink-0" />
            )}
            <div className="min-w-0">
              <div className="text-sm font-semibold text-[#0F172A] truncate">
                {attachment.fileName}
              </div>
              <div className="text-[11px] font-mono text-[#64748B] tabular-nums">
                {formatFileSize(attachment.sizeBytes)} · Diunggah {formatDateID(attachment.uploadedAt)}
                {attachment.isSample && ' · Pratinjau simulasi'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1E3A5F] bg-[#EEF3F8] hover:bg-[#E1EAF3] rounded-md transition-colors whitespace-nowrap"
            >
              {hasRealFile ? (
                <>
                  <Download className="w-3.5 h-3.5" />
                  <span>Unduh File</span>
                </>
              ) : (
                <>
                  <Printer className="w-3.5 h-3.5" />
                  <span>Cetak / PDF</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup pratinjau dokumen"
              className="p-1.5 text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F4F8] rounded-md"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Viewer body */}
        <div className="flex-1 overflow-y-auto bg-[#F1F4F8] p-5 sm:p-8 flex justify-center">
          {hasRealFile ? (
            isPdf ? (
              <iframe
                src={attachment.dataUrl}
                title={attachment.fileName}
                className="w-full h-[68vh] bg-white rounded-lg border border-[#E2E7EE]"
              />
            ) : (
              <img
                src={attachment.dataUrl}
                alt={attachment.fileName}
                className="max-w-full max-h-[68vh] object-contain rounded-lg border border-[#E2E7EE] bg-white shadow-sm"
              />
            )
          ) : target.kind === 'cert' ? (
            <SampleCertificateSheet cert={target.cert} data={data} />
          ) : (
            <SampleSKDecreeSheet decree={target.decree} data={data} />
          )}
        </div>
      </div>
    </div>
  );
}

function SampleCertificateSheet({
  cert,
  data,
}: {
  cert: EmployeeCertification;
  data: AppDataState;
}) {
  const employee = data.employees.find((e) => e.id === cert.employeeId);
  const scheme = data.schemes.find((s) => s.id === cert.schemeId);
  const unit = data.units.find((u) => u.id === employee?.unitId);
  const status = getValidityStatus(cert.expiryDate);

  return (
    <article className="w-full max-w-[640px] bg-white border border-[#CBD3DE] shadow-sm rounded-sm p-8 sm:p-10 text-[#0F172A] relative">
      <div className="border border-[#1E3A5F]/25 p-6 sm:p-8 flex flex-col justify-between min-h-[420px]">
        <header className="text-center border-b border-[#E2E7EE] pb-5">
          <div className="text-[11px] font-medium tracking-[0.18em] text-[#64748B] uppercase">
            {cert.issuer}
          </div>
          <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-[#1E3A5F] mt-2">
            Sertifikat Kompetensi Keahlian
          </h3>
          <p className="font-mono text-xs text-[#475569] mt-2 tabular-nums">
            Nomor: {cert.certificateNumber}
          </p>
        </header>

        <div className="py-7 text-center space-y-4">
          <p className="text-xs text-[#64748B]">Diberikan kepada:</p>
          <div>
            <div className="text-xl font-bold text-[#0F172A]">
              {employee?.name ?? '—'}
            </div>
            <div className="text-xs text-[#475569] mt-1 font-mono tabular-nums">
              NIP {employee?.nip ?? '—'} · {unit?.name ?? '—'}
            </div>
          </div>

          <p className="text-xs text-[#64748B] pt-2">
            Telah memenuhi standar kualifikasi dan dinyatakan kompeten pada skema:
          </p>
          <div className="text-base sm:text-lg font-semibold text-[#1E3A5F]">
            {scheme?.name ?? 'Skema Sertifikasi'}
          </div>
          <div className="text-xs text-[#475569]">
            {scheme?.regulatoryBasis ?? 'Standar Kompetensi Kerja Nasional'}
            {cert.level ? ` · Tingkat ${cert.level}` : ''}
          </div>
        </div>

        <footer className="border-t border-[#E2E7EE] pt-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4 text-xs">
          <div className="space-y-1 font-mono text-[11px] text-[#475569] tabular-nums">
            <div>Diterbitkan: {formatDateID(cert.issueDate)}</div>
            <div>Berlaku s.d.: {formatDateID(cert.expiryDate)}</div>
            <div>Status Arsip: {getValidityLabel(status)}</div>
          </div>
          <div className="text-left sm:text-right">
            <div className="text-[11px] text-[#64748B]">Pejabat Penandatangan</div>
            <div className="font-semibold text-[#0F172A] mt-6">
              {cert.issuer}
            </div>
            <div className="text-[10px] text-[#64748B]">
              Dokumen contoh tampilan arsip digital
            </div>
          </div>
        </footer>
      </div>
    </article>
  );
}

function SampleSKDecreeSheet({
  decree,
  data,
}: {
  decree: SKOrganDecree;
  data: AppDataState;
}) {
  const unit = data.units.find((u) => u.id === decree.unitId);
  const ev = evaluateSKDecree(decree, data.employees, data.schemes, data.certifications);

  return (
    <article className="w-full max-w-[660px] bg-white border border-[#CBD3DE] shadow-sm rounded-sm p-8 sm:p-10 text-[#0F172A] space-y-5">
      <header className="text-center border-b-2 border-[#1E3A5F] pb-4">
        <div className="text-sm font-bold tracking-wide text-[#1E3A5F]">
          SURAT KEPUTUSAN
        </div>
        <div className="text-xs font-semibold text-[#334155] mt-1">
          {decree.issuedBy}
        </div>
        <div className="font-mono text-xs text-[#475569] mt-1.5 tabular-nums">
          Nomor: {decree.skNumber}
        </div>
      </header>

      <div className="text-center space-y-1">
        <div className="text-[11px] text-[#64748B] tracking-wider uppercase">
          Tentang Penetapan
        </div>
        <h3 className="text-base font-bold text-[#0F172A] leading-snug">
          {decree.organName}
        </h3>
        <div className="text-xs text-[#475569]">
          Unit Kerja: {unit?.name ?? '—'} ({unit?.location ?? '—'})
        </div>
      </div>

      <div className="space-y-3 text-xs leading-relaxed text-[#334155]">
        <div className="grid grid-cols-[110px_1fr] gap-2">
          <span className="font-semibold text-[#0F172A]">Dasar Hukum</span>
          <span>: {decree.legalBasis}</span>
        </div>
        <div className="grid grid-cols-[110px_1fr] gap-2">
          <span className="font-semibold text-[#0F172A]">Tugas Pokok</span>
          <span>: {decree.description}</span>
        </div>
        <div className="grid grid-cols-[110px_1fr] gap-2">
          <span className="font-semibold text-[#0F172A]">Masa Berlaku</span>
          <span className="font-mono tabular-nums">
            : {formatDateID(decree.issueDate)} s.d. {formatDateID(decree.expiryDate)}
          </span>
        </div>
      </div>

      <div className="pt-2">
        <div className="text-xs font-semibold text-[#0F172A] mb-2">
          Lampiran Susunan Personel
        </div>
        <table className="w-full text-left border-collapse border border-[#CBD3DE] text-[11px]">
          <thead>
            <tr className="bg-[#F1F4F8] text-[#334155]">
              <th className="py-2 px-2.5 border border-[#CBD3DE] w-8 text-center">No</th>
              <th className="py-2 px-2.5 border border-[#CBD3DE]">Jabatan dalam SK</th>
              <th className="py-2 px-2.5 border border-[#CBD3DE]">Nama / NIP</th>
              <th className="py-2 px-2.5 border border-[#CBD3DE]">Sertifikasi Wajib</th>
            </tr>
          </thead>
          <tbody>
            {ev.memberEvaluations.map((m, idx) => (
              <tr key={m.assignment.id}>
                <td className="py-1.5 px-2.5 border border-[#CBD3DE] text-center font-mono">
                  {idx + 1}
                </td>
                <td className="py-1.5 px-2.5 border border-[#CBD3DE] font-medium text-[#0F172A]">
                  {m.assignment.roleTitle}
                </td>
                <td className="py-1.5 px-2.5 border border-[#CBD3DE]">
                  <div>{m.employee?.name ?? '—'}</div>
                  <div className="font-mono text-[10px] text-[#64748B]">
                    {m.employee?.nip ?? ''}
                  </div>
                </td>
                <td className="py-1.5 px-2.5 border border-[#CBD3DE]">
                  {m.requiredScheme?.name ?? 'Tidak disyaratkan'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <footer className="pt-6 flex justify-end text-xs">
        <div className="text-center min-w-[200px]">
          <div className="text-[#64748B]">
            Ditetapkan tanggal {formatDateID(decree.issueDate)}
          </div>
          <div className="font-semibold text-[#0F172A] mt-10">
            {decree.issuedBy}
          </div>
          <div className="text-[10px] text-[#64748B] mt-0.5">
            Dokumen contoh tampilan arsip digital
          </div>
        </div>
      </footer>
    </article>
  );
}
