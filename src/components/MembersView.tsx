import { useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { Avatar } from './Avatar';
import { useI18n } from '../i18n/I18nContext';
import { translateMemberStatus, translateRole } from '../i18n/translations';
import { LIMITS } from '../utils/calculations';
import type { Member, MemberFinancialSummary, MemberRole, MemberStatus } from '../types/mess';

interface MembersViewProps {
  members: Member[];
  summaries: MemberFinancialSummary[];
  todayDate: string;
  onAddMember: (member: Omit<Member, 'id'>, initialDeposit: number) => void;
  onUpdateMember: (member: Member) => void;
  onDeleteMember: (memberId: string) => void;
}

export function MembersView({
  members,
  summaries,
  todayDate,
  onAddMember,
  onUpdateMember,
  onDeleteMember,
}: MembersViewProps) {
  const { t, lang, fmt, num, bdt } = useI18n();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | MemberStatus>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Member | null>(null);
  const [error, setError] = useState('');

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<MemberRole>('Member');
  const [status, setStatus] = useState<MemberStatus>('active');
  const [joinDate, setJoinDate] = useState(todayDate);
  const [initialDeposit, setInitialDeposit] = useState('');

  const summaryMap = useMemo(() => {
    const map = new Map<string, MemberFinancialSummary>();
    for (const s of summaries) map.set(s.member.id, s);
    return map;
  }, [summaries]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return members.filter((m) => {
      if (statusFilter !== 'all' && m.status !== statusFilter) return false;
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.phone.toLowerCase().includes(q) ||
        m.role.toLowerCase().includes(q) ||
        translateRole(m.role, lang).toLowerCase().includes(q)
      );
    });
  }, [members, search, statusFilter, lang]);

  const openAdd = () => {
    setEditing(null);
    setName('');
    setPhone('');
    setEmail('');
    setRole('Member');
    setStatus('active');
    setJoinDate(todayDate);
    setInitialDeposit('');
    setError('');
    setModalOpen(true);
  };

  const openEdit = (member: Member) => {
    setEditing(member);
    setName(member.name);
    setPhone(member.phone);
    setEmail(member.email);
    setRole(member.role);
    setStatus(member.status);
    setJoinDate(member.joinDate);
    setInitialDeposit('');
    setError('');
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanPhone = phone.trim();
    if (!cleanName) {
      setError(t.members.validationName);
      return;
    }
    if (!cleanPhone) {
      setError(t.members.validationPhone);
      return;
    }
    const depositVal = initialDeposit.trim() ? Number(initialDeposit) : 0;
    if (Number.isNaN(depositVal) || depositVal < 0) {
      setError(t.members.validationDeposit);
      return;
    }

    if (editing) {
      onUpdateMember({
        ...editing,
        name: cleanName.slice(0, LIMITS.NAME_MAX),
        phone: cleanPhone.slice(0, LIMITS.PHONE_MAX),
        email: email.trim().slice(0, LIMITS.EMAIL_MAX),
        role,
        status,
        joinDate,
      });
    } else {
      onAddMember(
        {
          name: cleanName.slice(0, LIMITS.NAME_MAX),
          phone: cleanPhone.slice(0, LIMITS.PHONE_MAX),
          email: email.trim().slice(0, LIMITS.EMAIL_MAX),
          role,
          status,
          joinDate,
        },
        Math.round(depositVal),
      );
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-[#141518]">{t.members.title}</h2>
          <p className="text-sm text-[#636873] mt-0.5">
            {fmt(t.members.subtitle, {
              active: num(members.filter((m) => m.status === 'active').length),
              total: num(members.length),
            })}
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#111214] text-white text-sm font-medium hover:bg-[#23252A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4 text-[#C6F432]" />
          <span>{t.members.addMember}</span>
        </button>
      </div>

      {/* Filters toolbar */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 max-w-sm">
          <label htmlFor="member-search" className="sr-only">
            {t.members.filterLabel}
          </label>
          <Search className="w-4 h-4 text-[#808691] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id="member-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.members.searchPlaceholder}
            className="w-full h-10 pl-10 pr-4 rounded-xl bg-white border border-black/[0.06] text-sm text-[#141518] focus:outline-none focus:ring-2 focus:ring-[#111214]/15"
          />
        </div>
        <div className="inline-flex items-center gap-1 p-1 bg-white rounded-xl border border-black/[0.06] self-start sm:self-auto">
          {(
            [
              { id: 'all', label: t.members.filterAll },
              { id: 'active', label: t.members.filterActive },
              { id: 'inactive', label: t.members.filterInactive },
            ] as const
          ).map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => setStatusFilter(st.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                statusFilter === st.id
                  ? 'bg-[#111214] text-white'
                  : 'text-[#525866] hover:text-[#141518]'
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>
      </div>

      {/* Members Table */}
      <div className="bg-white rounded-[22px] border border-black/[0.06] shadow-[0_1px_3px_rgba(0,0,0,0.03)] overflow-hidden">
        {filtered.length === 0 ? (
          <div className="py-16 text-center px-6">
            <p className="text-sm text-[#6B7280] mb-4">{t.members.emptyState}</p>
            <button
              type="button"
              onClick={openAdd}
              className="px-4 py-2 rounded-xl bg-[#111214] text-white text-xs font-medium hover:bg-[#23252A] cursor-pointer"
            >
              {t.members.addFirstMember}
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-neutral-100 text-[12px] font-medium text-[#7C828D]">
                  <th className="py-3.5 px-5 font-medium">{t.members.colMember}</th>
                  <th className="py-3.5 px-4 font-medium">{t.members.colRoleJoined}</th>
                  <th className="py-3.5 px-4 text-right font-medium">{t.members.colMeals}</th>
                  <th className="py-3.5 px-4 text-right font-medium">{t.members.colDeposits}</th>
                  <th className="py-3.5 px-4 text-right font-medium">{t.members.colBalance}</th>
                  <th className="py-3.5 px-4 font-medium">{t.members.colStatus}</th>
                  <th className="py-3.5 px-5 text-right font-medium">{t.members.colActions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 text-sm">
                {filtered.map((m) => {
                  const s = summaryMap.get(m.id);
                  const balance = s?.balance ?? 0;
                  return (
                    <tr key={m.id} className="hover:bg-[#FAFAFB] transition-colors">
                      <td className="py-3 px-5">
                        <div className="flex items-center gap-3">
                          <Avatar name={m.name} src={m.avatarUrl} size="md" />
                          <div className="min-w-0">
                            <div className="font-semibold text-[#141518] whitespace-nowrap">
                              {m.name}
                            </div>
                            <div className="text-xs text-[#6B7280] font-mono tabular-nums">
                              {m.phone}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-[13px] text-[#525866] whitespace-nowrap">
                        <span>{translateRole(m.role, lang)}</span>
                        <span className="text-[#A0A5B1] mx-1.5" aria-hidden="true">·</span>
                        <span className="text-xs text-[#6B7280]">{num(m.joinDate)}</span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono-num tabular-nums font-medium text-[#141518]">
                        {num(s?.totalMeals ?? 0)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-num tabular-nums text-[#141518]">
                        {bdt(s?.totalDeposits ?? 0)}
                      </td>
                      <td
                        className={`py-3 px-4 text-right font-mono-num tabular-nums font-semibold ${
                          balance >= 0 ? 'text-[#15803D]' : 'text-[#9F1239]'
                        }`}
                      >
                        {bdt(balance, true)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`text-xs font-medium ${
                            m.status === 'active' ? 'text-[#15803D]' : 'text-[#6B7280]'
                          }`}
                        >
                          {translateMemberStatus(m.status, lang)}
                        </span>
                      </td>
                      <td className="py-3 px-5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            aria-label={fmt(t.members.editAria, { name: m.name })}
                            onClick={() => openEdit(m)}
                            className="p-2 rounded-lg text-[#525866] hover:bg-[#F4F5F7] hover:text-[#141518] cursor-pointer"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            aria-label={fmt(t.members.removeAria, { name: m.name })}
                            onClick={() => onDeleteMember(m.id)}
                            className="p-2 rounded-lg text-[#6B7280] hover:bg-[#FCECEC] hover:text-[#9F1239] cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Member Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-[1px]">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="member-modal-title"
            className="w-full max-w-md bg-white rounded-[22px] border border-black/[0.08] shadow-xl p-6"
          >
            <div className="flex items-center justify-between mb-5">
              <h3 id="member-modal-title" className="font-display text-lg font-bold text-[#141518]">
                {editing ? t.members.modalEditTitle : t.members.modalAddTitle}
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
                <label htmlFor="m-name" className="block text-xs font-medium text-[#374151] mb-1.5">
                  {t.members.fieldFullName}
                </label>
                <input
                  id="m-name"
                  type="text"
                  maxLength={LIMITS.NAME_MAX}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t.members.placeholderName}
                  className="w-full h-10 px-3.5 rounded-xl border border-black/10 text-sm focus:outline-none focus:ring-2 focus:ring-[#111214]/20"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="m-phone" className="block text-xs font-medium text-[#374151] mb-1.5">
                    {t.members.fieldPhone}
                  </label>
                  <input
                    id="m-phone"
                    type="text"
                    maxLength={LIMITS.PHONE_MAX}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder={t.members.placeholderPhone}
                    className="w-full h-10 px-3.5 rounded-xl border border-black/10 text-sm focus:outline-none focus:ring-2 focus:ring-[#111214]/20"
                  />
                </div>
                <div>
                  <label htmlFor="m-join" className="block text-xs font-medium text-[#374151] mb-1.5">
                    {t.members.fieldJoinDate}
                  </label>
                  <input
                    id="m-join"
                    type="date"
                    value={joinDate}
                    onChange={(e) => setJoinDate(e.target.value)}
                    className="w-full h-10 px-3.5 rounded-xl border border-black/10 text-sm focus:outline-none focus:ring-2 focus:ring-[#111214]/20"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="m-email" className="block text-xs font-medium text-[#374151] mb-1.5">
                  {t.members.fieldEmail}
                </label>
                <input
                  id="m-email"
                  type="email"
                  maxLength={LIMITS.EMAIL_MAX}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t.members.placeholderEmail}
                  className="w-full h-10 px-3.5 rounded-xl border border-black/10 text-sm focus:outline-none focus:ring-2 focus:ring-[#111214]/20"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="m-role" className="block text-xs font-medium text-[#374151] mb-1.5">
                    {t.members.fieldRole}
                  </label>
                  <select
                    id="m-role"
                    value={role}
                    onChange={(e) => setRole(e.target.value as MemberRole)}
                    className="w-full h-10 px-3 rounded-xl border border-black/10 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#111214]/20"
                  >
                    <option value="Member">{translateRole('Member', lang)}</option>
                    <option value="Assistant Manager">{translateRole('Assistant Manager', lang)}</option>
                    <option value="Manager">{translateRole('Manager', lang)}</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="m-status" className="block text-xs font-medium text-[#374151] mb-1.5">
                    {t.members.fieldStatus}
                  </label>
                  <select
                    id="m-status"
                    value={status}
                    onChange={(e) => setStatus(e.target.value as MemberStatus)}
                    className="w-full h-10 px-3 rounded-xl border border-black/10 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#111214]/20"
                  >
                    <option value="active">{translateMemberStatus('active', lang)}</option>
                    <option value="inactive">{translateMemberStatus('inactive', lang)}</option>
                  </select>
                </div>
              </div>
              {!editing && (
                <div>
                  <label htmlFor="m-dep" className="block text-xs font-medium text-[#374151] mb-1.5">
                    {t.members.fieldOpeningDeposit}
                  </label>
                  <input
                    id="m-dep"
                    type="number"
                    min={0}
                    step={50}
                    value={initialDeposit}
                    onChange={(e) => setInitialDeposit(e.target.value)}
                    placeholder={t.members.placeholderDeposit}
                    className="w-full h-10 px-3.5 rounded-xl border border-black/10 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#111214]/20"
                  />
                </div>
              )}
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
                  {editing ? t.members.saveChanges : t.members.addMember}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
