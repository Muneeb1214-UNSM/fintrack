// Authentication. Like the repository, there are two implementations.
//
// LOCAL mode: accounts live in this browser. Passwords are never stored;
// only a salted PBKDF2-SHA256 hash (210,000 rounds, via the browser's Web
// Crypto API). This stops other people who use this browser from casually
// opening your finances, BUT the data itself sits unencrypted in
// localStorage, so anyone with access to your computer account and the
// browser's developer tools could read it. Use Supabase mode for real
// account security and multi-device access.
//
// SUPABASE mode: Supabase Auth (email + password). Sessions are JWTs and the
// database's Row Level Security uses them to isolate each user's rows.

import type { User } from '../types';
import { supabase } from './supabaseRepository';

export interface AuthService {
  mode: 'local' | 'supabase';
  getCurrentUser(): Promise<User | null>;
  signUp(name: string, email: string, password: string): Promise<User>;
  signIn(email: string, password: string): Promise<User>;
  signOut(): Promise<void>;
  /** Cloud mode only: emails a "reset password" link. */
  requestPasswordReset?(email: string): Promise<void>;
  /** Cloud mode only: sets a new password for the signed-in user. */
  updatePassword?(password: string): Promise<void>;
}

export function validateCredentials(email: string, password: string, name?: string): string | undefined {
  if (name !== undefined && !name.trim()) return 'Please enter your name.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return 'Please enter a valid email address.';
  if (password.length < 8) return 'Password must be at least 8 characters.';
  return undefined;
}

// ---------------- Local ----------------

interface StoredUser extends User {
  salt: string;
  hash: string;
  iterations: number;
}

const USERS_KEY = 'pfm:users';
const SESSION_KEY = 'pfm:session';
const ITERATIONS = 210_000;

const toB64 = (buf: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const fromB64 = (s: string) => new Uint8Array(Uint8Array.from(atob(s), (c) => c.charCodeAt(0)));

async function hashPassword(password: string, salt: Uint8Array<ArrayBuffer>, iterations: number): Promise<string> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, key, 256);
  return toB64(bits);
}

/** Compares two strings without stopping at the first difference. */
function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function readUsers(): StoredUser[] {
  try {
    return JSON.parse(localStorage.getItem(USERS_KEY) || '[]') as StoredUser[];
  } catch {
    return [];
  }
}

const publicUser = (u: StoredUser): User => ({ id: u.id, email: u.email, name: u.name });

export const localAuth: AuthService = {
  mode: 'local',
  async getCurrentUser() {
    const id = localStorage.getItem(SESSION_KEY);
    const u = readUsers().find((x) => x.id === id);
    return u ? publicUser(u) : null;
  },
  async signUp(name, email, password) {
    const err = validateCredentials(email, password, name);
    if (err) throw new Error(err);
    const users = readUsers();
    const normalized = email.trim().toLowerCase();
    if (users.some((u) => u.email === normalized)) throw new Error('An account with this email already exists on this device.');
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const user: StoredUser = {
      id: crypto.randomUUID(),
      email: normalized,
      name: name.trim().slice(0, 60),
      salt: toB64(salt),
      hash: await hashPassword(password, salt, ITERATIONS),
      iterations: ITERATIONS,
    };
    localStorage.setItem(USERS_KEY, JSON.stringify([...users, user]));
    localStorage.setItem(SESSION_KEY, user.id);
    return publicUser(user);
  },
  async signIn(email, password) {
    const u = readUsers().find((x) => x.email === email.trim().toLowerCase());
    // Same message whether the email or the password is wrong.
    const generic = new Error('Incorrect email or password.');
    if (!u) throw generic;
    const hash = await hashPassword(password, fromB64(u.salt), u.iterations);
    if (!safeEqual(hash, u.hash)) throw generic;
    localStorage.setItem(SESSION_KEY, u.id);
    return publicUser(u);
  },
  async signOut() {
    localStorage.removeItem(SESSION_KEY);
  },
};

// ---------------- Supabase ----------------

function supaUser(u: { id: string; email?: string; user_metadata?: Record<string, unknown> }): User {
  return { id: u.id, email: u.email ?? '', name: (u.user_metadata?.name as string) || (u.email ?? '').split('@')[0] };
}

export const supabaseAuth: AuthService | null = supabase
  ? {
      mode: 'supabase',
      async getCurrentUser() {
        const { data } = await supabase!.auth.getSession();
        return data.session ? supaUser(data.session.user) : null;
      },
      async signUp(name, email, password) {
        const err = validateCredentials(email, password, name);
        if (err) throw new Error(err);
        const { data, error } = await supabase!.auth.signUp({
          email: email.trim(),
          password,
          // The confirmation email links back to wherever the app is running.
          options: { data: { name: name.trim() }, emailRedirectTo: appUrl() },
        });
        if (error) throw new Error(error.message);
        if (!data.session || !data.user) {
          throw new Error('Account created. Check your email and click the confirmation link, then sign in.');
        }
        return supaUser(data.user);
      },
      async signIn(email, password) {
        const { data, error } = await supabase!.auth.signInWithPassword({ email: email.trim(), password });
        if (error && !/invalid login/i.test(error.message)) throw new Error(error.message);
        if (error || !data.user) throw new Error('Incorrect email or password.');
        return supaUser(data.user);
      },
      async signOut() {
        await supabase!.auth.signOut();
      },
      async requestPasswordReset(email) {
        if (!/^[^s@]+@[^s@]+.[^s@]+$/.test(email.trim())) throw new Error('Please enter a valid email address.');
        const { error } = await supabase!.auth.resetPasswordForEmail(email.trim(), { redirectTo: appUrl() });
        if (error) throw new Error(error.message);
      },
      async updatePassword(password) {
        if (password.length < 8) throw new Error('Password must be at least 8 characters.');
        const { error } = await supabase!.auth.updateUser({ password });
        if (error) throw new Error(error.message);
      },
    }
  : null;

/** The app's own address (without #/page), used for links inside emails. */
function appUrl() {
  return window.location.origin + window.location.pathname;
}

// When someone opens a "reset password" email link, Supabase signs them in and
// fires PASSWORD_RECOVERY. Listen from the very start so the event isn't missed.
let recoveryPending = false;
const recoveryListeners = new Set<() => void>();
supabase?.auth.onAuthStateChange((event) => {
  if (event === 'PASSWORD_RECOVERY') {
    recoveryPending = true;
    recoveryListeners.forEach((f) => f());
  }
});
export const passwordRecovery = {
  get pending() {
    return recoveryPending;
  },
  done() {
    recoveryPending = false;
    recoveryListeners.forEach((f) => f());
  },
  subscribe(f: () => void) {
    recoveryListeners.add(f);
    return () => void recoveryListeners.delete(f);
  },
};

/** Removes ?code=… / ?error=… left in the address bar by an email link. */
export function cleanAuthParamsFromUrl() {
  const u = new URL(window.location.href);
  let changed = false;
  for (const k of ['code', 'error', 'error_code', 'error_description']) {
    if (u.searchParams.has(k)) {
      u.searchParams.delete(k);
      changed = true;
    }
  }
  if (changed) window.history.replaceState(null, '', u.toString());
}

/** An error Supabase put in the URL (e.g. "Email link is invalid or has expired"). */
export function authErrorFromUrl(): string | null {
  const q = new URLSearchParams(window.location.search);
  return q.get('error_description');
}

/** Supabase when configured, otherwise local. */
export const auth: AuthService = supabaseAuth ?? localAuth;
