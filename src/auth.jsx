import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, setOnUnauthorized, tokenStore } from './api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const logout = useCallback(() => {
    tokenStore.clear();
    setUser(null);
  }, []);

  const loadProfile = useCallback(async () => {
    if (!tokenStore.get()) {
      setUser(null);
      return;
    }
    try {
      setUser(await api('/auth/me'));
    } catch (error) {
      if (error.status === 401) {
        logout();
        return;
      }
      throw error;
    }
  }, [logout]);

  useEffect(() => {
    setOnUnauthorized(logout);
    loadProfile()
      .catch((error) => console.error('Gagal memuat sesi:', error))
      .finally(() => setLoading(false));
    return () => setOnUnauthorized(() => {});
  }, [loadProfile, logout]);

  const login = useCallback(async (username, password) => {
    const { token } = await api('/auth/login', {
      method: 'POST',
      body: { username, password },
    });
    tokenStore.set(token);
    await loadProfile();
  }, [loadProfile]);

  const register = useCallback(async (username, password) => {
    await api('/auth/register', {
      method: 'POST',
      body: { username, password },
    });
    await login(username, password);
  }, [login]);

  const value = useMemo(() => ({
    user,
    loading,
    login,
    register,
    logout,
    punyaRole: (...roles) => Boolean(user && roles.includes(user.role)),
  }), [user, loading, login, register, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth harus digunakan di dalam AuthProvider');
  return context;
}
