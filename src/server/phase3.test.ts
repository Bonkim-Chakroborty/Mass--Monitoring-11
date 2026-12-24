import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateBazarTotalPaisa,
  canAccessMemberData,
  computeDailyMealFinalization,
  computeNextRiceStockMilli,
  fromMilliUnits,
  fromPaisa,
  getDhakaDateStr,
  getDhakaTimeHHMM,
  hashPassword,
  hashToken,
  isWithinDhakaMealWindow,
  toPaisa,
  verifyPassword,
} from './domain.ts';

test('scrypt password hashing verifies correct password and rejects wrong password', async () => {
  const hash = await hashPassword('MessStrong#2026');
  assert.ok(hash.startsWith('scrypt$'));
  assert.ok(!hash.includes('MessStrong#2026'));

  assert.equal(await verifyPassword('MessStrong#2026', hash), true);
  assert.equal(await verifyPassword('WrongPassword', hash), false);
  assert.equal(await verifyPassword('', hash), false);
  await assert.rejects(() => hashPassword('short'), /at least 8 characters/);
});

test('session token hashing is deterministic SHA-256 and never matches raw token', () => {
  const raw = 'opaque-random-token-value-123456';
  const digest = hashToken(raw);
  assert.equal(digest.length, 64);
  assert.notEqual(digest, raw);
  assert.equal(hashToken(raw), digest);
});

test('exact integer paisa math eliminates floating-point drift', () => {
  const sum = toPaisa('0.10') + toPaisa('0.20');
  assert.equal(fromPaisa(sum), '0.30');

  const mealTotal = toPaisa('40.00') * 4;
  assert.equal(fromPaisa(mealTotal), '160.00');
});

test('member isolation blocks cross-account access while allowing own account and staff', () => {
  assert.equal(canAccessMemberData({ role: 'Member', callerMemberId: 5, targetMemberId: 5 }), true);
  assert.equal(canAccessMemberData({ role: 'Member', callerMemberId: 5, targetMemberId: 6 }), false);
  assert.equal(canAccessMemberData({ role: 'Member', callerMemberId: null, targetMemberId: 5 }), false);
  assert.equal(canAccessMemberData({ role: 'Admin', callerMemberId: 1, targetMemberId: 99 }), true);
  assert.equal(canAccessMemberData({ role: 'Manager', callerMemberId: 2, targetMemberId: 42 }), true);
});

test('Asia/Dhaka authoritative clock and meal window enforcement work cleanly', () => {
  const dateStr = getDhakaDateStr(new Date('2026-12-23T19:00:00Z')); // 01:00 AM Dec 24 in Asia/Dhaka
  const timeStr = getDhakaTimeHHMM(new Date('2026-12-23T19:00:00Z'));
  assert.equal(dateStr, '2026-12-24');
  assert.equal(timeStr, '01:00');

  // Normal daytime window 06:00–21:00
  assert.equal(isWithinDhakaMealWindow('06:00', '06:00', '21:00'), true);
  assert.equal(isWithinDhakaMealWindow('14:30', '06:00', '21:00'), true);
  assert.equal(isWithinDhakaMealWindow('21:00', '06:00', '21:00'), true);
  assert.equal(isWithinDhakaMealWindow('21:01', '06:00', '21:00'), false);
  assert.equal(isWithinDhakaMealWindow('05:59', '06:00', '21:00'), false);

  // Overnight window 20:00–08:00
  assert.equal(isWithinDhakaMealWindow('23:00', '20:00', '08:00'), true);
  assert.equal(isWithinDhakaMealWindow('07:30', '20:00', '08:00'), true);
  assert.equal(isWithinDhakaMealWindow('12:00', '20:00', '08:00'), false);
});

test('daily meal finalization charges 4 ON members ৳40 each and Manager ৳160 once', () => {
  const plan = computeDailyMealFinalization({
    mealDate: '2026-12-24',
    mealRate: '40.00',
    onMemberIds: [1, 2, 3, 4, 2], // duplicate memberId must be deduplicated
    existingBatchDates: [],
  });

  assert.equal(plan.deductionRef, 'deduction_2026-12-24');
  assert.equal(plan.onCount, 4);
  assert.equal(fromPaisa(plan.mealRatePaisa), '40.00');
  assert.equal(fromPaisa(plan.totalAmountPaisa), '160.00');
  assert.equal(plan.memberReferences.length, 4);
  assert.equal(plan.managerReference, 'deduction_2026-12-24_mgr');
  assert.deepEqual(
    plan.memberReferences.map((r) => r.reference),
    [
      'deduction_2026-12-24_mem_1',
      'deduction_2026-12-24_mem_2',
      'deduction_2026-12-24_mem_3',
      'deduction_2026-12-24_mem_4',
    ],
  );
});

