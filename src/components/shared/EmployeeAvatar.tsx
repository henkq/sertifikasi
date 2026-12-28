import { useState } from 'react';
import { getInitials } from '../../utils/compliance';

const AVATAR_TONES = [
  'bg-[#E6ECF3] text-[#1E3A5F]',
  'bg-[#EAEFF2] text-[#2C4A5E]',
  'bg-[#ECEEF5] text-[#334168]',
  'bg-[#E8F0EE] text-[#244E46]',
  'bg-[#F0ECE8] text-[#5B4331]',
];

function getToneClass(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_TONES[Math.abs(hash) % AVATAR_TONES.length];
}

export function EmployeeAvatar({
  name,
  avatarUrl,
  size = 'md',
}: {
  name: string;
  avatarUrl?: string;
  size?: 'sm' | 'md' | 'lg';
}) {
  const [imgFailed, setImgFailed] = useState(false);

  const sizeClass =
    size === 'sm'
      ? 'w-7 h-7 text-[11px]'
      : size === 'lg'
        ? 'w-12 h-12 text-sm'
        : 'w-9 h-9 text-xs';

  if (avatarUrl && !imgFailed) {
    return (
      <img
        src={avatarUrl}
        alt={`Foto profil ${name}`}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`${sizeClass} rounded-full object-cover object-top shrink-0 ring-1 ring-black/8`}
      />
    );
  }

  return (
    <div
      aria-label={name}
      className={`${sizeClass} ${getToneClass(name)} rounded-full flex items-center justify-center font-semibold shrink-0 select-none`}
    >
      {getInitials(name)}
    </div>
  );
}
