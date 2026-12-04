/* تحويل روابط الصفحات القديمة إلى المسارات الجديدة في نسخة React.
   الصفحات القديمة نفسها محفوظة كما هي في مجلد legacy/. */
(function () {
  var file = location.pathname.split('/').pop() || 'index.html';
  var p = new URLSearchParams(location.search);
  var base = location.pathname.replace(/[^/]*$/, '');
  var target = '';

  if (file === 'city.html') {
    var unit = p.get('unit') || p.get('local');
    if (unit) target = 'explorer/' + encodeURIComponent(String(unit).slice(0, 4).toLowerCase());
    else if (p.get('id')) target = 'city/' + encodeURIComponent(p.get('id'));
    else target = 'cities';
  } else if (file === 'landmark.html') {
    target = p.get('id') ? 'landmark/' + encodeURIComponent(p.get('id')) : 'landmarks';
  } else {
    target = { 'cities.html': 'cities', 'landmarks.html': 'landmarks', 'atlas.html': 'atlas',
               'search.html': 'search', 'trip.html': 'trip', 'login.html': '' }[file] || '';
    var qs = new URLSearchParams();
    ['q', 'type', 'governorate', 'search', 'category', 'status'].forEach(function (k) {
      if (p.get(k)) qs.set(k, p.get(k));
    });
    var s = qs.toString();
    if (s) target += '?' + s;
  }

  location.replace(base + '#' + '/' + target);
})();
