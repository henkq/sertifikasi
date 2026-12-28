import { useRef, useState } from 'react';
import { Eye, FileText, Trash2, Upload } from 'lucide-react';
import { DocumentAttachment } from '../../types/monitoring';
import { formatDateID } from '../../utils/compliance';
import { formatFileSize, readFileAsAttachment } from '../../utils/fileHelpers';

interface DocumentUploadFieldProps {
  label: string;
  helperText?: string;
  attachment?: DocumentAttachment;
  onChange: (next: DocumentAttachment | undefined) => void;
  onPreview?: () => void;
  compact?: boolean;
}

export function DocumentUploadField({
  label,
  helperText = 'Format PDF, JPG, atau PNG (maks. 2 MB)',
  attachment,
  onChange,
  onPreview,
  compact = false,
}: DocumentUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleFileSelected = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setBusy(true);
    try {
      const next = await readFileAsAttachment(file);
      onChange(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat lampiran.');
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-[#334155]">{label}</span>
        {attachment?.isSample && (
          <span className="text-[11px] text-[#64748B]">Dokumen simulasi</span>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="application/pdf,image/jpeg,image/png,image/webp"
        className="sr-only"
        onChange={(e) => handleFileSelected(e.target.files?.[0])}
      />

      {attachment ? (
        <div className="border border-[#E2E7EE] rounded-lg bg-[#FAFBFD] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <FileText className="w-4 h-4 text-[#1E3A5F] mt-0.5 shrink-0" />
            <div className="min-w-0">
              <div className="text-xs font-medium text-[#0F172A] truncate">
                {attachment.fileName}
              </div>
              <div className="text-[11px] font-mono text-[#64748B] tabular-nums mt-0.5">
                {formatFileSize(attachment.sizeBytes)} · Diunggah {formatDateID(attachment.uploadedAt)}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0 pl-6 sm:pl-0">
            {onPreview && (
              <button
                type="button"
                onClick={onPreview}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#1E3A5F] bg-white border border-[#CBD3DE] rounded-md hover:bg-[#EEF3F8] transition-colors whitespace-nowrap"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Pratinjau</span>
              </button>
            )}
            <button
              type="button"
              disabled={busy}
              onClick={() => inputRef.current?.click()}
              className="px-2.5 py-1.5 text-xs font-medium text-[#334155] bg-white border border-[#CBD3DE] rounded-md hover:bg-[#F1F4F8] transition-colors whitespace-nowrap"
            >
              {busy ? 'Memuat...' : 'Ganti'}
            </button>
            <button
              type="button"
              aria-label="Hapus lampiran"
              onClick={() => {
                setError(null);
                onChange(undefined);
              }}
              className="p-1.5 text-[#64748B] hover:text-[#B91C1C] hover:bg-white rounded-md transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
          className={`w-full border border-dashed border-[#CBD3DE] hover:border-[#1E3A5F] bg-[#FAFBFD] hover:bg-[#F1F5F9] rounded-lg transition-colors flex items-center justify-center gap-2 text-xs text-[#475569] hover:text-[#1E3A5F] ${
            compact ? 'py-2.5 px-3' : 'py-4 px-4 flex-col gap-1'
          }`}
        >
          <Upload className="w-4 h-4 shrink-0" />
          <span className="font-medium">
            {busy ? 'Mengunggah dokumen...' : 'Pilih file lampiran'}
          </span>
          {!compact && <span className="text-[11px] text-[#64748B]">{helperText}</span>}
        </button>
      )}

      {error && <p className="text-[11px] text-[#B91C1C]">{error}</p>}
    </div>
  );
}
