import { useMemo, useState } from 'react';
import { Award, FileText, Plus } from 'lucide-react';
import { AppDataState } from '../../types/monitoring';
import {
  formatDateID,
  formatMonthYearID,
  getDaysRemaining,
  getValidityStatus,
  parseISODate,
} from '../../utils/compliance';
import {
  DaysCountdownText,
  ValidityStatusText,
} from '../shared/StatusIndicator';

type ScheduleFilter = 'all' | 'cert' | 'sk';

interface ScheduleViewProps {
  data: AppDataState;
  onSelectCert: (certId: string) => void;
  onSelectSK: (skId: string) => void;
  onOpenNewCert: () => void;
  onOpenNewSK: () => void;
}

interface AgendaItem {
  id: string;
  kind: 'cert' | 'sk';
  title: string;
  subtitle: string;
  code: string;
  unitName: string;
  expiryDate: string;
  days: number;
  monthKey: string;
  monthLabel: string;
  isPast: boolean;
}

export function ScheduleView({
  data,
  onSelectCert,
  onSelectSK,
  onOpenNewCert,
  onOpenNewSK,
}: ScheduleViewProps) {
  const [filter, setFilter] = useState<ScheduleFilter>('all');

  const items = useMemo<AgendaItem[]>(() => {
    const list: AgendaItem[] = [];

    if (filter === 'all' || filter === 'cert') {
      data.certifications.forEach((c) => {
        const emp = data.employees.find((e) => e.id === c.employeeId);
        const scheme = data.schemes.find((s) => s.id === c.schemeId);
        const unit = data.units.find((u) => u.id === emp?.unitId);
        const d = parseISODate(c.expiryDate);
        const days = getDaysRemaining(c.expiryDate);
        list.push({
          id: c.id,
          kind: 'cert',
          title: scheme?.name ?? 'Sertifikasi',
          subtitle: emp?.name ?? '—',
          code: c.certificateNumber,
          unitName: unit?.name ?? '—',
          expiryDate: c.expiryDate,
          days,
          monthKey: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
          monthLabel: formatMonthYearID(d.getFullYear(), d.getMonth()),
          isPast: days < 0,
        });
      });
    }

    if (filter === 'all' || filter === 'sk') {
      data.decrees.forEach((sk) => {
        const unit = data.units.find((u) => u.id === sk.unitId);
        const d = parseISODate(sk.expiryDate);
        const days = getDaysRemaining(sk.expiryDate);
        list.push({
          id: sk.id,
          kind: 'sk',
          title: sk.organName,
          subtitle: `SK Organ · ${sk.members.length} personel`,
          code: sk.skNumber,
          unitName: unit?.name ?? '—',
          expiryDate: sk.expiryDate,
          days,
          monthKey: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
          monthLabel: formatMonthYearID(d.getFullYear(), d.getMonth()),
          isPast: days < 0,
        });
      });
    }

    return list.sort((a, b) => a.expiryDate.localeCompare(b.expiryDate));
  }, [data, filter]);

  const grouped = useMemo(() => {
    const overdue = items.filter((i) => i.isPast);
    const upcomingMap = new Map<string, { label: string; rows: AgendaItem[] }>();
    items
      .filter((i) => !i.isPast)
      .forEach((item) => {
        const existing = upcomingMap.get(item.monthKey);
        if (existing) existing.rows.push(item);
        else upcomingMap.set(item.monthKey, { label: item.monthLabel, rows: [item] });
      });
    return {
      overdue,
      months: Array.from(upcomingMap.entries()),
    };
  }, [items]);

  const renderRow = (item: AgendaItem) => {
    const status = getValidityStatus(item.expiryDate);
    const isSK = item.kind === 'sk';
    return (
      <button
        key={`${item.kind}-${item.id}`}
        type="button"
        onClick={() => (isSK ? onSelectSK(item.id) : onSelectCert(item.id))}
        className="w-full px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-left hover:bg-[#F8FAFC] transition-colors"
      >
        <div className="flex items-start gap-3 min-w-0 flex-1">
          <div className="mt-0.5 text-[#64748B] shrink-0">
            {isSK ? <FileText className="w-4 h-4 text-[#1E3A5F]" /> : <Award className="w-4 h-4" />}
          </div>
          <div className="min-w-0">
            <div className="text-sm font-medium text-[#0F172A] truncate">
              {item.title}
            </div>
            <div className="text-xs text-[#64748B] mt-0.5 truncate">
              <span>{item.subtitle}</span>
              <span className="mx-1.5" aria-hidden="true">·</span>
              <span>{item.unitName}</span>
              <span className="mx-1.5" aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{item.code}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-5 pl-7 sm:pl-0 shrink-0">
          <span className="font-mono text-xs text-[#334155] tabular-nums w-[88px] sm:text-right">
            {formatDateID(item.expiryDate)}
          </span>
          <div className="w-[70px] text-right">
            <DaysCountdownText days={item.days} />
          </div>
          <div className="w-[100px]">
            <ValidityStatusText status={status} compact />
          </div>
        </div>
      </button>
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-[#EAEFF5] rounded-lg self-start">
          {(
            [
              { id: 'all', label: 'Semua Agenda' },
              { id: 'cert', label: 'Hanya Sertifikasi' },
              { id: 'sk', label: 'Hanya SK Organ' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                filter === tab.id
                  ? 'bg-white text-[#0F172A] shadow-[0_1px_2px_rgba(15,23,42,0.06)]'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <span className="text-xs text-[#64748B] font-mono tabular-nums">
          {items.length} jadwal jatuh tempo
        </span>
      </div>

      {items.length === 0 && (
        <section className="bg-white border border-[#E2E7EE] rounded-xl px-6 py-16 text-center space-y-3">
          <p className="text-sm font-medium text-[#0F172A]">
            Belum ada jadwal masa berlaku yang tercatat
          </p>
          <p className="text-xs text-[#64748B]">
            Catat sertifikasi karyawan atau terbitkan SK organ agar jatuh tempo tampil otomatis di kalender ini.
          </p>
          <div className="pt-1 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={onOpenNewCert}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#1E3A5F] hover:bg-[#152B47] rounded-lg"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Catat Sertifikasi</span>
            </button>
            <button
              type="button"
              onClick={onOpenNewSK}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#334155] border border-[#CBD3DE] rounded-lg hover:bg-[#F8FAFC]"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Terbitkan SK Baru</span>
            </button>
          </div>
        </section>
      )}

      {/* Overdue section */}
      {grouped.overdue.length > 0 && (
        <section className="bg-white border border-[#E2E7EE] rounded-xl overflow-hidden">
          <div className="px-6 py-3 border-b border-[#E2E7EE] bg-[#FEF2F2]/60 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#B91C1C]">
              Melewati Masa Berlaku
            </h2>
            <span className="font-mono text-xs text-[#B91C1C] tabular-nums">
              {grouped.overdue.length} item
            </span>
          </div>
          <div className="divide-y divide-[#E2E7EE]">
            {grouped.overdue.map(renderRow)}
          </div>
        </section>
      )}

      {/* Chronological monthly sections */}
      <div className="space-y-4">
        {grouped.months.map(([monthKey, group]) => (
          <section
            key={monthKey}
            className="bg-white border border-[#E2E7EE] rounded-xl overflow-hidden"
          >
            <div className="px-6 py-3 border-b border-[#E2E7EE] bg-[#FAFBFD] flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#0F172A]">
                {group.label}
              </h2>
              <span className="font-mono text-xs text-[#64748B] tabular-nums">
                {group.rows.length} item
              </span>
            </div>
            <div className="divide-y divide-[#E2E7EE]">
              {group.rows.map(renderRow)}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
