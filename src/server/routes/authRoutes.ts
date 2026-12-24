import { Router, type Request, type Response } from 'express';
import rateLimit from 'express-rate-limit';
import { and, desc, eq, isNull, gt, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../../db/index.ts';
import {
  managerAccounts,
  memberAccounts,
  members,
  passwordResetTokens,
  permissions,
  registrationApplications,
  rolePermissions,
  roles,
  superAdminLock,
  userPermissions,
  userSessions,
  users,
} from '../../db/schema.ts';
import { ensureDatabaseSeeded } from '../../db/seed.ts';
import {
  buildAuthenticatedUser,
  clearSessionCookie,
  requireAuth,
  requireAuthAnyStatus,
  requireSuperAdmin,
  setSessionCookie,
  type AuthRequest,
} from '../../middleware/auth.ts';
import {
  ACCOUNT_LOCK_MINUTES,
  MAX_FAILED_LOGIN_ATTEMPTS,
  RESET_TOKEN_TTL_MINUTES,
  SESSION_TTL_HOURS,
  approvalDecisionSchema,
  changePasswordSchema,
  generateSecureToken,
  getDhakaDateStr,
  hashPassword,
  hashToken,
  loginSchema,
  registerMemberSchema,
  resetConfirmSchema,
  resetRequestSchema,
  superAdminSetupSchema,
  verifyPassword,
} from '../domain.ts';
import { logActivity } from '../audit.ts';
import { createNotification, notifyRoleUsers } from '../services/notificationService.ts';
import { getDashboardPathForRole, type AppRole } from '../../types/auth.ts';

export const authRouter = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts. Please try again later.' },
});

function noStore(_req: Request, res: Response, next: () => void) {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  next();
}

authRouter.use(noStore);

async function createSessionForUser(
  userId: number,
  req: Request,
  res: Response,
): Promise<{ token: string; expiresAt: Date }> {
  const token = generateSecureToken(32);
  const tokenHash = hashToken(token);
  const expiresAt = new Date(Date.now() + SESSION_TTL_HOURS * 60 * 60 * 1000);
  const ip =
    (req.headers['x-forwarded-for'] as string | undefined)?.split(',')[0]?.trim() || req.ip || null;
  const userAgent = (req.headers['user-agent'] ?? '').slice(0, 240) || null;

  await db.insert(userSessions).values({
    tokenHash,
    userId,
    expiresAt,
    ipAddress: ip,
    userAgent,
  });

  setSessionCookie(res, token, expiresAt);
  return { token, expiresAt };
}

function makeUsernameFromEmail(email: string): string {
  const local = email.split('@')[0] || 'user';
  const safe = local.toLowerCase().replace(/[^a-z0-9._-]/g, '').slice(0, 24) || 'user';
  return `${safe}_${Math.random().toString(36).slice(2, 6)}`;
}

// ============================================================
// 1. PUBLIC AUTH STATUS & SINGLE SUPER ADMIN SETUP
// ============================================================
authRouter.get('/status', async (_req: Request, res: Response) => {
  try {
    await ensureDatabaseSeeded();
    const lockRows = await db.select({ id: superAdminLock.id }).from(superAdminLock).limit(1);
    res.json({
      hasSuperAdmin: lockRows.length > 0,
      needsSuperAdminSetup: lockRows.length === 0,
      requiresSetupSecret: Boolean(process.env['SUPER_ADMIN_SETUP_SECRET']),
      timezone: 'Asia/Dhaka',
    });
  } catch (err) {
    console.error('Auth status failed:', err);
    res.status(500).json({ error: 'Database unavailable. Please try again later.' });
  }
});

/**
 * Private one-time Super Admin initial setup.
 * - Enforced at database level via `super_admin_lock` (id = 1 CHECK + UNIQUE user_id).
 * - If SUPER_ADMIN_SETUP_SECRET is configured in server env, callers must provide it.
 * - Permanently locks itself once the single Super Admin is created.
 */
