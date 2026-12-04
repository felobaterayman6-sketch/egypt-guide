'use strict';
(async function () {
  const app = document.getElementById('app');
  try {
    const [siteData, catalog, additions, divisions, media] = await Promise.all([
      loadAll(),
      getJSON('data/egypt_tourist_attractions_part1.json'),
      getJSON('data/religious_additions.json'),
      loadAllDivisions(),
      getJSON('data/governorate_images.json')
    ]);
    const site = siteData.site;
    renderLayout(site);
    document.title = `ابحث عن مكان | ${site.name}`;

    const imageMap = new Map();
    for (const governorate of (media.governorates || [])) {
      for (const item of (governorate.landmarks || [])) imageMap.set(`${governorate.name}|${item.name}`, item);
    }
    const records = [];
    const attractionKeys = new Set();
    const mapUrl = place => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${place.name}, ${place.location || ''}, ${place.governorate || ''}, Egypt`)}`;

    for (const item of [...(catalog.landmarks || []), ...(Array.isArray(additions) ? additions : [])]) {
      const key = `${item.governorate}|${item.name}`;
      if (attractionKeys.has(key)) continue;
      attractionKeys.add(key);
      const image = imageMap.get(`${item.governorate}|${item.name}`);
      records.push({
        kind: 'landmark', kindLabel: 'معلم سياحي', id: `${item.governorate}:${item.name}`,
        name: item.name, governorate: item.governorate, location: item.location || '',
        summary: item.summary || '', categories: toArray(item.categories), image: image?.image || '',
        imageType: image?.image_type || '', alt: image?.alt || item.name,
        url: `atlas.html?governorate=${encodeURIComponent(item.governorate)}&search=${encodeURIComponent(item.name)}`
      });
    }
    for (const city of siteData.cities) {
      records.push({ kind: 'city', kindLabel: 'صفحة مدينة', id: city.id, name: city.name,
        governorate: city.name, location: city.location || '', summary: city.summary || '',
        categories: [], image: city.image || '', alt: city.name, url: `city.html?id=${encodeURIComponent(city.id)}` });
    }

    const govRows = divisions.governorates || [];
    govRows.forEach((governorate, govIndex) => {
      records.push({ kind: 'governorate', kindLabel: 'محافظة', id: governorate.id,
        name: governorate.name, governorate: governorate.name, location: '',
        summary: 'افتح بطاقة المحافظة لاستكشاف الوحدات الإدارية والمعالم المسجلة.', categories: [], image: '',
        url: `cities.html#governorate-${govIndex}` });
      for (const unit of (governorate.units || [])) {
        records.push({ kind: 'unit', kindLabel: unit.type || 'وحدة إدارية', id: unit.id,
          name: unit.name, governorate: governorate.name, location: unit.name,
          summary: `وحدة إدارية مسجلة ضمن محافظة ${governorate.name}.`, categories: [], image: '',
          url: `city.html?unit=${encodeURIComponent(unit.id)}` });
        const localityKind = 'وحدة محلية مسجلة';
        for (const locality of (unit.settlements || [])) {
          records.push({ kind: 'settlement', kindLabel: localityKind, id: locality.id,
            name: locality.name, governorate: governorate.name, location: unit.name,
            summary: `وحدة محلية واردة ضمن ${unit.name} في محافظة ${governorate.name}.`, categories: [], image: '',
            url: `city.html?local=${encodeURIComponent(locality.id)}` });
        }
      }
    });

    const governorateNames = govRows.map(item => item.name);
    const categories = [...new Set(records.flatMap(item => item.categories))];
    app.innerHTML = `<div class="container search-page">
      <div class="page-head"><p class="eyebrow">دليل اكتشف مصر</p><h1>ابحث عن مكان</h1>
        <p>ابحث بالاسم بين المعالم السياحية والمدن والمحافظات والوحدات المحلية المسجلة.</p>
        <p class="scope-note">يعرض البحث السجلات الموجودة حاليًا في ملفات الموقع. ظهور اسم إداري لا يعني توفر نبذة سياحية موثقة عنه.</p>
      </div>
      <form id="site-search-form" class="search-panel" role="search" aria-label="خيارات البحث">
        <label for="site-search-query">اسم المعلم أو المدينة أو القرية</label>
        <input id="site-search-query" type="search" autocomplete="off" placeholder="مثال: أبو الهول، الأقصر، سيوة">
        <div class="search-filter-grid">
          <label for="site-search-governorate">المحافظة<select id="site-search-governorate"><option value="">كل المحافظات</option>${governorateNames.map(name => `<option value="${esc(name)}">${esc(name)}</option>`).join('')}</select></label>
          <label for="site-search-kind">نوع النتيجة<select id="site-search-kind"><option value="">كل الأنواع</option><option value="landmark">معلم سياحي</option><option value="city">صفحة مدينة</option><option value="governorate">محافظة</option><option value="unit">مركز أو قسم</option><option value="settlement">وحدة محلية</option></select></label>
          <label for="site-search-category">تصنيف المعلم<select id="site-search-category"><option value="">كل التصنيفات</option>${categories.map(name => `<option value="${esc(name)}">${esc(name)}</option>`).join('')}</select></label>
        </div>
        <button class="btn search-submit" type="submit">ابحث</button>
        <button class="search-reset" type="reset">مسح البحث والفلاتر</button>
      </form>
      <div id="site-search-count" class="search-count" aria-live="polite"></div>
      <div id="site-search-results" class="search-results" aria-live="polite"></div>
    </div>`;

    const queryInput = document.getElementById('site-search-query');
    const govSelect = document.getElementById('site-search-governorate');
    const kindSelect = document.getElementById('site-search-kind');
    const categorySelect = document.getElementById('site-search-category');
    const searchForm = document.getElementById('site-search-form');
    const count = document.getElementById('site-search-count');
    const results = document.getElementById('site-search-results');
    const normalize = value => String(value || '').normalize('NFKC')
      .replace(/[\u064B-\u065F\u0670ـ]/g, '').replace(/[إأآٱ]/g, 'ا').replace(/ى/g, 'ي')
      .toLocaleLowerCase('ar').replace(/\s+/g, ' ').trim();

    function render() {
      const query = normalize(queryInput.value);
      const governorate = govSelect.value, kind = kindSelect.value, category = categorySelect.value;
      const active = query.length >= 2 || governorate || kind || category;
      if (!active) {
        count.textContent = `${records.length.toLocaleString('ar-EG')} سجلًا قابلًا للبحث. اكتب حرفين على الأقل أو اختر فلترًا.`;
        results.innerHTML = '<p class="notice">ابدأ بكتابة اسم المكان، أو اختر محافظة أو نوعًا من الفلاتر.</p>';
        return;
      }
      if (query.length === 1) {
        count.textContent = 'أضف حرفًا آخر لتضييق نتائج البحث.';
        results.innerHTML = '';
        return;
      }
      const filtered = records.filter(item => {
        if (governorate && item.governorate !== governorate) return false;
        if (kind && item.kind !== kind) return false;
        if (category && !item.categories.includes(category)) return false;
        if (!query) return true;
        return normalize(`${item.name} ${item.governorate} ${item.location} ${item.summary} ${item.categories.join(' ')}`).includes(query);
      });
      filtered.sort((a, b) => {
        const aName = normalize(a.name), bName = normalize(b.name);
        const aScore = aName === query ? 0 : aName.startsWith(query) ? 1 : 2;
        const bScore = bName === query ? 0 : bName.startsWith(query) ? 1 : 2;
        return aScore - bScore || aName.localeCompare(bName, 'ar');
      });
      const shown = filtered.slice(0, 80);
      count.textContent = filtered.length
        ? `عُثر على ${filtered.length.toLocaleString('ar-EG')} نتيجة${filtered.length > shown.length ? `؛ تظهر أول ${shown.length.toLocaleString('ar-EG')}` : ''}.`
        : 'لا توجد نتائج مطابقة. جرّب كتابة جزء أقصر من الاسم أو تغيير الفلاتر.';
      results.innerHTML = shown.length ? shown.map(item => {
        const map = mapUrl(item);
        const savedType = item.kind === 'landmark' ? 'catalog' : item.kind === 'governorate' ? 'governorate' : ['unit', 'settlement'].includes(item.kind) ? 'administrative' : 'city';
        const badges = [item.kindLabel, ...item.categories].map(label => `<span class="badge">${esc(label)}</span>`).join('');
        return `<article class="search-result-card"><div class="search-result-photo">${imgTag(item.image, item.alt || item.name)}<span class="card-info">${esc([item.governorate, item.location].filter(Boolean).join(' · '))}</span></div>
          <div class="search-result-body"><div>${badges}</div><h2><a href="${esc(item.url)}">${esc(item.name)}</a></h2>
            <p class="search-result-location">${esc(item.governorate)}${item.location ? ` · ${esc(item.location)}` : ''}</p>
            <p>${esc(item.summary)}</p>${item.imageType === 'illustration' ? '<p class="catalog-note">رسم توضيحي أصلي، وليس صورة فوتوغرافية للمكان.</p>' : ''}<div class="search-result-actions"><a class="more" href="${esc(item.url)}">افتح الصفحة</a><a class="map-link" href="${esc(map)}" target="_blank" rel="noopener noreferrer">ابحث عنه على الخريطة</a>${favoriteButton({ type: savedType, id: item.id, name: item.name, governorate: item.governorate, url: item.url, image: item.image, mapUrl: map })}</div>
          </div></article>`;
      }).join('') : '<p class="notice">لا توجد نتائج مطابقة.</p>';
      syncFavoriteButtons(results);
    }

    queryInput.value = new URLSearchParams(location.search).get('q') || '';
    const requestedGovernorate = new URLSearchParams(location.search).get('governorate');
    if (governorateNames.includes(requestedGovernorate)) govSelect.value = requestedGovernorate;
    queryInput.addEventListener('input', render);
    searchForm.addEventListener('submit', event => { event.preventDefault(); render(); });
    searchForm.addEventListener('reset', () => setTimeout(render, 0));
    govSelect.addEventListener('change', render);
    kindSelect.addEventListener('change', render);
    categorySelect.addEventListener('change', render);
    bindSavedPlaces(app);
    render();
  } catch (error) {
    console.error(error);
    app.innerHTML = '<div class="container"><p class="notice">تعذّر تحميل بيانات البحث. تأكد من تشغيل الموقع عبر خادم محلي.</p></div>';
  }
})();
