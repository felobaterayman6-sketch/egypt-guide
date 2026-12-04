// المسارات: التطبيق منشور داخل react/ ويقرأ نفس ملفات data و assets من جذر الموقع
const BASE = import.meta.env.BASE_URL;
export const SITE_BASE = BASE.replace(/react\/$/, '');
export const asset = p => (p ? SITE_BASE + String(p).replace(/^\//, '') : '');
/* نسخة مصغّرة من الصورة: 480 و900 بكسل لعرض الكروت على الهاتف */
export const thumb = (p, w = 480) => String(p).replace(/\.webp$/i, `@${w}.webp`);
export const hasThumbs = p => /\.webp$/i.test(String(p || ''));
// روابط حقيقية بدل الهاش: link('city','/giza') → /egypt-guide/city/giza
export const link = (page = '', params = '') => SITE_BASE + String(page).replace(/^\/+/, '') + params;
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
export const byId = folder => ids => Promise.all(
  toArray(ids).map(id => getJSON(`data/${folder}/${id}.json`).catch(() => null))
).then(list => list.filter(Boolean));

export async function loadAll() {
  const [site, index] = await Promise.all([getJSON('data/site.json'), getJSON('data/index.json')]);
  const [cities, landmarks] = await Promise.all([byId('cities')(index.cities), byId('landmarks')(index.landmarks)]);
  return { site, index, cities, landmarks };
}

export const mapUrl = q => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q + ', Egypt')}`;

/* تطبيع الاسم العربي للمقارنة بين سجلات المعالم وأسماء الوحدات الإدارية */
export function normalizeName(value) {
  return String(value || '').normalize('NFKC')
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '').replace(/[إأآٱ]/g, 'ا').replace(/ى/g, 'ي')
    .toLocaleLowerCase('ar').replace(/\s+/g, ' ').trim();
}

/* ملفات الكتالوج والصور والتقسيمات، محمّلة مرة واحدة */
export const loadCatalog = () => Promise.all([
  getJSON('data/egypt_tourist_attractions_part1.json'),
  getJSON('data/religious_additions.json'),
  getJSON('data/governorate_images.json')
]).then(([catalog, additions, media]) => ({ catalog, additions: toArray(additions), media }));

export const loadDivisions = () => getJSON('data/governorates/index.json');

export const loadGovernorate = id => {
  const key = String(id || '').slice(0, 4).toLowerCase();
  return /^[a-z0-9]+$/.test(key) ? getJSON(`data/governorates/${key}.json`) : Promise.reject(new Error('معرّف غير صالح'));
};

/* خريطة صور المعالم: "المحافظة|اسم المعلم" */
export function imageMap(media) {
  const map = new Map();
  for (const g of toArray(media?.governorates)) for (const item of toArray(g.landmarks)) map.set(`${g.name}|${item.name}`, item);
  return map;
}