authRouter.post('/super-admin/setup', authLimiter, async (req: Request, res: Response) => {
  const parsed = superAdminSetupSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid setup input.' });
    return;
  }

  const configuredSecret = process.env['SUPER_ADMIN_SETUP_SECRET']?.trim();
  if (configuredSecret && parsed.data.setupSecret !== configuredSecret) {
    res.status(403).json({ error: 'Invalid Super Admin setup secret.' });
    return;
  }

  try {
    await ensureDatabaseSeeded();
    const email = parsed.data.email.toLowerCase();
    const passwordHash = await hashPassword(parsed.data.password);

    const result = await db.transaction(async (tx) => {
      const [superRole] = await tx
        .select()
        .from(roles)
        .where(eq(roles.name, 'Super Admin'))
        .limit(1);
      if (!superRole) throw new Error('Super Admin role missing.');

      // Serialize concurrent setup attempts
      await tx.execute(sql`SELECT id FROM roles WHERE id = ${superRole.id} FOR UPDATE`);

      const existingLock = await tx.select().from(superAdminLock).limit(1);
      if (existingLock.length > 0) {
        return { alreadyExists: true as const };
      }

      const [userRow] = await tx
        .insert(users)
        .values({
          username: makeUsernameFromEmail(email),
          email,
          displayName: parsed.data.fullName,
          phone: parsed.data.phone || '',
          address: '',
          passwordHash,
          roleId: superRole.id,
          accountStatus: 'active',
          isActive: true,
          passwordChangedAt: new Date(),
        })
        .returning({ id: users.id });

      // Singleton lock row (CHECK id = 1) makes a second Super Admin impossible in PostgreSQL
      await tx.insert(superAdminLock).values({ id: 1, userId: userRow.id });

      const [memberRow] = await tx
        .insert(members)
        .values({
          userId: userRow.id,
          name: parsed.data.fullName,
          phone: parsed.data.phone || 'N/A',
          email,
          roleName: 'Super Admin',
          joinDate: getDhakaDateStr(),
          approvalStatus: 'approved',
          status: 'active',
          createdBy: userRow.id,
        })
        .returning({ id: members.id });

      await tx.insert(memberAccounts).values({
        memberId: memberRow.id,
        balance: '0.00',
        totalDeposited: '0.00',
        totalMealDeducted: '0.00',
        totalOtherCharges: '0.00',
      });

      return { alreadyExists: false as const, userId: userRow.id };
    });

    if (result.alreadyExists) {
      res.status(409).json({
        error: 'The single Super Admin account has already been configured and is permanently locked.',
      });
      return;
    }

    const session = await createSessionForUser(result.userId, req, res);
    const authUser = await buildAuthenticatedUser(result.userId, 'session', undefined);

    await logActivity({
      actor: authUser,
      action: 'super_admin.initialized',
      entityType: 'user',
      entityId: result.userId,
      summary: 'Single Super Admin owner account initialized and locked.',
      req,
    });

    res.status(201).json({
      token: session.token,
      expiresAt: session.expiresAt.toISOString(),
      redirectTo: '/admin/dashboard',
      user: authUser,
    });
  } catch (err: unknown) {
    const code = (err as { code?: string; cause?: { code?: string } })?.code ?? (err as { cause?: { code?: string } })?.cause?.code;
    if (code === '23505') {
      res.status(409).json({ error: 'Email is already registered or Super Admin already exists.' });
      return;
    }
    console.error('Super Admin setup failed:', err);
    res.status(500).json({ error: 'Failed to initialize Super Admin account.' });
  }
});

// ============================================================
// 2. SEPARATE SUPER ADMIN LOGIN
// ============================================================
authRouter.post('/super-admin/login', authLimiter, async (req: Request, res: Response) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Valid email and password required.' });
    return;
  }

  try {
    await ensureDatabaseSeeded();
    const email = parsed.data.email.toLowerCase();
    const rows = await db
      .select({
        user: users,
        roleName: roles.name,
      })
      .from(users)
      .innerJoin(roles, eq(users.roleId, roles.id))
      .where(eq(users.email, email))
      .limit(1);

    const record = rows[0];
    if (!record || !record.user.passwordHash) {
      res.status(401).json({ error: 'Invalid Super Admin credentials.' });
      return;
    }

    if (record.roleName !== 'Super Admin') {
      res.status(403).json({ error: 'This login portal is restricted to the Super Admin only.' });
      return;
    }

    if (record.user.lockedUntil && record.user.lockedUntil.getTime() > Date.now()) {
      res.status(423).json({ error: 'Account temporarily locked due to repeated failed attempts.' });
      return;
    }

    const valid = await verifyPassword(parsed.data.password, record.user.passwordHash);
    if (!valid) {
      const nextAttempts = record.user.failedLoginAttempts + 1;
      const shouldLock = nextAttempts >= MAX_FAILED_LOGIN_ATTEMPTS;
      await db
        .update(users)
        .set({
          failedLoginAttempts: shouldLock ? 0 : nextAttempts,
          lockedUntil: shouldLock
            ? new Date(Date.now() + ACCOUNT_LOCK_MINUTES * 60 * 1000)
            : null,
          updatedAt: new Date(),
        })
        .where(eq(users.id, record.user.id));

      res.status(401).json({ error: 'Invalid Super Admin credentials.' });
      return;
    }

    await db
      .update(users)
      .set({ failedLoginAttempts: 0, lockedUntil: null, updatedAt: new Date() })
      .where(eq(users.id, record.user.id));

    const session = await createSessionForUser(record.user.id, req, res);
    const authUser = await buildAuthenticatedUser(record.user.id, 'session');

    await logActivity({
      actor: authUser,
      action: 'super_admin.login',
      entityType: 'user',
      entityId: record.user.id,
      summary: 'Super Admin signed in via dedicated portal.',
      req,
    });

    res.json({
      token: session.token,
      expiresAt: session.expiresAt.toISOString(),
      redirectTo: '/admin/dashboard',
      user: authUser,
    });
  } catch (err) {
    console.error('Super Admin login failed:', err);
    res.status(500).json({ error: 'Authentication service unavailable.' });
  }
});

