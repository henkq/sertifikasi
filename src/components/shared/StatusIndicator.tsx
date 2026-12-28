import { AlertCircle, AlertTriangle, CheckCircle2, Clock, Minus } from 'lucide-react';
import { SKComplianceStatus, ValidityStatus } from '../../types/monitoring';
import { getSKComplianceLabel, getValidityLabel } from '../../utils/compliance';

export function ValidityStatusText({
  status,
  compact = false,
}: {
  status: ValidityStatus | 'missing' | 'not_required';
  compact?: boolean;
}) {
  if (status === 'not_required') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B] whitespace-nowrap">
        <Minus className="w-3.5 h-3.5 shrink-0" />
        <span>Tidak wajib</span>
      </span>
    );
  }

  if (status === 'missing') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B91C1C] whitespace-nowrap">
        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
        <span>Belum dimiliki</span>
      </span>
    );
  }

  const config: Record<
    ValidityStatus,
    { color: string; Icon: typeof CheckCircle2; short: string }
  > = {
    expired: {
      color: 'text-[#B91C1C]',
      Icon: AlertCircle,
      short: 'Kedaluwarsa',
    },
    critical: {
      color: 'text-[#C2410C]',
      Icon: AlertTriangle,
      short: 'Kritis',
    },
    warning: {
      color: 'text-[#B45309]',
      Icon: Clock,
      short: '≤90 hari',
    },
    active: {
      color: 'text-[#15803D]',
      Icon: CheckCircle2,
      short: 'Berlaku',
    },
  };

  const { color, Icon, short } = config[status];
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap ${color}`}>
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{compact ? short : getValidityLabel(status)}</span>
    </span>
  );
}

export function SKComplianceText({ status }: { status: SKComplianceStatus }) {
  const map: Record<
    SKComplianceStatus,
    { color: string; Icon: typeof CheckCircle2 }
  > = {
    compliant: { color: 'text-[#15803D]', Icon: CheckCircle2 },
    attention: { color: 'text-[#B45309]', Icon: Clock },
    non_compliant: { color: 'text-[#B91C1C]', Icon: AlertCircle },
  };
  const { color, Icon } = map[status];

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap ${color}`}>
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{getSKComplianceLabel(status)}</span>
    </span>
  );
}

export function DaysCountdownText({ days }: { days: number | null }) {
  if (days === null) {
    return <span className="font-mono text-xs text-[#64748B] tabular-nums">—</span>;
  }

  let colorClass = 'text-[#334155]';
  let text = `${days} hr`;
  if (days < 0) {
    colorClass = 'text-[#B91C1C] font-semibold';
    text = `-${Math.abs(days)} hr`;
  } else if (days === 0) {
    colorClass = 'text-[#B91C1C] font-semibold';
    text = 'Hari ini';
  } else if (days <= 30) {
    colorClass = 'text-[#C2410C] font-semibold';
  } else if (days <= 90) {
    colorClass = 'text-[#B45309] font-medium';
  }

  return (
    <span className={`font-mono text-xs tabular-nums whitespace-nowrap ${colorClass}`}>
      {text}
    </span>
  );
}
