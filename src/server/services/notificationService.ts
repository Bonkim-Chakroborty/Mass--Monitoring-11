import { EventEmitter } from 'node:events';
import { eq, inArray } from 'drizzle-orm';
import { db } from '../../db/index.ts';
import {
  notificationPreferences,
  notifications,
  permissions,
  rolePermissions,
  roles,
  userPermissions,
  users,
} from '../../db/schema.ts';
import type { AppRole, Permission } from '../../types/auth.ts';
import type { NotificationCategory } from '../phase4Domain.ts';

/**
 * Centralized Notification Center service.
 * - Persists user-specific bilingual notifications in PostgreSQL.
 * - Emits live SSE events for connected browsers (real-time in-app updates).
 * - Prepared hooks for future browser Web Push & Android FCM (requires VAPID/FCM credentials).
 */
export const notificationBus = new EventEmitter();
notificationBus.setMaxListeners(200);

export interface CreateNotificationInput {
  userId: number;
  category: NotificationCategory;
  type: string;
  title: string;
  description: string;
  titleBn?: string;
  descriptionBn?: string;
  relatedEntityType?: string;
  relatedEntityId?: string | number;
  actionUrl?: string;
  bypassPreferences?: boolean;
}

export async function createNotification(input: CreateNotificationInput) {
  try {
    if (!input.bypassPreferences) {
      const [pref] = await db
        .select()
        .from(notificationPreferences)
        .where(eq(notificationPreferences.userId, input.userId))
        .limit(1);

      if (pref) {
        if (input.category === 'meal' && !pref.mealEnabled) return null;
        if (input.category === 'financial' && !pref.financialEnabled) return null;
        if (input.category === 'system' && !pref.systemEnabled) return null;
        if (input.type.includes('reminder') && !pref.remindersEnabled) return null;
      }
    }

    const [created] = await db
      .insert(notifications)
      .values({
        userId: input.userId,
        category: input.category,
        type: input.type,
        title: input.title,
        description: input.description,
        titleBn: input.titleBn || input.title,
        descriptionBn: input.descriptionBn || input.description,
        relatedEntityType: input.relatedEntityType ?? null,
        relatedEntityId: input.relatedEntityId !== undefined ? String(input.relatedEntityId) : null,
        actionUrl: input.actionUrl ?? null,
      })
      .returning();

    notificationBus.emit(`user:${input.userId}`, created);
    return created;
  } catch (err) {
    console.error('Failed to create notification:', err);
    return null;
  }
}

export async function notifyRoleUsers(
  roleNames: readonly AppRole[],
  payload: Omit<CreateNotificationInput, 'userId'>,
  excludeUserId?: number,
): Promise<void> {
  try {
    const matched = await db
      .select({ id: users.id })
      .from(users)
      .innerJoin(roles, eq(users.roleId, roles.id))
      .where(inArray(roles.name, [...roleNames]));

    await Promise.all(
      matched
        .filter((u) => u.id !== excludeUserId)
        .map((u) => createNotification({ ...payload, userId: u.id })),
    );
  } catch (err) {
    console.error('notifyRoleUsers failed:', err);
  }
}

export async function notifyAllActiveUsers(
  payload: Omit<CreateNotificationInput, 'userId'>,
  excludeUserId?: number,
): Promise<void> {
  try {
    const matched = await db
      .select({ id: users.id, isActive: users.isActive })
      .from(users)
      .where(eq(users.accountStatus, 'active'));

    await Promise.all(
      matched
        .filter((u) => u.isActive && u.id !== excludeUserId)
        .map((u) => createNotification({ ...payload, userId: u.id })),
    );
  } catch (err) {
    console.error('notifyAllActiveUsers failed:', err);
  }
}

export async function notifyUsersWithPermission(
  permissionKey: Permission,
  payload: Omit<CreateNotificationInput, 'userId'>,
  excludeUserId?: number,
): Promise<void> {
  try {
    const [permRow] = await db
      .select()
      .from(permissions)
      .where(eq(permissions.key, permissionKey))
      .limit(1);
    if (!permRow) return;

    const allUsers = await db
      .select({ id: users.id, roleId: users.roleId, roleName: roles.name, isActive: users.isActive })
      .from(users)
      .innerJoin(roles, eq(users.roleId, roles.id))
      .where(eq(users.accountStatus, 'active'));

    const rpRows = await db
      .select({ roleId: rolePermissions.roleId })
      .from(rolePermissions)
      .where(eq(rolePermissions.permissionId, permRow.id));
    const roleSet = new Set(rpRows.map((r) => r.roleId));

    const upRows = await db
      .select({ userId: userPermissions.userId, granted: userPermissions.granted })
      .from(userPermissions)
      .where(eq(userPermissions.permissionId, permRow.id));
    const overrideMap = new Map(upRows.map((u) => [u.userId, u.granted]));

    const recipientIds = allUsers
      .filter((u) => {
        if (!u.isActive || u.id === excludeUserId) return false;
        if (u.roleName === 'Super Admin' || u.roleName === 'Admin') return true;
        if (overrideMap.has(u.id)) return Boolean(overrideMap.get(u.id));
        return roleSet.has(u.roleId);
      })
      .map((u) => u.id);

    await Promise.all(recipientIds.map((uid) => createNotification({ ...payload, userId: uid })));
  } catch (err) {
    console.error('notifyUsersWithPermission failed:', err);
  }
}
