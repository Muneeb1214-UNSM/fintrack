import type { ReactNode } from 'react';
// App = providers (theme, toasts, auth, data) + routes.
// HashRouter is used (URLs look like /#/budget) so the app works on any
// static host without extra server configuration.

import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { DataProvider, useData } from './context/DataContext';
import { Layout } from './components/layout/Layout';
import { ErrorBoundary } from './components/ErrorBoundary';
import { UpdatePrompt } from './components/UpdatePrompt';
import { Button, Skeleton, Spinner } from './components/ui';
import AuthPage, { SetNewPasswordPage } from './pages/AuthPage';
import DashboardPage from './pages/DashboardPage';
import TransactionsPage from './pages/TransactionsPage';
import IncomePage from './pages/IncomePage';
import ExpensesPage from './pages/ExpensesPage';
import BudgetPage from './pages/BudgetPage';
import RecurringPage from './pages/RecurringPage';
import AnalyticsPage from './pages/AnalyticsPage';
import ReportsPage from './pages/ReportsPage';
import InsightsPage from './pages/InsightsPage';
import SettingsPage from './pages/SettingsPage';
import HelpPage from './pages/HelpPage';

function FullScreen({ children }: { children: ReactNode }) {
  return <div className="flex min-h-screen items-center justify-center p-6">{children}</div>;
}

/** Grey placeholders in the shape of the dashboard while data loads. */
function LoadingScreen() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-6 lg:pl-72" aria-busy="true" aria-label="Loading your data">
      <Skeleton className="mb-5 h-48 rounded-3xl" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-28 rounded-2xl" />
        ))}
      </div>
      <Skeleton className="mt-4 h-24 rounded-2xl" />
    </div>
  );
}

function AppRoutes() {
  const { loading, loadError, reload } = useData();
  if (loading) return <LoadingScreen />;
  if (loadError) {
    return (
      <FullScreen>
        <div className="max-w-md text-center">
          <AlertTriangle className="mx-auto mb-3 h-10 w-10 text-amber-500" />
          <h1 className="text-lg font-semibold">Could not load your data</h1>
          <p className="mt-2 text-sm text-slate-500">{loadError}</p>
          <Button className="mt-4" onClick={reload}>
            Try again
          </Button>
        </div>
      </FullScreen>
    );
  }
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/transactions" element={<TransactionsPage />} />
        <Route path="/income" element={<IncomePage />} />
        <Route path="/expenses" element={<ExpensesPage />} />
        <Route path="/budget" element={<BudgetPage />} />
        <Route path="/recurring" element={<RecurringPage />} />
        <Route path="/analytics" element={<AnalyticsPage />} />
        <Route path="/reports" element={<ReportsPage />} />
        <Route path="/insights" element={<InsightsPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="/help" element={<HelpPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  );
}

function Gate() {
  const { user, checking, recovering } = useAuth();
  if (checking) {
    return (
      <FullScreen>
        <Spinner />
      </FullScreen>
    );
  }
  if (!user) return <AuthPage />;
  if (recovering) return <SetNewPasswordPage />;
  // key={user.id}: switching accounts fully resets all in-memory data.
  return (
    <DataProvider key={user.id}>
      <AppRoutes />
    </DataProvider>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <HashRouter>
            <Gate />
            <UpdatePrompt />
          </HashRouter>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
    </ErrorBoundary>
  );
}
