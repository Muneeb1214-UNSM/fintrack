// The frame around every page:
// - desktop: sidebar on the left
// - phone: top bar + bottom navigation with a big "+" button in the middle
import { useEffect, useState, type ReactNode } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  BarChart3, FileText, HelpCircle, LayoutDashboard, ListOrdered, LogOut, Menu, Moon, PiggyBank, Plus, Repeat, Settings, Sparkles, Sun,
  TrendingDown, TrendingUp, Wallet, WifiOff, X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { cn } from '../ui';
import { QuickAddSheet } from '../QuickAddSheet';
import { WelcomeTour } from '../WelcomeTour';

const NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/transactions', label: 'Transactions', icon: ListOrdered },
  { to: '/income', label: 'Income', icon: TrendingUp },
  { to: '/expenses', label: 'Expenses', icon: TrendingDown },
  { to: '/budget', label: 'Budget', icon: PiggyBank },
  { to: '/recurring', label: 'Recurring', icon: Repeat },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/reports', label: 'Reports', icon: FileText },
  { to: '/insights', label: 'Insights', icon: Sparkles },
  { to: '/help', label: 'How it works', icon: HelpCircle },
  { to: '/settings', label: 'Settings', icon: Settings },
];

function Brand() {
  return (
    <div className="flex items-center gap-2.5 px-3">
      <div className="rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 p-2 shadow-md shadow-emerald-600/30">
        <Wallet className="h-5 w-5 text-white" />
      </div>
      <div>
        <p className="font-bold leading-tight">FinTrack</p>
        <p className="text-xs text-slate-500">Personal finance</p>
      </div>
    </div>
  );
}

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const { user, signOut, mode } = useAuth();
  const { isDark, setTheme } = useTheme();
  return (
    <div className="flex h-full flex-col">
      <div className="py-5">
        <Brand />
      </div>
      <nav className="stagger flex-1 space-y-0.5 overflow-y-auto px-3">
        {NAV.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                'group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200',
                isActive
                  ? 'bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-600/25'
                  : 'text-slate-600 hover:translate-x-1 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-100',
              )
            }
          >
            <Icon className="h-4 w-4 transition-transform duration-200 group-hover:scale-110" />
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="space-y-2 border-t border-slate-200 p-3 dark:border-slate-800">
        <button
          onClick={() => setTheme(isDark ? 'light' : 'dark')}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800/60"
        >
          {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          {isDark ? 'Light mode' : 'Dark mode'}
        </button>
        <div className="flex items-center gap-3 rounded-xl px-3 py-2">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400 to-teal-600 text-sm font-bold text-white">
            {user?.name.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{user?.name}</p>
            <p className="truncate text-xs text-slate-500">{mode === 'local' ? 'Local mode' : 'Cloud sync'}</p>
          </div>
          <button onClick={signOut} aria-label="Sign out" title="Sign out" className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-red-600 dark:hover:bg-slate-800">
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

/** Thin bar shown when the phone/computer has no internet. */
function OfflineBanner() {
  const [online, setOnline] = useState(() => navigator.onLine);
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);
  if (online) return null;
  return (
    <div role="status" className="animate-slide-up sticky top-0 z-40 flex items-center justify-center gap-2 bg-amber-500 px-4 py-2 text-center text-xs font-medium text-white">
      <WifiOff className="h-4 w-4 shrink-0" />
      You're offline. You can look around, but new changes can't be saved until the internet is back.
    </div>
  );
}

const BOTTOM = [
  { to: '/', label: 'Home', icon: LayoutDashboard },
  { to: '/transactions', label: 'History', icon: ListOrdered },
  null, // the + button
  { to: '/budget', label: 'Budget', icon: PiggyBank },
];

function BottomNav({ onAdd, onMenu }: { onAdd: () => void; onMenu: () => void }) {
  return (
    <nav className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-slate-200/80 bg-white/90 backdrop-blur-lg lg:hidden dark:border-slate-800 dark:bg-slate-900/90" aria-label="Main">
      <div className="mx-auto grid max-w-md grid-cols-5 items-end px-2">
        {BOTTOM.map((item) =>
          item ? (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                cn('flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-medium transition-colors', isActive ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500')
              }
            >
              {({ isActive }) => (
                <>
                  <span className={cn('rounded-full px-4 py-1 transition-all duration-300', isActive && 'bg-emerald-100 dark:bg-emerald-950')}>
                    <item.icon className={cn('h-5 w-5 transition-transform duration-300', isActive && 'scale-110')} />
                  </span>
                  {item.label}
                </>
              )}
            </NavLink>
          ) : (
            <div key="add" className="flex justify-center">
              <button
                onClick={onAdd}
                aria-label="Add income or expense"
                className="animate-pulse-ring -mt-6 mb-2 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-600/40 transition-transform active:scale-90"
              >
                <Plus className="h-7 w-7" />
              </button>
            </div>
          ),
        )}
        <button onClick={onMenu} className="flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-medium text-slate-500">
          <span className="rounded-full px-4 py-1">
            <Menu className="h-5 w-5" />
          </span>
          More
        </button>
      </div>
    </nav>
  );
}

export function Layout({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [adding, setAdding] = useState(false);
  const loc = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [loc.pathname]);

  return (
    <div className="min-h-screen">
      <OfflineBanner />

      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 hidden w-64 border-r border-slate-200/80 bg-white/80 backdrop-blur lg:block dark:border-slate-800 dark:bg-slate-900/80">
        <SidebarContent />
      </aside>

      {/* Phone top bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200/80 bg-white/80 px-3 py-2.5 backdrop-blur-lg lg:hidden dark:border-slate-800 dark:bg-slate-900/80">
        <Brand />
        <NavLink to="/help" aria-label="How it works" className="rounded-xl p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800">
          <HelpCircle className="h-5 w-5" />
        </NavLink>
      </header>

      {/* Phone menu (slides in from the left) */}
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="animate-fade-in absolute inset-0 bg-slate-950/50 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <aside className="animate-slide-in-left absolute inset-y-0 left-0 w-72 bg-white shadow-2xl dark:bg-slate-900">
            <button onClick={() => setOpen(false)} aria-label="Close menu" className="absolute right-3 top-5 rounded-lg p-2 hover:bg-slate-100 dark:hover:bg-slate-800">
              <X className="h-5 w-5" />
            </button>
            <SidebarContent onNavigate={() => setOpen(false)} />
          </aside>
        </div>
      )}

      <main className="pb-28 lg:pb-0 lg:pl-64">
        <div key={loc.pathname} className="animate-fade-in mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </div>
      </main>

      <BottomNav onAdd={() => setAdding(true)} onMenu={() => setOpen(true)} />
      <QuickAddSheet open={adding} onClose={() => setAdding(false)} />
      <WelcomeTour />
    </div>
  );
}
