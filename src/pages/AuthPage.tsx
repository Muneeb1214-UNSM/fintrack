import { useState, type FormEvent, type ReactNode } from 'react';
import { KeyRound, Lock, Wallet } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { authErrorFromUrl, cleanAuthParamsFromUrl, validateCredentials } from '../data/auth';
import { Button, Input } from '../components/ui';

function Shell({ children, footer }: { children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-emerald-50 via-slate-50 to-teal-50 p-4 dark:from-slate-950 dark:via-slate-950 dark:to-emerald-950/40">
      <div className="animate-scale-in w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 inline-flex rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 p-3 shadow-lg shadow-emerald-600/30">
            <Wallet className="h-7 w-7 text-white" />
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">FinTrack</h1>
          <p className="mt-1 text-sm text-slate-500">Know where every rupee goes.</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-200/50 dark:border-slate-800 dark:bg-slate-900 dark:shadow-none">{children}</div>
        {footer}
      </div>
    </div>
  );
}

const Alert = ({ tone, children }: { tone: 'red' | 'green'; children: ReactNode }) => (
  <p
    className={
      tone === 'red'
        ? 'rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950 dark:text-red-300'
        : 'rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
    }
    role={tone === 'red' ? 'alert' : 'status'}
  >
    {children}
  </p>
);

/** Shown after opening a "reset password" email link. */
export function SetNewPasswordPage() {
  const { updatePassword, signOut } = useAuth();
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (pw.length < 8) return setError('Password must be at least 8 characters.');
    if (pw !== pw2) return setError('The two passwords do not match.');
    setBusy(true);
    setError('');
    try {
      await updatePassword(pw);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Shell>
      <h2 className="mb-1 flex items-center gap-2 text-lg font-semibold">
        <KeyRound className="h-5 w-5 text-emerald-600" /> Choose a new password
      </h2>
      <p className="mb-5 text-sm text-slate-500">Your reset link worked. Enter a new password for your account.</p>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Input label="New password" type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" hint="At least 8 characters." />
        <Input label="Repeat new password" type="password" value={pw2} onChange={(e) => setPw2(e.target.value)} autoComplete="new-password" />
        {error && <Alert tone="red">{error}</Alert>}
        <Button type="submit" className="w-full" disabled={busy}>
          {busy ? 'Saving…' : 'Save new password'}
        </Button>
        <button type="button" onClick={() => void signOut()} className="w-full text-center text-sm text-slate-500 hover:underline">
          Cancel and sign out
        </button>
      </form>
    </Shell>
  );
}

function ForgotPassword({ initialEmail, onBack }: { initialEmail: string; onBack: () => void }) {
  const { requestPasswordReset } = useAuth();
  const [email, setEmail] = useState(initialEmail);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await requestPasswordReset(email);
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <h2 className="mb-1 text-lg font-semibold">Reset your password</h2>
      <p className="mb-5 text-sm text-slate-500">We'll email you a link. Open it on this same device and browser.</p>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
        {error && <Alert tone="red">{error}</Alert>}
        {sent && <Alert tone="green">If an account exists for this email, a reset link is on its way. Check your inbox and spam folder.</Alert>}
        <Button type="submit" className="w-full" disabled={busy}>
          {busy ? 'Sending…' : sent ? 'Send again' : 'Send reset link'}
        </Button>
      </form>
      <p className="mt-5 text-center text-sm">
        <button onClick={onBack} className="font-medium text-emerald-600 hover:underline dark:text-emerald-400">
          Back to sign in
        </button>
      </p>
    </>
  );
}

export default function AuthPage() {
  const { signIn, signUp, mode } = useAuth();
  const [forgot, setForgot] = useState(false);
  const [linkError] = useState(() => {
    const e = authErrorFromUrl();
    cleanAuthParamsFromUrl();
    return e;
  });
  const [isSignUp, setIsSignUp] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError('');
    const v = isSignUp ? validateCredentials(email, password, name) : !email || !password ? 'Enter your email and password.' : undefined;
    if (v) return setError(v);
    setBusy(true);
    try {
      if (isSignUp) await signUp(name, email, password);
      else await signIn(email, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  }

  const footer = (
    <p className="mt-4 flex items-start gap-2 px-2 text-xs text-slate-500">
      <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
      {mode === 'local'
        ? 'Local mode: your account and data are stored only in this browser on this device. Export backups regularly from Settings.'
        : 'Your data is stored in the cloud and protected so that only you can see it. Sign in with the same account on any device.'}
    </p>
  );

  if (forgot) {
    return (
      <Shell footer={footer}>
        <ForgotPassword initialEmail={email} onBack={() => setForgot(false)} />
      </Shell>
    );
  }

  return (
    <Shell footer={footer}>
          {linkError && (
            <div className="mb-4">
              <Alert tone="red">{linkError}. Please try again{mode === 'supabase' ? ' or request a new link' : ''}.</Alert>
            </div>
          )}
          <h2 className="mb-5 text-lg font-semibold">{isSignUp ? 'Create your account' : 'Sign in'}</h2>
          <form onSubmit={submit} className="space-y-4" noValidate>
            {isSignUp && <Input label="Your name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={60} />}
            <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
            <Input
              label="Password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={isSignUp ? 'new-password' : 'current-password'}
              hint={isSignUp ? 'At least 8 characters.' : undefined}
            />
            {error && <Alert tone={/check your email/i.test(error) ? 'green' : 'red'}>{error}</Alert>}
            {!isSignUp && mode === 'supabase' && (
              <button type="button" onClick={() => setForgot(true)} className="text-sm text-emerald-600 hover:underline dark:text-emerald-400">
                Forgot password?
              </button>
            )}
            <Button type="submit" className="w-full" disabled={busy}>
              {busy ? 'Please wait…' : isSignUp ? 'Create account' : 'Sign in'}
            </Button>
          </form>
          <p className="mt-5 text-center text-sm text-slate-500">
            {isSignUp ? 'Already have an account?' : 'New here?'}{' '}
            <button
              onClick={() => {
                setIsSignUp(!isSignUp);
                setError('');
              }}
              className="font-medium text-emerald-600 hover:underline dark:text-emerald-400"
            >
              {isSignUp ? 'Sign in' : 'Create an account'}
            </button>
          </p>
    </Shell>
  );
}
