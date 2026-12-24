import type {
  AccountTransaction,
  BazarEntry,
  Complaint,
  DailyDeductionBatch,
  DepositEntry,
  MealEntry,
  Member,
  MessSettings,
  Notice,
  RiceLog,
} from '../types/mess';
import { executeAtomicDailyDeduction } from '../utils/calculations';

export const TODAY_DATE = '2026-12-23';

export const MANAGER_AVATAR = '/src/assets/images/avatar_manager_1798097395996.jpg';

export const SEED_SETTINGS: MessSettings = {
  messName: 'Greenview Mess',
  managerName: 'Arifur Rahman',
  address: 'Mirpur 10, Block C, Dhaka',
  fixedMealRate: 40,
  mealWindowOpen: '06:00',
  mealWindowClose: '21:00',
  managerOpeningBalance: 25000,
  monthlyFixedCost: 450,
  monthLabel: 'December 2026',
  riceAlertThresholdKg: 15,
};

export const SEED_MEMBERS: Member[] = [
  {
    id: 'mem_arifur',
    name: 'Arifur Rahman',
    phone: '+880 1712-440192',
    email: 'arifur@messmanager.local',
    role: 'Manager',
    joinDate: '2025-08-01',
    status: 'active',
    avatarUrl: MANAGER_AVATAR,
  },
  {
    id: 'mem_tanvir',
    name: 'Tanvir Hossain',
    phone: '+880 1819-552310',
    email: 'tanvir@messmanager.local',
    role: 'Assistant Manager',
    joinDate: '2025-09-10',
    status: 'active',
    avatarUrl: '/src/assets/images/avatar_member_one_1798097396213.jpg',
  },
  {
    id: 'mem_farhan',
    name: 'Farhan Karim',
    phone: '+880 1911-773824',
    email: 'farhan@messmanager.local',
    role: 'Member',
    joinDate: '2025-11-01',
    status: 'active',
    avatarUrl: '/src/assets/images/avatar_member_two_1798097396688.jpg',
  },
  {
    id: 'mem_sajid',
    name: 'Sajidul Islam',
    phone: '+880 1678-902114',
    email: 'sajid@messmanager.local',
    role: 'Member',
    joinDate: '2026-01-15',
    status: 'active',
    avatarUrl: '/src/assets/images/avatar_member_three_1798097397242.jpg',
  },
  {
    id: 'mem_nafis',
    name: 'Nafis Chowdhury',
    phone: '+880 1755-318204',
    email: 'nafis@messmanager.local',
    role: 'Member',
    joinDate: '2026-02-01',
    status: 'active',
  },
  {
    id: 'mem_mahmud',
    name: 'Mahmudul Hasan',
    phone: '+880 1844-662018',
    email: 'mahmud@messmanager.local',
    role: 'Member',
    joinDate: '2026-03-04',
    status: 'active',
  },
  {
    id: 'mem_shakib',
    name: 'Shakib Al Noman',
    phone: '+880 1790-128450',
    email: 'shakib@messmanager.local',
    role: 'Member',
    joinDate: '2026-04-12',
    status: 'active',
  },
  {
    id: 'mem_rakib',
    name: 'Rakibul Alam',
    phone: '+880 1933-410293',
    email: 'rakib@messmanager.local',
    role: 'Member',
    joinDate: '2026-05-01',
    status: 'active',
  },
];

export const LAST_7_DAYS = [
  '2026-12-17',
  '2026-12-18',
  '2026-12-19',
  '2026-12-20',
  '2026-12-21',
  '2026-12-22',
  '2026-12-23',
];

const HISTORICAL_DATES = [
  '2026-12-17',
  '2026-12-18',
  '2026-12-19',
  '2026-12-20',
  '2026-12-21',
  '2026-12-22',
];

const HISTORICAL_ON_BY_DATE: Record<string, string[]> = {
  '2026-12-17': ['mem_arifur', 'mem_tanvir', 'mem_farhan', 'mem_sajid', 'mem_nafis', 'mem_rakib'],
  '2026-12-18': ['mem_arifur', 'mem_tanvir', 'mem_nafis', 'mem_mahmud', 'mem_shakib'],
  '2026-12-19': ['mem_arifur', 'mem_tanvir', 'mem_farhan', 'mem_sajid', 'mem_mahmud', 'mem_shakib', 'mem_rakib'],
  '2026-12-20': ['mem_arifur', 'mem_tanvir', 'mem_farhan', 'mem_sajid', 'mem_nafis', 'mem_rakib'],
  '2026-12-21': ['mem_arifur', 'mem_tanvir', 'mem_farhan', 'mem_sajid', 'mem_nafis', 'mem_mahmud', 'mem_shakib'],
  '2026-12-22': ['mem_arifur', 'mem_tanvir', 'mem_farhan', 'mem_sajid', 'mem_nafis', 'mem_mahmud', 'mem_shakib', 'mem_rakib'],
};

