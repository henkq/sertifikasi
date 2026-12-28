import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Search, X } from 'lucide-react';
import { Employee, UnitKerja } from '../../types/monitoring';

interface EmployeeSearchSelectProps {
  employees: Employee[];
  units: UnitKerja[];
  value: string;
  onChange: (employeeId: string) => void;
  placeholder?: string;
  compact?: boolean;
}

const MAX_VISIBLE = 30;

export function EmployeeSearchSelect({
  employees,
  units,
  value,
  onChange,
  placeholder = 'Cari nama atau NPP karyawan...',
  compact = false,
}: EmployeeSearchSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const unitNameMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const u of units) map.set(u.id, u.name);
    return map;
  }, [units]);

  const selectedEmployee = useMemo(
    () => employees.find((e) => e.id === value) ?? null,
    [employees, value]
  );

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return employees.slice(0, MAX_VISIBLE);
    const out: Employee[] = [];
    for (let i = 0; i < employees.length; i++) {
      const emp = employees[i];
      const unitName = unitNameMap.get(emp.unitId) ?? '';
      if (
        emp.name.toLowerCase().includes(q) ||
        emp.nip.toLowerCase().includes(q) ||
        emp.position.toLowerCase().includes(q) ||
        unitName.toLowerCase().includes(q)
      ) {
        out.push(emp);
        if (out.length >= MAX_VISIBLE) break;
      }
    }
    return out;
  }, [employees, query, unitNameMap]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleOpen = () => {
    setOpen(true);
    window.setTimeout(() => inputRef.current?.focus(), 0);
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={handleOpen}
        className={`w-full flex items-center justify-between gap-2 text-left bg-white border border-[#CBD3DE] rounded-lg hover:border-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F] ${
          compact ? 'px-3 py-1.5 text-xs' : 'px-3 py-2 text-sm'
        }`}
      >
        <span className="min-w-0 truncate">
          {selectedEmployee ? (
            <>
              <span className="font-medium text-[#0F172A]">{selectedEmployee.name}</span>
              <span className="text-[#64748B] font-mono text-[11px] ml-1.5 tabular-nums">
                {selectedEmployee.nip}
              </span>
            </>
          ) : (
            <span className="text-[#64748B]">{placeholder}</span>
          )}
        </span>
        <ChevronDown className="w-3.5 h-3.5 text-[#64748B] shrink-0" />
      </button>

      {open && (
        <div className="absolute left-0 right-0 mt-1 z-40 bg-white border border-[#CBD3DE] rounded-lg shadow-lg overflow-hidden">
          <div className="p-2 border-b border-[#E2E7EE] flex items-center gap-2 bg-[#FAFBFD]">
            <Search className="w-3.5 h-3.5 text-[#64748B] shrink-0" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Ketik nama, NPP, jabatan, atau unit..."
              className="w-full text-xs bg-transparent text-[#0F172A] placeholder:text-[#64748B] focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Hapus pencarian"
                className="text-[#64748B] hover:text-[#0F172A]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="max-h-56 overflow-y-auto divide-y divide-[#F1F4F8]">
            {matches.length === 0 ? (
              <div className="px-3 py-4 text-xs text-[#64748B] text-center">
                Tidak ada karyawan yang cocok.
              </div>
            ) : (
              matches.map((emp) => {
                const isSelected = emp.id === value;
                return (
                  <button
                    key={emp.id}
                    type="button"
                    onClick={() => {
                      onChange(emp.id);
                      setOpen(false);
                      setQuery('');
                    }}
                    className={`w-full px-3 py-2 text-left hover:bg-[#F6F8FA] transition-colors ${
                      isSelected ? 'bg-[#EEF3F8]' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-[#0F172A] truncate">
                        {emp.name}
                      </span>
                      <span className="text-[11px] font-mono text-[#64748B] tabular-nums shrink-0">
                        {emp.nip}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#64748B] truncate mt-0.5">
                      {emp.position} · {unitNameMap.get(emp.unitId) ?? '—'}
                    </div>
                  </button>
                );
              })
            )}
          </div>

          <div className="px-3 py-1.5 border-t border-[#E2E7EE] bg-[#FAFBFD] text-[10px] text-[#64748B] tabular-nums">
            Menampilkan {matches.length} hasil teratas dari {employees.length} karyawan
          </div>
        </div>
      )}
    </div>
  );
}
