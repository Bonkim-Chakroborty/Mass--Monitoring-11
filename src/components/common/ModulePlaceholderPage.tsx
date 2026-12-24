import type { LucideIcon } from 'lucide-react';
import { ArrowLeft, ArrowRight, CheckCircle2, Info } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useI18n } from '../../i18n/I18nContext';
import type { PlannedEndpointSpec } from '../../services/messService';

interface ModulePlaceholderPageProps {
  icon: LucideIcon;
  title: string;
  subtitle: string;
  description: string;
  capabilities: readonly string[];
  endpoints: readonly PlannedEndpointSpec[];
  relatedLink?: {
    label: string;
    to: string;
  };
  previewSection?: React.ReactNode;
}

export function ModulePlaceholderPage({
  icon: Icon,
  title,
  subtitle,
  description,
  capabilities,
  endpoints,
  relatedLink,
  previewSection,
}: ModulePlaceholderPageProps) {
  const { t, lang } = useI18n();

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="min-w-0">
          <div className="text-xs font-medium text-[#6B7280] flex flex-wrap items-center gap-2 mb-1">
            <span>{t.phase1.statusInDevelopment}</span>
            <span aria-hidden="true">·</span>
            <span>{t.phase1.apiNotConnectedNote}</span>
          </div>
          <h2 className={`font-display text-2xl font-bold text-[#141518] ${lang === 'bn' ? 'tracking-normal' : 'tracking-tight'}`}>
            {title}
          </h2>
          <p className="text-sm text-[#636873] mt-0.5">{subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-black/[0.08] text-sm font-medium text-[#141518] hover:bg-[#ECEEF2] transition-colors whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t.phase1.backToDashboard}</span>
          </Link>
          {relatedLink && (
            <Link
              to={relatedLink.to}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#111214] text-white text-sm font-medium hover:bg-[#23252A] transition-colors whitespace-nowrap"
            >
              <span>{relatedLink.label}</span>
              <ArrowRight className="w-4 h-4 text-[#C6F432]" />
            </Link>
          )}
        </div>
      </div>

      {/* Honest Phase 1 scope card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <section className="lg:col-span-7 bg-white rounded-[22px] border border-black/[0.06] shadow-[0_1px_3px_rgba(0,0,0,0.03)] p-6 flex flex-col justify-between gap-5">
          <div>
            <div className="flex items-start gap-3.5">
              <span className="w-11 h-11 rounded-2xl bg-[#EFEAFE] text-[#3F2E8D] flex items-center justify-center shrink-0">
                <Icon className="w-5 h-5" strokeWidth={2} />
              </span>
              <div className="min-w-0">
                <h3 className="font-display text-[16px] font-bold text-[#141518]">
                  {t.phase1.plannedCapabilitiesHeading}
                </h3>
                <p className="text-sm text-[#525866] mt-1 leading-relaxed">
                  {description}
                </p>
              </div>
            </div>

            <ul className="mt-5 divide-y divide-neutral-100">
              {capabilities.map((cap, i) => (
                <li key={i} className="py-3 flex items-start gap-2.5 text-sm text-[#374151]">
                  <CheckCircle2 className="w-4 h-4 text-[#5B49A8] shrink-0 mt-0.5" strokeWidth={2} />
                  <span>{cap}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex items-start gap-2.5 pt-3 border-t border-neutral-100 text-xs text-[#636873]">
            <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#525866]" />
            <span>{t.phase1.mandatoryRulesNote}</span>
          </div>
        </section>

        <section className="lg:col-span-5 bg-[#111214] text-white rounded-[22px] p-6 flex flex-col justify-between gap-4">
          <div>
            <h3 className="font-display text-[15px] font-bold text-white">
              {t.phase1.plannedEndpointsHeading}
            </h3>
            <p className="text-xs text-[#9CA3AF] mt-1">{t.phase1.apiNotConnectedNote}</p>

            <div className="mt-4 divide-y divide-white/[0.08]">
              {endpoints.map((ep) => (
                <div key={`${ep.method}-${ep.path}`} className="py-3 space-y-1">
                  <div className="flex items-center gap-2 font-mono text-xs">
                    <span className="text-[#C6F432] font-semibold shrink-0">{ep.method}</span>
                    <span className="text-white/90 truncate">{ep.path}</span>
                  </div>
                  <p className="text-xs text-[#A0A5B1] leading-snug">{ep.purpose}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      {previewSection}
    </div>
  );
}