// ============================================================
// 3. PUBLIC REGISTRATION (Member Registration & Manager Application)
// ============================================================
authRouter.post('/register', authLimiter, async (req: Request, res: Response) => {
  // Explicitly reject any tampered attempt to self-assign Super Admin or Admin
  const rawRole = String(req.body?.requestedRole ?? '').trim();
  if (rawRole === 'Super Admin' || rawRole === 'Admin') {
    res.status(403).json({
      error: 'Public registration cannot request Super Admin or Admin access.',
    });
    return;
  }

  const parsed = registerMemberSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid registration details.' });
    return;
  }

  try {
    await ensureDatabaseSeeded();
    const email = parsed.data.email.toLowerCase();
    const passwordHash = await hashPassword(parsed.data.password);

    const created = await db.transaction(async (tx) => {
      // Newly registered applicants ALWAYS start as Member role, pending approval, inactive
      // Manager permissions are granted ONLY after Super Admin explicitly approves!
      const [memberRole] = await tx
        .select()
        .from(roles)
        .where(eq(roles.name, 'Member'))
        .limit(1);
      if (!memberRole) throw new Error('Member role missing.');

      const [userRow] = await tx
        .insert(users)
        .values({
          username: makeUsernameFromEmail(email),
          email,
          displayName: parsed.data.fullName,
          phone: parsed.data.phone,
          address: parsed.data.address,
          passwordHash,
          roleId: memberRole.id,
          accountStatus: 'pending',
          isActive: false,
          passwordChangedAt: new Date(),
        })
        .returning({ id: users.id });

      const [appRow] = await tx
        .insert(registrationApplications)
        .values({
          userId: userRow.id,
          fullName: parsed.data.fullName,
          email,
          phone: parsed.data.phone,
          address: parsed.data.address,
          requestedRole: parsed.data.requestedRole, // 'Member' | 'Manager' ONLY
          status: 'pending',
        })
        .returning();

      return { userId: userRow.id, application: appRow };
    });

    await logActivity({
      actor: null,
      actorNameOverride: parsed.data.fullName,
      action:
        parsed.data.requestedRole === 'Manager'
          ? 'application.manager_submitted'
          : 'application.member_submitted',
      module: 'approvals',
      entityType: 'registration_application',
      entityId: created.application.id,
      summary: `New ${parsed.data.requestedRole} application submitted by ${parsed.data.fullName} (${email}).`,
      req,
    });

    await notifyRoleUsers(['Super Admin'], {
      category: 'system',
      type: 'new_registration_application',
      title: `New ${parsed.data.requestedRole} application`,
      description: `${parsed.data.fullName} (${email}) applied for ${parsed.data.requestedRole} access.`,
      titleBn: `নতুন ${parsed.data.requestedRole === 'Manager' ? 'ম্যানেজার' : 'সদস্য'} আবেদন`,
      descriptionBn: `${parsed.data.fullName} (${email}) অনুমোদনের জন্য আবেদন করেছেন।`,
      relatedEntityType: 'registration_application',
      relatedEntityId: created.application.id,
      actionUrl: '/admin/approvals',
      bypassPreferences: true,
    });

    res.status(201).json({
      message: `Your ${parsed.data.requestedRole} application has been submitted and is pending Super Admin approval.`,
      redirectTo: '/pending-approval',
      application: {
        id: created.application.id,
        fullName: created.application.fullName,
        email: created.application.email,
        requestedRole: created.application.requestedRole,
        status: created.application.status,
      },
    });
  } catch (err: unknown) {
    const code = (err as { code?: string; cause?: { code?: string } })?.code ?? (err as { cause?: { code?: string } })?.cause?.code;
    if (code === '23505') {
      res.status(409).json({ error: 'An account or application with this email already exists.' });
      return;
    }
    console.error('Registration failed:', err);
    res.status(500).json({ error: 'Failed to submit registration application.' });
  }
});

