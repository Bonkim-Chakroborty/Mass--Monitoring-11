import type { LucideIcon } from 'lucide-react';
import { Inbox } from 'lucide-react';

interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: LucideIcon;
  action?: React.ReactNode;
}

export function EmptyState({
  title,
  description,
  icon: Icon = Inbox,
  action,
}: EmptyStateProps) {
  return (
    <div className="px-6 py-10 text-center flex flex-col items-center justify-center gap-2">
      <span className="w-11 h-11 rounded-2xl bg-[#F4F5F7] text-[#6B7280] flex items-center justify-center">
        <Icon className="w-5 h-5" strokeWidth={1.8} />
      </span>
      <p className="text-sm font-medium text-[#141518] mt-1">{title}</p>
      {description && (
        <p className="text-xs text-[#6B7280] max-w-sm leading-relaxed">{description}</p>
      )}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
