# اكتشف مصر — موقع الإرشاد السياحي في مصر

موقع تعريفي ثابت (HTML + CSS + JavaScript، بدون خادم خلفي) عن السياحة في مصر:
المدن والمحافظات، المعالم التاريخية والثقافية والدينية، الأكل الشعبي، دليل المحافظات على الخريطة، وخطة رحلة تُحفظ على جهاز الزائر.

## التشغيل محليًا

الموقع يحتاج خادمًا محليًا (فتح الملفات مباشرة لا يعمل بسبب تحميل ملفات JSON):

```bash
python -m http.server 8000
```

ثم افتح: http://localhost:8000

## النشر على GitHub Pages

1. من صفحة الريبو: **Settings** ثم **Pages**.
2. في **Source** اختر **Deploy from a branch**.
3. اختر الفرع **main** والمجلد **/ (root)** ثم **Save**.
4. بعد دقائق يعمل الموقع على: `https://<اسم-المستخدم>.github.io/<اسم-الريبو>/`

ملاحظة: بعد تغيير اسم الريبو، حدّث الرابط في `robots.txt` و`sitemap.xml`.

## هيكل المشروع

```
index.html · cities.html · city.html · landmarks.html · landmark.html · atlas.html · search.html · trip.html · login.html
css/style.css          كل التنسيقات
js/core.js             أدوات مشتركة: التخطيط، التحميل، الأمان (esc/safeUrl)، الأماكن المحفوظة
js/pages.js            صفحات: الرئيسية، المدن، المدينة، المعالم، المعلم، خطة الرحلة
js/search.js           صفحة البحث
js/atlas.js            دليل المحافظات (خريطة + بطاقات)
data/                  محتوى الموقع بصيغة JSON
  site.json            إعدادات الموقع والقايمة والنصوص
  index.json           فهرس المدن والمعالم
  cities/ landmarks/   ملف JSON لكل مدينة ومعلم
  governorates/        بيانات التقسيم الإداري، ملف لكل محافظة + index.json
assets/images/         الصور (WebP)
tools/validate.js      فحص سلامة البيانات: node tools/validate.js
```

## الأمان

- لا ترفع أي ملفات فيها باسوردات أو مفاتيح (راجع `.gitignore`).
- كل الصفحات عليها سياسة Content-Security-Policy. التشديد الكامل (مثل `frame-ancestors`)
  يحتاج هيدر من الخادم؛ على GitHub Pages لا تتوفر هيدرات مخصصة، فالوسم الحالي هو المتاح.
- خطة الرحلة والأماكن المحفوظة تُخزَّن في `localStorage` على جهاز الزائر فقط، ولا تُرسَل لأي خادم.
- صفحة `login.html` واجهة تجريبية فقط، غير مربوطة بأي نظام حسابات.

## النشر على Vercel (من جذر الدومين)

الموقع بيت بنى في مجلد `dist` وبيت خدم من جذر الدومين بدل المسار `/egypt-guide/`.

إعدادات المشروع في Vercel (وهي مكتوبة كمان في `vercel.json`):

- Framework Preset: **Other**
- Build Command: `node scripts/build-site.mjs`
- Output Directory: `dist`
- Install Command: الافتراضي (السكربت بيثبّت اعتماديات `webapp` بنفسه)
- Environment Variables: `VITE_API_BASE` = `https://api-production-e6bfa7bd.up.railway.app`
  و `SITE_ORIGIN` = دومين الموقع الحقيقي (بيتحط في canonical و sitemap و robots؛
  لو مش متظبط بيستخدم `https://egypt-guide.vercel.app`)

بناء نسخة محلية: `node scripts/build-site.mjs` ثم قدّم مجلد `dist` من جذر السيرفر.

الروابط القديمة `/egypt-guide/*` بتتحوّل تحويل دائم (308) للمسارات الجديدة من `vercel.json`.

المشروع مربوط بمستودع GitHub على فرع `vercel-root-hosting`، فأي push على الفرع بيعمل نشر جديد على Vercel.

مهم: خدمة الحسابات على Railway بتقبل الطلبات من الأصل اللي في متغيّر `ALLOWED_ORIGIN` بس،
فلازم يتضاف دومين Vercel هناك وإلا تسجيل الدخول مش هيشتغل من الموقع الجديد.

## مصادر البيانات والصور

- التقسيم الإداري: [Open Admin Data — Egypt Administrative Divisions](https://github.com/open-admin-data/egypt-administrative-divisions) (رخصة CC-BY-4.0).
- مصادر صور المعالم وحقوقها في `data/image_credits.md` و`data/site_image_sources.json`.