// ============================================================
// 4. STANDARD EMAIL & PASSWORD LOGIN (For All Users)
// ============================================================
authRouter.post('/login', authLimiter, async (req: Request, res: Response) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Valid email and password required.' });
    return;
  }

  try {
    await ensureDatabaseSeeded();
    const email = parsed.data.email.toLowerCase();
    const rows = await db
      .select({
        user: users,
        roleName: roles.name,
      })
      .from(users)
      .innerJoin(roles, eq(users.roleId, roles.id))
      .where(eq(users.email, email))
      .limit(1);

    const record = rows[0];
    if (!record || !record.user.passwordHash) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    if (record.user.lockedUntil && record.user.lockedUntil.getTime() > Date.now()) {
      res.status(423).json({
        error: 'Account temporarily locked due to repeated failed attempts. Try again later.',
      });
      return;
    }

    const ok = await verifyPassword(parsed.data.password, record.user.passwordHash);
    if (!ok) {
      const nextAttempts = record.user.failedLoginAttempts + 1;
      const shouldLock = nextAttempts >= MAX_FAILED_LOGIN_ATTEMPTS;
      await db
        .update(users)
        .set({
          failedLoginAttempts: shouldLock ? 0 : nextAttempts,
          lockedUntil: shouldLock
            ? new Date(Date.now() + ACCOUNT_LOCK_MINUTES * 60 * 1000)
            : null,
          updatedAt: new Date(),
        })
        .where(eq(users.id, record.user.id));

      res.status(401).json({
        error: shouldLock
          ? `Too many failed attempts. Account locked for ${ACCOUNT_LOCK_MINUTES} minutes.`
          : 'Invalid email or password.',
      });
      return;
    }

    await db
      .update(users)
      .set({ failedLoginAttempts: 0, lockedUntil: null, updatedAt: new Date() })
      .where(eq(users.id, record.user.id));

    // Fetch application review note if pending or rejected
    const [appRow] = await db
      .select()
      .from(registrationApplications)
      .where(eq(registrationApplications.userId, record.user.id))
      .limit(1);

    const accountStatus = record.user.accountStatus;
    if (accountStatus === 'pending') {
      // Do NOT issue an active session cookie for pending accounts
      res.status(200).json({
        accountStatus: 'pending',
        redirectTo: '/pending-approval',
        message: 'Your account is awaiting Super Admin approval.',
        reviewNote: appRow?.reviewNote ?? null,
        requestedRole: appRow?.requestedRole ?? 'Member',
        user: {
          id: record.user.id,
          displayName: record.user.displayName,
          email: record.user.email,
          role: record.roleName as AppRole,
          accountStatus: 'pending',
        },
      });
      return;
    }

    if (accountStatus === 'rejected') {
      clearSessionCookie(res);
      res.status(403).json({
        accountStatus: 'rejected',
        redirectTo: '/account-rejected',
        error: 'Your application was rejected.',
        reviewNote: appRow?.reviewNote ?? null,
        requestedRole: appRow?.requestedRole ?? 'Member',
      });
      return;
    }

    if (!record.user.isActive || accountStatus === 'inactive') {
      clearSessionCookie(res);
      res.status(403).json({ error: 'Your account is currently deactivated. Contact Super Admin.' });
      return;
    }

    const session = await createSessionForUser(record.user.id, req, res);
    const authUser = await buildAuthenticatedUser(record.user.id, 'session');
    const redirectTo = getDashboardPathForRole(authUser!.role, authUser!.accountStatus);

    await logActivity({
      actor: authUser,
      action: 'auth.login',
      entityType: 'user',
      entityId: record.user.id,
      summary: `User "${email}" signed in (${authUser!.role}).`,
      req,
    });

    res.json({
      token: session.token,
      expiresAt: session.expiresAt.toISOString(),
      redirectTo,
      accountStatus: 'active',
      user: authUser,
    });
  } catch (err) {
    console.error('Login failed:', err);
    res.status(500).json({ error: 'Authentication service unavailable.' });
  }
});

// ============================================================
// 5. LOGOUT (Invalidates server session + clears HttpOnly cookie)
// ============================================================
authRouter.post('/logout', requireAuthAnyStatus, async (req: AuthRequest, res: Response) => {
  try {
    if (req.authUser?.sessionId) {
      await db
        .update(userSessions)
        .set({ revokedAt: new Date() })
        .where(eq(userSessions.id, req.authUser.sessionId));
    }
    clearSessionCookie(res);

    await logActivity({
      actor: req.authUser ?? null,
      action: 'auth.logout',
      entityType: 'user',
      entityId: req.authUser?.id ?? 'unknown',
      summary: `User "${req.authUser?.email || req.authUser?.username}" signed out.`,
      req,
    });

    res.json({ ok: true, redirectTo: '/login' });
  } catch (err) {
    console.error('Logout failed:', err);
    clearSessionCookie(res);
    res.status(500).json({ error: 'Failed to complete logout.' });
  }
});

// Returns authoritative session user, role, permissions, and redirect path
authRouter.get('/me', requireAuthAnyStatus, (req: AuthRequest, res: Response) => {
  res.json({ user: req.authUser });
});

// ============================================================
// 6. PASSWORD CHANGE, FORGOT PASSWORD & RESET PASSWORD
// ============================================================
authRouter.post('/change-password', requireAuth, async (req: AuthRequest, res: Response) => {
  const parsed = changePasswordSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid password input.' });
    return;
  }

  try {
    const userId = req.authUser!.id;
    const rows = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    const userRow = rows[0];
    if (!userRow || !userRow.passwordHash) {
      res.status(400).json({ error: 'Password change is not available for SSO-only accounts.' });
      return;
    }

    const valid = await verifyPassword(parsed.data.currentPassword, userRow.passwordHash);
    if (!valid) {
      res.status(401).json({ error: 'Current password is incorrect.' });
      return;
    }

    const newHash = await hashPassword(parsed.data.newPassword);
    await db
      .update(users)
      .set({ passwordHash: newHash, passwordChangedAt: new Date(), updatedAt: new Date() })
      .where(eq(users.id, userId));

    await db
      .update(userSessions)
      .set({ revokedAt: new Date() })
      .where(and(eq(userSessions.userId, userId), isNull(userSessions.revokedAt)));

    clearSessionCookie(res);

    await logActivity({
      actor: req.authUser ?? null,
      action: 'auth.change_password',
      entityType: 'user',
      entityId: userId,
      summary: 'Password changed and all active sessions revoked.',
      req,
    });

    res.json({ ok: true, message: 'Password updated. Please sign in again.' });
  } catch (err) {
    console.error('Change password failed:', err);
    res.status(500).json({ error: 'Failed to update password.' });
  }
});

