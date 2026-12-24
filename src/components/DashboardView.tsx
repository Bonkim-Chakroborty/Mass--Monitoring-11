import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Clock,
  Lock,
  Plus,
  ShoppingBasket,
  TrendingDown,
  TrendingUp,
  Users,
  UtensilsCrossed,
  Wallet,
} from 'lucide-react';
import { Avatar } from './Avatar';
import { StatCard } from './common';
import { useI18n } from '../i18n/I18nContext';
import {
  buildDailyAnalyticsSeries,
  calculateManagerAccountSummary,
  calculateTodayMealCounts,
  calculateTotalBazarExpenses,
  calculateTotalDeposits,
  calculateTotalRiceExpenses,
  getCurrentHHMM,
  isWithinMealWindow,
} from '../utils/calculations';
import { LAST_7_DAYS } from '../data/seedData';
import type {
  AccountTransaction,
  BazarEntry,
  Complaint,
  DailyDeductionBatch,
  DepositEntry,
  MealEntry,
  Member,
  MessSettings,
  NavSection,
  Notice,
  RiceLog,
  TransactionRow,
} from '../types/mess';

interface DashboardViewProps {
  todayDate: string;
  settings: MessSettings;
  members: Member[];
  meals: MealEntry[];
  deposits: DepositEntry[];
  bazars: BazarEntry[];
  riceLogs: RiceLog[];
  dailyDeductions: DailyDeductionBatch[];
  accountTransactions: AccountTransaction[];
  transactions: TransactionRow[];
  notices: Notice[];
  complaints: Complaint[];
  isSamplePreview?: boolean;
  onNavigate: (section: NavSection) => void;
  onQuickToggleMeal: (memberId: string, date: string) => void;
  onQuickResolveComplaint: (complaintId: string) => void;
  onOpenQuickBazar: () => void;
}

type ChartMode = 'activity' | 'meals' | 'finance';

