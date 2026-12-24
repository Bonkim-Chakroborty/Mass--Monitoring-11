import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatBDT,
  isWithinMealWindow,
  calculateTodayMealCounts,
  calculateManagerAccountSummary,
  calculateMemberSummaries,
  executeAtomicDailyDeduction,
  calculateRiceStock,
  generateCsvContent,
} from './calculations';
import type { DepositEntry, MealEntry, Member, RiceLog } from '../types/mess';

const members: Member[] = [
  { id: 'mgr', name: 'Arifur Rahman', phone: '01711-000001', email: 'mgr@mess.local', role: 'Manager', joinDate: '2026-01-01', status: 'active' },
  { id: 'm1', name: 'Tanvir Hossain', phone: '01711-000002', email: 'm1@mess.local', role: 'Member', joinDate: '2026-01-01', status: 'active' },
  { id: 'm2', name: 'Farhan Karim', phone: '01711-000003', email: 'm2@mess.local', role: 'Member', joinDate: '2026-01-01', status: 'active' },
  { id: 'm3', name: 'Sajidul Islam', phone: '01711-000004', email: 'm3@mess.local', role: 'Member', joinDate: '2026-01-01', status: 'active' },
  { id: 'm4', name: 'Nafis Chowdhury', phone: '01711-000005', email: 'm4@mess.local', role: 'Member', joinDate: '2026-01-01', status: 'active' },
];

// Exactly 4 members ON, 1 member OFF (m4)
const singleDayMeals: MealEntry[] = [
  { id: '2026-12-23_mgr', date: '2026-12-23', memberId: 'mgr', status: 'ON' },
  { id: '2026-12-23_m1', date: '2026-12-23', memberId: 'm1', status: 'ON' },
  { id: '2026-12-23_m2', date: '2026-12-23', memberId: 'm2', status: 'ON' },
  { id: '2026-12-23_m3', date: '2026-12-23', memberId: 'm3', status: 'ON' },
  { id: '2026-12-23_m4', date: '2026-12-23', memberId: 'm4', status: 'OFF' },
];

const deposits: DepositEntry[] = [
  { id: 'd1', date: '2026-12-01', memberId: 'm1', amount: 500, method: 'bKash' },
  { id: 'd2', date: '2026-12-01', memberId: 'm4', amount: 500, method: 'Cash' },
];

test('formatBDT formats BDT currency cleanly', () => {
  assert.equal(formatBDT(160), '৳160');
  assert.equal(formatBDT(-40), '-৳40');
  assert.equal(formatBDT(1500, true), '+৳1,500');
});

test('isWithinMealWindow enforces opening and closing deadlines accurately', () => {
  assert.equal(isWithinMealWindow('05:59', '06:00', '21:00'), false);
  assert.equal(isWithinMealWindow('06:00', '06:00', '21:00'), true);
  assert.equal(isWithinMealWindow('12:30', '06:00', '21:00'), true);
  assert.equal(isWithinMealWindow('21:00', '06:00', '21:00'), true);
  assert.equal(isWithinMealWindow('21:01', '06:00', '21:00'), false);
});

test('single daily meal counts each active member once as ON or OFF', () => {
  const counts = calculateTodayMealCounts(members, singleDayMeals, '2026-12-23');
  assert.equal(counts.mealOn, 4);
  assert.equal(counts.mealOff, 1);
  assert.deepEqual(counts.onMemberIds, ['mgr', 'm1', 'm2', 'm3']);
  assert.deepEqual(counts.offMemberIds, ['m4']);
});

