// يبني الموقع كامل (واجهة React + الصفحات الثابتة + sitemap) في مجلد dist،
// جاهز للاستضافة من جذر الدومين (Vercel) بدل المسار الفرعي /egypt-guide/.
// التشغيل: node scripts/build-site.mjs
// متغيّرات اختيارية: SITE_ORIGIN (دومين الموقع) و VITE_API_BASE (عنوان الـ API على Railway).
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const REPO = path.resolve('.');
const WEBAPP = path.join(REPO, 'webapp');
const DIST = path.join(REPO, 'dist');
const ORIGIN = (process.env.SITE_ORIGIN || 'https://egypt-guide.vercel.app').replace(/\/+$/, '');
const API_BASE = process.env.VITE_API_BASE || 'https://api-production-e6bfa7bd.up.railway.app';

const run = (cmd, args, opts = {}) => execFileSync(cmd, args, { stdio: 'inherit', ...opts });

// 1) اعتماديات الواجهة (مع devDependencies لأن vite منها)، وبعدها بناء React بمسارات من جذر الموقع
run('npm', ['ci', '--include=dev', '--no-audit', '--no-fund'], { cwd: WEBAPP });
run('npx', ['vite', 'build'], {
  cwd: WEBAPP,
  env: { ...process.env, SITE_BASE: '/', SITE_OUT: '../dist', SITE_ASSETS: 'react-assets', VITE_API_BASE: API_BASE }
});

// 2) الملفات الثابتة اللي بيقراها الموقع زي ما هي (تنسيقات، خطوط، صور، بيانات، النسخة القديمة)
for (const dir of ['css', 'fonts', 'assets', 'data', 'legacy']) {
  fs.cpSync(path.join(REPO, dir), path.join(DIST, dir), { recursive: true });
}
for (const file of ['404.html', 'redirect.js', 'redirect-host.js']) {
  fs.copyFileSync(path.join(REPO, file), path.join(DIST, file));
}

// 3) index.html بتاع الموقع، مع اسم ملف الجافاسكريبت اللي البناء طلعه
const bundles = fs.readdirSync(path.join(DIST, 'react-assets')).filter(f => /^index-.*\.js$/.test(f));
if (bundles.length !== 1) throw new Error(`expected one built bundle, found: ${bundles.join(', ') || 'none'}`);
let html = fs.readFileSync(path.join(REPO, 'index.html'), 'utf8');
const scriptRe = /(<script type="module" crossorigin src=")\/react-assets\/index-[^"]*\.js(")/;
if (!scriptRe.test(html)) throw new Error('index.html: مش لاقي وسم script بتاع الواجهة');
html = html
  .replace(scriptRe, `$1/react-assets/${bundles[0]}$2`)
  .replace(/(<link rel="canonical" href=")[^"]*(")/, `$1${ORIGIN}/$2`);
fs.writeFileSync(path.join(DIST, 'index.html'), html);

// 4) صفحة HTML لكل مسار + sitemap.xml + robots.txt
run('node', ['scripts/gen-pages.mjs'], {
  cwd: REPO,
  env: { ...process.env, SITE_ROOT: DIST, SITE_ORIGIN: ORIGIN }
});

const urls = fs.readFileSync(path.join(DIST, 'sitemap.xml'), 'utf8').match(/<loc>/g) || [];
console.log(`dist جاهز: ${urls.length} رابط في sitemap، والجذر ${ORIGIN}/`);
