import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock3,
  Loader2,
  RefreshCw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { useAuthContext } from '../../contexts/AuthContext';
import { useI18n } from '../../i18n/I18nContext';
import {
  backendApi,
  type AdminApprovalsResponse,
  type RegistrationApplicationRow,
} from '../../services/backendApi';

type ApprovalTab = 'pendingMembers' | 'pendingManagers' | 'approved' | 'rejected';

export function AdminApprovalsPage() {
  const { t, num } = useI18n();
  const { refreshPendingCount, backendUser } = useAuthContext();

  const [data, setData] = useState<AdminApprovalsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<ApprovalTab>('pendingMembers');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [reviewNote, setReviewNote] = useState('');
  const [actionBusy, setActionBusy] = useState(false);

  const loadApprovals = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await backendApi.getApprovals();
      setData(res);
      void refreshPendingCount();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load approvals.');
    } finally {
      setLoading(false);
    }
  }, [refreshPendingCount]);

  useEffect(() => {
    if (backendUser?.role === 'Super Admin') {
      void loadApprovals();
    } else {
      setLoading(false);
    }
  }, [backendUser?.role, loadApprovals]);

  const filtered = useMemo<RegistrationApplicationRow[]>(() => {
    if (!data) return [];
    if (activeTab === 'pendingMembers') return data.pendingMembers ?? [];
    if (activeTab === 'pendingManagers') return data.pendingManagers ?? [];
    if (activeTab === 'approved') return data.approved ?? [];
    return data.rejected ?? [];
  }, [data, activeTab]);

  const selected = useMemo(
    () => filtered.find((a) => a.id === selectedId) ?? filtered[0] ?? null,
    [filtered, selectedId],
  );

  useEffect(() => {
    setReviewNote('');
  }, [selected?.id]);

  const handleDecision = async (decision: 'approve' | 'reject', app: RegistrationApplicationRow) => {
    if (actionBusy) return;
    setActionBusy(true);
    setError(null);
    setFeedback(null);
    try {
      if (decision === 'approve') {
        await backendApi.approveApplication(app.id, {
          note: reviewNote.trim() || undefined,
          grantRole: app.requestedRole,
        });
        setFeedback(t.approvals.approvedToast);
      } else {
        await backendApi.rejectApplication(app.id, {
          note: reviewNote.trim() || undefined,
        });
        setFeedback(t.approvals.rejectedToast);
      }
      setReviewNote('');
      await loadApprovals();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Decision failed.');
    } finally {
      setActionBusy(false);
    }
  };

  const roleText = (r: string) => {
    if (r === 'Super Admin') return t.authPages.roleSuperAdmin;
    if (r === 'Manager') return t.phase1.roleManager;
    if (r === 'Assistant Manager') return t.phase1.roleAssistantManager;
    return t.phase1.roleMember;
  };

  const formatDate = (iso: string | null) => {
    if (!iso) return '—';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return num(d.toISOString().slice(0, 10));
  };

  const tabs: Array<{ id: ApprovalTab; label: string; count: number }> = [
    {
      id: 'pendingMembers',
      label: t.approvals.tabPendingMembers,
      count: data?.pendingMembers?.length ?? 0,
    },
    {
      id: 'pendingManagers',
      label: t.approvals.tabPendingManagers,
      count: data?.pendingManagers?.length ?? 0,
    },
    {
      id: 'approved',
      label: t.approvals.tabApproved,
      count: data?.approved?.length ?? 0,
    },
    {
      id: 'rejected',
      label: t.approvals.tabRejected,
      count: data?.rejected?.length ?? 0,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#34540E] bg-[#EFFAD4] px-2.5 py-1 rounded-lg mb-2">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>{t.approvals.superAdminOnlyNotice}</span>
          </div>
          <h2 className="font-display text-2xl font-bold text-[#141518] tracking-tight">
            {t.approvals.pageTitle}
          </h2>
          <p className="text-sm text-[#525866] mt-1">{t.approvals.pageSubtitle}</p>
        </div>

        <button
          type="button"
          onClick={() => void loadApprovals()}
          disabled={loading}
          className="h-10 px-4 rounded-xl bg-white border border-black/[0.08] text-sm font-medium text-[#141518] hover:bg-[#F4F5F7] inline-flex items-center gap-2 self-start sm:self-auto cursor-pointer"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          <span>{t.approvals.refreshButton}</span>
        </button>
      </div>

      {/* Feedback banners */}
      {error && (
        <div
          role="alert"
          className="rounded-2xl bg-[#FFF1F2] border border-[#FECDD3] px-4 py-3 text-sm font-medium text-[#9F1239]"
        >
          {error}
        </div>
      )}
      {feedback && (
        <div
          role="status"
          className="rounded-2xl bg-[#E6F6EC] border border-[#BBE5C8] px-4 py-3 text-sm font-medium text-[#14532D]"
        >
          {feedback}
        </div>
      )}

      {/* 4 Tabs */}
      <div className="flex flex-wrap gap-2">
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id);
                setSelectedId(null);
              }}
              className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer ${
                active
                  ? 'bg-[#111214] text-[#C6F432]'
                  : 'bg-white border border-black/[0.06] text-[#374151] hover:bg-[#ECEEF2]'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`font-mono-num tabular-nums text-[11px] px-1.5 py-0.5 rounded-md ${
                  active ? 'bg-white/15 text-white' : 'bg-[#F4F5F7] text-[#141518]'
                }`}
              >
                {num(tab.count)}
              </span>
            </button>
          );
        })}
      </div>

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Table list */}
        <div className="xl:col-span-7 bg-white rounded-[22px] border border-black/[0.06] overflow-hidden">
          {loading ? (
            <div className="py-16 flex items-center justify-center text-[#6B7280] gap-2 text-sm">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>{t.authPages.checkingSession}</span>
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-16 px-6 text-center text-sm text-[#6B7280]">
              {t.approvals.emptyList}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-neutral-100 text-[11px] font-semibold text-[#6B7280] uppercase">
                    <th className="py-3.5 px-4">{t.approvals.colApplicant}</th>
                    <th className="py-3.5 px-4">{t.approvals.colRoleRequested}</th>
                    <th className="py-3.5 px-4 hidden sm:table-cell">{t.approvals.colContact}</th>
                    <th className="py-3.5 px-4 hidden md:table-cell">{t.approvals.colSubmitted}</th>
                    <th className="py-3.5 px-4">{t.approvals.colStatus}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100 text-sm">
                  {filtered.map((app) => {
                    const isSelected = selected?.id === app.id;
                    return (
                      <tr
                        key={app.id}
                        onClick={() => setSelectedId(app.id)}
                        className={`cursor-pointer transition-colors ${
                          isSelected ? 'bg-[#EFFAD4]/60' : 'hover:bg-[#F7F8FA]'
                        }`}
                      >
                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-[#141518]">{app.fullName}</div>
                          <div className="text-xs text-[#6B7280]">{app.email}</div>
                        </td>
                        <td className="py-3.5 px-4 font-medium text-[#374151]">
                          {roleText(app.requestedRole)}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-[#525866] font-mono tabular-nums hidden sm:table-cell">
                          {app.phone}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-[#525866] font-mono-num tabular-nums hidden md:table-cell">
                          {formatDate(app.createdAt)}
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold ${
                              app.status === 'approved'
                                ? 'bg-[#E6F6EC] text-[#14532D]'
                                : app.status === 'rejected'
                                  ? 'bg-[#FFF1F2] text-[#9F1239]'
                                  : 'bg-[#FEF9C3] text-[#854D0E]'
                            }`}
                          >
                            {app.status === 'approved' ? (
                              <CheckCircle2 className="w-3 h-3" />
                            ) : app.status === 'rejected' ? (
                              <XCircle className="w-3 h-3" />
                            ) : (
                              <Clock3 className="w-3 h-3" />
                            )}
                            <span>
                              {app.status === 'approved'
                                ? t.approvals.statusApproved
                                : app.status === 'rejected'
                                  ? t.approvals.statusRejected
                                  : t.approvals.statusPending}
                            </span>
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Details & Action Panel */}
        <div className="xl:col-span-5 bg-white rounded-[22px] border border-black/[0.06] p-6">
          <h3 className="font-display text-base font-bold text-[#141518] mb-4">
            {t.approvals.detailsTitle}
          </h3>

          {!selected ? (
            <p className="text-sm text-[#6B7280]">{t.approvals.selectApplicantPrompt}</p>
          ) : (
            <div className="space-y-4">
              <div className="rounded-2xl bg-[#F4F5F7] p-4 space-y-2.5 text-sm">
                <div className="flex justify-between gap-3">
                  <span className="text-[#6B7280] text-xs">{t.approvals.fieldFullName}</span>
                  <span className="font-semibold text-[#141518] text-right">{selected.fullName}</span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-[#6B7280] text-xs">{t.approvals.fieldEmail}</span>
                  <span className="font-medium text-[#141518] text-right break-all">{selected.email}</span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-[#6B7280] text-xs">{t.approvals.fieldPhone}</span>
                  <span className="font-mono tabular-nums text-[#141518] text-right">{selected.phone}</span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-[#6B7280] text-xs">{t.approvals.fieldAddress}</span>
                  <span className="text-[#141518] text-right">{selected.address || '—'}</span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-[#6B7280] text-xs">{t.approvals.fieldRequestedRole}</span>
                  <span className="font-semibold text-[#4338CA] text-right">
                    {roleText(selected.requestedRole)}
                  </span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-[#6B7280] text-xs">{t.approvals.fieldCurrentRole}</span>
                  <span className="font-medium text-[#141518] text-right">
                    {selected.status === 'approved'
                      ? roleText(selected.requestedRole)
                      : t.approvals.statusPending}
                  </span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-[#6B7280] text-xs">{t.approvals.fieldSubmittedAt}</span>
                  <span className="font-mono-num text-[#141518] text-right">
                    {formatDate(selected.createdAt)}
                  </span>
                </div>
                {selected.reviewedAt && (
                  <div className="flex justify-between gap-3">
                    <span className="text-[#6B7280] text-xs">{t.approvals.fieldReviewedAt}</span>
                    <span className="font-mono-num text-[#141518] text-right">
                      {formatDate(selected.reviewedAt)}
                    </span>
                  </div>
                )}
                {selected.reviewNote && (
                  <div className="pt-2 border-t border-black/[0.06]">
                    <div className="text-[11px] font-semibold text-[#6B7280] mb-1">
                      {t.approvals.fieldExistingNote}
                    </div>
                    <p className="text-xs text-[#141518]">{selected.reviewNote}</p>
                  </div>
                )}
              </div>

              {selected.status === 'pending' && (
                <>
                  <div
                    className={`rounded-xl px-3.5 py-2.5 text-xs ${
                      selected.requestedRole === 'Manager'
                        ? 'bg-[#EFEAFE] text-[#3730A3]'
                        : 'bg-[#EFFAD4] text-[#34540E]'
                    }`}
                  >
                    {selected.requestedRole === 'Manager'
                      ? t.approvals.managerApprovalWarning
                      : t.approvals.memberApprovalNote}
                  </div>

                  <div>
                    <label
                      htmlFor="review-note"
                      className="block text-xs font-medium text-[#374151] mb-1.5"
                    >
                      {t.approvals.reviewNoteLabel}
                    </label>
                    <textarea
                      id="review-note"
                      rows={3}
                      value={reviewNote}
                      onChange={(e) => setReviewNote(e.target.value)}
                      placeholder={t.approvals.reviewNotePlaceholder}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-black/[0.1] text-sm focus:outline-none focus:ring-2 focus:ring-[#111214]/20 resize-none"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      disabled={actionBusy}
                      onClick={() => void handleDecision('approve', selected)}
                      className="h-11 rounded-xl bg-[#111214] text-[#C6F432] text-sm font-semibold hover:bg-[#23252A] disabled:opacity-60 inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      {actionBusy ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <CheckCircle2 className="w-4 h-4" />
                      )}
                      <span>{t.approvals.approveButton}</span>
                    </button>
                    <button
                      type="button"
                      disabled={actionBusy}
                      onClick={() => void handleDecision('reject', selected)}
                      className="h-11 rounded-xl bg-[#FFF1F2] border border-[#FECDD3] text-[#9F1239] text-sm font-semibold hover:bg-[#FFE4E6] disabled:opacity-60 inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <XCircle className="w-4 h-4" />
                      <span>{t.approvals.rejectButton}</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