test('executeAtomicDailyDeduction charges 4 ON members ৳40 each and Manager ৳160 separately', () => {
  const result = executeAtomicDailyDeduction({
    date: '2026-12-23',
    members,
    meals: singleDayMeals,
    fixedMealRate: 40,
    managerMemberId: 'mgr',
    executedBy: 'Arifur Rahman',
    existingDeductions: [],
    existingTransactions: [],
    executedAt: '2026-12-23T21:05:00.000Z',
  });

  assert.equal(result.batch.id, 'deduction_2026-12-23');
  assert.equal(result.batch.onCount, 4);
  assert.equal(result.batch.totalAmount, 160);

  // 4 member transactions + 1 manager transaction = 5 separate audit records
  assert.equal(result.newTransactions.length, 5);
  const memberTxs = result.newTransactions.filter((t) => t.kind === 'member_meal_deduction');
  const managerTxs = result.newTransactions.filter((t) => t.kind === 'manager_meal_deduction');
  assert.equal(memberTxs.length, 4);
  assert.equal(managerTxs.length, 1);
  assert.ok(memberTxs.every((t) => t.amount === 40));
  assert.equal(managerTxs[0].amount, 160);
  assert.equal(managerTxs[0].memberId, 'mgr');

  // Verify Meal OFF member (m4) was NOT charged
  assert.equal(memberTxs.some((t) => t.memberId === 'm4'), false);

  // Verify Manager account balance decreased by exactly ৳160
  const mgrAccount = calculateManagerAccountSummary(
    { managerOpeningBalance: 10000 },
    result.nextTransactions,
  );
  assert.equal(mgrAccount.totalDeducted, 160);
  assert.equal(mgrAccount.currentBalance, 9840);

  // Verify member summaries reflect exact single ৳40 charge for m1 and ৳0 for m4
  const summaries = calculateMemberSummaries(
    members,
    result.nextMeals,
    deposits,
    result.nextTransactions,
    { monthlyFixedCost: 0 },
  );
  assert.equal(summaries.find((s) => s.member.id === 'm1')!.mealCost, 40);
  assert.equal(summaries.find((s) => s.member.id === 'm1')!.balance, 460);
  assert.equal(summaries.find((s) => s.member.id === 'm4')!.mealCost, 0);
  assert.equal(summaries.find((s) => s.member.id === 'm4')!.balance, 500);
});

test('executeAtomicDailyDeduction strictly prevents duplicate deduction for the same day', () => {
  const first = executeAtomicDailyDeduction({
    date: '2026-12-23',
    members,
    meals: singleDayMeals,
    fixedMealRate: 40,
    managerMemberId: 'mgr',
    executedBy: 'Arifur Rahman',
    existingDeductions: [],
    existingTransactions: [],
  });

  assert.throws(() => {
    executeAtomicDailyDeduction({
      date: '2026-12-23',
      members,
      meals: first.nextMeals,
      fixedMealRate: 40,
      managerMemberId: 'mgr',
      executedBy: 'Arifur Rahman',
      existingDeductions: first.nextDeductions,
      existingTransactions: first.nextTransactions,
    });
  }, /already completed/i);
});

test('executeAtomicDailyDeduction rolls back cleanly on simulated failure', () => {
  const originalMeals = structuredClone(singleDayMeals);
  assert.throws(() => {
    executeAtomicDailyDeduction({
      date: '2026-12-23',
      members,
      meals: singleDayMeals,
      fixedMealRate: 40,
      managerMemberId: 'mgr',
      executedBy: 'Arifur Rahman',
      existingDeductions: [],
      existingTransactions: [],
      simulateFailure: true,
    });
  }, /rolled back/i);
  assert.deepEqual(singleDayMeals, originalMeals);
});

test('rice stock and CSV export work with updated summary schema', () => {
  const rice: RiceLog[] = [
    { id: 'r1', date: '2026-12-10', type: 'stock_in', quantityKg: 50, costBdt: 3500, note: 'Sack' },
    { id: 'r2', date: '2026-12-22', type: 'consumed', quantityKg: 5, costBdt: 0, note: 'Used' },
  ];
  assert.equal(calculateRiceStock(rice).remainingKg, 45);
  const summaries = calculateMemberSummaries(members.slice(0, 1), singleDayMeals, deposits, [], { monthlyFixedCost: 0 });
  const csv = generateCsvContent(summaries, 40);
  assert.match(csv, /Fixed Meal Rate \(BDT\)/);
});
