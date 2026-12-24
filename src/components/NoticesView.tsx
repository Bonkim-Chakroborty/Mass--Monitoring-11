import { useState } from 'react';
import { Pin, Plus, Trash2, X } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { translateNoticePriority } from '../i18n/translations';
import { LIMITS } from '../utils/calculations';
import type { Notice, NoticePriority } from '../types/mess';

interface NoticesViewProps {
  notices: Notice[];
  managerName: string;
  todayDate: string;
  onAddNotice: (notice: Omit<Notice, 'id'>) => void;
  onTogglePin: (noticeId: string) => void;
  onDeleteNotice: (noticeId: string) => void;
}

export function NoticesView({
  notices,
  managerName,
  todayDate,
  onAddNotice,
  onTogglePin,
  onDeleteNotice,
}: NoticesViewProps) {
  const { t, lang, fmt, num } = useI18n();
  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [priority, setPriority] = useState<NoticePriority>('Normal');
  const [pinned, setPinned] = useState(false);
  const [error, setError] = useState('');

  const sorted = notices.slice().sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    return b.date.localeCompare(a.date);
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) {
      setError(t.notices.validationRequired);
      return;
    }
    onAddNotice({
      title: title.trim().slice(0, LIMITS.TITLE_MAX),
      body: body.trim().slice(0, LIMITS.BODY_MAX),
      date: todayDate,
      authorName: managerName,
      priority,
      pinned,
    });
    setTitle('');
    setBody('');
    setPriority('Normal');
    setPinned(false);
    setError('');
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-[#141518]">{t.notices.title}</h2>
          <p className="text-sm text-[#636873] mt-0.5">{t.notices.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={() => {
            setError('');
            setModalOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#111214] text-white text-sm font-medium hover:bg-[#23252A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4 text-[#C6F432]" />
          <span>{t.notices.postNotice}</span>
        </button>
      </div>

      {sorted.length === 0 ? (
        <div className="bg-white rounded-[22px] border border-black/[0.06] py-16 text-center text-sm text-[#6B7280]">
          {t.notices.emptyState}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {sorted.map((notice) => (
            <article
              key={notice.id}
              className={`rounded-[22px] p-5 border flex flex-col justify-between gap-4 ${
                notice.pinned
                  ? 'bg-[#EFFAD4]/60 border-[#C6F432]/70'
                  : 'bg-white border-black/[0.06] shadow-[0_1px_3px_rgba(0,0,0,0.03)]'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="text-xs text-[#525866]">
                    {notice.pinned ? t.notices.pinnedPrefix : ''}
                    {translateNoticePriority(notice.priority, lang)} · {num(notice.date)}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      aria-label={
                        notice.pinned
                          ? fmt(t.notices.unpinAria, { title: notice.title })
                          : fmt(t.notices.pinAria, { title: notice.title })
                      }
                      onClick={() => onTogglePin(notice.id)}
                      className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                        notice.pinned
                          ? 'bg-[#111214] text-[#C6F432]'
                          : 'text-[#6B7280] hover:bg-[#F4F5F7]'
                      }`}
                    >
                      <Pin className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label={fmt(t.notices.deleteAria, { title: notice.title })}
                      onClick={() => onDeleteNotice(notice.id)}
                      className="p-1.5 rounded-lg text-[#6B7280] hover:bg-[#FCECEC] hover:text-[#9F1239] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <h3 className="font-display text-[17px] font-bold text-[#141518] mt-2">
                  {notice.title}
                </h3>
                <p className="text-sm text-[#4B5563] leading-relaxed mt-1.5">
                  {notice.body}
                </p>
              </div>
              <div className="text-xs text-[#6B7280] pt-2 border-t border-black/[0.06]">
                {fmt(t.notices.postedBy, { author: notice.authorName })}
              </div>
            </article>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-[1px]">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="notice-modal-title"
            className="w-full max-w-md bg-white rounded-[22px] border border-black/[0.08] shadow-xl p-6"
          >
            <div className="flex items-center justify-between mb-5">
              <h3 id="notice-modal-title" className="font-display text-lg font-bold text-[#141518]">
                {t.notices.modalTitle}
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
                <label htmlFor="not-title" className="block text-xs font-medium text-[#374151] mb-1.5">
                  {t.notices.fieldTitle}
                </label>
                <input
                  id="not-title"
                  type="text"
                  maxLength={LIMITS.TITLE_MAX}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={t.notices.placeholderTitle}
                  className="w-full h-10 px-3.5 rounded-xl border border-black/10 text-sm focus:outline-none focus:ring-2 focus:ring-[#111214]/20"
                />
              </div>
              <div>
                <label htmlFor="not-body" className="block text-xs font-medium text-[#374151] mb-1.5">
                  {t.notices.fieldMessage}
                </label>
                <textarea
                  id="not-body"
                  rows={4}
                  maxLength={LIMITS.BODY_MAX}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder={t.notices.placeholderMessage}
                  className="w-full p-3.5 rounded-xl border border-black/10 text-sm focus:outline-none focus:ring-2 focus:ring-[#111214]/20"
                />
              </div>
              <div className="flex items-center justify-between gap-4">
                <div>
                  <label htmlFor="not-prio" className="block text-xs font-medium text-[#374151] mb-1">
                    {t.notices.fieldPriority}
                  </label>
                  <select
                    id="not-prio"
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as NoticePriority)}
                    className="h-9 px-3 rounded-xl border border-black/10 text-sm bg-white"
                  >
                    <option value="Normal">{translateNoticePriority('Normal', lang)}</option>
                    <option value="Important">{translateNoticePriority('Important', lang)}</option>
                  </select>
                </div>
                <label className="flex items-center gap-2 text-sm text-[#374151] cursor-pointer mt-4">
                  <input
                    type="checkbox"
                    checked={pinned}
                    onChange={(e) => setPinned(e.target.checked)}
                    className="rounded border-black/20"
                  />
                  <span>{t.notices.pinToTop}</span>
                </label>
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
                  {t.notices.publishNotice}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
