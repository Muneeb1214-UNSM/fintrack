// Cloud mode only: lets a signed-in user set a new password.
import { useState, type FormEvent } from 'react';
import { KeyRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Button, Input, Modal } from './ui';

export function ChangePasswordButton() {
  const { updatePassword } = useAuth();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const close = () => {
    setOpen(false);
    setPw('');
    setPw2('');
    setError('');
  };

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (pw.length < 8) return setError('Password must be at least 8 characters.');
    if (pw !== pw2) return setError('The two passwords do not match.');
    setBusy(true);
    try {
      await updatePassword(pw);
      toast.success('Password changed.');
      close();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Button variant="secondary" icon={KeyRound} onClick={() => setOpen(true)}>
        Change password
      </Button>
      <Modal open={open} onClose={close} title="Change password">
        <form onSubmit={submit} className="space-y-4" noValidate>
          <Input label="New password" type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" hint="At least 8 characters." />
          <Input label="Repeat new password" type="password" value={pw2} onChange={(e) => setPw2(e.target.value)} autoComplete="new-password" />
          {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={close}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? 'Saving…' : 'Save password'}
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