authRouter.post('/forgot-password', authLimiter, async (req: Request, res: Response) => {
  const parsed = resetRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Valid email is required.' });
    return;
  }

  try {
    await ensureDatabaseSeeded();
    const email = parsed.data.email.toLowerCase();
    const rows = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (rows[0]) {
      const rawToken = generateSecureToken(32);
      const tokenHash = hashToken(rawToken);
      const expiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MINUTES * 60 * 1000);
      await db.insert(passwordResetTokens).values({
        userId: rows[0].id,
        tokenHash,
        expiresAt,
      });
      await logActivity({
        actor: null,
        actorNameOverride: 'Password Reset',
        action: 'auth.reset_requested',
        entityType: 'user',
        entityId: rows[0].id,
        summary: 'Single-use password reset token generated (email delivery provider required).',
        req,
      });
    }

    // Never leak whether email exists and never return raw reset token in API response
    res.json({
      message:
        'If an account matches this email, a password reset link request has been recorded. Configure an SMTP/email provider to deliver reset links automatically.',
    });
  } catch (err) {
    console.error('Forgot password failed:', err);
    res.status(500).json({ error: 'Failed to process password reset request.' });
  }
});

authRouter.post('/reset-password', authLimiter, async (req: Request, res: Response) => {
  const parsed = resetConfirmSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid reset payload.' });
    return;
  }

  try {
    const tokenHash = hashToken(parsed.data.token);
    const now = new Date();
    const tokenRows = await db
      .select()
      .from(passwordResetTokens)
      .where(
        and(
          eq(passwordResetTokens.tokenHash, tokenHash),
          isNull(passwordResetTokens.usedAt),
          gt(passwordResetTokens.expiresAt, now),
        ),
      )
      .limit(1);

    const record = tokenRows[0];
    if (!record) {
      res.status(400).json({ error: 'Invalid or expired password reset token.' });
      return;
    }

    const newHash = await hashPassword(parsed.data.newPassword);
    await db.transaction(async (tx) => {
      await tx
        .update(passwordResetTokens)
        .set({ usedAt: new Date() })
        .where(eq(passwordResetTokens.id, record.id));
      await tx
        .update(users)
        .set({
          passwordHash: newHash,
          failedLoginAttempts: 0,
          lockedUntil: null,
          passwordChangedAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(users.id, record.userId));
      await tx
        .update(userSessions)
        .set({ revokedAt: new Date() })
        .where(and(eq(userSessions.userId, record.userId), isNull(userSessions.revokedAt)));
    });

    clearSessionCookie(res);
    res.json({ ok: true, message: 'Password reset successfully. Please sign in.' });
  } catch (err) {
    console.error('Reset password failed:', err);
    res.status(500).json({ error: 'Failed to reset password.' });
  }
});

// ============================================================
// 7. SUPER ADMIN APPROVAL CENTER (/api/auth/admin/*)
// ============================================================
authRouter.get('/admin/pending-count', requireAuth, requireSuperAdmin, async (_req, res) => {
  try {
    const [row] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(registrationApplications)
      .where(eq(registrationApplications.status, 'pending'));
    res.json({ pendingCount: row?.count ?? 0 });
  } catch (err) {
    console.error('Pending count failed:', err);
    res.status(500).json({ error: 'Failed to fetch pending count.' });
  }
});

authRouter.get('/admin/approvals', requireAuth, requireSuperAdmin, async (_req, res) => {
  try {
    const allApps = await db
      .select({
        id: registrationApplications.id,
        userId: registrationApplications.userId,
        fullName: registrationApplications.fullName,
        email: registrationApplications.email,
        phone: registrationApplications.phone,
        address: registrationApplications.address,
        requestedRole: registrationApplications.requestedRole,
        status: registrationApplications.status,
        reviewNote: registrationApplications.reviewNote,
        reviewedBy: registrationApplications.reviewedBy,
        reviewedAt: registrationApplications.reviewedAt,
        createdAt: registrationApplications.createdAt,
        updatedAt: registrationApplications.updatedAt,
      })
      .from(registrationApplications)
      .orderBy(desc(registrationApplications.createdAt));

    res.json({
      pendingMembers: allApps.filter((a) => a.status === 'pending' && a.requestedRole === 'Member'),
      pendingManagers: allApps.filter((a) => a.status === 'pending' && a.requestedRole === 'Manager'),
      approved: allApps.filter((a) => a.status === 'approved'),
      rejected: allApps.filter((a) => a.status === 'rejected'),
    });
  } catch (err) {
    console.error('List approvals failed:', err);
    res.status(500).json({ error: 'Failed to load registration applications.' });
  }
});

