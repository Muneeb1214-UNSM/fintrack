// Catches unexpected crashes in the UI and shows a friendly message instead
// of a blank page. Your saved data is not affected by a display error.
import { Component, type ReactNode } from 'react';

export class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error) {
    console.error('UI error:', error);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="flex min-h-screen items-center justify-center p-6">
        <div className="max-w-md text-center">
          <h1 className="text-lg font-semibold">Something went wrong on this screen</h1>
          <p className="mt-2 text-sm text-slate-500">Your saved data is safe. Reload the page to continue. If this keeps happening, download a backup from Settings.</p>
          <p className="mt-3 rounded-lg bg-slate-100 p-2 font-mono text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300">{this.state.error.message}</p>
          <button onClick={() => window.location.reload()} className="mt-4 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700">
            Reload
          </button>
        </div>
      </div>
    );
  }
}
