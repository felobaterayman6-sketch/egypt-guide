'use strict';
(async function () {
  const app = document.getElementById('app');
  try {
    const [site, data, media, additions] = await Promise.all([
      getJSON('data/site.json'),
      getJSON('data/egypt_tourist_attractions_part1.json'),
      getJSON('data/governorate_images.json'),
      getJSON('data/religious_additions.json')
    ]);
    renderLayout(site);
    document.title = 'دليل معالم المحافظات | ' + site.name;
    const sourceRecords = Array.isArray(data.landmarks) ? data.landmarks : [];
    const records = [...sourceRecords, ...(Array.isArray(additions) ? additions : [])];
    const govNames = (data.governorates || []).map(g => g.name);
    const govMedia = new Map((media.governorates || []).map(g => [g.name, g]));
    const imageMap = new Map();
    for (const g of (media.governorates || [])) for (const item of (g.landmarks || [])) imageMap.set(`${g.name}|${item.name}`, item);
    const escList = v => (Array.isArray(v) ? v : []).map(esc).join('، ');
    const visitValues = [...new Set(records.map(x => x.visit_status || 'غير معلوم'))];
    app.innerHTML = `<div class="container">
      <div class="page-head"><h1>${esc(data.title || 'دليل معالم المحافظات')}</h1>
      <p>${esc(data.scope_note || '')}</p>
      <p>يشمل الدليل ${esc(data.governorate_count)} محافظة و${records.length} سجلًا: ${sourceRecords.length} سجلًا من الملف الأساسي و${additions.length} إضافة دينية موثقة. الأعداد تصف محتوى الدليل الحالي ولا تعني حصر جميع معالم مصر.</p></div>
      <div class="atlas-filters">
        <label>المحافظة <select id="atlas-governorate"><option value="">كل المحافظات</option>${govNames.map(n => `<option value="${esc(n)}">${esc(n)}</option>`).join('')}</select></label>
        <label>التصنيف <select id="atlas-category"><option value="">كل التصنيفات</option>${(data.categories || []).map(n => `<option value="${esc(n)}">${esc(n)}</option>`).join('')}</select></label>
        <label>حالة الزيارة <select id="atlas-visit-status"><option value="">كل الحالات</option>${visitValues.map(n => `<option value="${esc(n)}">${esc(n)}</option>`).join('')}</select></label>
        <label class="atlas-search-label">بحث <input id="atlas-search" type="search" placeholder="اسم معلم أو مكان"></label>
      </div>
      <section class="atlas-map-panel" aria-labelledby="atlas-map-heading">
        <div class="atlas-map-heading"><div><h2 id="atlas-map-heading">خريطة دليل المعالم</h2><p id="atlas-map-caption">تتغير الخريطة مع المحافظة أو المعلم المحدد. راجع نتيجة البحث على الخريطة قبل الزيارة.</p></div></div>
        <div class="atlas-map-frame"><iframe id="atlas-map" title="خريطة نتائج المعالم السياحية في مصر" loading="lazy" referrerpolicy="no-referrer" src="https://maps.google.com/maps?q=Egypt%20tourist%20attractions&amp;output=embed"></iframe></div>
      </section>
      <div id="atlas-governorate-logo"></div><div id="atlas-results" aria-live="polite"></div>
    </div>`;
    const govSelect = document.getElementById('atlas-governorate');
    const catSelect = document.getElementById('atlas-category');
    const visitSelect = document.getElementById('atlas-visit-status');
    const search = document.getElementById('atlas-search');
    const results = document.getElementById('atlas-results');
    const logoBox = document.getElementById('atlas-governorate-logo');
    const mapFrame = document.getElementById('atlas-map');
    const mapCaption = document.getElementById('atlas-map-caption');
    const mapEmbed = query => `https://maps.google.com/maps?q=${encodeURIComponent(query)}&output=embed`;
    let mappedGovernorate = null;
    const normalizeSearch = value => String(value || '').normalize('NFKC')
      .replace(/[\u064B-\u065F\u0670ـ]/g, '').replace(/[إأآٱ]/g, 'ا').replace(/ى/g, 'ي')
      .toLocaleLowerCase('ar').replace(/\s+/g, ' ').trim();
    function render() {
      const q = normalizeSearch(search.value);
      const gov = govSelect.value, cat = catSelect.value, visit = visitSelect.value;
      const selected = gov ? govMedia.get(gov) : null;
      logoBox.innerHTML = selected ? (selected.logo
        ? `<div class="atlas-gov-banner">${imgTag(selected.logo, selected.logo_alt)}<b>${esc(selected.name)}</b></div>`
        : `<p class="atlas-note">لا يتوفر شعار موثق للمحافظة في ملف الصور حاليًا.</p>`) : '';
      const filtered = records.filter(x => (!gov || x.governorate === gov) &&
        (!cat || (x.categories || []).includes(cat)) &&
        (!visit || (x.visit_status || 'غير معلوم') === visit) &&
        (!q || normalizeSearch(`${x.name} ${x.governorate} ${x.location} ${x.summary || ''} ${(x.facts || []).join(' ')}`).includes(q)));
      if (gov !== mappedGovernorate) {
        mappedGovernorate = gov;
        const defaultMapQuery = gov ? `معالم سياحية ${gov}, Egypt` : 'Egypt tourist attractions';
        mapFrame.src = mapEmbed(defaultMapQuery);
        mapCaption.textContent = gov
          ? `عرض بحث خريطة لمحافظة ${gov}. قد تختلف نتيجة الخريطة عن حدود السجل الإداري.`
          : 'خريطة عامة لمصر. اختر «اعرضه في الخريطة» بجوار معلم لعرض نتيجة بحثه.';
      }
      results.innerHTML = `<p class="atlas-count">عدد النتائج: ${filtered.length} من ${records.length} سجلًا مدرجًا في الدليل الحالي.</p>` +
        (filtered.length ? filtered.map(x => {
          const pic = imageMap.get(`${x.governorate}|${x.name}`);
          const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${x.name}, ${x.location || ''}, ${x.governorate}, Egypt`)}`;
          const mapQuery = `${x.name}, ${x.location || ''}, ${x.governorate}, Egypt`;
          const visitDate = x.last_verified || x.last_updated || '';
          const saveId = `${x.governorate}:${x.name}`;
          const pics = pic && Array.isArray(pic.images) && pic.images.length
            ? pic.images : (pic && pic.image ? [{ image: pic.image, alt: pic.alt }] : []);
          const photo = pics.length
            ? `<div class="atlas-photo-grid">${pics.map(item => `<div class="atlas-photo">${imgTag(item.image, item.alt)}</div>`).join('')}</div>`
            : `<div class="atlas-photo atlas-no-photo">لا تتوفر صورة موثقة</div>`;
          const photoNotice = pic?.image_type === 'illustration'
            ? '<p class="atlas-note">رسم توضيحي أصلي، وليس صورة فوتوغرافية للموقع.</p>' : '';
          return `<article class="atlas-card">${photo}${photoNotice}
          <div class="atlas-card-head"><h2>${esc(x.name)}</h2><span class="atlas-gov">${esc(x.governorate)}</span></div>
          <p><b>الموقع:</b> ${esc(x.location || 'غير محدد')}</p>
          <p><b>التصنيف:</b> ${escList(x.categories)}</p>
          ${x.summary ? `<p><b>نبذة:</b> ${esc(x.summary)}</p>` : ''}
          ${Array.isArray(x.facts) && x.facts.length ? `<ul class="plain">${x.facts.map(f => `<li>${esc(f)}</li>`).join('')}</ul>` : ''}
          <p><b>حالة الزيارة:</b> ${esc(x.visit_status || 'غير معلوم')}</p>
          ${x.visit_note ? `<p class="atlas-note">${esc(x.visit_note)}</p>` : ''}
          ${visitDate ? `<p class="atlas-note">آخر تحقق مسجل: ${esc(visitDate)}</p>` : ''}
          <div class="atlas-actions">${favoriteButton({ type: 'catalog', id: saveId, name: x.name, governorate: x.governorate, url: `atlas.html?governorate=${encodeURIComponent(x.governorate)}&search=${encodeURIComponent(x.name)}`, mapUrl, image: pic?.image || '' })}<button type="button" class="map-link atlas-map-select" data-atlas-map data-map-query="${esc(encodeURIComponent(mapQuery))}">اعرضه في الخريطة</button><a class="map-link" href="${mapUrl}" target="_blank" rel="noopener noreferrer">افتح خرائط Google</a></div>
          ${safeUrl(x.source_url) ? `<p><a href="${esc(safeUrl(x.source_url))}" target="_blank" rel="noopener noreferrer">${esc(x.source_title || 'مصدر المعلومات')}</a></p>` : ''}
        </article>`;
        }).join('') : '<p class="notice">لا توجد نتائج مطابقة.</p>');
      syncFavoriteButtons(app);
    }
    govSelect.addEventListener('change', render);
    catSelect.addEventListener('change', render);
    visitSelect.addEventListener('change', render);
    search.addEventListener('input', render);
    results.addEventListener('click', event => {
      const button = event.target.closest('[data-atlas-map]');
      if (!button) return;
      try {
        const query = decodeURIComponent(button.dataset.mapQuery || '');
        mapFrame.src = mapEmbed(query);
        mapCaption.textContent = `نتيجة خريطة مقترحة: ${query}. راجع الموقع قبل الزيارة.`;
      } catch { mapCaption.textContent = 'تعذّر تحديد بحث الخريطة لهذا السجل.'; }
    });
    const requestedGovernorate = new URLSearchParams(location.search).get('governorate');
    if (govNames.includes(requestedGovernorate)) govSelect.value = requestedGovernorate;
    const requestedSearch = new URLSearchParams(location.search).get('search');
    if (requestedSearch) search.value = requestedSearch;
    bindSavedPlaces(app);
    render();
  } catch (err) {
    console.error(err);
    app.innerHTML = '<div class="container"><p class="notice">تعذّر تحميل دليل المحافظات أو ملف الصور. تأكد من وجود ملفاتهما داخل مجلد data.</p></div>';
  }
})();
