import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export interface BreadcrumbItem {
  label: string;
  to?: string;
}

interface BreadcrumbProps {
  items: BreadcrumbItem[];
  className?: string;
}

export function Breadcrumb({ items, className = '' }: BreadcrumbProps) {
  return (
    <nav aria-label="Breadcrumb" className={`flex items-center gap-1 text-[11.5px] text-[#7C828D] min-w-0 ${className}`}>
      {items.map((item, idx) => {
        const isLast = idx === items.length - 1;
        return (
          <span key={`${item.label}-${idx}`} className="inline-flex items-center gap-1 min-w-0">
            {idx > 0 && <ChevronRight className="w-3 h-3 shrink-0 text-[#9CA3AF]" aria-hidden="true" />}
            {item.to && !isLast ? (
              <Link
                to={item.to}
                className="hover:text-[#141518] transition-colors whitespace-nowrap truncate"
              >
                {item.label}
              </Link>
            ) : (
              <span className={`whitespace-nowrap truncate ${isLast ? 'text-[#525866] font-medium' : ''}`}>
                {item.label}
              </span>
            )}
          </span>
        );
      })}
    </nav>
  );
}
