// خطة الرحلة: نفس مفتاح التخزين المستخدم في النسخة القديمة، فتبقى الخطة محفوظة
const KEY = 'egypt-guide-saved-places-v1';
export const getSaved = () => {
  try { const v = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(v) ? v : []; }
  catch { return []; }
};
export const setSaved = items => { try { localStorage.setItem(KEY, JSON.stringify(items)); } catch {} };
export const toggleSaved = record => {
  const items = getSaved();
  const i = items.findIndex(x => x.key === record.key);
  if (i >= 0) items.splice(i, 1); else items.push(record);
  setSaved(items);
  return items;
};
export const isSaved = key => getSaved().some(x => x.key === key);

/* ---- المفضلة والرحلة: مخزن واحد للواجهة ----
   مسجّل الدخول: القائمتان محفوظتان في قاعدة البيانات على حسابه.
   زائر بدون حساب: الرحلة على جهازه فقط، والمفضلة تحتاج تسجيل دخول. */
import { useSyncExternalStore } from 'react';
import { api } from './api.js';

let state = { user: false, favorites: [], trip: getSaved(), status: 'idle' };   // status: idle | saving | saved | error
const listeners = new Set();
const emit = next => { state = { ...state, ...next }; listeners.forEach(f => f()); };
export const useLists = () => useSyncExternalStore(f => { listeners.add(f); return () => listeners.delete(f); }, () => state);

let timer = null, version = 0;
function push() {
  clearTimeout(timer);
  emit({ status: 'saving' });
  const v = ++version;
  timer = setTimeout(async () => {
    try {
      await api.saveLists({ favorites: state.favorites, trip: state.trip });
      if (v === version) emit({ status: 'saved' });
    } catch { if (v === version) emit({ status: 'error' }); }
  }, 350);
}

const merge = (a, b) => { const seen = new Set(a.map(x => x.key)); return a.concat(b.filter(x => x && x.key && !seen.has(x.key))); };

export async function attachUser(user) {
  if (!user) {
    clearTimeout(timer); version++;
    emit({ user: false, favorites: [], trip: getSaved(), status: 'idle' });
    return;
  }
  const local = getSaved();
  emit({ user: true, status: 'saving' });
  try {
    const d = await api.getLists();
    const trip = merge(d.trip || [], local);
    emit({ user: true, favorites: d.favorites || [], trip, status: 'saved' });
    if (local.length) { setSaved([]); push(); }   // ما كان محفوظًا على الجهاز ينتقل إلى حسابه
  } catch { emit({ status: 'error' }); }
}

export const hasKey = (list, key) => list.some(x => x.key === key);
const flip = (list, rec) => hasKey(list, rec.key) ? list.filter(x => x.key !== rec.key) : [...list, rec];
export function toggleFavorite(rec) {
  if (!state.user) return false;
  emit({ favorites: flip(state.favorites, rec) }); push(); return true;
}
export function toggleTrip(rec) {
  const trip = flip(state.trip, rec);
  if (state.user) { emit({ trip }); push(); } else { setSaved(trip); emit({ trip }); }
}
export function replaceTrip(trip) {
  if (state.user) { emit({ trip }); push(); } else { setSaved(trip); emit({ trip }); }
}
export function removeFavorite(key) { emit({ favorites: state.favorites.filter(x => x.key !== key) }); push(); }
export const retrySave = () => push();
export const minutesText = m => {
  const total = Math.max(0, Number(m) || 0), h = Math.floor(total / 60), r = total % 60;
  const ht = h === 1 ? 'ساعة' : h === 2 ? 'ساعتان' : `${h} ساعات`;
  const mt = r === 1 ? 'دقيقة' : r === 2 ? 'دقيقتان' : `${r} دقيقة`;
  return h ? `${ht}${r ? ` و${mt}` : ''}` : mt;
};
