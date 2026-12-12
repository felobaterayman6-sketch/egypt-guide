/* عميل الـ API: كل الطلبات إلى خدمة الحسابات، والتوكن محفوظ في المتصفح */
const BASE = (import.meta.env.VITE_API_BASE || '').replace(/\/$/, '');
const TOKEN_KEY = 'eg_token';

export const getToken = () => {
  try { return localStorage.getItem(TOKEN_KEY) || ''; } catch { return ''; }
};
export const setToken = t => {
  try { t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY); } catch {}
};

async function request(path, { method = 'GET', body, auth = false } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (auth) {
    const t = getToken();
    if (t) headers.Authorization = `Bearer ${t}`;
  }
  let res;
  try {
    res = await fetch(BASE + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  } catch {
    throw new Error('تعذّر الوصول للسيرفر. راجع اتصالك بالإنترنت وجرّب تاني.');
  }
  let data = {};
  try { data = await res.json(); } catch {}
  if (!res.ok) throw new Error(data.error || 'حصل خطأ غير متوقع. جرّب تاني.');
  return data;
}

export const api = {
  register: body => request('/api/auth/register', { method: 'POST', body }),
  login: body => request('/api/auth/login', { method: 'POST', body }),
  forgot: body => request('/api/auth/forgot', { method: 'POST', body }),
  reset: body => request('/api/auth/reset', { method: 'POST', body }),
  me: () => request('/api/auth/me', { auth: true }),
  logout: () => request('/api/auth/logout', { method: 'POST', auth: true }),
  getLists: () => request('/api/me/lists', { auth: true }),
  saveLists: body => request('/api/me/lists', { method: 'PUT', body, auth: true })
};
