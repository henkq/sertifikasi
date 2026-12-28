import { useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Search,
  X,
} from 'lucide-react';
import { AppDataState } from '../../types/monitoring';
import {
  findBestCertification,
  getDaysRemaining,
  getValidityStatus,
} from '../../utils/compliance';
import { EmployeeAvatar } from '../shared/EmployeeAvatar';

interface EmployeesViewProps {
  data: AppDataState;
  onSelectEmployee: (employeeId: string) => void;
  onSelectCert: (certId: string) => void;
}

type EmployeeSubView = 'directory' | 'matrix';

const PAGE_SIZE = 50;

export function EmployeesView({
  data,
  onSelectEmployee,
  onSelectCert,
}: EmployeesViewProps) {
  const [subView, setSubView] = useState<EmployeeSubView>('directory');
  const [groupFilter, setGroupFilter] = useState<string>('all');
  const [unitFilter, setUnitFilter] = useState<string>('all');
  const [gradeFilter, setGradeFilter] = useState<string>('all');
  const [contractFilter, setContractFilter] = useState<string>('all');
  const [search, setSearch] = useState<string>('');
  const [page, setPage] = useState<number>(1);

  const unitMap = useMemo(() => {
    const map = new Map<string, AppDataState['units'][number]>();
    for (const u of data.units) map.set(u.id, u);
    return map;
  }, [data.units]);

  // Pre-aggregate cert & SK stats per employee for instant O(1) table rows
  const certStatsByEmp = useMemo(() => {
    const map = new Map<string, { valid: number; soon: number; expired: number }>();
    for (const c of data.certifications) {
      const entry = map.get(c.employeeId) ?? { valid: 0, soon: 0, expired: 0 };
      const d = getDaysRemaining(c.expiryDate);
      if (d < 0) entry.expired += 1;
      else if (d <= 90) entry.soon += 1;
      else entry.valid += 1;
      map.set(c.employeeId, entry);
    }
    return map;
  }, [data.certifications]);

  const skRolesByEmp = useMemo(() => {
    const map = new Map<string, number>();
    for (const sk of data.decrees) {
      for (const m of sk.members) {
        map.set(m.employeeId, (map.get(m.employeeId) ?? 0) + 1);
      }
    }
    return map;
  }, [data.decrees]);

  const unitGroups = useMemo(() => {
    const set = new Set<string>();
    for (const u of data.units) {
      if (u.group) set.add(u.group);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'id'));
  }, [data.units]);

  const grades = useMemo(() => {
    const order = ['BOC', 'BOD', 'BOD-1', 'BOD-2', 'BOD-3', 'BOD-4', 'BOD-5', 'BOD-6', 'BOD-7', 'ALL'];
    const set = new Set<string>();
    for (const e of data.employees) {
      if (e.grade && e.grade !== '-') set.add(e.grade);
    }
    return Array.from(set).sort((a, b) => {
      const ia = order.indexOf(a);
      const ib = order.indexOf(b);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return a.localeCompare(b, 'id');
    });
  }, [data.employees]);

  const contractStatuses = useMemo(() => {
    const set = new Set<string>();
    for (const e of data.employees) {
      if (e.employmentStatus) set.add(e.employmentStatus);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'id'));
  }, [data.employees]);

  const visibleUnits = useMemo(() => {
    if (groupFilter === 'all') return data.units;
    return data.units.filter((u) => u.group === groupFilter);
  }, [data.units, groupFilter]);

  const filteredEmployees = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.employees.filter((emp) => {
      const unit = unitMap.get(emp.unitId);
      if (groupFilter !== 'all' && (emp.unitGroup ?? unit?.group) !== groupFilter) return false;
      if (unitFilter !== 'all' && emp.unitId !== unitFilter) return false;
      if (gradeFilter !== 'all' && emp.grade !== gradeFilter) return false;
      if (contractFilter !== 'all' && emp.employmentStatus !== contractFilter) return false;
      if (q) {
        const hay = [
          emp.name,
          emp.nip,
          emp.position,
          emp.department,
          emp.section,
          unit?.name,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [data.employees, unitMap, groupFilter, unitFilter, gradeFilter, contractFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filteredEmployees.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageStart = (safePage - 1) * PAGE_SIZE;
  const pagedEmployees = filteredEmployees.slice(pageStart, pageStart + PAGE_SIZE);

  const resetFilters = () => {
    setGroupFilter('all');
    setUnitFilter('all');
    setGradeFilter('all');
    setContractFilter('all');
    setSearch('');
    setPage(1);
  };

  const hasActiveFilters =
    groupFilter !== 'all' ||
    unitFilter !== 'all' ||
    gradeFilter !== 'all' ||
    contractFilter !== 'all' ||
    search.trim().length > 0;

  return (
    <div className="space-y-5">
      {/* Sub-view switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-[#EAEFF5] rounded-lg self-start">
          <button
            type="button"
            onClick={() => setSubView('directory')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              subView === 'directory'
                ? 'bg-white text-[#0F172A] shadow-[0_1px_2px_rgba(15,23,42,0.06)]'
                : 'text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            Direktori Karyawan
          </button>
          <button
            type="button"
            onClick={() => setSubView('matrix')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              subView === 'matrix'
                ? 'bg-white text-[#0F172A] shadow-[0_1px_2px_rgba(15,23,42,0.06)]'
                : 'text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            Matriks Kompetensi
          </button>
        </div>

        <span className="text-xs text-[#64748B] tabular-nums">
          {filteredEmployees.length.toLocaleString('id-ID')} dari{' '}
          {data.employees.length.toLocaleString('id-ID')} karyawan ·{' '}
          {data.units.length.toLocaleString('id-ID')} unit kerja
        </span>
      </div>

      <section className="bg-white border border-[#E2E7EE] rounded-xl overflow-hidden">
        {/* Filter bar */}
        <div className="p-4 border-b border-[#E2E7EE] space-y-3">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1 min-w-0">
              <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Cari nama karyawan, NPP, jabatan, departemen, atau unit kerja..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-[#F8FAFC] border border-[#E2E7EE] rounded-lg text-[#0F172A] placeholder:text-[#64748B] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F]"
              />
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="px-3 py-2 text-xs font-medium text-[#475569] hover:text-[#0F172A] bg-[#F8FAFC] border border-[#E2E7EE] rounded-lg whitespace-nowrap shrink-0"
              >
                Reset Filter
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            <select
              aria-label="Filter kelompok unit kerja"
              value={groupFilter}
              onChange={(e) => {
                setGroupFilter(e.target.value);
                setUnitFilter('all');
                setPage(1);
              }}
              className="px-3 py-2 text-xs font-medium bg-[#F8FAFC] border border-[#E2E7EE] rounded-lg text-[#334155] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F]"
            >
              <option value="all">Semua Kelompok Unit</option>
              {unitGroups.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter unit kerja karyawan"
              value={unitFilter}
              onChange={(e) => {
                setUnitFilter(e.target.value);
                setPage(1);
              }}
              className="px-3 py-2 text-xs font-medium bg-[#F8FAFC] border border-[#E2E7EE] rounded-lg text-[#334155] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F]"
            >
              <option value="all">Semua Unit Kerja ({visibleUnits.length})</option>
              {visibleUnits.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter grade karyawan"
              value={gradeFilter}
              onChange={(e) => {
                setGradeFilter(e.target.value);
                setPage(1);
              }}
              className="px-3 py-2 text-xs font-medium bg-[#F8FAFC] border border-[#E2E7EE] rounded-lg text-[#334155] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F]"
            >
              <option value="all">Semua Grade</option>
              {grades.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter status kontrak karyawan"
              value={contractFilter}
              onChange={(e) => {
                setContractFilter(e.target.value);
                setPage(1);
              }}
              className="px-3 py-2 text-xs font-medium bg-[#F8FAFC] border border-[#E2E7EE] rounded-lg text-[#334155] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F]"
            >
              <option value="all">Semua Status Kontrak</option>
              {contractStatuses.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>

        {filteredEmployees.length === 0 ? (
          <div className="px-6 py-16 text-center space-y-2">
            <p className="text-sm font-medium text-[#0F172A]">
              Tidak ada karyawan yang sesuai filter
            </p>
            <p className="text-xs text-[#64748B]">
              Coba ubah kata kunci pencarian atau reset filter di atas.
            </p>
          </div>
        ) : subView === 'directory' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E7EE] bg-[#FAFBFD] text-xs font-medium text-[#64748B]">
                  <th className="py-3 pl-6 pr-3">Karyawan</th>
                  <th className="py-3 px-3">Jabatan &amp; Grade</th>
                  <th className="py-3 px-3">Unit Kerja</th>
                  <th className="py-3 px-3 text-right">Aktif</th>
                  <th className="py-3 px-3 text-right">≤90 Hr</th>
                  <th className="py-3 px-3 text-right">Kedaluwarsa</th>
                  <th className="py-3 px-3 text-right">SK</th>
                  <th className="py-3 pl-3 pr-6">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E7EE] text-sm">
                {pagedEmployees.map((emp) => {
                  const unit = unitMap.get(emp.unitId);
                  const certStats = certStatsByEmp.get(emp.id) ?? {
                    valid: 0,
                    soon: 0,
                    expired: 0,
                  };
                  const skRoles = skRolesByEmp.get(emp.id) ?? 0;

                  return (
                    <tr
                      key={emp.id}
                      onClick={() => onSelectEmployee(emp.id)}
                      className="hover:bg-[#F8FAFC] cursor-pointer transition-colors"
                    >
                      <td className="py-3 pl-6 pr-3">
                        <div className="flex items-center gap-3 min-w-[210px]">
                          <EmployeeAvatar
                            name={emp.name}
                            avatarUrl={emp.avatarUrl}
                            size="md"
                          />
                          <div className="min-w-0">
                            <div className="text-[13px] font-semibold text-[#0F172A] truncate">
                              {emp.name}
                            </div>
                            <div className="text-[11px] font-mono text-[#64748B] tabular-nums">
                              {emp.nip}
                              {emp.concurrentPositions && emp.concurrentPositions.length > 0 && (
                                <span className="text-[#1E3A5F] font-sans font-medium ml-1.5">
                                  · +{emp.concurrentPositions.length} rangkap
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 max-w-[290px]">
                        <div className="text-[13px] text-[#0F172A] truncate" title={emp.position}>
                          {emp.position}
                        </div>
                        <div className="text-[11px] text-[#64748B] truncate">
                          {emp.grade}
                          {emp.level ? ` · Level ${emp.level}` : ''}
                          {emp.department ? ` · ${emp.department}` : ''}
                        </div>
                      </td>
                      <td className="py-3 px-3 max-w-[230px]">
                        <div className="text-xs text-[#334155] truncate" title={unit?.name}>
                          {unit?.name ?? '—'}
                        </div>
                        <div className="text-[11px] text-[#64748B] truncate">
                          {emp.unitGroup ?? unit?.group ?? '—'}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-xs tabular-nums">
                        <span className={certStats.valid > 0 ? 'text-[#15803D] font-medium' : 'text-[#94A3B8]'}>
                          {certStats.valid}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-xs tabular-nums">
                        <span className={certStats.soon > 0 ? 'text-[#B45309] font-semibold' : 'text-[#94A3B8]'}>
                          {certStats.soon}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-xs tabular-nums">
                        <span className={certStats.expired > 0 ? 'text-[#B91C1C] font-semibold' : 'text-[#94A3B8]'}>
                          {certStats.expired}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-xs text-[#334155] tabular-nums whitespace-nowrap">
                        {skRoles > 0 ? `${skRoles} posisi` : '—'}
                      </td>
                      <td className="py-3 pl-3 pr-6 text-xs text-[#475569] whitespace-nowrap">
                        {emp.employmentStatus}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div>
            {/* Legend strip */}
            <div className="px-4 py-2.5 border-b border-[#E2E7EE] bg-[#FAFBFD] flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-[#475569]">
              <span className="inline-flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-[#15803D]" />
                <span>Berlaku (&gt;90 hr)</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#B45309]" />
                <span>Jatuh tempo ≤90 hr</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 text-[#C2410C]" />
                <span>Kritis ≤30 hr</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <X className="w-3.5 h-3.5 text-[#B91C1C]" />
                <span>Kedaluwarsa</span>
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#94A3B8]">
                <span>—</span>
                <span>Belum dimiliki</span>
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E2E7EE] bg-[#FAFBFD] text-[11px] font-medium text-[#64748B]">
                    <th className="py-3 px-4 sticky left-0 bg-[#FAFBFD] z-10 min-w-[210px] border-r border-[#E2E7EE]">
                      Karyawan
                    </th>
                    {data.schemes.map((scheme) => (
                      <th
                        key={scheme.id}
                        title={scheme.name}
                        className="py-3 px-2.5 text-center font-mono whitespace-nowrap"
                      >
                        {scheme.code}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E7EE] text-xs">
                  {pagedEmployees.map((emp) => (
                    <tr key={emp.id} className="hover:bg-[#F8FAFC] transition-colors">
                      <td className="py-2.5 px-4 sticky left-0 bg-white z-10 border-r border-[#E2E7EE]">
                        <button
                          type="button"
                          onClick={() => onSelectEmployee(emp.id)}
                          className="text-left hover:text-[#1E3A5F] font-medium text-[#0F172A] truncate block max-w-[190px]"
                        >
                          {emp.name}
                        </button>
                        <div className="text-[10px] font-mono text-[#64748B] tabular-nums">
                          {emp.nip}
                        </div>
                      </td>
                      {data.schemes.map((scheme) => {
                        const cert = findBestCertification(
                          emp.id,
                          scheme.id,
                          data.certifications
                        );
                        if (!cert) {
                          return (
                            <td key={scheme.id} className="py-2.5 px-2.5 text-center text-[#CBD3DE]">
                              —
                            </td>
                          );
                        }
                        const status = getValidityStatus(cert.expiryDate);
                        return (
                          <td key={scheme.id} className="py-2.5 px-2.5 text-center">
                            <button
                              type="button"
                              onClick={() => onSelectCert(cert.id)}
                              title={`${scheme.name} · ${cert.certificateNumber}`}
                              className="inline-flex items-center justify-center w-7 h-7 rounded-md hover:bg-[#EAEFF5] transition-colors"
                            >
                              {status === 'active' && (
                                <Check className="w-4 h-4 text-[#15803D]" />
                              )}
                              {status === 'warning' && (
                                <Clock className="w-4 h-4 text-[#B45309]" />
                              )}
                              {status === 'critical' && (
                                <AlertCircle className="w-4 h-4 text-[#C2410C]" />
                              )}
                              {status === 'expired' && (
                                <X className="w-4 h-4 text-[#B91C1C]" />
                              )}
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Pagination footer */}
        {filteredEmployees.length > 0 && (
          <div className="px-6 py-3 border-t border-[#E2E7EE] bg-[#FAFBFD] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#64748B]">
            <span className="tabular-nums">
              Menampilkan {(pageStart + 1).toLocaleString('id-ID')}–
              {Math.min(pageStart + PAGE_SIZE, filteredEmployees.length).toLocaleString('id-ID')}{' '}
              dari {filteredEmployees.length.toLocaleString('id-ID')} karyawan
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 font-medium text-[#334155] bg-white border border-[#CBD3DE] rounded-md hover:bg-[#F8FAFC] disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Sebelumnya</span>
              </button>
              <span className="font-mono text-[11px] text-[#334155] tabular-nums px-1.5">
                {safePage} / {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 font-medium text-[#334155] bg-white border border-[#CBD3DE] rounded-md hover:bg-[#F8FAFC] disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <span>Berikutnya</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
