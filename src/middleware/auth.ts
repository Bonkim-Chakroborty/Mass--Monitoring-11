import type { Request, Response, NextFunction } from 'express';
import { and, eq, gt, isNull } from 'drizzle-orm';
import { db } from '../db/index.ts';
import {
  members,
  permissions,
  rolePermissions,
  roles,
  userPermissions,
  userSessions,
  users,
} from '../db/schema.ts';
import { adminAuth } from '../lib/firebase-admin.ts';
import { ensureDatabaseSeeded } from '../db/seed.ts';
import { hashToken } from '../server/domain.ts';
import { isAllowedOrigin } from '../server/origin.ts';
import { getDashboardPathForRole, type AccountStatus, type AppRole, type Permission } from '../types/auth.ts';

export const SESSION_COOKIE_NAME = 'mm_session';

export interface AuthenticatedUser {
  id: number;
  firebaseUid: string | null;
  username: string;
  email: string | null;
  displayName: string;
  phone: string;
  address: string;
  avatarUrl: string | null;
  role: AppRole;
  roleId: number;
  accountStatus: AccountStatus;
  isActive: boolean;
  permissions: Permission[];
  memberId: number | null;
  redirectTo: string;
  authMethod: 'session' | 'firebase';
  sessionId?: number;
}

export interface AuthRequest extends Request {
  authUser?: AuthenticatedUser;
  authSource?: 'cookie' | 'bearer';
}

/** Parse cookies safely without extra middleware dependency. */
export function parseCookieHeader(cookieHeader: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    try {
      out[key] = decodeURIComponent(val);
    } catch {
      out[key] = val;
    }
  }
  return out;
}

