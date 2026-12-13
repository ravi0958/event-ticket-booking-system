import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import api, { readSession, SESSION_EXPIRED, STORAGE_KEY } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(readSession);

  const logout = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setSession(null);
  }, []);

  useEffect(() => {
    // Keeps tabs in step when another tab signs in or out.
    const sync = () => setSession(readSession());
    window.addEventListener(SESSION_EXPIRED, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(SESSION_EXPIRED, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const login = useCallback(async (email, password) => {
    const { data } = await api.post('/api/auth/login', { email, password });
    const next = { token: data.access_token, user: data.user };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    setSession(next);
  }, []);

  const register = useCallback(
    async (name, email, password) => {
      await api.post('/api/auth/register', { name, email, password });
      await login(email, password);
    },
    [login],
  );

  const value = useMemo(
    () => ({ user: session?.user ?? null, login, register, logout }),
    [session, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