// Build consistent seeded meals + finalized immutable double-entry deductions for Dec 17-22
function buildSeedMealsAndAudit() {
  let meals: MealEntry[] = [];
  for (const date of HISTORICAL_DATES) {
    const onSet = new Set(HISTORICAL_ON_BY_DATE[date] || []);
    for (const m of SEED_MEMBERS) {
      meals.push({
        id: `${date}_${m.id}`,
        date,
        memberId: m.id,
        status: onSet.has(m.id) ? 'ON' : 'OFF',
        finalized: true,
      });
    }
  }

  // Dec 23 (Today) — 6 members ON, 2 OFF, NOT YET DEDUCTED so user can test live
  const todayOn = new Set([
    'mem_arifur',
    'mem_tanvir',
    'mem_farhan',
    'mem_sajid',
    'mem_mahmud',
    'mem_shakib',
  ]);
  for (const m of SEED_MEMBERS) {
    meals.push({
      id: `${TODAY_DATE}_${m.id}`,
      date: TODAY_DATE,
      memberId: m.id,
      status: todayOn.has(m.id) ? 'ON' : 'OFF',
      finalized: false,
      note:
        m.id === 'mem_nafis'
          ? 'Home visit'
          : m.id === 'mem_rakib'
            ? 'Out of office'
            : undefined,
    });
  }

  let deductions: DailyDeductionBatch[] = [];
  let accountTransactions: AccountTransaction[] = [];

  for (const date of HISTORICAL_DATES) {
    const res = executeAtomicDailyDeduction({
      date,
      members: SEED_MEMBERS,
      meals,
      fixedMealRate: SEED_SETTINGS.fixedMealRate,
      managerMemberId: 'mem_arifur',
      executedBy: SEED_SETTINGS.managerName,
      existingDeductions: deductions,
      existingTransactions: accountTransactions,
      executedAt: `${date}T21:05:00.000Z`,
    });
    meals = res.nextMeals;
    deductions = res.nextDeductions;
    accountTransactions = res.nextTransactions;
  }

  return { meals, deductions, accountTransactions };
}

const seedAudit = buildSeedMealsAndAudit();

export const SEED_MEALS: MealEntry[] = seedAudit.meals;
export const SEED_DAILY_DEDUCTIONS: DailyDeductionBatch[] = seedAudit.deductions;
export const SEED_ACCOUNT_TRANSACTIONS: AccountTransaction[] = seedAudit.accountTransactions;

export const SEED_DEPOSITS: DepositEntry[] = [
  { id: 'dep_1', date: '2026-12-23', memberId: 'mem_farhan', amount: 2000, method: 'bKash', note: 'Mid-month top-up' },
  { id: 'dep_2', date: '2026-12-23', memberId: 'mem_shakib', amount: 1500, method: 'Cash', note: 'Meal fund deposit' },
  { id: 'dep_3', date: '2026-12-22', memberId: 'mem_tanvir', amount: 2500, method: 'Nagad', note: 'December second deposit' },
  { id: 'dep_4', date: '2026-12-21', memberId: 'mem_mahmud', amount: 3000, method: 'Bank', note: 'December full deposit' },
  { id: 'dep_5', date: '2026-12-20', memberId: 'mem_arifur', amount: 3500, method: 'bKash', note: 'Monthly meal deposit' },
  { id: 'dep_6', date: '2026-12-19', memberId: 'mem_sajid', amount: 2800, method: 'Cash', note: 'Monthly meal deposit' },
  { id: 'dep_7', date: '2026-12-18', memberId: 'mem_nafis', amount: 2200, method: 'Nagad', note: 'Monthly meal deposit' },
  { id: 'dep_8', date: '2026-12-17', memberId: 'mem_rakib', amount: 1800, method: 'bKash', note: 'Initial December deposit' },
];