export function DashboardView({
  todayDate,
  settings,
  members,
  meals,
  deposits,
  bazars,
  riceLogs,
  dailyDeductions,
  accountTransactions,
  transactions,
  notices,
  complaints,
  isSamplePreview = false,
  onNavigate,
  onQuickToggleMeal,
  onQuickResolveComplaint,
  onOpenQuickBazar,
}: DashboardViewProps) {
  const { t, lang, fmt, num, bdt, time12h, month } = useI18n();
  const [chartMode, setChartMode] = useState<ChartMode>('finance');

  const activeMembers = useMemo(
    () => members.filter((m) => m.status === 'active'),
    [members],
  );
  const todayCounts = useMemo(
    () => calculateTodayMealCounts(members, meals, todayDate),
    [members, meals, todayDate],
  );
  const totalDeposits = useMemo(() => calculateTotalDeposits(deposits), [deposits]);
  const totalBazar = useMemo(() => calculateTotalBazarExpenses(bazars), [bazars]);
  const totalRice = useMemo(() => calculateTotalRiceExpenses(riceLogs), [riceLogs]);
  const monthlyExpenses = totalBazar + totalRice;
  const managerAccount = useMemo(
    () => calculateManagerAccountSummary(settings, accountTransactions),
    [settings, accountTransactions],
  );
  const totalBalance = totalDeposits - monthlyExpenses;
  const todayCollection = useMemo(
    () =>
      Math.round(
        deposits
          .filter((d) => d.date === todayDate)
          .reduce((acc, d) => acc + d.amount, 0),
      ),
    [deposits, todayDate],
  );
  const todayDeducted = dailyDeductions.some((b) => b.date === todayDate);
  const windowOpen = isWithinMealWindow(
    getCurrentHHMM(),
    settings.mealWindowOpen,
    settings.mealWindowClose,
  );
  const canQuickToggle = windowOpen && !todayDeducted;

  const series = useMemo(
    () =>
      buildDailyAnalyticsSeries(
        LAST_7_DAYS,
        meals,
        deposits,
        bazars,
        riceLogs,
        accountTransactions,
        lang,
      ),
    [meals, deposits, bazars, riceLogs, accountTransactions, lang],
  );

  // Donut 1: Meal Collection Overview
  const collectionPercent =
    totalDeposits > 0
      ? Math.min(100, Math.round((monthlyExpenses / totalDeposits) * 100))
      : 0;
  const collectionDonut = [
    { name: t.dashboard.totalExpenses, value: Math.max(monthlyExpenses, 0), color: '#9D8DF1' },
    { name: t.dashboard.balanceLeft, value: Math.max(totalBalance, 0), color: '#C6F432' },
  ];
  const safeCollectionDonut =
    monthlyExpenses === 0 && totalBalance <= 0
      ? [{ name: t.dashboard.noData, value: 1, color: '#ECEEF2' }]
      : collectionDonut;

  // Donut 2: Today's Single Daily Meal Split (ON vs OFF)
  const mealSplitDonut = [
    { name: t.dashboard.mealOnLabel, value: todayCounts.mealOn, color: '#B7E627' },
    { name: t.dashboard.mealOffLabel, value: todayCounts.mealOff, color: '#E8E3FE' },
  ];
  const safeMealSplitDonut =
    todayCounts.mealOn === 0 && todayCounts.mealOff === 0
      ? [{ name: t.dashboard.noData, value: 1, color: '#ECEEF2' }]
      : mealSplitDonut;

  const todayMealsMap = useMemo(() => {
    const map = new Map<string, MealEntry>();
    for (const entry of meals) {
      if (entry.date === todayDate) map.set(entry.memberId, entry);
    }
    return map;
  }, [meals, todayDate]);

  const memberNameById = (id: string) =>
    members.find((m) => m.id === id)?.name ?? t.app.member;

  const statCards = [
    {
      key: 'members',
      label: t.dashboard.totalMembers,
      value: num(activeMembers.length),
      sub: fmt(t.dashboard.registeredSub, { count: num(members.length) }),
      bg: 'bg-[#EFEAFE]',
      ink: 'text-[#3F2E8D]',
      icon: Users,
      onClick: () => onNavigate('members'),
    },
    {
      key: 'on',
      label: t.dashboard.todayMealOn,
      value: num(todayCounts.mealOn),
      sub: fmt(t.dashboard.dailyTotalSub, {
        total: bdt(todayCounts.mealOn * settings.fixedMealRate),
      }),
      bg: 'bg-[#EFFAD4]',
      ink: 'text-[#34540E]',
      icon: UtensilsCrossed,
      onClick: () => onNavigate('meals'),
    },
    {
      key: 'off',
      label: t.dashboard.todayMealOff,
      value: num(todayCounts.mealOff),
      sub: todayDeducted
        ? t.dashboard.dayLockedDeducted
        : windowOpen
          ? t.dashboard.windowOpen
          : t.dashboard.windowLocked,
      bg: 'bg-[#FCECEC]',
      ink: 'text-[#8F1D32]',
      icon: TrendingDown,
      onClick: () => onNavigate('meals'),
    },
    {
      key: 'balance',
      label: t.dashboard.totalMemberBalance,
      value: bdt(totalBalance),
      sub: fmt(t.dashboard.mgrShortSub, { amount: bdt(managerAccount.currentBalance) }),
      bg: 'bg-[#E6F6EC]',
      ink: 'text-[#14532D]',
      icon: Wallet,
      onClick: () => onNavigate('money'),
    },
    {
      key: 'collection',
      label: t.dashboard.todayMealCollection,
      value: bdt(todayCollection),
      sub: fmt(t.dashboard.fixedRateSub, { rate: bdt(settings.fixedMealRate) }),
      bg: 'bg-[#EBF3FE]',
      ink: 'text-[#1E3A8A]',
      icon: TrendingUp,
      onClick: () => onNavigate('money'),
    },
    {
      key: 'expenses',
      label: t.dashboard.monthlyExpenses,
      value: bdt(monthlyExpenses),
      sub: fmt(t.dashboard.deductedSub, { amount: bdt(managerAccount.totalDeducted) }),
      bg: 'bg-[#FEF3E2]',
      ink: 'text-[#854D0E]',
      icon: ShoppingBasket,
      onClick: () => onNavigate('bazar'),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Compact greeting row with single primary CTA */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className={`font-display text-2xl sm:text-[26px] font-bold text-[#141518] ${lang === 'bn' ? 'tracking-normal' : 'tracking-tight'}`}>
            {fmt(t.dashboard.overviewTitle, { messName: settings.messName })}
          </h2>
          <div className="flex flex-wrap items-center gap-2 text-sm text-[#636873] mt-1">
            <span>{month(settings.monthLabel)}</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              {fmt(t.dashboard.windowLabel, {
                open: time12h(settings.mealWindowOpen),
                close: time12h(settings.mealWindowClose),
              })}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-num tabular-nums text-[#141518] font-medium">
              {fmt(t.dashboard.fixedRateLabel, { rate: bdt(settings.fixedMealRate) })}
            </span>
            {isSamplePreview && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-xs text-[#7C828D]">
                  {t.dashboard.samplePreviewBadge}
                </span>
              </>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenQuickBazar}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#111214] text-white text-sm font-medium hover:bg-[#23252A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4 text-[#C6F432]" />
          <span>{t.dashboard.addBazarExpense}</span>
        </button>
      </div>

      {/* 6 Pastel rounded statistic cards */}
      <section aria-label={t.dashboard.statsAria} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {statCards.map((card) => (
          <StatCard
            key={card.key}
            label={card.label}
            value={card.value}
            sub={card.sub}
            icon={card.icon}
            bgClass={card.bg}
            inkClass={card.ink}
            onClick={card.onClick}
          />
        ))}
      </section>

      {/* Main Analytics Chart + Right-Side Donut Cards */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        <div className="xl:col-span-8 bg-white rounded-[22px] border border-black/[0.06] shadow-[0_1px_3px_rgba(0,0,0,0.03)] p-5 sm:p-6 flex flex-col">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
            <div>
              <h3 className="font-display text-[17px] font-bold text-[#141518]">
                {chartMode === 'activity'
                  ? t.dashboard.chartMemberActivity
                  : chartMode === 'meals'
                    ? t.dashboard.chartDailyMeals
                    : t.dashboard.chartIncomeVsExpenses}
              </h3>
              <p className="text-xs text-[#6B7280] mt-0.5">
                {fmt(t.dashboard.chartSubtitle, { month: month(settings.monthLabel) })}
              </p>
            </div>

            <div
              role="tablist"
              aria-label={t.dashboard.chartTabAria}
              className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#F4F5F7] self-start sm:self-auto max-w-full overflow-x-auto"
            >
              {(
                [
                  { id: 'finance', label: t.dashboard.tabFinance },
                  { id: 'meals', label: t.dashboard.tabMeals },
                  { id: 'activity', label: t.dashboard.tabActivity },
                ] as Array<{ id: ChartMode; label: string }>
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={chartMode === tab.id}
                  onClick={() => setChartMode(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    chartMode === tab.id
                      ? 'bg-[#111214] text-white'
                      : 'text-[#525866] hover:text-[#141518]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 mb-4 text-xs text-[#5B606A]">
            {chartMode === 'finance' && (
              <>
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-sm bg-[#B7E627] inline-block" />
                  <span>{t.dashboard.depositsLegend}</span>
                  <span className="font-mono-num tabular-nums font-semibold text-[#141518]">
                    {bdt(totalDeposits)}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-sm bg-[#9D8DF1] inline-block" />
                  <span>{t.dashboard.expensesLegend}</span>
                  <span className="font-mono-num tabular-nums font-semibold text-[#141518]">
                    {bdt(monthlyExpenses)}
                  </span>
                </div>
              </>
            )}
            {chartMode === 'meals' && (
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-sm bg-[#B7E627] inline-block" />
                <span>{t.dashboard.totalOnDays7d}</span>
                <span className="font-mono-num tabular-nums font-semibold text-[#141518]">
                  {num(series.reduce((a, s) => a + s.meals, 0))}
                </span>
              </div>
            )}
            {chartMode === 'activity' && (
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-sm bg-[#9D8DF1] inline-block" />
                <span>{t.dashboard.dailyActiveLegend}</span>
              </div>
            )}
          </div>

          <div className="flex-1 min-h-[270px] w-full">
            <ResponsiveContainer width="100%" height={270}>
              {chartMode === 'finance' ? (
                <BarChart data={series} barGap={6} margin={{ top: 8, right: 8, left: 4, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#ECEEF2" />
                  <XAxis
                    dataKey="label"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#6B7280', fontSize: 12 }}
                  />
                  <YAxis
                    width={58}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#6B7280', fontSize: 11.5 }}
                    tickFormatter={(v) => bdt(Number(v))}
                  />
                  <Tooltip
                    cursor={{ fill: '#F4F5F7' }}
                    contentStyle={{
                      backgroundColor: '#111214',
                      border: 'none',
                      borderRadius: '12px',
                      color: '#fff',
                      fontSize: '12px',
                    }}
                    formatter={(val, name) => [
                      bdt(Number(val)),
                      name === 'income' ? t.txCategories.deposit : t.dashboard.tooltipExpense,
                    ]}
                  />
                  <Bar dataKey="income" fill="#B7E627" radius={[6, 6, 0, 0]} maxBarSize={26} />
                  <Bar dataKey="expenses" fill="#9D8DF1" radius={[6, 6, 0, 0]} maxBarSize={26} />
                </BarChart>
              ) : chartMode === 'meals' ? (
                <BarChart data={series} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#ECEEF2" />
                  <XAxis
                    dataKey="label"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#6B7280', fontSize: 12 }}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    allowDecimals={false}
                    tick={{ fill: '#6B7280', fontSize: 12 }}
                    tickFormatter={(v) => num(v)}
                  />
                  <Tooltip
                    cursor={{ fill: '#F4F5F7' }}
                    contentStyle={{
                      backgroundColor: '#111214',
                      border: 'none',
                      borderRadius: '12px',
                      color: '#fff',
                      fontSize: '12px',
                    }}
                    formatter={(val) => [
                      fmt(t.dashboard.tooltipOnMembers, { count: num(Number(val)) }),
                      t.dashboard.tooltipDailyMealOn,
                    ]}
                  />
                  <Bar dataKey="meals" radius={[8, 8, 0, 0]} maxBarSize={38}>
                    {series.map((entry) => (
                      <Cell
                        key={entry.date}
                        fill={entry.date === todayDate ? '#111214' : '#B7E627'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              ) : (
                <AreaChart data={series} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id="lavenderFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#9D8DF1" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#9D8DF1" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#ECEEF2" />
                  <XAxis
                    dataKey="label"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#6B7280', fontSize: 12 }}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    allowDecimals={false}
                    tick={{ fill: '#6B7280', fontSize: 12 }}
                    tickFormatter={(v) => num(v)}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#111214',
                      border: 'none',
                      borderRadius: '12px',
                      color: '#fff',
                      fontSize: '12px',
                    }}
                    formatter={(val) => [
                      fmt(t.dashboard.tooltipMembers, { count: num(Number(val)) }),
                      t.dashboard.tooltipMealOn,
                    ]}
                  />
                  <Area
                    type="monotone"
                    dataKey="activeMembers"
                    stroke="#7C63E6"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#lavenderFill)"
                  />
                </AreaChart>
              )}
            </ResponsiveContainer>
          </div>
        </div>

        {/* Right-side Donut Chart Cards */}
        <div className="xl:col-span-4 flex flex-col gap-5">
          <div className="bg-white rounded-[22px] border border-black/[0.06] shadow-[0_1px_3px_rgba(0,0,0,0.03)] p-5 flex-1 flex flex-col justify-between">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-display text-[15px] font-bold text-[#141518]">
                  {t.dashboard.collectionOverviewTitle}
                </h3>
                <p className="text-xs text-[#6B7280] mt-0.5">
                  {fmt(t.dashboard.ofCollectedSub, { amount: bdt(totalDeposits) })}
                </p>
              </div>
              <button
                type="button"
                aria-label={t.dashboard.openMoneyAria}
                onClick={() => onNavigate('money')}
                className="p-1.5 rounded-lg text-[#6B7280] hover:bg-[#F4F5F7] hover:text-[#141518] transition-colors cursor-pointer"
              >
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-4 mt-3">
              <div className="relative w-[124px] h-[124px] shrink-0">
                <ResponsiveContainer width="100%" height={124}>
                  <PieChart>
                    <Pie
                      data={safeCollectionDonut}
                      dataKey="value"
                      innerRadius={42}
                      outerRadius={56}
                      paddingAngle={3}
                      stroke="none"
                    >
                      {safeCollectionDonut.map((slice) => (
                        <Cell key={slice.name} fill={slice.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(val, name) => [bdt(Number(val)), String(name)]}
                      contentStyle={{
                        backgroundColor: '#111214',
                        border: 'none',
                        borderRadius: '10px',
                        color: '#fff',
                        fontSize: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="font-display text-lg font-bold font-mono-num tabular-nums text-[#141518]">
                    {num(collectionPercent)}%
                  </span>
                  <span className="text-[10px] text-[#6B7280]">{t.dashboard.spentLabel}</span>
                </div>
              </div>

              <div className="space-y-2.5 flex-1 min-w-0 text-xs">
                <div>
                  <div className="flex items-center gap-1.5 text-[#6B7280]">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#C6F432] inline-block shrink-0" />
                    <span>{t.dashboard.balanceLeft}</span>
                  </div>
                  <div className="font-mono-num tabular-nums font-semibold text-[#141518] text-sm mt-0.5">
                    {bdt(Math.max(totalBalance, 0))}
                  </div>
                </div>
                <div>
                  <div className="flex items-center gap-1.5 text-[#6B7280]">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#9D8DF1] inline-block shrink-0" />
                    <span>{t.dashboard.totalExpenses}</span>
                  </div>
                  <div className="font-mono-num tabular-nums font-semibold text-[#141518] text-sm mt-0.5">
                    {bdt(monthlyExpenses)}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-[22px] border border-black/[0.06] shadow-[0_1px_3px_rgba(0,0,0,0.03)] p-5 flex-1 flex flex-col justify-between">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-display text-[15px] font-bold text-[#141518]">
                  {t.dashboard.todayMealStatusTitle}
                </h3>
                <p className="text-xs text-[#6B7280] mt-0.5">
                  {t.dashboard.singleRatioSub}
                </p>
              </div>
              <button
                type="button"
                aria-label={t.dashboard.openMealsAria}
                onClick={() => onNavigate('meals')}
                className="p-1.5 rounded-lg text-[#6B7280] hover:bg-[#F4F5F7] hover:text-[#141518] transition-colors cursor-pointer"
              >
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-4 mt-3">
              <div className="relative w-[124px] h-[124px] shrink-0">
                <ResponsiveContainer width="100%" height={124}>
                  <PieChart>
                    <Pie
                      data={safeMealSplitDonut}
                      dataKey="value"
                      innerRadius={42}
                      outerRadius={56}
                      paddingAngle={3}
                      stroke="none"
                    >
                      {safeMealSplitDonut.map((slice) => (
                        <Cell key={slice.name} fill={slice.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(val, name) => [num(Number(val)), String(name)]}
                      contentStyle={{
                        backgroundColor: '#111214',
                        border: 'none',
                        borderRadius: '10px',
                        color: '#fff',
                        fontSize: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="font-display text-lg font-bold font-mono-num tabular-nums text-[#141518]">
                    {num(activeMembers.length)}
                  </span>
                  <span className="text-[10px] text-[#6B7280]">{t.dashboard.membersUnit}</span>
                </div>
              </div>

              <div className="space-y-2.5 flex-1 min-w-0 text-xs">
                <div>
                  <div className="flex items-center gap-1.5 text-[#6B7280]">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#B7E627] inline-block shrink-0" />
                    <span>{t.dashboard.mealOnLabel}</span>
                  </div>
                  <div className="font-mono-num tabular-nums font-semibold text-[#141518] text-sm mt-0.5">
                    {fmt(t.dashboard.countMembers, { count: num(todayCounts.mealOn) })}
                  </div>
                </div>
                <div>
                  <div className="flex items-center gap-1.5 text-[#6B7280]">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#DDD6FE] inline-block shrink-0" />
                    <span>{t.dashboard.mealOffLabel}</span>
                  </div>
                  <div className="font-mono-num tabular-nums font-semibold text-[#141518] text-sm mt-0.5">
                    {fmt(t.dashboard.countMembers, { count: num(todayCounts.mealOff) })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Bottom Data Tables */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Today's Single Daily Meal List */}
        <div className="lg:col-span-5 bg-white rounded-[22px] border border-black/[0.06] shadow-[0_1px_3px_rgba(0,0,0,0.03)] overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-neutral-100 flex items-center justify-between">
            <div>
              <h3 className="font-display text-[15px] font-bold text-[#141518]">
                {t.dashboard.todayMealOnListTitle}
              </h3>
              <p className="text-xs text-[#6B7280] mt-0.5">
                {num(todayDate)} ·{' '}
                {todayDeducted
                  ? t.dashboard.finalizedDeducted
                  : fmt(t.dashboard.perOnRate, { rate: bdt(settings.fixedMealRate) })}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('meals')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#141518] hover:underline whitespace-nowrap cursor-pointer"
            >
              <span>{t.dashboard.manage}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-neutral-100 text-[11px] font-medium text-[#7C828D]">
                  <th className="py-2.5 px-5 font-medium">{t.app.member}</th>
                  <th className="py-2.5 px-3 text-right font-medium">{t.dashboard.chargeCol}</th>
                  <th className="py-2.5 px-5 text-right font-medium">{t.dashboard.dailyStatusCol}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 text-sm">
                {activeMembers
                  .filter((member) => todayMealsMap.get(member.id)?.status === 'ON')
                  .slice(0, 6)
                  .map((member) => {
                    const isOn = true;
                  return (
                    <tr key={member.id} className="hover:bg-[#FAFAFB] transition-colors">
                      <td className="py-2.5 px-5">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Avatar name={member.name} src={member.avatarUrl} size="sm" />
                          <span className="font-medium text-[#141518] truncate text-[13px]">
                            {member.name}
                          </span>
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-num tabular-nums text-[13px] text-[#525866]">
                        {isOn ? bdt(settings.fixedMealRate) : bdt(0)}
                      </td>
                      <td className="py-2.5 px-5 text-right">
                        {todayDeducted ? (
                          <span className={`inline-flex items-center gap-1 text-xs font-semibold ${isOn ? 'text-[#34540E]' : 'text-[#6B7280]'}`}>
                            <Lock className="w-3 h-3" />
                            <span>{isOn ? t.dashboard.statusOn : t.dashboard.statusOff}</span>
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={!canQuickToggle}
                            onClick={() => onQuickToggleMeal(member.id, todayDate)}
                            className={`text-xs font-semibold px-3 py-1 rounded-lg transition-colors whitespace-nowrap ${
                              !canQuickToggle
                                ? 'bg-[#F4F5F7] text-[#9CA3AF] cursor-not-allowed'
                                : isOn
                                  ? 'bg-[#EFFAD4] text-[#34540E] hover:bg-[#DFF3AD] cursor-pointer'
                                  : 'bg-[#F4F5F7] text-[#6B7280] hover:bg-[#E5E7EB] cursor-pointer'
                            }`}
                          >
                            {isOn ? t.dashboard.statusOn : t.dashboard.statusOff}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent Transactions */}
        <div className="lg:col-span-4 bg-white rounded-[22px] border border-black/[0.06] shadow-[0_1px_3px_rgba(0,0,0,0.03)] overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-neutral-100 flex items-center justify-between">
            <div>
              <h3 className="font-display text-[15px] font-bold text-[#141518]">
                {t.dashboard.recentTransactionsTitle}
              </h3>
              <p className="text-xs text-[#6B7280] mt-0.5">{t.dashboard.recentTransactionsSub}</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('transactions')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#141518] hover:underline whitespace-nowrap cursor-pointer"
            >
              <span>{t.dashboard.viewAll}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="divide-y divide-neutral-100 flex-1">
            {transactions.slice(0, 6).map((tx) => (
              <div
                key={tx.id}
                className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-[#FAFAFB] transition-colors"
              >
                <div className="min-w-0">
                  <div className="text-[13px] font-medium text-[#141518] truncate">
                    {tx.title}
                  </div>
                  <div className="text-[11.5px] text-[#6B7280] truncate mt-0.5">
                    {tx.party} · {num(tx.date)}
                  </div>
                </div>
                <div
                  className={`font-mono-num tabular-nums text-[13px] font-semibold shrink-0 ${
                    tx.kind === 'deposit'
                      ? 'text-[#15803D]'
                      : tx.kind === 'manager_deduction'
                        ? 'text-[#9F1239]'
                        : 'text-[#141518]'
                  }`}
                >
                  {tx.kind === 'deposit' ? `+${bdt(tx.amount)}` : `-${bdt(tx.amount)}`}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Complaints */}
        <div className="lg:col-span-3 bg-white rounded-[22px] border border-black/[0.06] shadow-[0_1px_3px_rgba(0,0,0,0.03)] overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-neutral-100 flex items-center justify-between">
            <div>
              <h3 className="font-display text-[15px] font-bold text-[#141518]">
                {t.dashboard.recentComplaintsTitle}
              </h3>
              <p className="text-xs text-[#6B7280] mt-0.5">{t.dashboard.memberFeedbackSub}</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('complaints')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#141518] hover:underline whitespace-nowrap cursor-pointer"
            >
              <span>{t.app.all}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="divide-y divide-neutral-100 flex-1">
            {complaints.length === 0 ? (
              <div className="px-5 py-10 text-center text-sm text-[#6B7280]">
                {t.dashboard.noComplaints}
              </div>
            ) : (
              complaints.slice(0, 5).map((cmp) => (
                <div
                  key={cmp.id}
                  className="px-5 py-3 hover:bg-[#FAFAFB] transition-colors flex flex-col gap-1.5"
                >
                  <div className="text-[13px] font-medium text-[#141518] leading-snug">
                    {cmp.title}
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[11.5px] text-[#6B7280]">
                    <span className="truncate">{memberNameById(cmp.memberId)}</span>
                    {cmp.status === 'Resolved' ? (
                      <span className="text-[#15803D] font-medium shrink-0">
                        {t.complaintStatuses.Resolved}
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onQuickResolveComplaint(cmp.id)}
                        className="inline-flex items-center gap-1 text-[#141518] font-medium hover:text-[#34540E] shrink-0 cursor-pointer"
                      >
                        <Check className="w-3 h-3" />
                        <span>{t.dashboard.resolve}</span>
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Recent Notices */}
      <section className="bg-white rounded-[22px] border border-black/[0.06] shadow-[0_1px_3px_rgba(0,0,0,0.03)] overflow-hidden">
        <div className="px-5 py-4 border-b border-neutral-100 flex items-center justify-between">
          <div>
            <h3 className="font-display text-[15px] font-bold text-[#141518]">
              {t.dashboard.recentNoticesTitle}
            </h3>
            <p className="text-xs text-[#6B7280] mt-0.5">{t.dashboard.messAnnouncementsSub}</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('notices')}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#141518] hover:underline whitespace-nowrap cursor-pointer"
          >
            <span>{t.dashboard.viewAll}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
        {notices.length === 0 ? (
          <div className="px-5 py-8 text-center text-sm text-[#6B7280]">
            {t.dashboard.noNotices}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-neutral-100">
            {notices.slice(0, 3).map((notice) => (
              <div key={notice.id} className="p-5 hover:bg-[#FAFAFB] transition-colors">
                <div className="text-[11.5px] text-[#7C828D] flex items-center gap-1.5 mb-1">
                  <span>{num(notice.date)}</span>
                  <span aria-hidden="true">·</span>
                  <span>{notice.authorName}</span>
                  {notice.pinned && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#3F2E8D] font-medium">{t.dashboard.pinnedLabel}</span>
                    </>
                  )}
                </div>
                <div className="text-[14px] font-semibold text-[#141518] leading-snug">
                  {notice.title}
                </div>
                <p className="text-xs text-[#636873] mt-1 line-clamp-2 leading-relaxed">
                  {notice.body}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
