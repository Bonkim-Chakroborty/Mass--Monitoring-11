import type { Request } from 'express';
import { db } from '../db/index.ts';
import { activityLogs } from '../db/schema.ts';
import type { AuthenticatedUser } from '../middleware/auth.ts';
import { sanitizeAuditRecord } from './phase4Domain.ts';

function inferModule(action: string, entityType: string): string {
  const prefix = action.split('.')[0];
  if (
    [
      'auth',
      'member',
      'meal',
      'ledger',
      'due',
      'payment',
      'bazar',
      'rice',
      'notice',
      'complaint',
      'budget',
      'receipt',
      'settings',
      'role',
      'approval',
      'notification',
    ].includes(prefix)
  ) {
    return prefix;
  }
  return entityType.split('_')[0] || 'system';
}

export async function logActivity(params: {
  actor: AuthenticatedUser | null;
  actorNameOverride?: string;
  actorRoleOverride?: string;
  action: string;
  module?: string;
  entityType: string;
  entityId: string | number;
  summary: string;
  previousValue?: Record<string, unknown> | null;
  newValue?: Record<string, unknown> | null;
  metadata?: Record<string, unknown>;
  req?: Request;
}): Promise<void> {
  try {
    const ip =
      (params.req?.headers['x-forwarded-for'] as string | undefined)?.split(',')[0]?.trim() ||
      params.req?.ip ||
      null;

    await db.insert(activityLogs).values({
      actorUserId: params.actor?.id ?? null,
      actorName: params.actorNameOverride || params.actor?.displayName || 'System',
      actorRole: params.actorRoleOverride || params.actor?.role || 'System',
      action: params.action,
      module: params.module || inferModule(params.action, params.entityType),
      entityType: params.entityType,
      entityId: String(params.entityId),
      summary: params.summary,
      previousValue: sanitizeAuditRecord(params.previousValue),
      newValue: sanitizeAuditRecord(params.newValue),
      metadata: sanitizeAuditRecord(params.metadata),
      ipAddress: ip,
    });
  } catch (err) {
    // Audit logging must not leak internal errors to callers, only log server-side.
    console.error('Failed to write activity log:', err);
  }
}
