import { useState } from 'react';
import { Megaphone, MessageSquareWarning } from 'lucide-react';
import { NoticesView } from '../components/NoticesView';
import { ComplaintsView } from '../components/ComplaintsView';
import { useI18n } from '../i18n/I18nContext';
import type { Complaint, ComplaintStatus, Member, Notice } from '../types/mess';

interface NoticesComplaintsPageProps {
  initialTab?: 'notices' | 'complaints';
  notices: Notice[];
  complaints: Complaint[];
  members: Member[];
  managerName: string;
  todayDate: string;
  onAddNotice: (draft: Omit<Notice, 'id'>) => void;
  onTogglePin: (id: string) => void;
  onDeleteNotice: (id: string) => void;
  onAddComplaint: (draft: Omit<Complaint, 'id'>) => void;
  onUpdateComplaintStatus: (id: string, status: ComplaintStatus) => void;
  onDeleteComplaint: (id: string) => void;
}

export function NoticesComplaintsPage({
  initialTab = 'notices',
  notices,
  complaints,
  members,
  managerName,
  todayDate,
  onAddNotice,
  onTogglePin,
  onDeleteNotice,
  onAddComplaint,
  onUpdateComplaintStatus,
  onDeleteComplaint,
}: NoticesComplaintsPageProps) {
  const { t, lang, num } = useI18n();
  const [tab, setTab] = useState<'notices' | 'complaints'>(initialTab);
  const openCount = complaints.filter((c) => c.status !== 'Resolved').length;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className={`font-display text-2xl font-bold text-[#141518] ${lang === 'bn' ? 'tracking-normal' : 'tracking-tight'}`}>
            {t.phase1.noticesComplaintsTitle}
          </h2>
          <p className="text-sm text-[#636873] mt-0.5">
            {t.phase1.noticesComplaintsSubtitle}
          </p>
        </div>

        <div
          role="tablist"
          aria-label={t.phase1.noticesComplaintsTitle}
          className="inline-flex items-center gap-1 p-1 rounded-xl bg-white border border-black/[0.06] self-start sm:self-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'notices'}
            onClick={() => setTab('notices')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
              tab === 'notices'
                ? 'bg-[#111214] text-white'
                : 'text-[#525866] hover:text-[#141518]'
            }`}
          >
            <Megaphone className="w-3.5 h-3.5" />
            <span>{t.phase1.tabNotices}</span>
            <span className="font-mono-num tabular-nums opacity-75">({num(notices.length)})</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'complaints'}
            onClick={() => setTab('complaints')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
              tab === 'complaints'
                ? 'bg-[#111214] text-white'
                : 'text-[#525866] hover:text-[#141518]'
            }`}
          >
            <MessageSquareWarning className="w-3.5 h-3.5" />
            <span>{t.phase1.tabComplaints}</span>
            <span className={`font-mono-num tabular-nums ${tab === 'complaints' ? 'text-[#C6F432]' : 'text-[#8F1D32]'}`}>
              ({num(openCount)})
            </span>
          </button>
        </div>
      </div>

      {tab === 'notices' ? (
        <NoticesView
          notices={notices}
          managerName={managerName}
          todayDate={todayDate}
          onAddNotice={onAddNotice}
          onTogglePin={onTogglePin}
          onDeleteNotice={onDeleteNotice}
        />
      ) : (
        <ComplaintsView
          members={members}
          complaints={complaints}
          todayDate={todayDate}
          onAddComplaint={onAddComplaint}
          onUpdateStatus={onUpdateComplaintStatus}
          onDeleteComplaint={onDeleteComplaint}
        />
      )}
    </div>
  );
}
