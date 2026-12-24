import { useCallback, useEffect, useState } from 'react';
import { Loader2, Lock, RefreshCw, ShieldCheck } from 'lucide-react';
import { useAuthContext } from '../../contexts/AuthContext';
import { useI18n } from '../../i18n/I18nContext';
import { backendApi } from '../../services/backendApi';
import type { AppRole, Permission } from '../../types/auth';

type ManagedUser = Awaited<ReturnType<typeof backendApi.getAdminUsers>>['users'][number];
type PermDef = Awaited<ReturnType<typeof backendApi.getAdminPermissions>>['permissions'][number];

const ASSIGNABLE_ROLES: Array<'Manager' | 'Assistant Manager' | 'Member'> = [
  'Member',
  'Assistant Manager',
  'Manager',
];

export function AdminRolesPage() {
  const { t } = useI18n();
  const { backendUser } = useAuthContext();
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [perms, setPerms] = useState<PermDef[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [selectedRole, setSelectedRole] = useState<'Manager' | 'Assistant Manager' | 'Member'>('Member');
  const [selectedPerms, setSelectedPerms] = useState<Set<Permission>>(new Set());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [uRes, pRes] = await Promise.all([
        backendApi.getAdminUsers(),
        backendApi.getAdminPermissions(),
      ]);
      setUsers(uRes.users);
      setPerms(
        pRes.permissions.filter(
          (p) => p.key !== 'approvals:manage' && p.key !== 'roles:manage',
        ),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load users.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (backendUser?.role === 'Super Admin') {
      void load();
    } else {
      setLoading(false);
    }
  }, [backendUser?.role, load]);

  const selected = users.find((u) => u.id === selectedId) ?? users[0] ?? null;

  useEffect(() => {
    if (!selected) return;
    if (
      selected.roleName === 'Manager' ||
      selected.roleName === 'Assistant Manager' ||
      selected.roleName === 'Member'
    ) {
      setSelectedRole(selected.roleName);
    } else {
      setSelectedRole('Member');
    }
    setSelectedPerms(new Set(selected.permissions));
  }, [selected?.id, selected?.roleName, selected?.permissions]);

  const roleLabel = (r: AppRole) => {
    if (r === 'Super Admin') return t.authPages.roleSuperAdmin;
    if (r === 'Admin') return t.phase1.roleAdmin;
    if (r === 'Manager') return t.phase1.roleManager;
    if (r === 'Assistant Manager') return t.phase1.roleAssistantManager;
    return t.phase1.roleMember;
  };

  const handleSaveRole = async () => {
    if (!selected || selected.roleName === 'Super Admin' || busy) return;
    setBusy(true);
    setError(null);
    setFeedback(null);
    try {
      await backendApi.updateUserRole(selected.id, selectedRole);
      setFeedback(t.adminRoles.updatedRoleToast);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update role.');
    } finally {
      setBusy(false);
    }
  };

  const handleSavePerms = async () => {
    if (!selected || selected.roleName === 'Super Admin' || busy) return;
    setBusy(true);
    setError(null);
    setFeedback(null);
    try {
      const grants = perms.map((p) => ({
        key: p.key,
        granted: selectedPerms.has(p.key),
      }));
      await backendApi.updateUserPermissions(selected.id, grants);
      setFeedback(t.adminRoles.updatedPermsToast);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save permissions.');
    } finally {
      setBusy(false);
    }
  };

  const togglePerm = (key: Permission) => {
    setSelectedPerms((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#34540E] bg-[#EFFAD4] px-2.5 py-1 rounded-lg mb-2">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>{t.adminRoles.superAdminOnlyWarning}</span>
          </div>
          <h2 className="font-display text-2xl font-bold text-[#141518] tracking-tight">
            {t.adminRoles.pageTitle}
          </h2>
          <p className="text-sm text-[#525866] mt-1">{t.adminRoles.pageSubtitle}</p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          disabled={loading}
          className="h-10 px-4 rounded-xl bg-white border border-black/[0.08] text-sm font-medium inline-flex items-center gap-2 cursor-pointer"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          <span>{t.approvals.refreshButton}</span>
        </button>
      </div>

      {error && <div role="alert" className="rounded-xl bg-[#FFF1F2] border border-[#FECDD3] px-4 py-3 text-sm text-[#9F1239]">{error}</div>}
      {feedback && <div role="status" className="rounded-xl bg-[#E6F6EC] border border-[#BBE5C8] px-4 py-3 text-sm text-[#14532D]">{feedback}</div>}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-6 bg-white rounded-[22px] border border-black/[0.06] overflow-hidden">
          {loading ? (
            <div className="py-16 flex justify-center">
              <Loader2 className="w-5 h-5 animate-spin text-[#6B7280]" />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-neutral-100 text-[11px] font-semibold text-[#6B7280] uppercase">
                    <th className="py-3.5 px-4">{t.adminRoles.colUser}</th>
                    <th className="py-3.5 px-4">{t.adminRoles.colRole}</th>
                    <th className="py-3.5 px-4">{t.adminRoles.colStatus}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {users.map((u) => (
                    <tr
                      key={u.id}
                      onClick={() => setSelectedId(u.id)}
                      className={`cursor-pointer transition-colors ${
                        selected?.id === u.id ? 'bg-[#EFFAD4]/60' : 'hover:bg-[#F7F8FA]'
                      }`}
                    >
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-[#141518]">{u.displayName}</div>
                        <div className="text-xs text-[#6B7280]">{u.email}</div>
                      </td>
                      <td className="py-3.5 px-4 font-medium text-[#374151]">
                        {roleLabel(u.roleName)}
                      </td>
                      <td className="py-3.5 px-4 text-xs">
                        {u.isActive ? (
                          <span className="px-2 py-0.5 rounded-lg bg-[#E6F6EC] text-[#14532D] font-semibold">
                            {t.adminRoles.activeLabel}
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-lg bg-[#F4F5F7] text-[#6B7280] font-semibold">
                            {t.adminRoles.inactiveLabel}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="xl:col-span-6 bg-white rounded-[22px] border border-black/[0.06] p-6 space-y-5">
          {!selected ? (
            <p className="text-sm text-[#6B7280]">{t.adminRoles.selectUserPrompt}</p>
          ) : selected.roleName === 'Super Admin' ? (
            <div className="rounded-2xl bg-[#111214] text-white p-6 space-y-2">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C6F432]">
                <Lock className="w-4 h-4" />
                <span>{t.adminRoles.lockedOwnerLabel}</span>
              </div>
              <div className="font-display text-lg font-bold">{selected.displayName}</div>
              <p className="text-xs text-[#A0A5B1]">{selected.email}</p>
              <p className="text-xs text-[#D1D5DB] pt-2">{t.adminRoles.nonDelegableNote}</p>
            </div>
          ) : (
            <>
              <div>
                <div className="font-display text-lg font-bold text-[#141518]">{selected.displayName}</div>
                <div className="text-xs text-[#6B7280]">{selected.email}</div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <select
                  value={selectedRole}
                  onChange={(e) => setSelectedRole(e.target.value as 'Manager' | 'Assistant Manager' | 'Member')}
                  className="flex-1 h-10 px-3.5 rounded-xl border border-black/[0.1] text-sm"
                >
                  {ASSIGNABLE_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {roleLabel(r)}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleSaveRole()}
                  className="h-10 px-4 rounded-xl bg-[#111214] text-[#C6F432] text-sm font-semibold cursor-pointer disabled:opacity-60"
                >
                  {t.adminRoles.saveRoleBtn}
                </button>
              </div>

              <div className="rounded-xl bg-[#EFEAFE] px-3.5 py-2.5 text-xs text-[#3730A3]">
                {t.adminRoles.assistantNote} {t.adminRoles.nonDelegableNote}
              </div>

              <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {perms.map((p) => {
                  const checked = selectedPerms.has(p.key);
                  return (
                    <label
                      key={p.key}
                      className="flex items-start gap-3 p-3 rounded-xl border border-black/[0.06] hover:bg-[#F7F8FA] cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => togglePerm(p.key)}
                        className="mt-0.5 accent-[#111214]"
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#141518] font-mono">{p.key}</div>
                        <div className="text-[11px] text-[#6B7280]">{p.description}</div>
                      </div>
                    </label>
                  );
                })}
              </div>

              <button
                type="button"
                disabled={busy}
                onClick={() => void handleSavePerms()}
                className="w-full h-11 rounded-xl bg-[#111214] text-[#C6F432] text-sm font-semibold hover:bg-[#23252A] cursor-pointer disabled:opacity-60"
              >
                {t.adminRoles.savePermsBtn}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
