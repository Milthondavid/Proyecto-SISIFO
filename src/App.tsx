import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AuthScreen } from './components/AuthScreen';
import { AppShell } from './components/layout/AppShell';
import { Dashboard } from './pages/Dashboard';
import { Finance } from './pages/Finance';
import { Cards } from './pages/Cards';
import { SchoolTasks } from './pages/SchoolTasks';
import { Habits } from './pages/Habits';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <AuthProvider>
      <AuthenticatedApp />
    </AuthProvider>
  );
}

function AuthenticatedApp() {
  const { loading, user } = useAuth();
  if (loading) return <main className="auth-page"><p className="auth-loading">Cargando Sísifo…</p></main>;
  if (!user) return <AuthScreen />;
  return (
    <AppProvider>
      <BrowserRouter>
        <ScrollToTop />
        <Routes>
          <Route element={<AppShell />}>
            <Route index element={<Dashboard />} />
            <Route path="finanzas" element={<Finance />} />
            <Route path="tarjetas" element={<Cards />} />
            <Route path="tareas" element={<SchoolTasks />} />
            <Route path="habitos" element={<Habits />} />
            <Route path="rutinas" element={<Navigate to="/habitos" replace />} />
            <Route path="metas" lazy={() => import('./pages/Goals').then((module) => ({ Component: module.Goals }))} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AppProvider>
  );
}
