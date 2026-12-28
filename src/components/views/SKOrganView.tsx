import { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, Download, Paperclip, Plus, Search } from 'lucide-react';
import {
  AppDataState,
  MasterOrganTemplate,
  SKComplianceStatus,
  SKDecreeEvaluation,
  SKOrganDecree,
} from '../../types/monitoring';
import {
  exportToCSV,
  formatDateID,
  getSKComplianceLabel,
  getValidityLabel,
} from '../../utils/compliance';
import { EmployeeAvatar } from '../shared/EmployeeAvatar';
import {
  DaysCountdownText,
  SKComplianceText,
  ValidityStatusText,
} from '../shared/StatusIndicator';

interface SKOrganViewProps {
  data: AppDataState;
  organTemplates: MasterOrganTemplate[];
  skEvaluations: SKDecreeEvaluation[];
  initialExpandedId?: string | null;
  onSelectSK: (skId: string) => void;
  onPreviewSKAttachment: (decree: SKOrganDecree) => void;
  onSelectCert: (certId: string) => void;
  onSelectEmployee: (employeeId: string) => void;
  onOpenNewSK: () => void;
}

type ComplianceFilter = 'all' | SKComplianceStatus;

export function SKOrganView({
  data,
  organTemplates,
  skEvaluations,
  initialExpandedId,
  onSelectSK,
  onPreviewSKAttachment,
  onSelectCert,
  onSelectEmployee,
  onOpenNewSK,
}: SKOrganViewProps) {
  const [filter, setFilter] = useState<ComplianceFilter>('all');
  const [organFilter, setOrganFilter] = useState<string>('all');
  const [unitFilter, setUnitFilter] = useState<string>('all');
  const [search, setSearch] = useState<string>('');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    if (initialExpandedId) {
      init[initialExpandedId] = true;
    } else if (skEvaluations[0]) {
      init[skEvaluations[0].decree.id] = true;
    }
    return init;
  });

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const counts = useMemo(() => {
    return {
      all: skEvaluations.length,
      non_compliant: skEvaluations.filter((e) => e.complianceStatus === 'non_compliant').length,
      attention: skEvaluations.filter((e) => e.complianceStatus === 'attention').length,
      compliant: skEvaluations.filter((e) => e.complianceStatus === 'compliant').length,
    };
  }, [skEvaluations]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const rank: Record<SKComplianceStatus, number> = {
      non_compliant: 0,
      attention: 1,
      compliant: 2,
    };
    return skEvaluations
      .filter((ev) => {
        if (filter !== 'all' && ev.complianceStatus !== filter) return false;
        if (
          organFilter !== 'all' &&
          (ev.decree.organType ?? ev.decree.organName).toLowerCase() !== organFilter.toLowerCase()
        ) {
          return false;
        }
        if (unitFilter !== 'all' && ev.decree.unitId !== unitFilter) return false;
        if (q) {
          const unit = data.units.find((u) => u.id === ev.decree.unitId);
          const memberNames = ev.memberEvaluations
            .map((m) => m.employee?.name ?? '')
            .join(' ');
          const hay = [
            ev.decree.skNumber,
            ev.decree.organName,
            ev.decree.legalBasis,
            unit?.name,
            memberNames,
          ]
            .filter(Boolean)
            .join(' ')
            .toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort(
        (a, b) =>
          rank[a.complianceStatus] - rank[b.complianceStatus] ||
          a.skDaysRemaining - b.skDaysRemaining
      );
  }, [skEvaluations, filter, organFilter, unitFilter, search, data.units]);

  const handleExportSK = () => {
    exportToCSV(
      'sk-organ-pengelola-unit-sertika.csv',
      [
        'No. SK',
        'Nama Organ Pengelola',
        'Unit Kerja',
        'Berlaku Hingga',
        'Status SK',
        'Kepatuhan Personel',
        'Syarat Terpenuhi',
        'Total Peran Wajib',
      ],
      filtered.map((ev) => {
        const unit = data.units.find((u) => u.id === ev.decree.unitId);
        return [
          ev.decree.skNumber,
          ev.decree.organName,
          unit?.name ?? '',
          ev.decree.expiryDate,
          getValidityLabel(ev.skStatus),
          getSKComplianceLabel(ev.complianceStatus),
          ev.fulfilledRolesCount,
          ev.requiredRolesCount,
        ];
      })
    );
  };

  const tabs: { id: ComplianceFilter; label: string; count: number }[] = [
    { id: 'all', label: 'Semua SK', count: counts.all },
    { id: 'non_compliant', label: 'Tidak Memenuhi', count: counts.non_compliant },
    { id: 'attention', label: 'Perlu Perhatian', count: counts.attention },
    { id: 'compliant', label: 'Memenuhi Syarat', count: counts.compliant },
  ];

  return (
    <div className="space-y-5">
      {/* Top toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div
          role="tablist"
          aria-label="Filter kepatuhan SK Organ"
          className="flex items-center gap-1 p-1 bg-[#EAEFF5] rounded-lg overflow-x-auto max-w-full"
        >
          {tabs.map((tab) => (
            <button
              key={tab.id}
              role="tab"
              aria-selected={filter === tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                filter === tab.id
                  ? 'bg-white text-[#0F172A] shadow-[0_1px_2px_rgba(15,23,42,0.06)]'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              <span>{tab.label}</span>
              <span className="font-mono text-[11px] text-[#64748B] tabular-nums">
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3 self-start lg:self-auto">
          <button
            type="button"
            onClick={handleExportSK}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-[#334155] bg-white border border-[#CBD3DE] rounded-lg hover:bg-[#F8FAFC] transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Ekspor CSV</span>
          </button>
        </div>
      </div>

      {/* Master Organ catalog strip */}
      {organTemplates.length > 0 && (
        <section className="bg-white border border-[#E2E7EE] rounded-xl overflow-hidden">
          <div className="px-5 py-3 border-b border-[#E2E7EE] bg-[#FAFBFD] flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-semibold text-[#0F172A]">
              Referensi Master Organ ({organTemplates.length} jenis SK)
            </h2>
            <span className="text-[11px] text-[#64748B]">
              Penugasan personel wajib berasal dari unit kerja yang sama
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E2E7EE] text-[11px] font-medium text-[#64748B]">
                  <th className="py-2.5 px-5">Jenis Organ SK</th>
                  <th className="py-2.5 px-4">Jabatan &amp; Batas Personel</th>
                  <th className="py-2.5 px-5 text-right">SK Terbit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E7EE]">
                {organTemplates.map((tpl) => {
                  const issuedCount = skEvaluations.filter(
                    (ev) =>
                      (ev.decree.organType ?? ev.decree.organName).toLowerCase() ===
                      tpl.name.toLowerCase()
                  ).length;
                  return (
                    <tr
                      key={tpl.name}
                      onClick={() =>
                        setOrganFilter((prev) => (prev === tpl.name ? 'all' : tpl.name))
                      }
                      className={`cursor-pointer transition-colors ${
                        organFilter === tpl.name ? 'bg-[#EEF3F8]/70' : 'hover:bg-[#F8FAFC]'
                      }`}
                    >
                      <td className="py-2.5 px-5 font-medium text-[#0F172A] whitespace-nowrap">
                        {tpl.name}
                      </td>
                      <td className="py-2.5 px-4 text-[#475569]">
                        {tpl.roles
                          .map((r) =>
                            r.allowMultiple
                              ? `${r.title} (>1)`
                              : r.isUnitHead
                                ? `${r.title} (Kepala Unit Kerja)`
                                : `${r.title} (1)`
                          )
                          .join(' · ')}
                      </td>
                      <td className="py-2.5 px-5 text-right font-mono tabular-nums text-[#334155]">
                        {issuedCount}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Search & unit filter bar */}
      <div className="bg-white border border-[#E2E7EE] rounded-xl overflow-hidden">
        <div className="p-4 border-b border-[#E2E7EE] flex flex-col lg:flex-row gap-3">
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nomor SK, nama organ/komite, dasar hukum, atau nama personel..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-[#F8FAFC] border border-[#E2E7EE] rounded-lg text-[#0F172A] placeholder:text-[#64748B] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F]"
            />
          </div>
          <select
            aria-label="Filter jenis organ SK"
            value={organFilter}
            onChange={(e) => setOrganFilter(e.target.value)}
            className="px-3 py-2 text-xs font-medium bg-[#F8FAFC] border border-[#E2E7EE] rounded-lg text-[#334155] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F]"
          >
            <option value="all">Semua Jenis Organ</option>
            {organTemplates.map((t) => (
              <option key={t.name} value={t.name}>
                {t.name}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter unit kerja SK"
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
        </div>

        {/* SK List with expandable competency breakdown */}
        {filtered.length === 0 ? (
          <div className="px-6 py-16 text-center space-y-3">
            <p className="text-sm font-medium text-[#0F172A]">
              {skEvaluations.length === 0
                ? 'Belum ada SK organ pengelola unit'
                : 'Tidak ada SK organ yang sesuai dengan filter pencarian'}
            </p>
            <p className="text-xs text-[#64748B]">
              {skEvaluations.length === 0
                ? 'Terbitkan SK pertama untuk mulai memetakan personel dan syarat sertifikasi wajib.'
                : 'Ubah kata kunci pencarian atau pilih tab kepatuhan lain.'}
            </p>
            {skEvaluations.length === 0 && (
              <div className="pt-1">
                <button
                  type="button"
                  onClick={onOpenNewSK}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#1E3A5F] hover:bg-[#152B47] rounded-lg"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Terbitkan SK Baru</span>
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="divide-y divide-[#E2E7EE]">
            {filtered.map((ev) => {
              const unit = data.units.find((u) => u.id === ev.decree.unitId);
              const isExpanded = Boolean(expandedIds[ev.decree.id]);
              return (
                <div key={ev.decree.id} className="bg-white">
                  {/* SK Header row */}
                  <div className="px-5 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[#FAFBFD] transition-colors">
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => toggleExpand(ev.decree.id)}
                        aria-expanded={isExpanded}
                        aria-label={`Tampilkan susunan personel ${ev.decree.organName}`}
                        className="mt-0.5 p-1 text-[#64748B] hover:text-[#0F172A] hover:bg-[#EEF2F6] rounded transition-colors shrink-0"
                      >
                        {isExpanded ? (
                          <ChevronDown className="w-4 h-4" />
                        ) : (
                          <ChevronRight className="w-4 h-4" />
                        )}
                      </button>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                          <button
                            type="button"
                            onClick={() => toggleExpand(ev.decree.id)}
                            className="text-[15px] font-semibold text-[#0F172A] text-left hover:text-[#1E3A5F] transition-colors"
                          >
                            {ev.decree.organName}
                          </button>
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#64748B]">
                          <span className="font-mono text-[#334155] tabular-nums">
                            {ev.decree.skNumber}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{unit?.name ?? '—'}</span>
                          <span aria-hidden="true">·</span>
                          <span>Ditetapkan {formatDateID(ev.decree.issueDate)}</span>
                          {ev.decree.attachment && (
                            <>
                              <span aria-hidden="true">·</span>
                              <button
                                type="button"
                                onClick={() => onPreviewSKAttachment(ev.decree)}
                                className="inline-flex items-center gap-1 text-[#1E3A5F] font-medium hover:underline"
                              >
                                <Paperclip className="w-3 h-3 shrink-0" />
                                <span>Berkas SK</span>
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pl-8 lg:pl-0 shrink-0">
                      <div className="text-left lg:text-right">
                        <div className="text-[11px] text-[#64748B]">Masa Berlaku SK</div>
                        <div className="flex items-center gap-2 font-mono text-xs text-[#0F172A] tabular-nums mt-0.5">
                          <span>{formatDateID(ev.decree.expiryDate)}</span>
                          <span className="text-[#CBD3DE]" aria-hidden="true">|</span>
                          <DaysCountdownText days={ev.skDaysRemaining} />
                        </div>
                      </div>

                      <div className="text-left lg:text-right min-w-[110px]">
                        <div className="text-[11px] text-[#64748B]">Syarat Sertifikat</div>
                        <div className="font-mono text-xs font-medium text-[#0F172A] tabular-nums mt-0.5">
                          {ev.fulfilledRolesCount}/{ev.requiredRolesCount} terpenuhi
                          {ev.warningCertCount > 0 && (
                            <span className="text-[#B45309]"> ({ev.warningCertCount} ≤90hr)</span>
                          )}
                        </div>
                      </div>

                      <div className="min-w-[130px]">
                        <div className="text-[11px] text-[#64748B]">Status Kepatuhan</div>
                        <div className="mt-0.5">
                          <SKComplianceText status={ev.complianceStatus} />
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => onSelectSK(ev.decree.id)}
                        className="px-3 py-1.5 text-xs font-medium text-[#1E3A5F] bg-[#EEF3F8] hover:bg-[#E1EAF3] rounded-md transition-colors whitespace-nowrap shrink-0"
                      >
                        Kelola SK
                      </button>
                    </div>
                  </div>

                  {/* Expanded roster table linked live to employee & certification records */}
                  {isExpanded && (
                    <div className="border-t border-[#E2E7EE] bg-[#FAFBFD] px-5 lg:px-12 py-4">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                        <span className="text-xs font-medium text-[#475569]">
                          Susunan Personel &amp; Verifikasi Sertifikat Wajib ({ev.memberEvaluations.length} posisi)
                        </span>
                        <span className="text-xs text-[#64748B]">
                          Dasar: {ev.decree.legalBasis}
                        </span>
                      </div>

                      <div className="overflow-x-auto bg-white border border-[#E2E7EE] rounded-lg">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="border-b border-[#E2E7EE] text-[11px] font-medium text-[#64748B]">
                              <th className="py-2.5 px-4">Peran dalam SK</th>
                              <th className="py-2.5 px-4">Personel Ditunjuk</th>
                              <th className="py-2.5 px-4">Persyaratan Sertifikasi</th>
                              <th className="py-2.5 px-4">Sertifikat Aktual</th>
                              <th className="py-2.5 px-4 text-right">Sisa Masa</th>
                              <th className="py-2.5 px-4">Verifikasi</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#E2E7EE] text-xs">
                            {ev.memberEvaluations.length === 0 ? (
                              <tr>
                                <td colSpan={6} className="py-5 px-4 text-center text-[#64748B]">
                                  Belum ada personel yang ditunjuk. Klik &ldquo;Kelola SK&rdquo; untuk mengisi jabatan.
                                </td>
                              </tr>
                            ) : (
                            ev.memberEvaluations.map((m) => (
                              <tr
                                key={m.assignment.id}
                                className="hover:bg-[#F8FAFC] transition-colors"
                              >
                                <td className="py-2.5 px-4 font-medium text-[#0F172A] whitespace-nowrap">
                                  {m.assignment.roleTitle}
                                </td>
                                <td className="py-2.5 px-4">
                                  {m.employee ? (
                                    <div>
                                      <button
                                        type="button"
                                        onClick={() => onSelectEmployee(m.employee!.id)}
                                        className="flex items-center gap-2.5 text-left group"
                                      >
                                        <EmployeeAvatar
                                          name={m.employee.name}
                                          avatarUrl={m.employee.avatarUrl}
                                          size="sm"
                                        />
                                        <div>
                                          <div className="font-medium text-[#0F172A] group-hover:text-[#1E3A5F] group-hover:underline">
                                            {m.employee.name}
                                          </div>
                                          <div className="text-[11px] font-mono text-[#64748B] tabular-nums">
                                            {m.employee.nip}
                                          </div>
                                        </div>
                                      </button>
                                      {m.isCrossUnit && (
                                        <div className="text-[11px] text-[#B91C1C] mt-1 pl-9">
                                          Lintas unit kerja
                                        </div>
                                      )}
                                    </div>
                                  ) : (
                                    <span className="text-[#B91C1C]">Belum diisi</span>
                                  )}
                                </td>
                                <td className="py-2.5 px-4 text-[#334155]">
                                  {m.requiredScheme ? m.requiredScheme.name : 'Tanpa syarat khusus'}
                                </td>
                                <td className="py-2.5 px-4">
                                  {m.matchingCert ? (
                                    <button
                                      type="button"
                                      onClick={() => onSelectCert(m.matchingCert!.id)}
                                      className="text-left group"
                                    >
                                      <div className="font-mono text-[#1E3A5F] group-hover:underline tabular-nums">
                                        {m.matchingCert.certificateNumber}
                                      </div>
                                      <div className="text-[11px] text-[#64748B] font-mono tabular-nums">
                                        s.d. {formatDateID(m.matchingCert.expiryDate)}
                                      </div>
                                    </button>
                                  ) : m.requiredScheme ? (
                                    <span className="text-[#B91C1C]">Tidak ditemukan di data karyawan</span>
                                  ) : (
                                    <span className="text-[#64748B]">—</span>
                                  )}
                                </td>
                                <td className="py-2.5 px-4 text-right whitespace-nowrap">
                                  <DaysCountdownText days={m.daysRemaining} />
                                </td>
                                <td className="py-2.5 px-4 whitespace-nowrap">
                                  <ValidityStatusText status={m.certStatus} compact />
                                </td>
                              </tr>
                            ))
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
