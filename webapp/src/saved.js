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
export const minutesText = m => {
  const total = Math.max(0, Number(m) || 0), h = Math.floor(total / 60), r = total % 60;
  const ht = h === 1 ? 'ساعة' : h === 2 ? 'ساعتان' : `${h} ساعات`;
  const mt = r === 1 ? 'دقيقة' : r === 2 ? 'دقيقتان' : `${r} دقيقة`;
  return h ? `${ht}${r ? ` و${mt}` : ''}` : mt;
};
