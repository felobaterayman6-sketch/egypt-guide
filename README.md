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

## مصادر البيانات والصور

- التقسيم الإداري: [Open Admin Data — Egypt Administrative Divisions](https://github.com/open-admin-data/egypt-administrative-divisions) (رخصة CC-BY-4.0).
- مصادر صور المعالم وحقوقها في `data/image_credits.md` و`data/site_image_sources.json`.
