// التشغيل من مجلد المشروع:  node tools/validate.js
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const read = p => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'));
let errors = 0, warns = 0;
const err = m => { console.log('✗ ' + m); errors++; };
const warn = m => { console.log('! ' + m); warns++; };
const checkImg = (src, where) => { if (src && !fs.existsSync(path.join(root, src))) warn(`صورة غير موجودة: ${src} (${where})`); };

const site = read('data/site.json'), index = read('data/index.json');
checkImg(site.hero.image, 'hero');
const cities = {}, lms = {};
for (const id of index.cities) {
  try { const c = read(`data/cities/${id}.json`); if (c.id !== id) err(`id لا يطابق اسم الملف: cities/${id}`); cities[id] = c;
    checkImg(c.image, id); (c.foods || []).forEach(f => checkImg(f.image, id + ' food')); (c.images || []).forEach(i => checkImg(i.src, id));
  } catch (e) { err(`cities/${id}.json: ${e.message}`); }
}
for (const id of index.landmarks) {
  try { const l = read(`data/landmarks/${id}.json`); if (l.id !== id) err(`id لا يطابق اسم الملف: landmarks/${id}`); lms[id] = l;
    if (!cities[l.city]) err(`${id}: المدينة "${l.city}" غير موجودة في index.json`);
    (l.types || []).forEach(t => { if (!site.types[t]) err(`${id}: نوع غير معرّف "${t}"`); });
    ['name', 'summary', 'built', 'builder', 'importance'].forEach(k => { if (!l[k]) warn(`${id}: الحقل "${k}" فارغ`); });
    checkImg(l.image, id); (l.images || []).forEach(i => checkImg(i.src, id));
  } catch (e) { err(`landmarks/${id}.json: ${e.message}`); }
}
for (const f of fs.readdirSync(path.join(root, 'data/landmarks'))) if (!index.landmarks.includes(f.replace('.json', ''))) warn(`ملف غير مُدرج في index.json: landmarks/${f}`);
for (const f of fs.readdirSync(path.join(root, 'data/cities'))) if (!index.cities.includes(f.replace('.json', ''))) warn(`ملف غير مُدرج في index.json: cities/${f}`);
console.log(`\nالأخطاء: ${errors} — التحذيرات: ${warns}`);
process.exit(errors ? 1 : 0);