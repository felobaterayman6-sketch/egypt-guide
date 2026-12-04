// المسارات: التطبيق منشور داخل react/ ويقرأ نفس ملفات data و assets من جذر الموقع
const BASE = import.meta.env.BASE_URL;
export const SITE_BASE = BASE.replace(/react\/$/, '');
export const asset = p => (p ? SITE_BASE + String(p).replace(/^\//, '') : '');
export const link = (page, params = '') => `#/${page}${params}`;
export const oldPage = p => SITE_BASE + p;

const cache = new Map();
export function getJSON(path) {
  if (!cache.has(path)) {
    cache.set(path, fetch(SITE_BASE + path).then(r => {
      if (!r.ok) throw new Error('تعذّر تحميل ' + path);
      return r.json();
    }));
  }
  return cache.get(path);
}

export const toArray = v => (v == null || v === '' ? [] : Array.isArray(v) ? v : [v]);
const byId = folder => ids => Promise.all(
  toArray(ids).map(id => getJSON(`data/${folder}/${id}.json`).catch(() => null))
).then(list => list.filter(Boolean));

export async function loadAll() {
  const [site, index] = await Promise.all([getJSON('data/site.json'), getJSON('data/index.json')]);
  const [cities, landmarks] = await Promise.all([byId('cities')(index.cities), byId('landmarks')(index.landmarks)]);
  return { site, index, cities, landmarks };
}

export const mapUrl = q => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q + ', Egypt')}`;
