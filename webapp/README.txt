بناء الواجهة: VITE_API_BASE=https://api-production-e6bfa7bd.up.railway.app SITE_BASE=/egypt-guide/ SITE_OUT=../react-assets-tmp SITE_ASSETS=react-assets npx vite build
ثم انقل ملف js إلى react-assets/ وحدّث اسمه في index.html وشغّل node scripts/gen-pages.mjs
