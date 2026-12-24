import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { signOut as firebaseSignOut } from 'firebase/auth';
import { auth } from '../lib/firebase';
import { ApiError, setApiTokenProvider } from '../services/apiClient';
import {
  backendApi,
  type AuthLoginResponse,
  type BackendUser,
  type RegisterResponse,
} from '../services/backendApi';
import {
  type AccountStatus,
  type AppRole,
  type AuthUserProfile,
  type Permission,
} from '../types/auth';

export interface StatusNoticeInfo {
  email: string;
  fullName?: string;
  requestedRole?: string;
  status: 'pending' | 'rejected';
  reviewNote?: string | null;
}

interface AuthContextValue {
  profile: AuthUserProfile;
  role: AppRole;
  isAuthenticated: boolean;
  authChecked: boolean;
  isDevelopmentPlaceholder: boolean;
  hasPermission: (permission: Permission) => boolean;
  // Real backend authentication state
  backendUser: BackendUser | null;
  hasSuperAdmin: boolean;
  needsSuperAdminSetup: boolean;
  requiresSetupSecret: boolean;
  pendingCount: number;
  statusNotice: StatusNoticeInfo | null;
  setStatusNotice: (notice: StatusNoticeInfo | null) => void;
  authModalOpen: boolean;
  setAuthModalOpen: (open: boolean) => void;
  refreshAuthStatus: () => Promise<BackendUser | null>;
  refreshPendingCount: () => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<AuthLoginResponse>;
  loginSuperAdmin: (email: string, password: string) => Promise<AuthLoginResponse>;
  setupSuperAdmin: (payload: {
    fullName: string;
    email: string;
    phone?: string;
    password: string;
    confirmPassword: string;
    setupSecret?: string;
  }) => Promise<AuthLoginResponse>;
  registerApplication: (payload: {
    fullName: string;
    email: string;
    phone: string;
    address: string;
    requestedRole: 'Member' | 'Manager';
    password: string;
    confirmPassword: string;
  }) => Promise<RegisterResponse>;
  changePassword: (
    currentPassword: string,
    newPassword: string,
    confirmPassword: string,
  ) => Promise<string>;
  logoutBackend: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthContextProvider({
  children,
  userId,
  displayName,
  email,
  isCloudSignedIn,
}: {
  children: React.ReactNode;
  userId: string | null;
  displayName: string;
  email: string | null;
  isCloudSignedIn: boolean;
}) {
  const [backendUser, setBackendUser] = useState<BackendUser | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [hasSuperAdmin, setHasSuperAdmin] = useState(false);
  const [needsSuperAdminSetup, setNeedsSuperAdminSetup] = useState(false);
  const [requiresSetupSecret, setRequiresSetupSecret] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);
  const [statusNotice, setStatusNotice] = useState<StatusNoticeInfo | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  // Session token is kept strictly in JS/React memory (never persisted in localStorage).
  // Primary session transport is HttpOnly Secure SameSite=None Partitioned cookie managed by Express.
  const sessionTokenRef = useRef<string | null>(null);

  useEffect(() => {
    setApiTokenProvider(async () => {
      if (sessionTokenRef.current) return sessionTokenRef.current;
      return null;
    });
  }, []);

  const refreshPendingCount = useCallback(async () => {
    try {
      const res = await backendApi.getPendingCount();
      setPendingCount(res.pendingCount ?? 0);
    } catch {
      setPendingCount(0);
    }
  }, []);

  const refreshAuthStatus = useCallback(async (): Promise<BackendUser | null> => {
    try {
      const status = await backendApi.getAuthStatus();
      setHasSuperAdmin(status.hasSuperAdmin);
      setNeedsSuperAdminSetup(status.needsSuperAdminSetup);
      setRequiresSetupSecret(status.requiresSetupSecret);
    } catch {
      // Backend temporarily unreachable
    }

    try {
      const res = await backendApi.me();
      if (res.user && res.user.accountStatus === 'active') {
        setBackendUser(res.user);
        if (res.user.role === 'Super Admin') {
          void backendApi
            .getPendingCount()
            .then((c) => setPendingCount(c.pendingCount ?? 0))
            .catch(() => setPendingCount(0));
        } else {
          setPendingCount(0);
        }
        setAuthChecked(true);
        return res.user;
      }
      sessionTokenRef.current = null;
      setBackendUser(null);
      setPendingCount(0);
    } catch {
      sessionTokenRef.current = null;
      setBackendUser(null);
      setPendingCount(0);
    }
    setAuthChecked(true);
    return null;
  }, []);

  useEffect(() => {
    void refreshAuthStatus();
  }, [refreshAuthStatus]);

