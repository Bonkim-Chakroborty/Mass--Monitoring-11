import { useCallback, useEffect, useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  Bell,
  Check,
  CheckCheck,
  ExternalLink,
  Loader2,
  SlidersHorizontal,
  Trash2,
  Wallet,
  Utensils,
  ShieldAlert,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useI18n } from '../../i18n/I18nContext';
import {
  phase4Api,
  type NotificationCategory,
  type NotificationItem,
  type NotificationPreferences,
} from '../../services/phase4Api';

function categoryIcon(cat: NotificationCategory) {
  if (cat === 'meal') return <Utensils className="w-4 h-4" />;
  if (cat === 'financial') return <Wallet className="w-4 h-4" />;
  return <ShieldAlert className="w-4 h-4" />;
}

function categoryStyle(cat: NotificationCategory) {
  if (cat === 'meal') return 'bg-[#EFFAD4] text-[#3F6212]';
  if (cat === 'financial') return 'bg-[#EFEAFE] text-[#4338CA]';
  return 'bg-[#FEF3C7] text-[#92400E]';
}

export function NotificationCenterPanel({
  onUnreadCountChange,
}: {
  onUnreadCountChange?: (count: number) => void;
}) {
  const { t, lang, num } = useI18n();
  const navigate = useNavigate();

  const [category, setCategory] = useState<'all' | NotificationCategory>('all');
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [showArchived, setShowArchived] = useState(false);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [prefsOpen, setPrefsOpen] = useState(false);
  const [prefs, setPrefs] = useState<NotificationPreferences | null>(null);
  const [externalPushConfigured, setExternalPushConfigured] = useState(false);
  const [savingPrefs, setSavingPrefs] = useState(false);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((p) => (p === msg ? null : p)), 2800);
  };

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await phase4Api.listNotifications({
        category,
        unreadOnly,
        includeArchived: showArchived,
        limit: 80,
      });
      setItems(res.notifications);
      setUnreadCount(res.unreadCount);
      onUnreadCountChange?.(res.unreadCount);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load notifications.');
    } finally {
      setLoading(false);
    }
  }, [category, unreadOnly, showArchived, onUnreadCountChange]);

  useEffect(() => {
    void load();
  }, [load]);

  // Real-time SSE live update stream
  useEffect(() => {
    const unsub = phase4Api.subscribeNotificationsStream((incoming) => {
      setItems((prev) => {
        if (prev.some((x) => x.id === incoming.id)) return prev;
        if (category !== 'all' && incoming.category !== category) return prev;
        return [incoming, ...prev];
      });
      if (!incoming.isRead) {
        setUnreadCount((c) => {
          const next = c + 1;
          onUnreadCountChange?.(next);
          return next;
        });
      }
    });
    return unsub;
  }, [category, onUnreadCountChange]);

  const openPreferences = async () => {
    setPrefsOpen((prev) => !prev);
    if (!prefs) {
      try {
        const res = await phase4Api.getNotificationPreferences();
        setPrefs(res.preferences);
        setExternalPushConfigured(res.externalPushConfigured);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load preferences.');
      }
    }
  };

  const handleSavePrefs = async () => {
    if (!prefs) return;
    setSavingPrefs(true);
    try {
      const res = await phase4Api.updateNotificationPreferences({
        mealEnabled: prefs.mealEnabled,
        financialEnabled: prefs.financialEnabled,
        systemEnabled: prefs.systemEnabled,
        remindersEnabled: prefs.remindersEnabled,
        emailEnabled: prefs.emailEnabled,
        pushEnabled: prefs.pushEnabled,
        smsEnabled: prefs.smsEnabled,
      });
      setPrefs(res.preferences);
      setPrefsOpen(false);
      showToast(t.phase4.notifications.prefsSaved);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save preferences.');
    } finally {
      setSavingPrefs(false);
    }
  };

  const handleMarkRead = async (item: NotificationItem, isRead: boolean) => {
    try {
      await phase4Api.markNotificationRead(item.id, isRead);
      setItems((prev) => prev.map((x) => (x.id === item.id ? { ...x, isRead } : x)));
      setUnreadCount((prev) => {
        const next = Math.max(0, prev + (isRead ? -1 : 1));
        onUnreadCountChange?.(next);
        return next;
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Update failed.');
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await phase4Api.markAllNotificationsRead();
      setItems((prev) => prev.map((x) => ({ ...x, isRead: true })));
      setUnreadCount(0);
      onUnreadCountChange?.(0);
      showToast(t.phase4.notifications.allMarkedRead);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to mark all read.');
    }
  };

  const handleArchive = async (item: NotificationItem, isArchived: boolean) => {
    try {
      await phase4Api.archiveNotification(item.id, isArchived);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Archive failed.');
    }
  };

  const handleDelete = async (item: NotificationItem) => {
    try {
      await phase4Api.deleteNotification(item.id);
      setItems((prev) => prev.filter((x) => x.id !== item.id));
      if (!item.isRead) {
        setUnreadCount((prev) => {
          const next = Math.max(0, prev - 1);
          onUnreadCountChange?.(next);
          return next;
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  const tabs: Array<{ key: 'all' | NotificationCategory; label: string }> = [
    { key: 'all', label: t.phase4.notifications.tabAll },
    { key: 'meal', label: t.phase4.notifications.tabMeal },
    { key: 'financial', label: t.phase4.notifications.tabFinancial },
    { key: 'system', label: t.phase4.notifications.tabSystem },
  ];

  const formatTimestamp = (iso: string) => {
    try {
      return new Date(iso).toLocaleString(lang === 'bn' ? 'bn-BD' : 'en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return iso;
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h2 className="font-display text-2xl font-bold text-[#141518]">
              {t.phase4.notifications.title}
            </h2>
            {unreadCount > 0 && (
              <span className="px-2.5 py-0.5 rounded-lg bg-[#111214] text-[#C6F432] text-xs font-semibold font-mono-num">
                {t.phase4.notifications.unreadBadge.replace('{count}', num(unreadCount))}
              </span>
            )}
          </div>
          <p className="text-sm text-[#525866] mt-1">{t.phase4.notifications.subtitle}</p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => void openPreferences()}
            className="h-10 px-4 rounded-xl bg-white border border-black/[0.08] text-xs font-semibold text-[#141518] hover:bg-[#ECEEF2] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>{t.phase4.notifications.preferencesBtn}</span>
          </button>
          <button
            type="button"
            disabled={unreadCount === 0}
            onClick={() => void handleMarkAllRead()}
            className="h-10 px-4 rounded-xl bg-[#111214] text-[#C6F432] text-xs font-semibold hover:bg-[#23252A] disabled:opacity-40 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <CheckCheck className="w-4 h-4" />
            <span>{t.phase4.notifications.markAllRead}</span>
          </button>
        </div>
      </div>

      {toast && (
        <div role="status" className="rounded-xl bg-[#E6F6EC] border border-[#BBE5C8] px-4 py-2.5 text-xs font-medium text-[#14532D]">
          {toast}
        </div>
      )}
      {error && (
        <div role="alert" className="rounded-xl bg-[#FFF1F2] border border-[#FECDD3] px-4 py-3 text-xs font-medium text-[#9F1239]">
          {error}
        </div>
      )}

      {/* Preferences Drawer */}
      {prefsOpen && prefs && (
        <div className="bg-white rounded-[22px] border border-black/[0.06] p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-base font-bold text-[#141518]">
              {t.phase4.notifications.preferencesTitle}
            </h3>
            <span className="text-[11px] font-medium text-[#14532D] bg-[#E6F6EC] px-2.5 py-0.5 rounded-lg">
              {t.phase4.notifications.liveConnected}
            </span>
          </div>
          <p className="text-xs text-[#525866] bg-[#F4F5F7] rounded-xl px-3.5 py-2.5">
            {t.phase4.notifications.pushNotice}
            {!externalPushConfigured ? ' (VAPID/FCM: not configured)' : ''}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            {(
              [
                ['mealEnabled', t.phase4.notifications.prefMeal],
                ['financialEnabled', t.phase4.notifications.prefFinancial],
                ['systemEnabled', t.phase4.notifications.prefSystem],
                ['remindersEnabled', t.phase4.notifications.prefReminders],
                ['emailEnabled', t.phase4.notifications.prefEmail],
                ['pushEnabled', t.phase4.notifications.prefPush],
                ['smsEnabled', t.phase4.notifications.prefSms],
              ] as const
            ).map(([key, label]) => (
              <label
                key={key}
                className="flex items-center gap-2.5 rounded-xl border border-black/[0.06] px-3.5 py-2.5 cursor-pointer hover:bg-[#F7F8FA]"
              >
                <input
                  type="checkbox"
                  checked={Boolean(prefs[key])}
                  onChange={(e) => setPrefs((p) => (p ? { ...p, [key]: e.target.checked } : p))}
                  className="w-4 h-4 accent-[#111214]"
                />
                <span className="text-xs font-medium text-[#141518]">{label}</span>
              </label>
            ))}
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setPrefsOpen(false)}
              className="h-9 px-4 rounded-xl bg-[#F4F5F7] text-xs font-medium text-[#374151] hover:bg-[#E5E7EB] cursor-pointer"
            >
              {t.phase4.common.cancel}
            </button>
            <button
              type="button"
              disabled={savingPrefs}
              onClick={() => void handleSavePrefs()}
              className="h-9 px-4 rounded-xl bg-[#111214] text-[#C6F432] text-xs font-semibold hover:bg-[#23252A] disabled:opacity-60 inline-flex items-center gap-1.5 cursor-pointer"
            >
              {savingPrefs && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{t.phase4.common.save}</span>
            </button>
          </div>
        </div>
      )}

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-white rounded-2xl border border-black/[0.06] p-3">
        <div className="flex items-center gap-1.5 flex-wrap">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setCategory(tab.key)}
              className={`h-8 px-3.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                category === tab.key
                  ? 'bg-[#111214] text-[#C6F432]'
                  : 'text-[#525866] hover:bg-[#F4F5F7]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-4 text-xs text-[#374151] px-1">
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={unreadOnly}
              onChange={(e) => setUnreadOnly(e.target.checked)}
              className="accent-[#111214]"
            />
            <span>{t.phase4.notifications.unreadOnly}</span>
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={showArchived}
              onChange={(e) => setShowArchived(e.target.checked)}
              className="accent-[#111214]"
            />
            <span>{t.phase4.notifications.showArchived}</span>
          </label>
        </div>
      </div>

      {/* Notification Feed */}
      <div className="bg-white rounded-[22px] border border-black/[0.06] divide-y divide-neutral-100 overflow-hidden">
        {loading ? (
          <div className="py-16 flex items-center justify-center gap-2 text-sm text-[#525866]">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>{t.phase4.common.loading}</span>
          </div>
        ) : items.length === 0 ? (
          <div className="py-16 text-center text-sm text-[#6B7280] flex flex-col items-center gap-2">
            <Bell className="w-6 h-6 text-[#9CA3AF]" />
            <span>{t.phase4.notifications.empty}</span>
          </div>
        ) : (
          items.map((item) => {
            const title = lang === 'bn' ? item.titleBn || item.title : item.title;
            const desc = lang === 'bn' ? item.descriptionBn || item.description : item.description;
            return (
              <div
                key={item.id}
                className={`p-4 sm:p-5 flex flex-col sm:flex-row sm:items-start gap-3.5 transition-colors ${
                  item.isRead ? 'bg-white' : 'bg-[#F8FAEF]/60'
                }`}
              >
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${categoryStyle(
                    item.category,
                  )}`}
                >
                  {categoryIcon(item.category)}
                </div>

                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      {!item.isRead && (
                        <span className="w-2 h-2 rounded-full bg-[#65A30D] shrink-0" />
                      )}
                      <h4 className="text-sm font-semibold text-[#141518] truncate">{title}</h4>
                    </div>
                    <span className="text-[11px] text-[#6B7280] whitespace-nowrap shrink-0">
                      {formatTimestamp(item.createdAt)}
                    </span>
                  </div>
                  <p className="text-xs text-[#525866] leading-relaxed">{desc}</p>
                </div>

                <div className="flex items-center gap-1 shrink-0 self-end sm:self-center">
                  {item.actionUrl && (
                    <button
                      type="button"
                      onClick={() => navigate(item.actionUrl!)}
                      title={t.phase4.notifications.openLink}
                      className="h-8 px-2.5 rounded-lg text-xs font-medium text-[#141518] bg-[#F4F5F7] hover:bg-[#E5E7EB] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span className="hidden md:inline">{t.phase4.notifications.openLink}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => void handleMarkRead(item, !item.isRead)}
                    title={
                      item.isRead
                        ? t.phase4.notifications.markUnread
                        : t.phase4.notifications.markRead
                    }
                    aria-label={
                      item.isRead
                        ? t.phase4.notifications.markUnread
                        : t.phase4.notifications.markRead
                    }
                    className="w-8 h-8 rounded-lg text-[#374151] hover:bg-[#F4F5F7] flex items-center justify-center cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleArchive(item, !item.isArchived)}
                    title={
                      item.isArchived
                        ? t.phase4.notifications.unarchive
                        : t.phase4.notifications.archive
                    }
                    aria-label={
                      item.isArchived
                        ? t.phase4.notifications.unarchive
                        : t.phase4.notifications.archive
                    }
                    className="w-8 h-8 rounded-lg text-[#374151] hover:bg-[#F4F5F7] flex items-center justify-center cursor-pointer"
                  >
                    {item.isArchived ? (
                      <ArchiveRestore className="w-4 h-4" />
                    ) : (
                      <Archive className="w-4 h-4" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(item)}
                    title={t.phase4.notifications.remove}
                    aria-label={t.phase4.notifications.remove}
                    className="w-8 h-8 rounded-lg text-[#9F1239] hover:bg-[#FFF1F2] flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
