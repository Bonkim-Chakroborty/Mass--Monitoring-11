import type { LucideIcon } from 'lucide-react';

interface StatCardProps {
  label: string;
  value: string;
  sub: string;
  icon: LucideIcon;
  bgClass: string;
  inkClass: string;
  onClick?: () => void;
}

export function StatCard({
  label,
  value,
  sub,
  icon: Icon,
  bgClass,
  inkClass,
  onClick,
}: StatCardProps) {
  const baseClass = `${bgClass} rounded-[20px] p-4 text-left flex flex-col justify-between min-h-[126px]`;
  const interactiveClass = onClick
    ? 'hover:-translate-y-0.5 transition-transform duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111214]'
    : '';

  const inner = (
    <>
      <div className="flex items-start justify-between gap-2 min-h-[34px]">
        <span className="text-[12.5px] font-medium text-[#374151] leading-snug">
          {label}
        </span>
        <span className={`w-8 h-8 rounded-xl bg-white/75 flex items-center justify-center shrink-0 ${inkClass}`}>
          <Icon className="w-4 h-4" strokeWidth={2} />
        </span>
      </div>
      <div className="mt-2">
        <div className={`font-display text-[21px] xl:text-[19px] 2xl:text-[22px] font-bold tracking-tight font-mono-num tabular-nums whitespace-nowrap ${inkClass}`}>
          {value}
        </div>
        <div className="text-[11.5px] text-[#4B5563] mt-0.5 truncate">{sub}</div>
      </div>
    </>
  );

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={`${baseClass} ${interactiveClass}`}>
        {inner}
      </button>
    );
  }

  return <div className={baseClass}>{inner}</div>;
}