export function setSessionCookie(res: Response, rawToken: string, expiresAt: Date): void {
  const maxAge = Math.max(1, Math.floor((expiresAt.getTime() - Date.now()) / 1000));
  const sameSiteMode = (process.env['COOKIE_SAME_SITE'] ?? 'none').trim().toLowerCase();
  const isLax = sameSiteMode === 'lax';
  const cookieParts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(rawToken)}`,
    'Path=/',
    'HttpOnly',
    'Secure',
    isLax ? 'SameSite=Lax' : 'SameSite=None',
    ...(!isLax ? ['Partitioned'] : []),
    `Max-Age=${maxAge}`,
  ];
  res.append('Set-Cookie', cookieParts.join('; '));
}

export function clearSessionCookie(res: Response): void {
  const sameSiteMode = (process.env['COOKIE_SAME_SITE'] ?? 'none').trim().toLowerCase();
  const isLax = sameSiteMode === 'lax';
  const cookieParts = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'Secure',
    isLax ? 'SameSite=Lax' : 'SameSite=None',
    ...(!isLax ? ['Partitioned'] : []),
    'Max-Age=0',
    'Expires=Thu, 01 Jan 1970 00:00:00 GMT',
  ];
  res.append('Set-Cookie', cookieParts.join('; '));
}

function setNoStoreHeaders(res: Response): void {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
}

function isSameOriginRequest(req: Request): boolean {
  return isAllowedOrigin(req.headers.origin, req);
}

async function resolvePermissionsForUser(userId: number, roleId: number): Promise<Permission[]> {
  const defaultRows = await db
    .select({ key: permissions.key })
    .from(rolePermissions)
    .innerJoin(permissions, eq(rolePermissions.permissionId, permissions.id))
    .where(eq(rolePermissions.roleId, roleId));

  const permSet = new Set<Permission>(defaultRows.map((r) => r.key as Permission));

  const overrideRows = await db
    .select({ key: permissions.key, granted: userPermissions.granted })
    .from(userPermissions)
    .innerJoin(permissions, eq(userPermissions.permissionId, permissions.id))
    .where(eq(userPermissions.userId, userId));

  for (const row of overrideRows) {
    const key = row.key as Permission;
    if (row.granted) permSet.add(key);
    else permSet.delete(key);
  }

  return Array.from(permSet);
}

export async function buildAuthenticatedUser(
  userId: number,
  authMethod: 'session' | 'firebase',
  sessionId?: number,
  options?: { allowPendingOrRejected?: boolean },
): Promise<AuthenticatedUser | null> {
  const rows = await db
    .select({
      id: users.id,
      firebaseUid: users.firebaseUid,
      username: users.username,
      email: users.email,
      displayName: users.displayName,
      phone: users.phone,
      address: users.address,
      avatarUrl: users.avatarUrl,
      roleId: users.roleId,
      roleName: roles.name,
      accountStatus: users.accountStatus,
      isActive: users.isActive,
    })
    .from(users)
    .innerJoin(roles, eq(users.roleId, roles.id))
    .where(eq(users.id, userId))
    .limit(1);

  const row = rows[0];
  if (!row) return null;

  const accountStatus = (row.accountStatus || (row.isActive ? 'active' : 'inactive')) as AccountStatus;
  if (!options?.allowPendingOrRejected && (accountStatus !== 'active' || !row.isActive)) {
    return null;
  }

  const memberRows = await db
    .select({ id: members.id })
    .from(members)
    .where(eq(members.userId, row.id))
    .limit(1);

  const perms =
    accountStatus === 'active' && row.isActive
      ? await resolvePermissionsForUser(row.id, row.roleId)
      : [];

  const role = row.roleName as AppRole;

  return {
    id: row.id,
    firebaseUid: row.firebaseUid,
    username: row.username,
    email: row.email,
    displayName: row.displayName,
    phone: row.phone,
    address: row.address,
    avatarUrl: row.avatarUrl,
    role,
    roleId: row.roleId,
    accountStatus,
    isActive: row.isActive,
    permissions: perms,
    memberId: memberRows[0]?.id ?? null,
    redirectTo: getDashboardPathForRole(role, accountStatus),
    authMethod,
    sessionId,
  };
}

function extractToken(req: Request): { token: string | null; source: 'bearer' | 'cookie' } {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    const bearer = header.slice('Bearer '.length).trim();
    if (bearer) return { token: bearer, source: 'bearer' };
  }
  const cookies = parseCookieHeader(req.headers.cookie);
  const cookieToken = cookies[SESSION_COOKIE_NAME];
  if (cookieToken) {
    return { token: cookieToken, source: 'cookie' };
  }
  return { token: null, source: 'bearer' };
}

function createAuthMiddleware(allowPendingOrRejected: boolean) {
  return async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
    setNoStoreHeaders(res);
    const { token: rawToken, source } = extractToken(req);
    if (!rawToken) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    // CSRF safeguard for cookie-authenticated mutations
    if (
      source === 'cookie' &&
      ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method) &&
      !isSameOriginRequest(req) &&
      !req.headers['x-requested-with']
    ) {
      res.status(403).json({ error: 'Cross-origin request rejected.' });
      return;
    }

    try {
      await ensureDatabaseSeeded();

      // Opaque server-side session token (stored hashed in PostgreSQL user_sessions)
      if (!rawToken.includes('.')) {
        const tokenHash = hashToken(rawToken);
        const now = new Date();
        const sessionRows = await db
          .select({
            id: userSessions.id,
            userId: userSessions.userId,
          })
          .from(userSessions)
          .where(
            and(
              eq(userSessions.tokenHash, tokenHash),
              isNull(userSessions.revokedAt),
              gt(userSessions.expiresAt, now),
            ),
          )
          .limit(1);

        const sessionRow = sessionRows[0];
        if (!sessionRow) {
          if (source === 'cookie') clearSessionCookie(res);
          res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
          return;
        }

        const authUser = await buildAuthenticatedUser(
          sessionRow.userId,
          'session',
          sessionRow.id,
          { allowPendingOrRejected },
        );
        if (!authUser) {
          res.status(403).json({ error: 'Account is pending approval, rejected, or inactive.' });
          return;
        }

        req.authUser = authUser;
        req.authSource = source;
        next();
        return;
      }

      // Firebase ID token verification (never trusts client role; never grants Super Admin!)
      const decoded = await adminAuth.verifyIdToken(rawToken);
      const email = (decoded.email ?? '').trim().toLowerCase() || null;
      if (!email || !decoded.email_verified) {
        res.status(401).json({ error: 'Verified email is required.' });
        return;
      }

      const existing = await db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.firebaseUid, decoded.uid))
        .limit(1);

      let userId: number;
      if (existing[0]) {
        userId = existing[0].id;
      } else {
        const existingByEmail = await db
          .select({ id: users.id })
          .from(users)
          .where(eq(users.email, email))
          .limit(1);
        if (existingByEmail[0]) {
          await db
            .update(users)
            .set({ firebaseUid: decoded.uid, updatedAt: new Date() })
            .where(eq(users.id, existingByEmail[0].id));
          userId = existingByEmail[0].id;
        } else {
          res.status(403).json({
            error: 'No approved account found for this Google email. Please register first.',
          });
          return;
        }
      }

      const authUser = await buildAuthenticatedUser(userId, 'firebase', undefined, {
        allowPendingOrRejected,
      });
      if (!authUser) {
        res.status(403).json({ error: 'Account is pending approval, rejected, or inactive.' });
        return;
      }

      req.authUser = authUser;
      req.authSource = source;
      next();
    } catch (error) {
      console.error('Auth verification error:', error);
      res.status(401).json({ error: 'Authentication failed or expired.' });
    }
  };
}

/** Strict auth gate: requires an active, approved account. */
export const requireAuth = createAuthMiddleware(false);

/** Allows pending/rejected authenticated users solely on /api/auth/me and /api/auth/logout. */
export const requireAuthAnyStatus = createAuthMiddleware(true);

export function requireSuperAdmin(req: AuthRequest, res: Response, next: NextFunction): void {
  if (!req.authUser) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  if (req.authUser.role !== 'Super Admin') {
    res.status(403).json({ error: 'Super Admin access required.' });
    return;
  }
  next();
}

export function requireRole(...allowedRoles: AppRole[]) {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.authUser) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    if (req.authUser.role === 'Super Admin' || allowedRoles.includes(req.authUser.role)) {
      next();
      return;
    }
    res.status(403).json({ error: 'You do not have the required role for this action.' });
  };
}

export function requirePermission(permission: Permission) {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.authUser) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    if (
      req.authUser.role === 'Super Admin' ||
      req.authUser.role === 'Admin' ||
      req.authUser.permissions.includes(permission)
    ) {
      next();
      return;
    }
    res.status(403).json({ error: `Missing required permission: ${permission}` });
  };
}
