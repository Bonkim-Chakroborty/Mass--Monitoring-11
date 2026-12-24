import { useMemo, useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { translateComplaintCategory, translateComplaintStatus } from '../i18n/translations';
import { LIMITS } from '../utils/calculations';
import type {
  Complaint,
  ComplaintCategory,
  ComplaintStatus,
  Member,
} from '../types/mess';

interface ComplaintsViewProps {
  members: Member[];
  complaints: Complaint[];
  todayDate: string;
  onAddComplaint: (complaint: Omit<Complaint, 'id'>) => void;
  onUpdateStatus: (complaintId: string, status: ComplaintStatus) => void;
  onDeleteComplaint: (complaintId: string) => void;
}

const CATEGORIES: ComplaintCategory[] = [
  'Food Quality',
  'Bazar & Cost',
  'Hygiene',
  'Timing',
  'Other',
];

export function ComplaintsView({
  members,
  complaints,
  todayDate,
  onAddComplaint,
  onUpdateStatus,
  onDeleteComplaint,
}: ComplaintsViewProps) {
  const { t, lang, fmt, num } = useI18n();
  const [filter, setFilter] = useState<'all' | ComplaintStatus>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [memberId, setMemberId] = useState(members[0]?.id ?? '');
  const [category, setCategory] = useState<ComplaintCategory>('Food Quality');
  const [error, setError] = useState('');

  const filtered = useMemo(() => {
    const list = filter === 'all' ? complaints : complaints.filter((c) => c.status === filter);
    return list.slice().sort((a, b) => b.date.localeCompare(a.date));
  }, [complaints, filter]);

  const memberName = (id: string) => members.find((m) => m.id === id)?.name ?? t.app.member;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) {
      setError(t.complaints.validationRequired);
      return;
    }
    onAddComplaint({
      title: title.trim().slice(0, LIMITS.TITLE_MAX),
      description: description.trim().slice(0, LIMITS.BODY_MAX),
      memberId,
      category,
      date: todayDate,
      status: 'Open',
    });
    setTitle('');
    setDescription('');
    setError('');
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-[#141518]">{t.complaints.title}</h2>
          <p className="text-sm text-[#636873] mt-0.5">
            {fmt(t.complaints.subtitle, {
              unresolved: num(complaints.filter((c) => c.status !== 'Resolved').length),
              total: num(complaints.length),
            })}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setMemberId(members[0]?.id ?? '');
            setError('');
            setModalOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#111214] text-white text-sm font-medium hover:bg-[#23252A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4 text-[#C6F432]" />
          <span>{t.complaints.logComplaint}</span>
        </button>
      </div>

      <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-white rounded-xl border border-black/[0.06]">
        {(
          [
            { id: 'all', label: t.complaints.filterAll },
            { id: 'Open', label: translateComplaintStatus('Open', lang) },
            { id: 'In Review', label: translateComplaintStatus('In Review', lang) },
            { id: 'Resolved', label: translateComplaintStatus('Resolved', lang) },
          ] as const
        ).map((st) => (
          <button
            key={st.id}
            type="button"
            onClick={() => setFilter(st.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              filter === st.id
                ? 'bg-[#111214] text-white'
                : 'text-[#525866] hover:text-[#141518]'
            }`}
          >
            {st.label}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-[22px] border border-black/[0.06] shadow-[0_1px_3px_rgba(0,0,0,0.03)] divide-y divide-neutral-100">
        {filtered.length === 0 ? (
          <div className="py-14 text-center text-sm text-[#6B7280]">
            {t.complaints.emptyState}
          </div>
        ) : (
          filtered.map((cmp) => (
            <div
              key={cmp.id}
              className="p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4 hover:bg-[#FAFAFB]"
            >
              <div className="min-w-0 flex-1">
                <div className="text-xs text-[#6B7280]">
                  {fmt(t.complaints.submittedByLine, {
                    category: translateComplaintCategory(cmp.category, lang),
                    name: memberName(cmp.memberId),
                    date: num(cmp.date),
                  })}
                </div>
                <h3 className="font-display text-[15px] font-bold text-[#141518] mt-1">
                  {cmp.title}
                </h3>
                <p className="text-sm text-[#4B5563] mt-1 leading-relaxed">{cmp.description}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <label htmlFor={`status-${cmp.id}`} className="sr-only">
                  {fmt(t.complaints.statusSelectAria, { title: cmp.title })}
                </label>
                <select
                  id={`status-${cmp.id}`}
                  value={cmp.status}
                  onChange={(e) => onUpdateStatus(cmp.id, e.target.value as ComplaintStatus)}
                  className={`h-9 px-3 rounded-xl text-xs font-semibold border border-black/10 cursor-pointer ${
                    cmp.status === 'Resolved'
                      ? 'bg-[#E6F6EC] text-[#14532D]'
                      : cmp.status === 'In Review'
                        ? 'bg-[#EFEAFE] text-[#3F2E8D]'
                        : 'bg-[#FCECEC] text-[#8F1D32]'
                  }`}
                >
                  <option value="Open">{translateComplaintStatus('Open', lang)}</option>
                  <option value="In Review">{translateComplaintStatus('In Review', lang)}</option>
                  <option value="Resolved">{translateComplaintStatus('Resolved', lang)}</option>
                </select>
                <button
                  type="button"
                  aria-label={fmt(t.complaints.deleteAria, { title: cmp.title })}
                  onClick={() => onDeleteComplaint(cmp.id)}
                  className="p-2 rounded-lg text-[#6B7280] hover:bg-[#FCECEC] hover:text-[#9F1239] cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-[1px]">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="cmp-modal-title"
            className="w-full max-w-md bg-white rounded-[22px] border border-black/[0.08] shadow-xl p-6"
          >
            <div className="flex items-center justify-between mb-5">
              <h3 id="cmp-modal-title" className="font-display text-lg font-bold text-[#141518]">
                {t.complaints.modalTitle}
              </h3>
              <button
                type="button"
                aria-label={t.app.closeDialog}
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-[#6B7280] hover:bg-[#F4F5F7] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="px-3.5 py-2.5 rounded-xl bg-[#FCECEC] text-[#9F1239] text-xs font-medium">
                  {error}
                </div>
              )}
              <div>
                <label htmlFor="cmp-title" className="block text-xs font-medium text-[#374151] mb-1.5">
                  {t.complaints.fieldSubject}
                </label>
                <input
                  id="cmp-title"
                  type="text"
                  maxLength={LIMITS.TITLE_MAX}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={t.complaints.placeholderSubject}
                  className="w-full h-10 px-3.5 rounded-xl border border-black/10 text-sm focus:outline-none focus:ring-2 focus:ring-[#111214]/20"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="cmp-member" className="block text-xs font-medium text-[#374151] mb-1.5">
                    {t.complaints.fieldSubmittedBy}
                  </label>
                  <select
                    id="cmp-member"
                    value={memberId}
                    onChange={(e) => setMemberId(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-black/10 text-sm bg-white"
                  >
                    {members.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="cmp-cat" className="block text-xs font-medium text-[#374151] mb-1.5">
                    {t.complaints.fieldCategory}
                  </label>
                  <select
                    id="cmp-cat"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ComplaintCategory)}
                    className="w-full h-10 px-3 rounded-xl border border-black/10 text-sm bg-white"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {translateComplaintCategory(c, lang)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label htmlFor="cmp-desc" className="block text-xs font-medium text-[#374151] mb-1.5">
                  {t.complaints.fieldDetails}
                </label>
                <textarea
                  id="cmp-desc"
                  rows={3}
                  maxLength={LIMITS.BODY_MAX}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={t.complaints.placeholderDetails}
                  className="w-full p-3.5 rounded-xl border border-black/10 text-sm focus:outline-none focus:ring-2 focus:ring-[#111214]/20"
                />
              </div>
              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-sm font-medium text-[#525866] hover:bg-[#F4F5F7] cursor-pointer"
                >
                  {t.app.cancel}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#111214] text-white text-sm font-medium hover:bg-[#23252A] cursor-pointer"
                >
                  {t.complaints.submit}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
