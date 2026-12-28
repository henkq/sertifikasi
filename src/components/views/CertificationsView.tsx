import { useMemo, useState } from 'react';
import { ArrowUpDown, Download, Paperclip, Plus, Search } from 'lucide-react';
import {
  AppDataState,
  CertFilterPreset,
  EmployeeCertification,
  ValidityStatus,
} from '../../types/monitoring';
import {
  exportToCSV,
  formatDateID,
  getDaysRemaining,
  getValidityLabel,
  getValidityStatus,
} from '../../utils/compliance';
import { EmployeeAvatar } from '../shared/EmployeeAvatar';
import {
  DaysCountdownText,
  ValidityStatusText,
} from '../shared/StatusIndicator';

type StatusTab = 'all' | 'expired' | 'critical' | 'warning' | 'expiring_90' | 'active';
type SortField = 'expiry' | 'name' | 'scheme';

interface CertificationsViewProps {
  data: AppDataState;
  initialPreset?: CertFilterPreset;
  onSelectCert: (certId: string) => void;
  onPreviewCertAttachment: (cert: EmployeeCertification) => void;
  onOpenNewCert: () => void;
}

export function CertificationsView({
  data,
  initialPreset,
  onSelectCert,
  onPreviewCertAttachment,
  onOpenNewCert,
}: CertificationsViewProps) {
  const [statusTab, setStatusTab] = useState<StatusTab>(initialPreset?.status ?? 'all');
  const [unitFilter, setUnitFilter] = useState<string>(initialPreset?.unitId ?? 'all');
  const [schemeFilter, setSchemeFilter] = useState<string>(initialPreset?.schemeId ?? 'all');
  const [search, setSearch] = useState<string>(initialPreset?.search ?? '');
  const [sortField, setSortField] = useState<SortField>('expiry');
  const [sortAsc, setSortAsc] = useState<boolean>(true);

  const enriched = useMemo(() => {
    return data.certifications.map((cert) => {
      const employee = data.employees.find((e) => e.id === cert.employeeId);
      const scheme = data.schemes.find((s) => s.id === cert.schemeId);
      const unit = data.units.find((u) => u.id === employee?.unitId);
      const days = getDaysRemaining(cert.expiryDate);
      const status = getValidityStatus(cert.expiryDate);
      const linkedSKCount = data.decrees.filter((sk) =>
        sk.members.some(
          (m) => m.employeeId === cert.employeeId && m.requiredSchemeId === cert.schemeId
        )
      ).length;

      return { cert, employee, scheme, unit, days, status, linkedSKCount };
    });
  }, [data]);

  const counts = useMemo(() => {
    const res = {
      all: enriched.length,
      expired: 0,
      critical: 0,
      warning: 0,
      expiring_90: 0,
      active: 0,
    };
    enriched.forEach((item) => {
      if (item.status === 'expired') res.expired++;
      if (item.status === 'critical') {
        res.critical++;
        res.expiring_90++;
      }
      if (item.status === 'warning') {
        res.warning++;
        res.expiring_90++;
      }
      if (item.status === 'active') res.active++;
    });
    return res;
  }, [enriched]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enriched
      .filter((item) => {
        if (statusTab === 'expiring_90') {
          if (item.status !== 'critical' && item.status !== 'warning') return false;
        } else if (statusTab !== 'all' && item.status !== (statusTab as ValidityStatus)) {
          return false;
        }

        if (unitFilter !== 'all' && item.unit?.id !== unitFilter) return false;
        if (schemeFilter !== 'all' && item.scheme?.id !== schemeFilter) return false;

        if (q) {
          const hay = [
            item.employee?.name,
            item.employee?.nip,
            item.scheme?.name,
            item.cert.certificateNumber,
            item.cert.issuer,
            item.unit?.name,
          ]
            .filter(Boolean)
            .join(' ')
            .toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        let cmp = 0;
        if (sortField === 'expiry') cmp = a.days - b.days;
        else if (sortField === 'name')
          cmp = (a.employee?.name ?? '').localeCompare(b.employee?.name ?? '');
        else if (sortField === 'scheme')
          cmp = (a.scheme?.name ?? '').localeCompare(b.scheme?.name ?? '');
        return sortAsc ? cmp : -cmp;
      });
  }, [enriched, statusTab, unitFilter, schemeFilter, search, sortField, sortAsc]);

  const handleSort = (field: SortField) => {
    if (sortField === field) setSortAsc(!sortAsc);
    else {
      setSortField(field);
      setSortAsc(true);
    }
  };

  const handleExport = () => {
    exportToCSV(
      'monitoring-sertifikasi-sertika.csv',
      [
        'NIP',
        'Nama Karyawan',
        'Unit Kerja',
        'Skema Sertifikasi',
        'No. Sertifikat',
        'Lembaga Penerbit',
        'Tanggal Terbit',
        'Tanggal Berakhir',
        'Sisa Hari',
        'Status',
        'Keterkaitan SK',
      ],
      filtered.map((item) => [
        item.employee?.nip ?? '',
        item.employee?.name ?? '',
        item.unit?.name ?? '',
        item.scheme?.name ?? '',
        item.cert.certificateNumber,
        item.cert.issuer,
        item.cert.issueDate,
        item.cert.expiryDate,
        item.days,
        getValidityLabel(item.status),
        item.linkedSKCount > 0 ? `${item.linkedSKCount} SK` : '-',
      ])
    );
  };

  const tabs: { id: StatusTab; label: string; count: number }[] = [
    { id: 'all', label: 'Semua', count: counts.all },
    { id: 'expired', label: 'Kedaluwarsa', count: counts.expired },
    { id: 'critical', label: 'Kritis ≤30 hr', count: counts.critical },
    { id: 'warning', label: 'Perhatian 31–90 hr', count: counts.warning },
    { id: 'active', label: 'Berlaku >90 hr', count: counts.active },
  ];

  return (
    <div className="space-y-5">
      {/* Segmented status filter bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div
          role="tablist"
          aria-label="Filter status masa berlaku sertifikasi"
          className="flex items-center gap-1 p-1 bg-[#EAEFF5] rounded-lg overflow-x-auto max-w-full"
        >
          {tabs.map((tab) => {
            const active =
              statusTab === tab.id ||
              (statusTab === 'expiring_90' && (tab.id === 'critical' || tab.id === 'warning'));
            const isExact = statusTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                aria-selected={isExact}
                type="button"
                onClick={() => setStatusTab(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                  active
                    ? 'bg-white text-[#0F172A] shadow-[0_1px_2px_rgba(15,23,42,0.06)]'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                <span>{tab.label}</span>
                <span className="font-mono text-[11px] text-[#64748B] tabular-nums">
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={handleExport}
          className="inline-flex items-center justify-center gap-2 px-3.5 py-2 text-xs font-medium text-[#334155] bg-white border border-[#CBD3DE] rounded-lg hover:bg-[#F8FAFC] transition-colors whitespace-nowrap shrink-0 self-start lg:self-auto"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Ekspor CSV</span>
        </button>
      </div>

      {/* Main Table Card */}
      <section className="bg-white border border-[#E2E7EE] rounded-xl overflow-hidden">
        {/* Filter Toolbar */}
        <div className="p-4 border-b border-[#E2E7EE] flex flex-col md:flex-row gap-3">
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama karyawan, NIP, skema, atau nomor sertifikat..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-[#F8FAFC] border border-[#E2E7EE] rounded-lg text-[#0F172A] placeholder:text-[#64748B] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F]"
            />
          </div>

          <div className="flex flex-wrap sm:flex-nowrap gap-3">
            <select
              aria-label="Filter unit kerja"
              value={unitFilter}
              onChange={(e) => setUnitFilter(e.target.value)}
              className="px-3 py-2 text-xs font-medium bg-[#F8FAFC] border border-[#E2E7EE] rounded-lg text-[#334155] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F]"
            >
              <option value="all">Semua Unit Kerja</option>
              {data.units.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter skema sertifikasi"
              value={schemeFilter}
              onChange={(e) => setSchemeFilter(e.target.value)}
              className="px-3 py-2 text-xs font-medium bg-[#F8FAFC] border border-[#E2E7EE] rounded-lg text-[#334155] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F] max-w-[220px]"
            >
              <option value="all">Semua Skema</option>
              {data.schemes.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* High-density grid */}
        {filtered.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <p className="text-sm font-medium text-[#0F172A]">
              {data.certifications.length === 0
                ? 'Belum ada data sertifikasi yang dicatat'
                : 'Tidak ada sertifikasi yang cocok dengan filter'}
            </p>
            <p className="text-xs text-[#64748B] mt-1">
              {data.certifications.length === 0
                ? 'Catat sertifikasi keahlian pertama untuk mulai memantau masa berlaku dan keterkaitan SK.'
                : 'Ubah kata kunci pencarian, pilih status lain, atau catat sertifikasi baru.'}
            </p>
            <div className="mt-5 flex items-center justify-center gap-3">
              {data.certifications.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setStatusTab('all');
                    setUnitFilter('all');
                    setSchemeFilter('all');
                    setSearch('');
                  }}
                  className="px-4 py-2 text-xs font-medium text-[#334155] border border-[#CBD3DE] rounded-lg hover:bg-[#F8FAFC]"
                >
                  Reset Filter
                </button>
              )}
              <button
                type="button"
                onClick={onOpenNewCert}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#1E3A5F] rounded-lg hover:bg-[#152B47]"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Catat Sertifikasi</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E7EE] bg-[#FAFBFD] text-xs font-medium text-[#64748B]">
                  <th className="py-3 pl-6 pr-3">
                    <button
                      type="button"
                      onClick={() => handleSort('name')}
                      className="inline-flex items-center gap-1 hover:text-[#0F172A]"
                    >
                      <span>Pemegang</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-3 px-3">
                    <button
                      type="button"
                      onClick={() => handleSort('scheme')}
                      className="inline-flex items-center gap-1 hover:text-[#0F172A]"
                    >
                      <span>Sertifikasi &amp; Lembaga</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-3 px-3">No. Sertifikat</th>
                  <th className="py-3 px-3">Unit Kerja</th>
                  <th className="py-3 px-3">
                    <button
                      type="button"
                      onClick={() => handleSort('expiry')}
                      className="inline-flex items-center gap-1 hover:text-[#0F172A]"
                    >
                      <span>Berakhir</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-3 px-3 text-right">Sisa</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3 text-center">Berkas</th>
                  <th className="py-3 pl-3 pr-6 text-right">Peran SK</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E7EE] text-sm">
                {filtered.map(({ cert, employee, scheme, unit, days, status, linkedSKCount }) => (
                  <tr
                    key={cert.id}
                    onClick={() => onSelectCert(cert.id)}
                    className="hover:bg-[#F8FAFC] cursor-pointer transition-colors"
                  >
                    <td className="py-3 pl-6 pr-3">
                      <div className="flex items-center gap-3 min-w-[180px]">
                        <EmployeeAvatar
                          name={employee?.name ?? '?'}
                          avatarUrl={employee?.avatarUrl}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <div className="text-[13px] font-medium text-[#0F172A] truncate">
                            {employee?.name ?? 'Tidak ditemukan'}
                          </div>
                          <div className="text-[11px] font-mono text-[#64748B] tabular-nums">
                            {employee?.nip ?? '—'}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      <div className="text-[13px] font-medium text-[#0F172A] whitespace-nowrap">
                        {scheme?.name ?? '—'}
                      </div>
                      <div className="text-[11px] text-[#64748B] whitespace-nowrap">
                        {cert.issuer}
                      </div>
                    </td>
                    <td className="py-3 px-3 font-mono text-xs text-[#334155] tabular-nums whitespace-nowrap">
                      {cert.certificateNumber}
                    </td>
                    <td className="py-3 px-3 text-xs text-[#475569] whitespace-nowrap">
                      {unit?.code ?? '—'}
                    </td>
                    <td className="py-3 px-3 font-mono text-xs text-[#334155] tabular-nums whitespace-nowrap">
                      {formatDateID(cert.expiryDate)}
                    </td>
                    <td className="py-3 px-3 text-right whitespace-nowrap">
                      <DaysCountdownText days={days} />
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <ValidityStatusText status={status} compact />
                    </td>
                    <td className="py-3 px-3 text-center whitespace-nowrap">
                      {cert.attachment ? (
                        <button
                          type="button"
                          title={`Pratinjau ${cert.attachment.fileName}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            onPreviewCertAttachment(cert);
                          }}
                          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-[#1E3A5F] hover:bg-[#EEF3F8] rounded-md transition-colors"
                        >
                          <Paperclip className="w-3.5 h-3.5 shrink-0" />
                          <span>Lihat</span>
                        </button>
                      ) : (
                        <span className="text-xs text-[#CBD3DE]">—</span>
                      )}
                    </td>
                    <td className="py-3 pl-3 pr-6 text-right font-mono text-xs text-[#475569] tabular-nums whitespace-nowrap">
                      {linkedSKCount > 0 ? `${linkedSKCount} SK` : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="px-6 py-3 border-t border-[#E2E7EE] bg-[#FAFBFD] flex items-center justify-between text-xs text-[#64748B]">
          <span className="tabular-nums">
            Menampilkan {filtered.length} dari {data.certifications.length} sertifikasi
          </span>
          <span>Klik baris untuk melihat detail atau memperpanjang masa berlaku</span>
        </div>
      </section>
    </div>
  );
}
