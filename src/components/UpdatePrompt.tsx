// Shows a small banner when a new version of the app has been published.
// Clicking "Update" loads the new version; nothing changes until the user agrees,
// so no half-filled form is lost.
import { RefreshCw, X } from 'lucide-react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { Button } from './ui';

export function UpdatePrompt() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, reg) {
      // Check for a new version every hour while the app stays open.
      if (reg) setInterval(() => void reg.update(), 60 * 60 * 1000);
    },
  });

  if (!needRefresh) return null;
  return (
    <div role="status" className="fixed inset-x-3 bottom-3 z-[60] mx-auto flex max-w-md items-center gap-3 rounded-xl border border-emerald-200 bg-white p-3 shadow-lg dark:border-emerald-900 dark:bg-slate-900">
      <RefreshCw className="h-5 w-5 shrink-0 text-emerald-600" />
      <p className="flex-1 text-sm">A new version of FinTrack is available.</p>
      <Button
        onClick={() => {
          void updateServiceWorker(true);
          // On a first visit the new version may already be active, in which case
          // the call above has nothing to switch; just reload to load it.
          setTimeout(() => window.location.reload(), 1500);
        }}
      >
        Update
      </Button>
      <button className="rounded p-1 text-slate-400 hover:text-slate-600" aria-label="Later" onClick={() => setNeedRefresh(false)}>
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
