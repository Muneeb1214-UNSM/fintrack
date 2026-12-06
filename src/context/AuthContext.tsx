import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { auth, cleanAuthParamsFromUrl, passwordRecovery } from '../data/auth';
import type { User } from '../types';

interface AuthCtx {
  user: User | null;
  checking: boolean;
  mode: 'local' | 'supabase';
  /** True after opening a "reset password" email link, until a new password is saved. */
  recovering: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (name: string, email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  requestPasswordReset: (email: string) => Promise<void>;
  updatePassword: (password: string) => Promise<void>;
}

const Ctx = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [checking, setChecking] = useState(true);
  const [recovering, setRecovering] = useState(passwordRecovery.pending);

  useEffect(() => passwordRecovery.subscribe(() => setRecovering(passwordRecovery.pending)), []);

  useEffect(() => {
    auth
      .getCurrentUser() // in cloud mode this also finishes any email-link sign-in
      .then((u) => {
        setUser(u);
        setRecovering(passwordRecovery.pending);
        if (u) cleanAuthParamsFromUrl();
      })
      .catch(() => setUser(null))
      .finally(() => setChecking(false));
  }, []);

  const value: AuthCtx = {
    user,
    checking,
    mode: auth.mode,
    recovering,
    signIn: async (e, p) => setUser(await auth.signIn(e, p)),
    signUp: async (n, e, p) => setUser(await auth.signUp(n, e, p)),
    signOut: async () => {
      await auth.signOut();
      passwordRecovery.done();
      setUser(null);
    },
    requestPasswordReset: async (e) => {
      if (!auth.requestPasswordReset) throw new Error('Password reset by email is only available in cloud mode.');
      await auth.requestPasswordReset(e);
    },
    updatePassword: async (p) => {
      if (!auth.updatePassword) throw new Error('Not available in local mode.');
      await auth.updatePassword(p);
      passwordRecovery.done();
    },
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useAuth must be used inside AuthProvider');
  return c;
}