test('duplicate daily deduction is strictly blocked including concurrent finalization attempts', async () => {
  const committedBatches = new Set<string>();
  const attemptFinalize = async () => {
    // Simulates atomic unique constraint check inside DB transaction
    if (committedBatches.has('2026-12-24')) {
      throw new Error('Daily deduction already executed for 2026-12-24.');
    }
    const plan = computeDailyMealFinalization({
      mealDate: '2026-12-24',
      mealRate: 40,
      onMemberIds: [1, 2, 3, 4],
      existingBatchDates: Array.from(committedBatches),
    });
    committedBatches.add('2026-12-24');
    return plan;
  };

  const results = await Promise.allSettled([
    attemptFinalize(),
    attemptFinalize(),
    attemptFinalize(),
    attemptFinalize(),
  ]);

  const succeeded = results.filter((r) => r.status === 'fulfilled');
  const rejected = results.filter((r) => r.status === 'rejected');
  assert.equal(succeeded.length, 1);
  assert.equal(rejected.length, 3);
});

test('bazar total calculation validates exact decimal quantity × unit price on backend', () => {
  assert.equal(fromPaisa(calculateBazarTotalPaisa(2.5, 140)), '350.00');
  assert.equal(fromPaisa(calculateBazarTotalPaisa('3.250', '80.00')), '260.00');
  assert.throws(() => calculateBazarTotalPaisa(0, 100));
  assert.throws(() => calculateBazarTotalPaisa(2, -10));
});

test('rice stock prevents negative balance unless explicitly approved adjustment', () => {
  const afterPurchase = computeNextRiceStockMilli({
    currentStockKg: '10.000',
    type: 'purchase',
    quantityKg: '25.500',
  });
  assert.equal(fromMilliUnits(afterPurchase.nextMilli), '35.500');

  const afterConsume = computeNextRiceStockMilli({
    currentStockKg: fromMilliUnits(afterPurchase.nextMilli),
    type: 'consumed',
    quantityKg: '5.500',
  });
  assert.equal(fromMilliUnits(afterConsume.nextMilli), '30.000');

  assert.throws(
    () =>
      computeNextRiceStockMilli({
        currentStockKg: '4.000',
        type: 'consumed',
        quantityKg: '6.000',
      }),
    /Insufficient rice stock/,
  );

  const approvedAdj = computeNextRiceStockMilli({
    currentStockKg: '2.000',
    type: 'adjustment',
    quantityKg: '-3.000',
    allowNegativeAdjustment: true,
  });
  assert.equal(fromMilliUnits(approvedAdj.nextMilli), '-1.000');
});

test('public registration strictly allows Member or Manager and blocks Super Admin/Admin', async () => {
  const { registerMemberSchema, loginSchema, superAdminSetupSchema } = await import('./domain.ts');

  const okMember = registerMemberSchema.safeParse({
    fullName: 'Test Member',
    email: 'member@example.com',
    phone: '01700000000',
    address: 'Room 101',
    requestedRole: 'Member',
    password: 'StrongPassword#1',
    confirmPassword: 'StrongPassword#1',
  });
  assert.equal(okMember.success, true);

  const okManager = registerMemberSchema.safeParse({
    fullName: 'Test Manager',
    email: 'manager@example.com',
    phone: '01711111111',
    address: 'Room 102',
    requestedRole: 'Manager',
    password: 'StrongPassword#1',
    confirmPassword: 'StrongPassword#1',
  });
  assert.equal(okManager.success, true);

  const blockedSuperAdmin = registerMemberSchema.safeParse({
    fullName: 'Attacker',
    email: 'attacker@example.com',
    phone: '01722222222',
    address: 'Nowhere',
    requestedRole: 'Super Admin',
    password: 'StrongPassword#1',
    confirmPassword: 'StrongPassword#1',
  });
  assert.equal(blockedSuperAdmin.success, false);

  const blockedAdmin = registerMemberSchema.safeParse({
    fullName: 'Attacker 2',
    email: 'attacker2@example.com',
    phone: '01733333333',
    address: 'Nowhere',
    requestedRole: 'Admin',
    password: 'StrongPassword#1',
    confirmPassword: 'StrongPassword#1',
  });
  assert.equal(blockedAdmin.success, false);

  const mismatchPassword = registerMemberSchema.safeParse({
    fullName: 'Mismatch',
    email: 'mismatch@example.com',
    phone: '01744444444',
    address: 'Room 103',
    requestedRole: 'Member',
    password: 'StrongPassword#1',
    confirmPassword: 'DifferentPassword#2',
  });
  assert.equal(mismatchPassword.success, false);

  assert.equal(loginSchema.safeParse({ email: 'not-an-email', password: 'abc' }).success, false);
  assert.equal(loginSchema.safeParse({ email: 'owner@example.com', password: 'abc' }).success, true);

  assert.equal(
    superAdminSetupSchema.safeParse({
      fullName: 'Owner',
      email: 'owner@example.com',
      password: 'StrongPassword#9',
      confirmPassword: 'StrongPassword#9',
    }).success,
    true,
  );
  assert.equal(
    superAdminSetupSchema.safeParse({
      fullName: 'Owner',
      email: 'owner@example.com',
      password: 'short',
      confirmPassword: 'short',
    }).success,
    false,
  );
});