  // Prevent browser Back (bfcache) from restoring stale sessions AND refresh role/permissions on tab focus
  useEffect(() => {
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        void refreshAuthStatus();
      }
    };
    const onFocus = () => {
      if (backendUser) {
        void refreshAuthStatus();
      }
    };
    window.addEventListener('pageshow', onPageShow);
    window.addEventListener('focus', onFocus);
    return () => {
      window.removeEventListener('pageshow', onPageShow);
      window.removeEventListener('focus', onFocus);
    };
  }, [refreshAuthStatus, backendUser]);

  const loginWithEmail = useCallback(async (userEmail: string, password: string) => {
    try {
      const res = await backendApi.login({ email: userEmail, password });
      const status: AccountStatus = res.accountStatus ?? res.user?.accountStatus ?? 'active';
      if (status === 'pending') {
        sessionTokenRef.current = null;
        setBackendUser(null);
        setStatusNotice({
          email: userEmail,
          fullName: res.user?.displayName,
          status: 'pending',
          reviewNote: res.reviewNote ?? null,
        });
        return res;
      }
      if (res.token) {
        sessionTokenRef.current = res.token;
      }
      setStatusNotice(null);
      setBackendUser(res.user);
      if (res.user.role === 'Super Admin') {
        void refreshPendingCount();
      }
      return res;
    } catch (err) {
      if (err instanceof ApiError && err.status === 403 && /rejected/i.test(err.message)) {
        setStatusNotice({
          email: userEmail,
          status: 'rejected',
          reviewNote: err.message,
        });
      }
      throw err;
    }
  }, [refreshPendingCount]);

  const loginSuperAdmin = useCallback(async (userEmail: string, password: string) => {
    const res = await backendApi.loginSuperAdmin({ email: userEmail, password });
    if (res.token) {
      sessionTokenRef.current = res.token;
    }
    setStatusNotice(null);
    setBackendUser(res.user);
    setHasSuperAdmin(true);
    setNeedsSuperAdminSetup(false);
    void refreshPendingCount();
    return res;
  }, [refreshPendingCount]);

  const setupSuperAdmin = useCallback(
    async (payload: {
      fullName: string;
      email: string;
      phone?: string;
      password: string;
      confirmPassword: string;
      setupSecret?: string;
    }) => {
      const res = await backendApi.setupSuperAdmin(payload);
      if (res.token) {
        sessionTokenRef.current = res.token;
      }
      setStatusNotice(null);
      setBackendUser(res.user);
      setHasSuperAdmin(true);
      setNeedsSuperAdminSetup(false);
      void refreshPendingCount();
      return res;
    },
    [refreshPendingCount],
  );

  const registerApplication = useCallback(
    async (payload: {
      fullName: string;
      email: string;
      phone: string;
      address: string;
      requestedRole: 'Member' | 'Manager';
      password: string;
      confirmPassword: string;
    }) => {
      const res = await backendApi.register(payload);
      setStatusNotice({
        email: payload.email,
        fullName: payload.fullName,
        requestedRole: payload.requestedRole,
        status: 'pending',
      });
      return res;
    },
    [],
  );

  const changePassword = useCallback(
    async (currentPassword: string, newPassword: string, confirmPassword: string) => {
      const res = await backendApi.changePassword({
        currentPassword,
        newPassword,
        confirmPassword,
      });
      sessionTokenRef.current = null;
      setBackendUser(null);
      setPendingCount(0);
      return res.message;
    },
    [],
  );

  const logoutBackend = useCallback(async () => {
    try {
      await backendApi.logout();
    } catch {
      // Best-effort revocation even if already expired
    }
    try {
      if (auth.currentUser) {
        await firebaseSignOut(auth);
      }
    } catch {
      // Ignore Firebase signout errors
    } finally {
      sessionTokenRef.current = null;
      setBackendUser(null);
      setPendingCount(0);
      setStatusNotice(null);
      setAuthModalOpen(false);
      // Remove any legacy local preview role key if present
      try {
        localStorage.removeItem('mess_manager_dev_role');
      } catch {
        // Ignore storage errors
      }
    }
  }, []);

  const isAuthenticated = Boolean(backendUser && backendUser.accountStatus === 'active');
  const effectiveRole: AppRole = backendUser?.role ?? 'Member';

  const hasPermission = useCallback(
    (permission: Permission) => {
      if (!backendUser || backendUser.accountStatus !== 'active') return false;
      if (backendUser.role === 'Super Admin') return true;
      return backendUser.permissions.includes(permission);
    },
    [backendUser],
  );

  const profile = useMemo<AuthUserProfile>(
    () => ({
      id: backendUser ? String(backendUser.id) : (userId ?? 'guest'),
      name: backendUser?.displayName ?? displayName,
      email: backendUser?.email ?? email,
      role: effectiveRole,
      accountStatus: backendUser?.accountStatus ?? 'inactive',
      avatarUrl: backendUser?.avatarUrl ?? undefined,
      isDevelopmentPlaceholder: !backendUser && !isCloudSignedIn,
    }),
    [backendUser, userId, displayName, email, effectiveRole, isCloudSignedIn],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      profile,
      role: effectiveRole,
      isAuthenticated,
      authChecked,
      isDevelopmentPlaceholder: profile.isDevelopmentPlaceholder,
      hasPermission,
      backendUser,
      hasSuperAdmin,
      needsSuperAdminSetup,
      requiresSetupSecret,
      pendingCount,
      statusNotice,
      setStatusNotice,
      authModalOpen,
      setAuthModalOpen,
      refreshAuthStatus,
      refreshPendingCount,
      loginWithEmail,
      loginSuperAdmin,
      setupSuperAdmin,
      registerApplication,
      changePassword,
      logoutBackend,
    }),
    [
      profile,
      effectiveRole,
      isAuthenticated,
      authChecked,
      hasPermission,
      backendUser,
      hasSuperAdmin,
      needsSuperAdminSetup,
      requiresSetupSecret,
      pendingCount,
      statusNotice,
      authModalOpen,
      refreshAuthStatus,
      refreshPendingCount,
      loginWithEmail,
      loginSuperAdmin,
      setupSuperAdmin,
      registerApplication,
      changePassword,
      logoutBackend,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuthContext(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuthContext must be used inside AuthContextProvider.');
  }
  return ctx;
}
