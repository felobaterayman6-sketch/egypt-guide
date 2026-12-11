/* الموقع بقى مستضاف على Vercel من جذر الدومين.
   لو الصفحة دي بتتفتح من نسخة GitHub Pages القديمة (تحت /egypt-guide/)
   نحوّل الزائر للموقع الجديد بنفس المسار، عشان اللينكات القديمة تفضل شغالة. */
(function () {
  var NEW = 'https://egypt-guide-five.vercel.app';
  var p = location.pathname || '/';
  if (p === '/egypt-guide' || p === '/egypt-guide/') {
    location.replace(NEW + '/' + location.search + location.hash);
    return;
  }
  if (p.indexOf('/egypt-guide/') === 0) {
    location.replace(NEW + p.slice('/egypt-guide'.length) + location.search + location.hash);
  }
})();
