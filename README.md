# اكتشف مصر — موقع الإرشاد السياحي في مصر

دليل سياحي بالعربي (واجهة من اليمين لليسار) عن مصر: المحافظات والمدن، المعالم التاريخية والثقافية والدينية، الأكل الشعبي، دليل المحافظات على الخريطة، والبحث، وخطة رحلة ومفضلة تتحفظ على حساب الزائر.

الموقع الحي: https://egypt-guide-five.vercel.app

## كيف المشروع مبني

| الجزء | التقنية | مكانه |
|---|---|---|
| الواجهة | React 18 + Vite (مجلد `webapp/`) | Vercel |
| الصفحات الثابتة و`sitemap.xml` و`robots.txt` | سكربتات Node بتتشغّل وقت البناء | Vercel |
| المحتوى (محافظات، مدن، معالم) | ملفات JSON في `data/` | داخل الريبو |
| الحسابات والمفضلة | Express + MongoDB (مجلد `api/`) | Railway |

الواجهة بتقرا المحتوى من ملفات `data/` مباشرة، وبتكلّم الـ API للحسابات وحفظ الرحلة والمفضلة فقط.

## التشغيل محليًا

### الواجهة والصفحات (بناء كامل)

```bash
node scripts/build-site.mjs
```

السكربت بيثبّت اعتماديات `webapp/` بنفسه، ويبني الواجهة، وينسخ الملفات الثابتة، ويولّد صفحة لكل مسار مع `sitemap.xml` و`robots.txt`، والناتج في مجلد `dist/`. قدّم `dist/` من جذر أي خادم ثابت، مثلًا:

```bash
cd dist && python3 -m http.server 8000
```

ثم افتح http://localhost:8000

متغيّرات اختيارية وقت البناء:

- `SITE_ORIGIN`: دومين الموقع الحقيقي، بيتحط في canonical و`sitemap.xml` و`robots.txt` (لو مش متظبط بيستخدم `https://egypt-guide.vercel.app`).
- `VITE_API_BASE`: عنوان الـ API.

### الـ API (الحسابات والمفضلة)

```bash
cd api
npm install
MONGODB_URI="..." ALLOWED_ORIGIN="http://localhost:8000" npm start
```

متغيّرات البيئة:

| المتغيّر | الوصف |
|---|---|
| `MONGODB_URI` | رابط الاتصال بقاعدة MongoDB (مطلوب، الخدمة بتقف من غيره) |
| `DB_NAME` | اسم قاعدة البيانات، الافتراضي `egypt_guide` |
| `ALLOWED_ORIGIN` | الدومينات المسموح لها تكلّم الـ API (CORS)، مفصولة بفاصلة وبدون `/` في الآخر |
| `PORT` | المنفذ، الافتراضي `3000` |

> مهم: لو `ALLOWED_ORIGIN` مش فيه دومين الموقع، تسجيل الدخول والمفضلة مش هيشتغلوا من المتصفح. القيمة الافتراضية في الكود هي رابط GitHub Pages القديم بس.

المسارات:

| المسار | الوظيفة |
|---|---|
| `GET /api/health` | فحص إن الخدمة شغالة |
| `POST /api/auth/register` | إنشاء حساب (الاسم، البريد، الموبايل، كلمة مرور 8 أحرف على الأقل) |
| `POST /api/auth/login` | تسجيل الدخول |
| `GET /api/auth/me` | بيانات المستخدم الحالي |
| `POST /api/auth/logout` | تسجيل الخروج |
| `GET /api/me/lists` و`PUT /api/me/lists` | قراءة وحفظ المفضلة وخطة الرحلة (حتى 200 عنصر) |

## النشر على Vercel

الإعدادات مكتوبة في `vercel.json`:

- Build Command: `node scripts/build-site.mjs`
- Output Directory: `dist`
- Framework Preset: Other

متغيّرات البيئة في Vercel (بيئة Production):

- `VITE_API_BASE`: عنوان الـ API على Railway.
- `SITE_ORIGIN`: دومين الموقع، مثلًا `https://egypt-guide-five.vercel.app`.

أي push على فرع `main` بيعمل نشر على الإنتاج. باقي الفروع بتتنشر كمعاينة (Preview)، والمتغيّرات دي مش بتتطبّق عليها غير لو اتضافت لبيئة Preview كمان.

الروابط القديمة `/egypt-guide/*` بتتحوّل تحويل دائم (308) للمسارات الجديدة.

`vercel.json` فيه كمان هيدرات أمان على كل الصفحات: `Content-Security-Policy` و`X-Frame-Options` و`Referrer-Policy` و`X-Content-Type-Options`. لو الـ API اتنقل لعنوان جديد، لازم يتحدّث في `connect-src` جوه سياسة CSP.

## هيكل المشروع

```
webapp/            واجهة React (Vite): الصفحات في src/pages والـ API client في src/api.js
api/               خدمة Express للحسابات والمفضلة (server.js)
data/              محتوى الموقع بصيغة JSON
  site.json          إعدادات الموقع والقايمة والنصوص
  index.json         فهرس المدن والمعالم
  cities/ landmarks/ ملف JSON لكل مدينة ومعلم
  governorates/      بيانات التقسيم الإداري، ملف لكل محافظة
  image_credits.md   مصادر الصور وتراخيصها
assets/images/     الصور (WebP)، منها صور المحافظات والمعالم
css/ fonts/        التنسيقات والخطوط
scripts/
  build-site.mjs     بناء الموقع كامل في dist/
  gen-pages.mjs      توليد صفحة HTML لكل مسار + sitemap + robots
tools/validate.js  فحص سلامة ملفات البيانات
legacy/            النسخة القديمة (HTML/JS بدون React)، لسه بتتنسخ مع البناء
vercel.json        إعدادات النشر والتحويلات والهيدرات
```

ملفات HTML في جذر الريبو (`cities.html` و`city.html` وغيرها) ومجلدات زي `city/` و`landmark/` و`explorer/` هي مخرجات صفحات ثابتة مولّدة، والأرجح من `scripts/gen-pages.mjs` من أيام النشر على GitHub Pages. المبنى الفعلي على Vercel بيتولّد جديد في `dist/` وقت كل بناء.

## فحص البيانات

```bash
node tools/validate.js
```

بيفحص ملفات `data/` ويطلّع عدد الأخطاء والتحذيرات. شغّله قبل أي push فيه تعديل على المحتوى.

## الأمان

- لا ترفع أي ملف فيه كلمات مرور أو مفاتيح (راجع `.gitignore`). `MONGODB_URI` بيتحط كمتغيّر بيئة على Railway بس.
- كلمات المرور بتتخزّن مشفّرة بـ bcrypt، وفيه حد للمحاولات: 10 محاولات في الدقيقة لكل IP على مسارات الحسابات، وقفل مؤقت للحساب 15 دقيقة بعد 5 محاولات فاشلة.
- الجلسات صلاحيتها 14 يوم، والتوكن بيتحفظ في `localStorage` على جهاز الزائر.
- الـ API بيقبل الطلبات من المتصفح للدومينات الموجودة في `ALLOWED_ORIGIN` بس.

## مصادر البيانات والصور

- التقسيم الإداري: [Open Admin Data — Egypt Administrative Divisions](https://github.com/open-admin-data/egypt-administrative-divisions) (رخصة CC-BY-4.0).
- مصادر صور المعالم وحقوقها في `data/image_credits.md` و`data/site_image_sources.json`.
- المعالم اللي ملهاش صورة فوتوغرافية موثّقة الترخيص عليها رسم توضيحي موسوم بوضوح (التفاصيل في `data/missing_images_report.json`).
