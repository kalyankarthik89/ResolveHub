import { useCallback, useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { AppShell } from './components/layout/AppShell';
import { AuthProvider } from './context/AuthContext';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { DashboardPage } from './pages/DashboardPage';
import { IncidentsPage } from './pages/IncidentsPage';
import { KnowledgeBasePage } from './pages/KnowledgeBasePage';
import { LoginPage } from './pages/LoginPage';
import { SettingsPage } from './pages/SettingsPage';
import { TeamPage } from './pages/TeamPage';
import { UnauthorizedPage } from './pages/UnauthorizedPage';
import { fetchApiHealth } from './services/apiClient';

export function AppRoutes() {
  const [healthState, setHealthState] = useState({
    status: 'loading',
    data: null,
    error: null,
  });

  const loadHealth = useCallback(async (signal) => {
    setHealthState((prev) => ({ ...prev, status: 'loading', error: null }));
    try {
      const data = await fetchApiHealth(signal);
      setHealthState({ status: 'connected', data, error: null });
    } catch (error) {
      if (error.name === 'AbortError') return;
      setHealthState({
        status: 'error',
        data: null,
        error: error.message || 'Failed to connect to backend API',
      });
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadHealth(controller.signal);
    return () => controller.abort();
  }, [loadHealth]);

  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<LoginPage />} />

        <Route
          element={
            <ProtectedRoute>
              <AppShell healthState={healthState} onRefreshHealth={() => loadHealth()} />
            </ProtectedRoute>
          }
        >
          <Route index element={<DashboardPage />} />
          <Route path="incidents" element={<IncidentsPage />} />
          <Route path="knowledge-base" element={<KnowledgeBasePage />} />
          <Route path="knowledge-base/:articleId" element={<KnowledgeBasePage />} />
          <Route
            path="analytics"
            element={
              <ProtectedRoute allowedRoles={['admin', 'agent']}>
                <AnalyticsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="team"
            element={
              <ProtectedRoute allowedRoles={['admin', 'agent']}>
                <TeamPage />
              </ProtectedRoute>
            }
          />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="unauthorized" element={<UnauthorizedPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </AuthProvider>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}
