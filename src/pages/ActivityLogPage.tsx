import { useCallback, useEffect, useState } from 'react';
import { Download, Eye, Loader2, Lock, Search, ShieldCheck, X } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { useAuthContext } from '../contexts/AuthContext';
import { phase4Api, type ActivityLogRow } from '../services/phase4Api';

export function ActivityLogPage() {
  const { t, lang, num } = useI18n();
  const { role, hasPermission } = useAuthContext();
  const canExport =
    role === 'Super Admin' ||
    role === 'Admin' ||
    role === 'Manager' ||
    hasPermission('activity:view');

  const [logs, setLogs] = useState<ActivityLogRow[]>([]);
  const [total, setTotal] = useState(0);
  const [scope, setScope] = useState<'global' | 'management' | 'self'>('self');
  const [page, setPage] = useState(1);
  const limit = 25;

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('All');
  const [moduleFilter, setModuleFilter] = useState('All');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<ActivityLogRow | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await phase4Api.listActivityLogs({
        search: search.trim() || undefined,
        role: roleFilter,
        module: moduleFilter,
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
        page,
        limit,
      });
      setLogs(res.logs);
      setTotal(res.total);
      setScope(res.scope);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load activity logs.');
    } finally {
      setLoading(false);
    }
  }, [search, roleFilter, moduleFilter, dateFrom, dateTo, page]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleExport = async () => {
    setExporting(true);
    setError(null);
    try {
      await phase4Api.exportActivityLogsCsv({
        role: roleFilter,
        module: moduleFilter,
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Export failed.');
    } finally {
      setExporting(false);
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / limit));
  const scopeLabel =
    scope === 'global'
      ? t.phase4.activity.scopeGlobal
      : scope === 'management'
        ? t.phase4.activity.scopeManagement
        : t.phase4.activity.scopeSelf;

  const formatTime = (iso: string) => {
    try {
      return new Date(iso).toLocaleString(lang === 'bn' ? 'bn-BD' : 'en-US', {
        year: 'numeric',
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
              {t.phase4.activity.title}
            </h2>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-[#111214] text-[#C6F432] text-[11px] font-semibold">
              <Lock className="w-3 h-3" />
              <span>{t.phase4.activity.immutableBadge}</span>
            </span>
          </div>
          <p className="text-sm text-[#525866] mt-1">{t.phase4.activity.subtitle}</p>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 h-10 rounded-xl bg-white border border-black/[0.06] text-xs font-medium text-[#374151]">
            <ShieldCheck className="w-4 h-4 text-[#3F6212]" />
            <span>{scopeLabel}</span>
          </span>
          {canExport && (
            <button
              type="button"
              disabled={exporting}
              onClick={() => void handleExport()}
              className="h-10 px-4 rounded-xl bg-[#111214] text-[#C6F432] text-xs font-semibold hover:bg-[#23252A] disabled:opacity-60 inline-flex items-center gap-1.5 cursor-pointer"
            >
              {exporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
              <span>{t.phase4.common.exportCsv}</span>
            </button>
          )}
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-xl bg-[#FFF1F2] border border-[#FECDD3] px-4 py-3 text-xs font-medium text-[#9F1239]">
          {error}
        </div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-black/[0.06] p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="relative lg:col-span-2">
          <Search className="w-4 h-4 text-[#808691] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder={t.phase4.activity.searchPlaceholder}
            className="w-full h-10 pl-9 pr-3 rounded-xl bg-[#F4F5F7] text-xs text-[#141518]"
          />
        </div>
        <select
          value={roleFilter}
          onChange={(e) => {
            setPage(1);
            setRoleFilter(e.target.value);
          }}
          className="h-10 px-3 rounded-xl bg-[#F4F5F7] text-xs font-medium text-[#141518]"
        >
          <option value="All">{t.phase4.activity.roleAll}</option>
          <option value="Super Admin">Super Admin</option>
          <option value="Manager">Manager</option>
          <option value="Assistant Manager">Assistant Manager</option>
          <option value="Member">Member</option>
        </select>
        <select
          value={moduleFilter}
          onChange={(e) => {
            setPage(1);
            setModuleFilter(e.target.value);
          }}
          className="h-10 px-3 rounded-xl bg-[#F4F5F7] text-xs font-medium text-[#141518]"
        >
          <option value="All">{t.phase4.activity.moduleAll}</option>
          <option value="auth">auth</option>
          <option value="approvals">approvals</option>
          <option value="rbac">rbac</option>
          <option value="meals">meals</option>
          <option value="finance">finance</option>
          <option value="due">due</option>
          <option value="budget">budget</option>
          <option value="bazar">bazar</option>
          <option value="rice">rice</option>
          <option value="notices">notices</option>
          <option value="complaints">complaints</option>
          <option value="settings">settings</option>
        </select>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => {
              setPage(1);
              setDateFrom(e.target.value);
            }}
            aria-label={t.phase4.common.dateFrom}
            className="h-10 px-2 rounded-xl bg-[#F4F5F7] text-xs"
          />
          <input
            type="date"
            value={dateTo}
            onChange={(e) => {
              setPage(1);
              setDateTo(e.target.value);
            }}
            aria-label={t.phase4.common.dateTo}
            className="h-10 px-2 rounded-xl bg-[#F4F5F7] text-xs"
          />
        </div>
      </div>

      {/* Audit Table */}
      <div className="bg-white rounded-[22px] border border-black/[0.06] overflow-hidden">
        {loading ? (
          <div className="py-16 flex items-center justify-center gap-2 text-sm text-[#525866]">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>{t.phase4.common.loading}</span>
          </div>
        ) : logs.length === 0 ? (
          <div className="py-16 text-center text-sm text-[#6B7280]">{t.phase4.activity.empty}</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-neutral-100 text-[11px] font-semibold text-[#6B7280] uppercase">
                  <th className="py-3.5 px-4">{t.phase4.activity.colTime}</th>
                  <th className="py-3.5 px-3">{t.phase4.activity.colActor}</th>
                  <th className="py-3.5 px-3">{t.phase4.activity.colModule}</th>
                  <th className="py-3.5 px-3">{t.phase4.activity.colAction}</th>
                  <th className="py-3.5 px-3">{t.phase4.activity.colSummary}</th>
                  <th className="py-3.5 px-4 text-right">{t.phase4.common.actions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {logs.map((row) => (
                  <tr key={row.id} className="hover:bg-[#FAFAFB]">
                    <td className="py-3 px-4 text-xs font-mono-num text-[#525866] whitespace-nowrap">
                      {formatTime(row.createdAt)}
                    </td>
                    <td className="py-3 px-3">
                      <div className="text-xs font-semibold text-[#141518]">{row.actorName}</div>
                      <div className="text-[11px] text-[#6B7280]">{row.actorRole || '—'}</div>
                    </td>
                    <td className="py-3 px-3">
                      <span className="px-2 py-0.5 rounded-md bg-[#F4F5F7] text-[11px] font-semibold text-[#374151]">
                        {row.module || 'system'}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-mono text-[11px] text-[#4338CA]">{row.action}</td>
                    <td className="py-3 px-3 text-xs text-[#374151] max-w-md truncate">{row.summary}</td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => setSelected(row)}
                        className="h-7 px-2.5 rounded-lg bg-[#F4F5F7] text-xs font-medium text-[#141518] hover:bg-[#E5E7EB] inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>{t.phase4.common.view}</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        <div className="px-4 py-3 border-t border-neutral-100 flex items-center justify-between text-xs text-[#525866]">
          <span>
            {t.phase4.common.pageOf
              .replace('{page}', num(page))
              .replace('{pages}', num(totalPages))}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="h-8 px-3 rounded-lg bg-[#F4F5F7] font-medium disabled:opacity-40 cursor-pointer"
            >
              {t.phase4.common.previous}
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="h-8 px-3 rounded-lg bg-[#F4F5F7] font-medium disabled:opacity-40 cursor-pointer"
            >
              {t.phase4.common.next}
            </button>
          </div>
        </div>
      </div>

      {/* Redaction note */}
      <p className="text-xs text-[#6B7280]">{t.phase4.activity.redactedNote}</p>

      {/* Details Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4 overflow-y-auto" role="dialog" aria-modal="true">
          <div className="w-full max-w-2xl bg-white rounded-[24px] shadow-xl p-6 space-y-4 border border-black/[0.08]">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-[#141518]">
                {t.phase4.activity.detailsTitle}
              </h3>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label={t.phase4.common.close}
                className="w-8 h-8 rounded-lg hover:bg-[#F4F5F7] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs bg-[#F4F5F7] rounded-xl p-4">
              <div>
                <div className="text-[#6B7280]">{t.phase4.activity.colActor}</div>
                <div className="font-semibold text-[#141518]">{selected.actorName} ({selected.actorRole})</div>
              </div>
              <div>
                <div className="text-[#6B7280]">{t.phase4.activity.colIp}</div>
                <div className="font-mono text-[#141518]">{selected.ipAddress || '—'}</div>
              </div>
              <div>
                <div className="text-[#6B7280]">{t.phase4.activity.colAction}</div>
                <div className="font-mono text-[#4338CA]">{selected.action}</div>
              </div>
              <div>
                <div className="text-[#6B7280]">{t.phase4.activity.colTime}</div>
                <div className="font-mono-num text-[#141518]">{formatTime(selected.createdAt)}</div>
              </div>
            </div>
            <p className="text-sm text-[#141518]">{selected.summary}</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <div className="text-[11px] font-bold uppercase text-[#6B7280] mb-1">
                  {t.phase4.activity.previousValue}
                </div>
                <pre className="p-3 rounded-xl bg-[#111214] text-[#E5E7EB] text-[11px] overflow-x-auto max-h-48">
                  {selected.previousValue ? JSON.stringify(selected.previousValue, null, 2) : 'null'}
                </pre>
              </div>
              <div>
                <div className="text-[11px] font-bold uppercase text-[#6B7280] mb-1">
                  {t.phase4.activity.newValue}
                </div>
                <pre className="p-3 rounded-xl bg-[#111214] text-[#C6F432] text-[11px] overflow-x-auto max-h-48">
                  {selected.newValue ? JSON.stringify(selected.newValue, null, 2) : 'null'}
                </pre>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