authRouter.post(
  '/admin/approvals/:id/approve',
  requireAuth,
  requireSuperAdmin,
  async (req: AuthRequest, res: Response) => {
    const appId = Number(req.params.id);
    const parsed = approvalDecisionSchema.safeParse(req.body ?? {});
    if (!Number.isInteger(appId) || appId <= 0 || !parsed.success) {
      res.status(400).json({ error: 'Invalid application ID or note.' });
      return;
    }

    try {
      const updated = await db.transaction(async (tx) => {
        const [app] = await tx
          .select()
          .from(registrationApplications)
          .where(eq(registrationApplications.id, appId))
          .limit(1);
        if (!app) {
          throw Object.assign(new Error('Application not found.'), { httpStatus: 404 });
        }
        if (app.status !== 'pending') {
          throw Object.assign(new Error(`Application is already ${app.status}.`), { httpStatus: 409 });
        }

        // Strict allowlist: ONLY Member or Manager can be granted by approval
        const grantedRoleName = app.requestedRole === 'Manager' ? 'Manager' : 'Member';
        const [roleRow] = await tx
          .select()
          .from(roles)
          .where(eq(roles.name, grantedRoleName))
          .limit(1);
        if (!roleRow) throw new Error('Target role not found.');

        const [approvedApp] = await tx
          .update(registrationApplications)
          .set({
            status: 'approved',
            reviewNote: parsed.data.note || null,
            reviewedBy: req.authUser!.id,
            reviewedAt: new Date(),
            updatedAt: new Date(),
          })
          .where(eq(registrationApplications.id, appId))
          .returning();

        await tx
          .update(users)
          .set({
            roleId: roleRow.id,
            accountStatus: 'active',
            isActive: true,
            updatedAt: new Date(),
          })
          .where(eq(users.id, app.userId));

        // Create/activate member record + ledger account atomically
        const existingMember = await tx
          .select()
          .from(members)
          .where(eq(members.userId, app.userId))
          .limit(1);

        let memberId: number;
        if (existingMember[0]) {
          memberId = existingMember[0].id;
          await tx
            .update(members)
            .set({
              roleName: grantedRoleName,
              approvalStatus: 'approved',
              status: 'active',
              updatedBy: req.authUser!.id,
              updatedAt: new Date(),
            })
            .where(eq(members.id, memberId));
        } else {
          const [mRow] = await tx
            .insert(members)
            .values({
              userId: app.userId,
              name: app.fullName,
              phone: app.phone,
              email: app.email,
              roleName: grantedRoleName,
              joinDate: getDhakaDateStr(),
              approvalStatus: 'approved',
              status: 'active',
              createdBy: req.authUser!.id,
              updatedBy: req.authUser!.id,
            })
            .returning({ id: members.id });
          memberId = mRow.id;
        }

        await tx
          .insert(memberAccounts)
          .values({
            memberId,
            balance: '0.00',
            totalDeposited: '0.00',
            totalMealDeducted: '0.00',
            totalOtherCharges: '0.00',
          })
          .onConflictDoNothing({ target: memberAccounts.memberId });

        if (grantedRoleName === 'Manager') {
          await tx
            .insert(managerAccounts)
            .values({
              memberId,
              openingBalance: '0.00',
              balance: '0.00',
              totalMealDeducted: '0.00',
              totalBazarPaid: '0.00',
            })
            .onConflictDoNothing({ target: managerAccounts.memberId });
        }

        return { application: approvedApp, grantedRoleName, memberId };
      });

      await logActivity({
        actor: req.authUser!,
        action: 'approval.approved',
        module: 'approvals',
        entityType: 'registration_application',
        entityId: appId,
        summary: `Approved ${updated.grantedRoleName} application for ${updated.application.fullName}.`,
        newValue: { status: 'approved', grantedRole: updated.grantedRoleName },
        req,
      });

      await createNotification({
        userId: updated.application.userId,
        category: 'system',
        type: 'application_approved',
        title: `Application approved (${updated.grantedRoleName})`,
        description: `Your account has been approved as ${updated.grantedRoleName}. Welcome to MESS MANAGER!`,
        titleBn: `আবেদন অনুমোদিত (${updated.grantedRoleName === 'Manager' ? 'ম্যানেজার' : 'সদস্য'})`,
        descriptionBn: `আপনার অ্যাকাউন্ট অনুমোদিত হয়েছে। মেস ম্যানেজারে স্বাগতম!`,
        relatedEntityType: 'registration_application',
        relatedEntityId: appId,
        actionUrl: getDashboardPathForRole(updated.grantedRoleName as AppRole, 'active'),
        bypassPreferences: true,
      });

      res.json(updated);
    } catch (err: unknown) {
      const e = err as { httpStatus?: number; message?: string };
      if (e?.httpStatus) {
        res.status(e.httpStatus).json({ error: e.message });
        return;
      }
      console.error('Approve application failed:', err);
      res.status(500).json({ error: 'Failed to approve application.' });
    }
  },
);