export const SEED_BAZARS: BazarEntry[] = [
  { id: 'baz_1', date: '2026-12-23', shopperId: 'mem_tanvir', items: 'Rui fish, potatoes, green chili, onions', category: 'Vegetables & Fish', amount: 1450, paidFrom: 'Mess Fund' },
  { id: 'baz_2', date: '2026-12-22', shopperId: 'mem_farhan', items: 'Broiler chicken 4kg, ginger, garlic', category: 'Meat & Poultry', amount: 1180, paidFrom: 'Mess Fund' },
  { id: 'baz_3', date: '2026-12-21', shopperId: 'mem_sajid', items: 'Soybean oil 5L, lentils 2kg, salt', category: 'Grocery & Spices', amount: 1320, paidFrom: 'Mess Fund' },
  { id: 'baz_4', date: '2026-12-20', shopperId: 'mem_arifur', items: 'Eggs (2 crates), cauliflower, spinach', category: 'Vegetables & Fish', amount: 940, paidFrom: 'Mess Fund' },
  { id: 'baz_5', date: '2026-12-19', shopperId: 'mem_mahmud', items: 'Beef 2kg, garam masala, mustard oil', category: 'Meat & Poultry', amount: 1850, paidFrom: 'Mess Fund' },
  { id: 'baz_6', date: '2026-12-18', shopperId: 'mem_shakib', items: 'LPG gas refill cylinder', category: 'Cooking Oil & Gas', amount: 1480, paidFrom: 'Mess Fund' },
  { id: 'baz_7', date: '2026-12-17', shopperId: 'mem_rakib', items: 'Pangas fish, eggplant, tomato, coriander', category: 'Vegetables & Fish', amount: 890, paidFrom: 'Personal' },
];

export const SEED_RICE_LOGS: RiceLog[] = [
  { id: 'rice_1', date: '2026-12-17', type: 'stock_in', quantityKg: 50, costBdt: 3650, memberId: 'mem_arifur', note: 'Miniket 50kg sack' },
  { id: 'rice_2', date: '2026-12-18', type: 'consumed', quantityKg: 4.5, costBdt: 0, note: 'Daily meal cooking' },
  { id: 'rice_3', date: '2026-12-19', type: 'consumed', quantityKg: 5.0, costBdt: 0, note: 'Daily meal cooking' },
  { id: 'rice_4', date: '2026-12-20', type: 'consumed', quantityKg: 4.5, costBdt: 0, note: 'Daily meal cooking' },
  { id: 'rice_5', date: '2026-12-21', type: 'consumed', quantityKg: 4.0, costBdt: 0, note: 'Daily meal cooking' },
  { id: 'rice_6', date: '2026-12-22', type: 'consumed', quantityKg: 4.5, costBdt: 0, note: 'Daily meal cooking' },
  { id: 'rice_7', date: '2026-12-23', type: 'consumed', quantityKg: 3.5, costBdt: 0, note: 'Daily meal cooking' },
];

export const SEED_NOTICES: Notice[] = [
  {
    id: 'not_1',
    title: 'Daily Meal Window & Fixed Rate Reminder',
    body: 'Each member may toggle Meal ON/OFF once daily between 06:00 AM and 09:00 PM. Fixed daily meal rate is ৳40 per ON member.',
    date: '2026-12-23',
    authorName: 'Arifur Rahman',
    priority: 'Important',
    pinned: true,
  },
  {
    id: 'not_2',
    title: 'December Final Deposit Reminder',
    body: 'Please submit any remaining meal fund deposits before December 28 so monthly settlement closes on schedule.',
    date: '2026-12-22',
    authorName: 'Tanvir Hossain',
    priority: 'Normal',
    pinned: false,
  },
];

export const SEED_COMPLAINTS: Complaint[] = [
  {
    id: 'cmp_1',
    title: 'Daily meal served late on Tuesday',
    description: 'Meal was ready around 2:30 PM instead of 1:15 PM, affecting members leaving for afternoon shifts.',
    memberId: 'mem_farhan',
    category: 'Timing',
    date: '2026-12-22',
    status: 'Open',
  },
  {
    id: 'cmp_2',
    title: 'Dal was too watery',
    description: 'Lentil soup lacked seasoning and thickness during daily meal service.',
    memberId: 'mem_shakib',
    category: 'Food Quality',
    date: '2026-12-21',
    status: 'In Review',
  },
  {
    id: 'cmp_3',
    title: 'Onion price seems high on receipt',
    description: 'Please share the market slip from Mirpur 11 bazar for verification.',
    memberId: 'mem_nafis',
    category: 'Bazar & Cost',
    date: '2026-12-19',
    status: 'Resolved',
  },
];
