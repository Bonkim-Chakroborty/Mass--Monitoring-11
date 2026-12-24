import { eq } from 'drizzle-orm';
import { db } from './index.ts';
import {
  mealSettings,
  messSettings,
  permissions,
  riceStock,
  rolePermissions,
  roles,
} from './schema.ts';
import {
  ALL_PERMISSION_DEFS,
  ROLE_PERMISSION_MAP,
  SYSTEM_ROLES,
} from '../server/domain.ts';

let initPromise: Promise<void> | null = null;

/**
 * Idempotently seeds required reference rows (roles including single Super Admin role,
 * permissions, role_permissions, singleton mess_settings, meal_settings, rice_stock).
 * NEVER hardcodes Super Admin email, password, fake users, or fake transactions.
 */
export async function ensureDatabaseSeeded(): Promise<void> {
  if (!initPromise) {
    initPromise = runSeed().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
}

async function runSeed(): Promise<void> {
  // 1. Seed system roles
  for (const r of SYSTEM_ROLES) {
    await db
      .insert(roles)
      .values({ name: r.name, description: r.description, isSystem: true })
      .onConflictDoNothing({ target: roles.name });
  }

  // 2. Seed permissions
  for (const p of ALL_PERMISSION_DEFS) {
    await db
      .insert(permissions)
      .values({ key: p.key, module: p.module, description: p.description })
      .onConflictDoNothing({ target: permissions.key });
  }

  // 3. Seed role_permissions mappings
  const allRoles = await db.select().from(roles);
  const allPerms = await db.select().from(permissions);
  const permByKey = new Map(allPerms.map((p) => [p.key, p.id]));

  for (const roleRow of allRoles) {
    const keys = ROLE_PERMISSION_MAP[roleRow.name as keyof typeof ROLE_PERMISSION_MAP] ?? [];
    for (const key of keys) {
      const permissionId = permByKey.get(key);
      if (permissionId) {
        await db
          .insert(rolePermissions)
          .values({ roleId: roleRow.id, permissionId })
          .onConflictDoNothing();
      }
    }
  }

  // 4. Singleton mess_settings (id = 1)
  const existingMess = await db.select().from(messSettings).where(eq(messSettings.id, 1));
  if (existingMess.length === 0) {
    await db
      .insert(messSettings)
      .values({
        id: 1,
        messName: 'Greenview Mess',
        managerName: 'Manager',
        address: 'Dhaka, Bangladesh',
        monthLabel: 'December 2026',
        monthlyFixedCost: '450.00',
        riceAlertThresholdKg: '15.000',
        timezone: 'Asia/Dhaka',
      })
      .onConflictDoNothing({ target: messSettings.id });
  }

  // 5. Singleton meal_settings (id = 1)
  const existingMeal = await db.select().from(mealSettings).where(eq(mealSettings.id, 1));
  if (existingMeal.length === 0) {
    await db
      .insert(mealSettings)
      .values({
        id: 1,
        fixedMealRate: '40.00',
        openingTime: '06:00',
        closingTime: '21:00',
        allowManagerOverride: true,
      })
      .onConflictDoNothing({ target: mealSettings.id });
  }

  // 6. Singleton rice_stock (id = 1)
  const existingRice = await db.select().from(riceStock).where(eq(riceStock.id, 1));
  if (existingRice.length === 0) {
    await db
      .insert(riceStock)
      .values({
        id: 1,
        openingStockKg: '0.000',
        currentStockKg: '0.000',
        totalPurchasedKg: '0.000',
        totalConsumedKg: '0.000',
      })
      .onConflictDoNothing({ target: riceStock.id });
  }
}