authRouter.post(
  '/admin/approvals/:id/reject',
  requireAuth,
  requireSuperAdmin,
  async (req: AuthRequest, res: Response) => {
    const appId = Number(req.params.id);
    const parsed = approvalDecisionSchema.safeParse(req.body ?? {});
    if (!Number.isInteger(appId) || appId <= 0 || !parsed.success) {
      res.status(400).json({ error: 'Invalid application ID or note.' });
      return;
    }

    try {
      const updated = await db.transaction(async (tx) => {
        const [app] = await tx
          .select()
          .from(registrationApplications)
          .where(eq(registrationApplications.id, appId))
          .limit(1);
        if (!app) throw Object.assign(new Error('Application not found.'), { httpStatus: 404 });
        if (app.status !== 'pending') {
          throw Object.assign(new Error(`Application is already ${app.status}.`), { httpStatus: 409 });
        }

        const [rejectedApp] = await tx
          .update(registrationApplications)
          .set({
            status: 'rejected',
            reviewNote: parsed.data.note || null,
            reviewedBy: req.authUser!.id,
            reviewedAt: new Date(),
            updatedAt: new Date(),
          })
          .where(eq(registrationApplications.id, appId))
          .returning();

        await tx
          .update(users)
          .set({ accountStatus: 'rejected', isActive: false, updatedAt: new Date() })
          .where(eq(users.id, app.userId));

        await tx
          .update(userSessions)
          .set({ revokedAt: new Date() })
          .where(and(eq(userSessions.userId, app.userId), isNull(userSessions.revokedAt)));

        return rejectedApp;
      });

      await logActivity({
        actor: req.authUser!,
        action: 'approval.rejected',
        module: 'approvals',
        entityType: 'registration_application',
        entityId: appId,
        summary: `Rejected ${updated.requestedRole} application for ${updated.fullName}.`,
        newValue: { status: 'rejected', reviewNote: parsed.data.note || null },
        req,
      });

      await createNotification({
        userId: updated.userId,
        category: 'system',
        type: 'application_rejected',
        title: `Application rejected`,
        description: parsed.data.note || `Your ${updated.requestedRole} application was rejected.`,
        titleBn: `আবেদন প্রত্যাখ্যাত হয়েছে`,
        descriptionBn: parsed.data.note || `আপনার ${updated.requestedRole} আবেদন প্রত্যাখ্যান করা হয়েছে।`,
        relatedEntityType: 'registration_application',
        relatedEntityId: appId,
        bypassPreferences: true,
      });

      res.json({ application: updated });
    } catch (err: unknown) {
      const e = err as { httpStatus?: number; message?: string };
      if (e?.httpStatus) {
        res.status(e.httpStatus).json({ error: e.message });
        return;
      }
      console.error('Reject application failed:', err);
      res.status(500).json({ error: 'Failed to reject application.' });
    }
  },
);

// ============================================================
// 8. SUPER ADMIN ROLE & PERMISSION MANAGEMENT (Anti-escalation)
// ============================================================
authRouter.get('/roles', requireAuth, requireSuperAdmin, async (_req, res) => {
  try {
    const allRoles = await db.select().from(roles);
    res.json({ roles: allRoles });
  } catch (err) {
    console.error('Fetch roles failed:', err);
    res.status(500).json({ error: 'Failed to load roles.' });
  }
});

authRouter.get('/permissions', requireAuth, requireSuperAdmin, async (_req, res) => {
  try {
    const allPerms = await db.select().from(permissions);
    res.json({ permissions: allPerms });
  } catch (err) {
    console.error('Fetch permissions failed:', err);
    res.status(500).json({ error: 'Failed to load permissions.' });
  }
});

authRouter.get('/users', requireAuth, requireSuperAdmin, async (_req, res) => {
  try {
    const rows = await db
      .select({
        id: users.id,
        email: users.email,
        displayName: users.displayName,
        phone: users.phone,
        roleId: users.roleId,
        roleName: roles.name,
        accountStatus: users.accountStatus,
        isActive: users.isActive,
        createdAt: users.createdAt,
      })
      .from(users)
      .innerJoin(roles, eq(users.roleId, roles.id));

    const allPerms = await db.select().from(permissions);
    const permById = new Map(allPerms.map((p) => [p.id, p.key]));
    const allRolePerms = await db.select().from(rolePermissions);
    const allUserPerms = await db.select().from(userPermissions);

    const enriched = rows.map((u) => {
      const set = new Set<string>();
      for (const rp of allRolePerms) {
        if (rp.roleId === u.roleId) {
          const key = permById.get(rp.permissionId);
          if (key) set.add(key);
        }
      }
      for (const up of allUserPerms) {
        if (up.userId === u.id) {
          const key = permById.get(up.permissionId);
          if (!key) continue;
          if (up.granted) set.add(key);
          else set.delete(key);
        }
      }
      return {
        ...u,
        permissions: Array.from(set),
      };
    });

    res.json({ users: enriched });
  } catch (err) {
    console.error('Fetch users failed:', err);
    res.status(500).json({ error: 'Failed to load users.' });
  }
});

