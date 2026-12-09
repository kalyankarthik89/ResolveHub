import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  clearCsrfToken,
  fetchCurrentSession,
  loginUser,
  logoutUser,
  setUnauthorizedHandler,
} from '../services/apiClient';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState('loading');
  const [sessionNotice, setSessionNotice] = useState('');

  const restoreSession = useCallback(async (signal) => {
    setStatus('loading');
    try {
      const res = await fetchCurrentSession(signal);
      setUser(res.data.user);
      setStatus('authenticated');
      setSessionNotice('');
    } catch (error) {
      if (error.name === 'AbortError') return;
      clearCsrfToken();
      setUser(null);
      setStatus('unauthenticated');
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    restoreSession(controller.signal);
    return () => controller.abort();
  }, [restoreSession]);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      clearCsrfToken();
      setUser(null);
      setStatus('unauthenticated');
      setSessionNotice('Your session has expired or was invalidated. Please sign in again.');
    });

    return () => setUnauthorizedHandler(null);
  }, []);

  const login = useCallback(async ({ email, password }) => {
    const res = await loginUser({ email, password });
    setUser(res.data.user);
    setStatus('authenticated');
    setSessionNotice('');
    return res.data.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutUser();
    } finally {
      setUser(null);
      setStatus('unauthenticated');
      setSessionNotice('');
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        status,
        sessionNotice,
        clearSessionNotice: () => setSessionNotice(''),
        login,
        logout,
        restoreSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
