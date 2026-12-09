import { createContext, useContext, useEffect, useState } from 'react';
import { api, getToken, setToken } from './api.js';
import { attachUser } from './saved.js';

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

  useEffect(() => { if (!loading) attachUser(user); }, [user, loading]);

  const afterAuth = d => { setToken(d.token); setUser(d.user); return d.user; };

  const value = {
    user, loading,
    /* التسجيل مش بيدخل تلقائيًا: السيرفر بيرد نفس الرد سواء الحساب جديد أو موجود،
       فمفيش توكن إلا من الدخول نفسه */
    register: body => api.register(body).then(d => (d && d.token ? afterAuth(d) : null)),
    login: body => api.login(body).then(afterAuth),
    logout: async () => {
      try { await api.logout(); } catch {}
      setToken(''); setUser(null);
    }
  };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext) || { user: null, loading: false };
