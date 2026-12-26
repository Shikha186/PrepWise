import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../api/client';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('pw_token')));

  const logout = useCallback(() => {
    localStorage.removeItem('pw_token');
    setUser(null);
  }, []);

  // Re-fetch the user (used after buying credits or starting an interview).
  const refreshUser = useCallback(async () => {
    const { data } = await api.get('/auth/me');
    setUser(data.user);
    return data.user;
  }, []);

  // On first load, if a token exists, find out who it belongs to.
  useEffect(() => {
    if (!localStorage.getItem('pw_token')) return;
    refreshUser().catch(logout).finally(() => setLoading(false));
  }, [refreshUser, logout]);

  useEffect(() => {
    window.addEventListener('pw:logout', logout);
    return () => window.removeEventListener('pw:logout', logout);
  }, [logout]);

  const authenticate = async (path, payload) => {
    const { data } = await api.post(path, payload);
    localStorage.setItem('pw_token', data.token);
    setUser(data.user);yes
  };

  const value = {
    user,
    loading,
    login: (email, password) => authenticate('/auth/login', { email, password }),
    register: (name, email, password) => authenticate('/auth/register', { name, email, password }),
    logout,
    refreshUser,
  };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
