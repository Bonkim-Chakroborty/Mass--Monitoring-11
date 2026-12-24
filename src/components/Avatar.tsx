import { useState } from 'react';

interface AvatarProps {
  name: string;
  src?: string;
  size?: 'sm' | 'md' | 'lg';
  tone?: 'dark' | 'light' | 'lavender' | 'lime';
}

const SIZE_MAP = {
  sm: 'w-8 h-8 text-xs',
  md: 'w-9 h-9 text-xs',
  lg: 'w-11 h-11 text-sm',
};

const TONE_MAP = {
  dark: 'bg-[#26282E] text-white',
  light: 'bg-[#ECEEF2] text-[#141518]',
  lavender: 'bg-[#EFEAFE] text-[#4C3B9E]',
  lime: 'bg-[#EFFAD4] text-[#3F6212]',
};

export function Avatar({ name, src, size = 'md', tone = 'lavender' }: AvatarProps) {
  const [failed, setFailed] = useState(false);
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('') || 'M';

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`${SIZE_MAP[size]} rounded-full object-cover shrink-0 bg-[#ECEEF2]`}
      />
    );
  }

  return (
    <span
      aria-label={name}
      className={`${SIZE_MAP[size]} ${TONE_MAP[tone]} rounded-full inline-flex items-center justify-center font-display font-semibold shrink-0 select-none`}
    >
      {initials}
    </span>
  );
}
