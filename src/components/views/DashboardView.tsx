import { useMemo, useState } from 'react';
import { ArrowRight, Plus } from 'lucide-react';
import {
  AppDataState,
  CertFilterPreset,
  SKDecreeEvaluation,
} from '../../types/monitoring';
import {
  formatDateID,
  getDaysRemaining,
  getValidityStatus,
} from '../../utils/compliance';
import {
  DaysCountdownText,
  SKComplianceText,
  ValidityStatusText,
} from '../shared/StatusIndicator';

interface DashboardViewProps {
  data: AppDataState;
  skEvaluations: SKDecreeEvaluation[];
  onNavigateCerts: (preset?: CertFilterPreset) => void;
  onNavigateSK: (skId?: string) => void;
  onSelectCert: (certId: string) => void;
  onSelectSK: (skId: string) => void;
  onOpenNewCert: () => void;
  onOpenNewSK: () => void;
}

const DEFAULT_UNIT_LIMIT = 12;

export function DashboardView({
  data,
  skEvaluations,
  onNavigateCerts,
  onNavigateSK,
  onSelectCert,
  onSelectSK,
  onOpenNewCert,
  onOpenNewSK,
}: DashboardViewProps) {
  const [unitGroupFilter, setUnitGroupFilter] = useState<string>('all');
  const [showAllUnits, setShowAllUnits] = useState<boolean>(false);

  const unitGroups = useMemo(() => {
    const set = new Set<string>();
    for (const u of data.units) {
      if (u.group) set.add(u.group);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'id'));
  }, [data.units]);

  const stats = useMemo(() => {
    const totalCerts = data.certifications.length;
    let expired = 0;
    let critical = 0;
    let warning = 0;
    let day91to180 = 0;
    let over180 = 0;

    data.certifications.forEach((c) => {
      const days = getDaysRemaining(c.expiryDate);
      if (days < 0) expired++;
      else if (days <= 30) critical++;
      else if (days <= 90) warning++;
      else if (days <= 180) day91to180++;
      else over180++;
    });

    const activeCount = totalCerts - expired;
    const compliancePct = totalCerts > 0 ? Math.round((activeCount / totalCerts) * 100) : 0;
    const expiring90 = critical + warning;
    const skActionNeeded = skEvaluations.filter(
      (ev) => ev.complianceStatus !== 'compliant'
    ).length;
    const skNonCompliant = skEvaluations.filter(
      (ev) => ev.complianceStatus === 'non_compliant'
    ).length;

    return {
      totalCerts,
      activeCount,
      compliancePct,
      expired,
      critical,
      warning,
      day91to180,
      over180,
      expiring90,
      skActionNeeded,
      skNonCompliant,
    };
  }, [data.certifications, skEvaluations]);

  const employeeMap = useMemo(() => {
    const map = new Map<string, AppDataState['employees'][number]>();
    for (const e of data.employees) map.set(e.id, e);
    return map;
  }, [data.employees]);

  const schemeMap = useMemo(() => {
    const map = new Map<string, AppDataState['schemes'][number]>();
    for (const s of data.schemes) map.set(s.id, s);
    return map;
  }, [data.schemes]);

  const unitMap = useMemo(() => {
    const map = new Map<string, AppDataState['units'][number]>();
    for (const u of data.units) map.set(u.id, u);
    return map;
  }, [data.units]);

  const urgentCerts = useMemo(() => {
    return data.certifications
      .map((cert) => ({
        cert,
        days: getDaysRemaining(cert.expiryDate),
        status: getValidityStatus(cert.expiryDate),
        employee: employeeMap.get(cert.employeeId),
        scheme: schemeMap.get(cert.schemeId),
      }))
      .filter((item) => item.days <= 90)
      .sort((a, b) => a.days - b.days)
      .slice(0, 6);
  }, [data.certifications, employeeMap, schemeMap]);

  const unitMetrics = useMemo(() => {
    const empCountByUnit = new Map<string, number>();
    for (const e of data.employees) {
      empCountByUnit.set(e.unitId, (empCountByUnit.get(e.unitId) ?? 0) + 1);
    }

    const certByUnit = new Map<string, { total: number; valid: number; expiring: number; expired: number }>();
    for (const c of data.certifications) {
      const emp = employeeMap.get(c.employeeId);
      if (!emp) continue;
      const entry = certByUnit.get(emp.unitId) ?? { total: 0, valid: 0, expiring: 0, expired: 0 };
      entry.total += 1;
      const d = getDaysRemaining(c.expiryDate);
      if (d < 0) entry.expired += 1;
      else {
        entry.valid += 1;
        if (d <= 90) entry.expiring += 1;
      }
      certByUnit.set(emp.unitId, entry);
    }

    const skByUnit = new Map<string, { count: number; issues: number }>();
    for (const ev of skEvaluations) {
      const entry = skByUnit.get(ev.decree.unitId) ?? { count: 0, issues: 0 };
      entry.count += 1;
      if (ev.complianceStatus === 'non_compliant') entry.issues += 1;
      skByUnit.set(ev.decree.unitId, entry);
    }

    return data.units
      .filter((u) => unitGroupFilter === 'all' || u.group === unitGroupFilter)
      .map((unit) => {
        const employeeCount = empCountByUnit.get(unit.id) ?? 0;
        const certs = certByUnit.get(unit.id) ?? { total: 0, valid: 0, expiring: 0, expired: 0 };
        const sk = skByUnit.get(unit.id) ?? { count: 0, issues: 0 };
        const pct = certs.total > 0 ? Math.round((certs.valid / certs.total) * 100) : null;

        return {
          unit,
          employeeCount,
          totalCerts: certs.total,
          validCount: certs.valid,
          expiringCount: certs.expiring,
          expiredCount: certs.expired,
          skCount: sk.count,
          skIssues: sk.issues,
          pct,
        };
      });
  }, [data.units, data.employees, data.certifications, employeeMap, skEvaluations, unitGroupFilter]);

  const displayedUnitMetrics = showAllUnits
    ? unitMetrics
    : unitMetrics.slice(0, DEFAULT_UNIT_LIMIT);

  const expiryBuckets = [
    {
      key: 'expired',
      label: 'Kedaluwarsa',
      count: stats.expired,
      color: 'bg-[#B91C1C]',
      textColor: 'text-[#B91C1C]',
      preset: { status: 'expired' as const },
    },
    {
      key: 'critical',
      label: '1–30 hari',
      count: stats.critical,
      color: 'bg-[#C2410C]',
      textColor: 'text-[#C2410C]',
      preset: { status: 'critical' as const },
    },
    {
      key: 'warning',
      label: '31–90 hari',
      count: stats.warning,
      color: 'bg-[#D97706]',
      textColor: 'text-[#B45309]',
      preset: { status: 'warning' as const },
    },
    {
      key: 'mid',
      label: '91–180 hari',
      count: stats.day91to180,
      color: 'bg-[#3B6B9A]',
      textColor: 'text-[#1E3A5F]',
      preset: { status: 'active' as const },
    },
    {
      key: 'safe',
      label: '>180 hari',
      count: stats.over180,
      color: 'bg-[#15803D]',
      textColor: 'text-[#15803D]',
      preset: { status: 'active' as const },
    },
  ];

  const sortedSKEvaluations = useMemo(() => {
    const rank = { non_compliant: 0, attention: 1, compliant: 2 };
    return [...skEvaluations].sort(
      (a, b) =>
        rank[a.complianceStatus] - rank[b.complianceStatus] ||
        a.skDaysRemaining - b.skDaysRemaining
    );
  }, [skEvaluations]);

  return (
    <div className="space-y-6">
      {/* KPI Strip — single flat surface with crisp hairline dividers */}
      <section className="bg-white border border-[#E2E7EE] rounded-xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#E2E7EE]">
        <div className="p-5 flex flex-col justify-between gap-2">
          <span className="text-xs font-medium text-[#64748B]">
            Kepatuhan Sertifikasi Aktif
          </span>
          <div className="flex items-baseline gap-2.5">
            <span className="text-3xl font-semibold tracking-tight text-[#0F172A] tabular-nums">
              {stats.totalCerts > 0 ? `${stats.compliancePct}%` : '—'}
            </span>
            <span className="text-xs text-[#64748B] font-mono tabular-nums">
              {stats.activeCount}/{stats.totalCerts} berlaku
            </span>
          </div>
          <span className="text-xs text-[#64748B] tabular-nums">
            Dari {data.employees.length.toLocaleString('id-ID')} karyawan di {data.units.length} unit kerja
          </span>
        </div>

        <button
          type="button"
          onClick={() => onNavigateCerts({ status: 'expired' })}
          className="p-5 flex flex-col justify-between gap-2 text-left hover:bg-[#FAFBFD] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1E3A5F]"
        >
          <span className="text-xs font-medium text-[#64748B]">
            Sertifikasi Kedaluwarsa
          </span>
          <div className="flex items-baseline gap-2.5">
            <span
              className={`text-3xl font-semibold tracking-tight tabular-nums ${
                stats.expired > 0 ? 'text-[#B91C1C]' : 'text-[#0F172A]'
              }`}
            >
              {stats.expired}
            </span>
            <span className="text-xs text-[#64748B]">sertifikat</span>
          </div>
          <span className="text-xs text-[#475569] inline-flex items-center gap-1">
            <span>Tindak lanjuti perpanjangan</span>
            <ArrowRight className="w-3 h-3" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigateCerts({ status: 'expiring_90' })}
          className="p-5 flex flex-col justify-between gap-2 text-left hover:bg-[#FAFBFD] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1E3A5F]"
        >
          <span className="text-xs font-medium text-[#64748B]">
            Jatuh Tempo ≤ 90 Hari
          </span>
          <div className="flex items-baseline gap-2.5">
            <span
              className={`text-3xl font-semibold tracking-tight tabular-nums ${
                stats.expiring90 > 0 ? 'text-[#B45309]' : 'text-[#0F172A]'
              }`}
            >
              {stats.expiring90}
            </span>
            <span className="text-xs text-[#64748B] font-mono tabular-nums">
              {stats.critical} kritis
            </span>
          </div>
          <span className="text-xs text-[#475569] inline-flex items-center gap-1">
            <span>Lihat daftar masa berlaku</span>
            <ArrowRight className="w-3 h-3" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigateSK()}
          className="p-5 flex flex-col justify-between gap-2 text-left hover:bg-[#FAFBFD] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1E3A5F] rounded-b-xl lg:rounded-b-none lg:rounded-r-xl"
        >
          <span className="text-xs font-medium text-[#64748B]">
            SK Organ Perlu Tindakan
          </span>
          <div className="flex items-baseline gap-2.5">
            <span
              className={`text-3xl font-semibold tracking-tight tabular-nums ${
                stats.skNonCompliant > 0 ? 'text-[#B91C1C]' : 'text-[#0F172A]'
              }`}
            >
              {stats.skActionNeeded}
            </span>
            <span className="text-xs text-[#64748B] font-mono tabular-nums">
              dari {skEvaluations.length} SK
            </span>
          </div>
          <span className="text-xs text-[#475569] inline-flex items-center gap-1">
            <span>{stats.skNonCompliant} tidak memenuhi syarat</span>
            <ArrowRight className="w-3 h-3" />
          </span>
        </button>
      </section>

      {/* Distribution Bar — Proportional Validity Horizon */}
      <section className="bg-white border border-[#E2E7EE] rounded-xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 mb-5">
          <div>
            <h2 className="text-[15px] font-semibold text-[#0F172A]">
              Sebaran Masa Berlaku Sertifikasi
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Klik rentang waktu di bawah untuk memfilter daftar sertifikasi secara langsung.
            </p>
          </div>
          <span className="text-xs font-mono text-[#64748B] tabular-nums">
            Total {stats.totalCerts} sertifikat tercatat
          </span>
        </div>

        {/* Stacked proportional bar */}
        <div className="flex w-full h-3 rounded-md overflow-hidden bg-[#F1F4F8] gap-[2px]">
          {expiryBuckets.map((bucket) => {
            if (bucket.count === 0) return null;
            const widthPct = (bucket.count / Math.max(stats.totalCerts, 1)) * 100;
            return (
              <button
                key={bucket.key}
                type="button"
                title={`${bucket.label}: ${bucket.count} sertifikat`}
                onClick={() => onNavigateCerts(bucket.preset)}
                style={{ width: `${widthPct}%` }}
                className={`${bucket.color} h-full hover:opacity-85 transition-opacity cursor-pointer focus-visible:outline-none`}
              />
            );
          })}
        </div>

        {/* Legend items as interactive unboxed buttons */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 mt-5 pt-4 border-t border-[#E2E7EE]">
          {expiryBuckets.map((bucket) => (
            <button
              key={bucket.key}
              type="button"
              onClick={() => onNavigateCerts(bucket.preset)}
              className="group text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F] rounded-md p-1 -m-1 hover:bg-[#F6F8FA] transition-colors"
            >
              <div className="flex items-center gap-2 text-xs text-[#475569]">
                <span className={`w-2.5 h-2.5 rounded-[3px] shrink-0 ${bucket.color}`} />
                <span className="group-hover:text-[#0F172A] transition-colors">
                  {bucket.label}
                </span>
              </div>
              <div className="mt-1 flex items-baseline gap-1.5 pl-4.5">
                <span className={`text-lg font-semibold tabular-nums ${bucket.count > 0 ? bucket.textColor : 'text-[#94A3B8]'}`}>
                  {bucket.count}
                </span>
                <span className="text-[11px] font-mono text-[#64748B] tabular-nums">
                  {stats.totalCerts > 0 ? Math.round((bucket.count / stats.totalCerts) * 100) : 0}%
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Two-column priority panels */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Sertifikasi Kritis & Segera Berakhir */}
        <section className="lg:col-span-6 bg-white border border-[#E2E7EE] rounded-xl flex flex-col">
          <div className="px-6 py-4 border-b border-[#E2E7EE] flex items-center justify-between gap-4">
            <div>
              <h2 className="text-[15px] font-semibold text-[#0F172A]">
                Prioritas Perpanjangan Sertifikat
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                Kedaluwarsa dan berakhir dalam 90 hari ke depan
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateCerts({ status: 'expiring_90' })}
              className="text-xs font-medium text-[#1E3A5F] hover:underline whitespace-nowrap shrink-0"
            >
              Lihat semua
            </button>
          </div>

          <div className="divide-y divide-[#E2E7EE] flex-1">
            {urgentCerts.length === 0 ? (
              <div className="px-6 py-10 text-center space-y-3">
                <p className="text-sm text-[#64748B]">
                  {data.certifications.length === 0
                    ? 'Belum ada data sertifikasi yang dicatat untuk karyawan.'
                    : 'Tidak ada sertifikasi yang jatuh tempo dalam 90 hari ke depan.'}
                </p>
                {data.certifications.length === 0 && (
                  <button
                    type="button"
                    onClick={onOpenNewCert}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#1E3A5F] hover:bg-[#152B47] rounded-lg transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Catat Sertifikasi Pertama</span>
                  </button>
                )}
              </div>
            ) : (
              urgentCerts.map(({ cert, days, status, employee, scheme }) => (
                <button
                  key={cert.id}
                  type="button"
                  onClick={() => onSelectCert(cert.id)}
                  className="w-full px-6 py-3.5 flex items-center justify-between gap-4 text-left hover:bg-[#F8FAFC] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1E3A5F]"
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium text-[#0F172A] truncate">
                      {scheme?.name ?? 'Skema Sertifikasi'}
                    </div>
                    <div className="text-xs text-[#64748B] truncate mt-0.5">
                      <span>{employee?.name ?? '—'}</span>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{cert.certificateNumber}</span>
                    </div>
                  </div>
                  <div className="flex flex-col items-end shrink-0 gap-0.5">
                    <ValidityStatusText status={status} compact />
                    <div className="flex items-center gap-2 text-[11px] text-[#64748B] font-mono tabular-nums">
                      <span>{formatDateID(cert.expiryDate)}</span>
                      <span aria-hidden="true">·</span>
                      <DaysCountdownText days={days} />
                    </div>
                  </div>
                </button>
              ))
            )}
          </div>
        </section>

        {/* Right: Kepatuhan SK Organ Pengelola Unit */}
        <section className="lg:col-span-6 bg-white border border-[#E2E7EE] rounded-xl flex flex-col">
          <div className="px-6 py-4 border-b border-[#E2E7EE] flex items-center justify-between gap-4">
            <div>
              <h2 className="text-[15px] font-semibold text-[#0F172A]">
                Kepatuhan SK Organ Pengelola Unit
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                Dievaluasi otomatis berdasarkan sertifikasi personel aktif
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateSK()}
              className="text-xs font-medium text-[#1E3A5F] hover:underline whitespace-nowrap shrink-0"
            >
              Kelola SK
            </button>
          </div>

          <div className="divide-y divide-[#E2E7EE] flex-1">
            {sortedSKEvaluations.length === 0 ? (
              <div className="px-6 py-10 text-center space-y-3">
                <p className="text-sm text-[#64748B]">
                  Belum ada SK organ pengelola unit yang diterbitkan.
                </p>
                <button
                  type="button"
                  onClick={onOpenNewSK}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#1E3A5F] bg-[#EEF3F8] hover:bg-[#E1EAF3] rounded-lg transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Terbitkan SK Pertama</span>
                </button>
              </div>
            ) : (
              sortedSKEvaluations.map((ev) => {
                const unit = unitMap.get(ev.decree.unitId);
                return (
                  <button
                    key={ev.decree.id}
                    type="button"
                    onClick={() => onSelectSK(ev.decree.id)}
                    className="w-full px-6 py-3.5 flex items-center justify-between gap-4 text-left hover:bg-[#F8FAFC] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1E3A5F]"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-medium text-[#0F172A] truncate">
                        {ev.decree.organName}
                      </div>
                      <div className="text-xs text-[#64748B] truncate mt-0.5">
                        <span className="font-mono tabular-nums">{ev.decree.skNumber}</span>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span>{unit?.name ?? '—'}</span>
                      </div>
                    </div>
                    <div className="flex flex-col items-end shrink-0 gap-0.5">
                      <SKComplianceText status={ev.complianceStatus} />
                      <div className="text-[11px] text-[#64748B] font-mono tabular-nums">
                        {ev.fulfilledRolesCount}/{ev.requiredRolesCount} syarat sertifikat
                        {ev.skStatus === 'expired' && (
                          <span className="text-[#B91C1C]"> · SK berakhir</span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </section>
      </div>

      {/* Per-unit compliance overview table */}
      <section className="bg-white border border-[#E2E7EE] rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E2E7EE] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-[15px] font-semibold text-[#0F172A]">
              Ringkasan per Unit Kerja ({unitMetrics.length})
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Jumlah karyawan, rasio sertifikasi aktif, dan status SK organ di setiap unit
            </p>
          </div>

          <select
            aria-label="Filter kelompok unit pada ringkasan"
            value={unitGroupFilter}
            onChange={(e) => {
              setUnitGroupFilter(e.target.value);
              setShowAllUnits(false);
            }}
            className="px-3 py-1.5 text-xs font-medium bg-[#F8FAFC] border border-[#E2E7EE] rounded-lg text-[#334155] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F] self-start sm:self-auto"
          >
            <option value="all">Semua Kelompok Unit</option>
            {unitGroups.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E2E7EE] bg-[#FAFBFD] text-xs font-medium text-[#64748B]">
                <th className="py-3 px-6">Unit Kerja</th>
                <th className="py-3 px-4 text-right">Karyawan</th>
                <th className="py-3 px-4 text-right">Sertifikat Aktif</th>
                <th className="py-3 px-4 text-right">≤90 Hari</th>
                <th className="py-3 px-4 text-right">Kedaluwarsa</th>
                <th className="py-3 px-4 text-right">SK Organ</th>
                <th className="py-3 px-6 w-52">Tingkat Kepatuhan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E7EE] text-sm">
              {displayedUnitMetrics.map((m) => (
                <tr
                  key={m.unit.id}
                  onClick={() => onNavigateCerts({ unitId: m.unit.id, status: 'all' })}
                  className="hover:bg-[#F8FAFC] cursor-pointer transition-colors"
                >
                  <td className="py-3 px-6">
                    <div className="font-medium text-[#0F172A]">{m.unit.name}</div>
                    <div className="text-xs text-[#64748B]">
                      {m.unit.group ?? '—'} · {m.unit.headName}
                    </div>
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-xs text-[#334155] tabular-nums">
                    {m.employeeCount.toLocaleString('id-ID')}
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">
                    <span className={m.totalCerts > 0 ? 'text-[#15803D] font-medium' : 'text-[#94A3B8]'}>
                      {m.validCount}/{m.totalCerts}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">
                    <span className={m.expiringCount > 0 ? 'text-[#B45309] font-semibold' : 'text-[#94A3B8]'}>
                      {m.expiringCount}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">
                    <span className={m.expiredCount > 0 ? 'text-[#B91C1C] font-semibold' : 'text-[#94A3B8]'}>
                      {m.expiredCount}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">
                    <span className={m.skIssues > 0 ? 'text-[#B91C1C] font-semibold' : m.skCount > 0 ? 'text-[#334155]' : 'text-[#94A3B8]'}>
                      {m.skCount} {m.skIssues > 0 ? `(${m.skIssues} kendala)` : ''}
                    </span>
                  </td>
                  <td className="py-3 px-6">
                    {m.pct === null ? (
                      <span className="text-xs text-[#94A3B8] font-mono">Belum ada data</span>
                    ) : (
                      <div className="flex items-center gap-3">
                        <div className="flex-1 h-2 bg-[#EEF2F6] rounded-sm overflow-hidden">
                          <div
                            className={`h-full rounded-sm ${
                              m.pct >= 90
                                ? 'bg-[#15803D]'
                                : m.pct >= 75
                                  ? 'bg-[#D97706]'
                                  : 'bg-[#B91C1C]'
                            }`}
                            style={{ width: `${m.pct}%` }}
                          />
                        </div>
                        <span className="font-mono text-xs font-medium text-[#0F172A] tabular-nums w-9 text-right">
                          {m.pct}%
                        </span>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {unitMetrics.length > DEFAULT_UNIT_LIMIT && (
          <div className="px-6 py-3 border-t border-[#E2E7EE] bg-[#FAFBFD] flex items-center justify-between text-xs text-[#64748B]">
            <span className="tabular-nums">
              Menampilkan {displayedUnitMetrics.length} dari {unitMetrics.length} unit kerja
            </span>
            <button
              type="button"
              onClick={() => setShowAllUnits((v) => !v)}
              className="font-medium text-[#1E3A5F] hover:underline"
            >
              {showAllUnits
                ? `Ringkas (${DEFAULT_UNIT_LIMIT} teratas)`
                : `Tampilkan semua ${unitMetrics.length} unit`}
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
