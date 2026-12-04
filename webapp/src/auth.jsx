import { createContext, useContext, useEffect, useState } from 'react';
import { api, getToken, setToken } from './api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(!!getToken());

  useEffect(() => {
    if (!getToken()) { setLoading(false); return; }
    let alive = true;
    api.me()
      .then(d => { if (alive) setUser(d.user); })
      .catch(() => { setToken(''); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);

  const afterAuth = d => { setToken(d.token); setUser(d.user); return d.user; };

  const value = {
    user, loading,
    register: body => api.register(body).then(afterAuth),
    login: body => api.login(body).then(afterAuth),
    logout: async () => {
      try { await api.logout(); } catch {}
      setToken(''); setUser(null);
    }
  };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext) || { user: null, loading: false };