authRouter.put('/users/:id/role', requireAuth, requireSuperAdmin, async (req: AuthRequest, res) => {
  const userId = Number(req.params.id);
  const schema = z.object({
    roleName: z.enum(['Manager', 'Assistant Manager', 'Member']),
  });
  // Strictly reject any attempt to assign Super Admin or Admin through role updates
  if (req.body?.roleName === 'Super Admin' || req.body?.roleName === 'Admin') {
    res.status(403).json({ error: 'Cannot assign Super Admin role to another user.' });
    return;
  }
  const parsed = schema.safeParse(req.body);
  if (!Number.isInteger(userId) || userId <= 0 || !parsed.success) {
    res.status(400).json({ error: 'Invalid user ID or role.' });
    return;
  }

  try {
    const [lockRow] = await db.select().from(superAdminLock).limit(1);
    if (lockRow?.userId === userId) {
      res.status(403).json({ error: 'The Super Admin role cannot be modified or demoted.' });
      return;
    }

    const [roleRow] = await db.select().from(roles).where(eq(roles.name, parsed.data.roleName)).limit(1);
    if (!roleRow) {
      res.status(404).json({ error: 'Role not found.' });
      return;
    }
    const [updated] = await db
      .update(users)
      .set({ roleId: roleRow.id, updatedAt: new Date() })
      .where(eq(users.id, userId))
      .returning({ id: users.id });
    if (!updated) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    await logActivity({
      actor: req.authUser!,
      action: 'rbac.role_updated',
      module: 'rbac',
      entityType: 'user',
      entityId: userId,
      summary: `Role updated to ${parsed.data.roleName}.`,
      newValue: { roleName: parsed.data.roleName },
      req,
    });
    await createNotification({
      userId,
      category: 'system',
      type: 'role_updated',
      title: `Your role changed to ${parsed.data.roleName}`,
      description: `Super Admin updated your account role to ${parsed.data.roleName}.`,
      titleBn: `আপনার পদবি পরিবর্তিত হয়েছে: ${parsed.data.roleName}`,
      descriptionBn: `সুপার অ্যাডমিন আপনার অ্যাকাউন্টের পদবি পরিবর্তন করে ${parsed.data.roleName} করেছেন।`,
      relatedEntityType: 'user',
      relatedEntityId: userId,
      actionUrl: getDashboardPathForRole(parsed.data.roleName as AppRole, 'active'),
    });
    res.json({ ok: true, userId, roleName: parsed.data.roleName });
  } catch (err) {
    console.error('Update role failed:', err);
    res.status(500).json({ error: 'Failed to update role.' });
  }
});

authRouter.put(
  '/users/:id/permissions',
  requireAuth,
  requireSuperAdmin,
  async (req: AuthRequest, res: Response) => {
    const userId = Number(req.params.id);
    const schema = z.object({
      grants: z.array(z.object({ key: z.string().min(2).max(64), granted: z.boolean() })).max(50),
    });
    const parsed = schema.safeParse(req.body);
    if (!Number.isInteger(userId) || userId <= 0 || !parsed.success) {
      res.status(400).json({ error: 'Invalid user ID or permission list.' });
      return;
    }

    try {
      const allPerms = await db.select().from(permissions);
      const permMap = new Map(allPerms.map((p) => [p.key, p.id]));
      await db.transaction(async (tx) => {
        for (const item of parsed.data.grants) {
          // Never delegate Super Admin exclusive permissions (approvals/roles) to non-Super Admin
          if (item.key === 'approvals:manage' || item.key === 'roles:manage') continue;
          const permId = permMap.get(item.key);
          if (!permId) continue;
          await tx
            .insert(userPermissions)
            .values({
              userId,
              permissionId: permId,
              granted: item.granted,
              grantedBy: req.authUser!.id,
            })
            .onConflictDoUpdate({
              target: [userPermissions.userId, userPermissions.permissionId],
              set: { granted: item.granted, grantedBy: req.authUser!.id },
            });
        }
      });
      await logActivity({
        actor: req.authUser!,
        action: 'rbac.permissions_updated',
        entityType: 'user',
        entityId: userId,
        summary: `Updated ${parsed.data.grants.length} permission override(s).`,
        req,
      });
      res.json({ ok: true });
    } catch (err) {
      console.error('Update permissions failed:', err);
      res.status(500).json({ error: 'Failed to update user permissions.' });
    }
  },
);

authRouter.put('/users/:id/status', requireAuth, requireSuperAdmin, async (req: AuthRequest, res) => {
  const userId = Number(req.params.id);
  const schema = z.object({ isActive: z.boolean() });
  const parsed = schema.safeParse(req.body);
  if (!Number.isInteger(userId) || userId <= 0 || !parsed.success) {
    res.status(400).json({ error: 'Invalid user ID or status.' });
    return;
  }

  try {
    const [lockRow] = await db.select().from(superAdminLock).limit(1);
    if (lockRow?.userId === userId && !parsed.data.isActive) {
      res.status(403).json({ error: 'Cannot deactivate the single Super Admin account.' });
      return;
    }

    const [updated] = await db
      .update(users)
      .set({
        isActive: parsed.data.isActive,
        accountStatus: parsed.data.isActive ? 'active' : 'inactive',
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId))
      .returning({ id: users.id });
    if (!updated) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    if (!parsed.data.isActive) {
      await db
        .update(userSessions)
        .set({ revokedAt: new Date() })
        .where(and(eq(userSessions.userId, userId), isNull(userSessions.revokedAt)));
    }
    await logActivity({
      actor: req.authUser!,
      action: parsed.data.isActive ? 'rbac.user_activated' : 'rbac.user_deactivated',
      entityType: 'user',
      entityId: userId,
      summary: `User account ${parsed.data.isActive ? 'activated' : 'deactivated'}.`,
      req,
    });
    res.json({ ok: true, userId, isActive: parsed.data.isActive });
  } catch (err) {
    console.error('Update user status failed:', err);
    res.status(500).json({ error: 'Failed to update account status.' });
  }
});