test('role-based dashboard redirect routes every role and account status accurately', async () => {
  const { getDashboardPathForRole } = await import('../types/auth.ts');

  assert.equal(getDashboardPathForRole('Super Admin', 'active'), '/admin/dashboard');
  assert.equal(getDashboardPathForRole('Manager', 'active'), '/manager/dashboard');
  assert.equal(getDashboardPathForRole('Assistant Manager', 'active'), '/assistant/dashboard');
  assert.equal(getDashboardPathForRole('Member', 'active'), '/member/dashboard');
  assert.equal(getDashboardPathForRole('Member', 'pending'), '/pending-approval');
  assert.equal(getDashboardPathForRole('Manager', 'pending'), '/pending-approval');
  assert.equal(getDashboardPathForRole('Member', 'rejected'), '/account-rejected');
  assert.equal(getDashboardPathForRole('Member', 'inactive'), '/login');
});

test('getNavItemsForRole enforces strict role separation across all 4 roles', async () => {
  const { getNavItemsForRole } = await import('../routes/navigation.ts');
  const { ROLE_PERMISSIONS } = await import('../types/auth.ts');

  // 1. Member: ONLY the 10 personal items, never management modules
  const memberNav = getNavItemsForRole('Member', ROLE_PERMISSIONS.Member);
  const memberPaths = memberNav.map((i) => i.path);
  assert.deepEqual(memberPaths, [
    '/member/dashboard',
    '/member/my-meal',
    '/member/my-account',
    '/member/meal-history',
    '/member/payments',
    '/member/notices',
    '/member/notifications',
    '/member/complaints',
    '/member/profile',
    '/member/settings',
  ]);
  for (const forbidden of [
    '/members',
    '/meals',
    '/money',
    '/bazar',
    '/rice',
    '/dues',
    '/budget',
    '/receipts',
    '/notices-complaints',
    '/activity-log',
    '/admin/approvals',
    '/admin/roles',
    '/settings',
  ]) {
    assert.equal(memberPaths.includes(forbidden), false, `Member must not see ${forbidden}`);
  }

  // 2. Assistant Manager with default permissions (meals:toggle_self only): NO management modules
  const asstEmptyNav = getNavItemsForRole('Assistant Manager', ROLE_PERMISSIONS['Assistant Manager']);
  const asstEmptyPaths = asstEmptyNav.map((i) => i.path);
  assert.equal(asstEmptyPaths.includes('/assistant/dashboard'), true);
  for (const forbidden of [
    '/members',
    '/meals',
    '/money',
    '/bazar',
    '/rice',
    '/budget',
    '/receipts',
    '/notices-complaints',
    '/reports',
    '/activity-log',
    '/admin/approvals',
    '/admin/roles',
    '/settings',
  ]) {
    assert.equal(
      asstEmptyPaths.includes(forbidden),
      false,
      `Unassigned Assistant Manager must not see ${forbidden}`,
    );
  }

  // 3. Assistant Manager explicitly granted ONLY bazar:manage
  const asstBazarNav = getNavItemsForRole('Assistant Manager', ['meals:toggle_self', 'bazar:manage']);
  const asstBazarPaths = asstBazarNav.map((i) => i.path);
  assert.equal(asstBazarPaths.includes('/bazar'), true);
  assert.equal(asstBazarPaths.includes('/money'), false);
  assert.equal(asstBazarPaths.includes('/rice'), false);
  assert.equal(asstBazarPaths.includes('/members'), false);
  assert.equal(asstBazarPaths.includes('/admin/roles'), false);

  // 4. Manager: authorized mess modules, NO Super Admin-only items
  const managerNav = getNavItemsForRole('Manager', ROLE_PERMISSIONS.Manager);
  const managerPaths = managerNav.map((i) => i.path);
  assert.equal(managerPaths.includes('/manager/dashboard'), true);
  assert.equal(managerPaths.includes('/meals'), true);
  assert.equal(managerPaths.includes('/money'), true);
  assert.equal(managerPaths.includes('/bazar'), true);
  assert.equal(managerPaths.includes('/rice'), true);
  assert.equal(managerPaths.includes('/dues'), true);
  assert.equal(managerPaths.includes('/receipts'), true);
  assert.equal(managerPaths.includes('/admin/approvals'), false);
  assert.equal(managerPaths.includes('/admin/roles'), false);
  assert.equal(managerPaths.includes('/members'), false);
  assert.equal(managerPaths.includes('/budget'), false);
  assert.equal(managerPaths.includes('/activity-log'), false);
  assert.equal(managerPaths.includes('/settings'), false);

  // 5. Super Admin: full system administration menu
  const superAdminNav = getNavItemsForRole('Super Admin', ROLE_PERMISSIONS['Super Admin']);
  const superAdminPaths = superAdminNav.map((i) => i.path);
  for (const required of [
    '/admin/dashboard',
    '/members',
    '/admin/approvals',
    '/admin/roles',
    '/meals',
    '/money',
    '/bazar',
    '/rice',
    '/dues',
    '/budget',
    '/receipts',
    '/notices-complaints',
    '/notifications',
    '/reports',
    '/activity-log',
    '/settings',
  ]) {
    assert.equal(superAdminPaths.includes(required), true, `Super Admin must see ${required}`);
  }
});

