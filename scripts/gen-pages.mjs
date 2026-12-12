// يبني صفحة HTML حقيقية لكل مسار في الموقع حتى يكون لكل محافظة ومعلم رابط خاص به
// التشغيل: node scripts/gen-pages.mjs
// SITE_ROOT: المجلد اللي فيه index.html والبيانات (افتراضيًا جذر الريبو، أو dist وقت البناء)
// SITE_ORIGIN: دومين الموقع في canonical و sitemap و robots
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(process.env.SITE_ROOT || '.');
const ORIGIN = (process.env.SITE_ORIGIN || 'https://egypt-guide.vercel.app').replace(/\/+$/, '');
const SITE = ORIGIN + '/';
const tpl = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

const readJSON = p => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const index = readJSON('data/index.json');

const routes = [];
const BAD = /(^|\/)(undefined|null|NaN)(\/|$)/;
const add = (route, title, desc) => routes.push({ route, title, desc });

add('cities', 'المدن والمحافظات | اكتشف مصر', 'قائمة محافظات مصر والمدن السياحية في كل محافظة، مع صفحات تفصيلية لكل مدينة ومعالمها.');
add('landmarks', 'المعالم السياحية | اكتشف مصر', 'أشهر المعالم السياحية في مصر: الأهرامات والمتاحف والمعابد والقلاع، بمعلومات تاريخية موثقة.');
add('atlas', 'دليل معالم المحافظات | اكتشف مصر', 'دليل معالم المحافظات المصرية: الوحدات الإدارية والمعالم المسجلة في كل محافظة.');
add('search', 'ابحث عن مكان | اكتشف مصر', 'ابحث في محافظات مصر ومدنها ومعالمها السياحية بالاسم أو بالكلمة.');
add('trip', 'رحلتي | اكتشف مصر', 'مفضلتك وخطة رحلتك في مصر: المحافظات والمعالم التي حفظتها، محفوظة على حسابك.');
add('login', 'تسجيل الدخول | اكتشف مصر', 'سجّل حسابًا في اكتشف مصر لحفظ بياناتك، والدخول بالبريد الإلكتروني أو رقم الموبايل.');
add('reset', 'استرجاع كلمة المرور | اكتشف مصر', 'استرجع كلمة مرور حسابك في اكتشف مصر برابط بيتبعت على بريدك الإلكتروني.');
add('explorer', 'استكشاف المحافظات | اكتشف مصر', 'استكشف محافظات مصر ووحداتها الإدارية ومعالمها.');

for (const id of index.cities || []) {
  const c = readJSON(`data/cities/${id}.json`);
  add(`city/${id}`, `${c.name} | اكتشف مصر`, (c.summary || '').slice(0, 158));
}
for (const id of index.landmarks || []) {
  const l = readJSON(`data/landmarks/${id}.json`);
  add(`landmark/${id}`, `${l.name} | اكتشف مصر`, (l.summary || '').slice(0, 158));
}
// index.json فهرس وليس محافظة (ليس له id)، ويُتجاهل أي ملف بلا id صالح حتى لا يظهر رابط undefined
for (const f of fs.readdirSync(path.join(ROOT, 'data/governorates')).filter(f => f.endsWith('.json') && f !== 'index.json')) {
  const g = readJSON(`data/governorates/${f}`);
  if (!g || typeof g.id !== 'string' || !g.id.trim()) { console.warn('skipped governorate file without id:', f); continue; }
  add(`explorer/${g.id}`, `محافظة ${g.name} | اكتشف مصر`,
    `محافظة ${g.name}: الوحدات الإدارية والمعالم السياحية المسجلة فيها، مع صفحات تفصيلية لكل معلم.`);
}

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function render({ route, title, desc }) {
  // التنسيقات والخطوط والصور بمسارات مطلقة من جذر الدومين،
  // وسكربت التحويل بياخد مسار نسبي عشان يشتغل على النسختين (Vercel والمسار الفرعي القديم)
  const up = '../'.repeat(route.split('/').length);
  let html = tpl
    .replace(/((?:href|src)=")(css\/|fonts\/|assets\/)/g, '$1/$2')
    .replace(/(src=")(redirect-host\.js")/g, `$1${up}$2`)
    .replace(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`)
    .replace(/(<meta name="description" content=")[^"]*(")/, `$1${esc(desc)}$2`)
    .replace(/(<link rel="canonical" href=")[^"]*(")/, `$1${SITE}${route}/$2`);
  return html;
}

let n = 0;
for (const r of routes) {
  const dir = path.join(ROOT, r.route);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), render(r));
  n++;
}

const bad = routes.filter(r => BAD.test(r.route));
if (bad.length) { console.error('bad routes:', bad.map(r => r.route)); process.exit(1); }
const urls = ['', ...routes.map(r => r.route + '/')];
const today = new Date().toISOString().slice(0, 10);
fs.writeFileSync(path.join(ROOT, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
  urls.map(u => `  <url><loc>${SITE}${u}</loc><lastmod>${today}</lastmod></url>`).join('\n') +
  `\n</urlset>\n`);

fs.writeFileSync(path.join(ROOT, 'robots.txt'),
  `User-agent: *\nAllow: /\n\nSitemap: ${SITE}sitemap.xml\n`);

console.log(`generated ${n} pages and sitemap with ${urls.length} urls for ${SITE}`);
