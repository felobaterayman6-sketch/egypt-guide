'use strict';
let UI = {};

const section = (title, inner, id) =>
  inner ? `<section class="section"${id ? ` id="${esc(id)}"` : ''}><h2>${esc(title)}</h2>${inner}</section>` : '';
const bullets = arr => toArray(arr).length
  ? `<ul class="plain">${toArray(arr).map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '';
const paras = v => toArray(v).map(t => `<p>${esc(t)}</p>`).join('');
const cityById = (d, id) => d.cities.find(c => c.id === id);

function landmarkCard(l, extraClass = '') {
  const info = [l.governorate, l.built, l.visit_status].filter(Boolean).slice(0, 2).map(esc).join(' · ');
  return `<article class="card${extraClass ? ` ${extraClass}` : ''}"><div class="thumb">${imgTag(l.image, l.name)}${info ? `<span class="card-info">${info}</span>` : ''}</div><div>
    <h3>${esc(l.name)}</h3><p>${esc(l.summary)}</p>
    <a class="more" href="landmark.html?id=${encodeURIComponent(l.id)}">${esc(UI.readMore)}</a>
    ${favoriteButton({ type: 'landmark', id: l.id, name: l.name, governorate: l.governorate || '', url: `landmark.html?id=${encodeURIComponent(l.id)}`, image: l.image, mapUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${l.name}, Egypt`)}` })}</div></article>`;
}
function cityCard(c, extraClass = '') {
  const bits = [
    toArray(c.images).length ? `${toArray(c.images).length} صور` : '',
    toArray(c.foods).length ? `${toArray(c.foods).length} أكلات` : '',
    toArray(c.history).length ? `${toArray(c.history).length} محطات تاريخية` : ''
  ].filter(Boolean).join(' · ');
  return `<article class="card${extraClass ? ` ${extraClass}` : ''}"><div class="thumb">${imgTag(c.image, c.name)}${bits ? `<span class="card-info">${esc(bits)}</span>` : ''}</div><div>
    <h3>${esc(c.name)}</h3><p>${esc(c.summary)}</p>
    <a class="more" href="city.html?id=${encodeURIComponent(c.id)}">${esc(UI.readMore)}</a>
    ${favoriteButton({ type: 'city', id: c.id, name: c.name, url: `city.html?id=${encodeURIComponent(c.id)}`, image: c.image, mapUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${c.name}, Egypt`)}` })}</div></article>`;
}
function foodCard(f) {
  const rows = [
    f.ingredients && `<p><b>${esc(UI.ingredients)}:</b> ${esc(toArray(f.ingredients).join('، '))}</p>`,
    f.origin && `<p><b>${esc(UI.origin)}:</b> ${esc(f.origin)}</p>`,
    f.famousIn && `<p><b>${esc(UI.famousIn)}:</b> ${esc(f.famousIn)}</p>`
  ].filter(Boolean).join('');
  return `<article class="card"><div class="thumb">${imgTag(f.image, f.name)}</div><div>
    <h3>${esc(f.name)}</h3><p>${esc(f.about)}</p>${rows}</div></article>`;
}
const gallery = items => toArray(items).length
  ? `<div class="gallery">${toArray(items).map(i =>
      `<figure><div class="ph">${imgTag(i.src, i.caption)}</div><figcaption>${esc(i.caption)}</figcaption></figure>`).join('')}</div>` : '';

/* ---------- الرئيسية ---------- */
/* المحافظات المعروضة على الرئيسية: 8 كروت في صفين (4 × 4) — عدّل الترتيب من هنا */
const HOME_CITY_IDS = ['cairo','giza','luxor','aswan','alexandria','red-sea','south-sinai','matruh'];
function renderHome({ site, cities, landmarks }) {
  const h = site.hero;
  const featured = landmarks.filter(l => l.featured);
  const byId = new Map(cities.map(c => [c.id, c]));
  const homeCities = HOME_CITY_IDS.map(id => byId.get(id)).filter(Boolean);
  return `
  <section class="hero">
    <img class="hero-image" src="${esc(h.image)}" alt="" aria-hidden="true" onerror="this.remove()">
    <div class="hero-content"><h1>${esc(h.title)}</h1><p>${esc(h.subtitle)}</p>
    <div class="hero-actions"><a class="btn" href="#cities">${esc(h.button)}</a><a class="btn hero-search-link" href="search.html">${esc(UI.searchButton || 'ابحث عن مكان')}</a></div></div>
  </section>
  <div class="container">
    ${section(UI.featured, `<div class="grid home-grid">${featured.map(l => landmarkCard(l, 'home-card')).join('')}</div>`)}
    ${section(UI.about, `<div class="prose">${paras(site.intro)}</div>`)}
    ${section(UI.citiesTitle, `<div class="grid home-grid home-grid-4">${homeCities.map(c => cityCard(c, 'home-card')).join('')}</div>
      <p class="home-cities-more"><a class="btn" href="cities.html">عرض كل المحافظات (${cities.length})</a></p>`, 'cities')}
  </div>`;
}

/* ---------- قائمة المعالم ---------- */
function renderLandmarks(d) {
  const { site, landmarks } = d;
  const type = param('type');
  if (['historical', 'cultural', 'religious'].includes(type) && d.catalog) {
    return renderCatalogPage(d, type);
  }
  const list = type ? landmarks.filter(l => toArray(l.types).includes(type)) : landmarks;
  const title = (type && site.types[type]) || UI.allLandmarks;
  document.title = title + ' | ' + site.name;
  const filters = [`<a href="landmarks.html"${!type ? ' class="active"' : ''}>${esc(UI.allTypes)}</a>`]
    .concat(Object.keys(site.types).map(k =>
      `<a href="landmarks.html?type=${encodeURIComponent(k)}"${k === type ? ' class="active"' : ''}>${esc(site.types[k])}</a>`)).join('');
  return `<div class="container"><div class="page-head"><h1>${esc(title)}</h1></div>
    <div class="filters">${filters}</div>
    ${list.length ? `<div class="grid">${list.map(landmarkCard).join('')}</div>` : `<p class="notice">${esc(UI.noItems)}</p>`}</div>`;
}

function renderCatalogPage(d, type) {
  const UI = d.site.ui;
  const category = { historical: 'تاريخي/أثري', cultural: 'ثقافي/تراثي', religious: 'ديني' }[type];
  const baseRecords = (d.catalog.landmarks || []).filter(x => toArray(x.categories).includes(category));
  const extraRecords = (d.religiousAdditions || []).filter(x => toArray(x.categories).includes(category));
  const records = [...baseRecords, ...extraRecords];
  const images = new Map();
  for (const gov of (d.media.governorates || [])) {
    for (const item of (gov.landmarks || [])) images.set(`${gov.name}|${item.name}`, item);
  }
  const detailedLinks = item => {
    const ids = [];
    if (item.name.includes('هضبة الجيزة')) ids.push('pyramids-of-giza', 'great-sphinx');
    if (item.name.includes('المتحف المصري الكبير')) ids.push('grand-egyptian-museum');
    if (item.name.includes('طيبة القديمة')) ids.push('karnak-temple', 'luxor-temple');
    return ids.map(id => d.landmarks.find(x => x.id === id)).filter(Boolean)
      .map(x => `<a class="more" href="landmark.html?id=${encodeURIComponent(x.id)}">تفاصيل ${esc(x.name)}</a>`).join(' ');
  };
  document.title = `${d.site.types[type]} | ${d.site.name}`;
  const cards = records.map(item => {
    const photo = images.get(`${item.governorate}|${item.name}`);
    const facts = toArray(item.facts).slice(0, 2);
    const links = detailedLinks(item);
    const source = safeUrl(item.source_url);
    const sourceLink = source
      ? `<a class="more source-link" href="${esc(source)}" target="_blank" rel="noopener noreferrer">${esc(item.source_title || 'مصدر المعلومات')}</a>` : '';
    const imageNotice = photo?.image_type === 'illustration'
      ? '<p class="catalog-note">رسم توضيحي أصلي؛ ليس صورة فوتوغرافية للمكان.</p>' : '';
    return `<article class="card catalog-card">
      <div class="thumb">${imgTag(photo && photo.image, photo ? photo.alt : item.name)}${[item.governorate, item.location].filter(Boolean).length ? `<span class="card-info">${esc([item.governorate, item.location].filter(Boolean).join(' · '))}</span>` : ''}</div>
      <div class="catalog-card-body"><span class="badge">${esc(item.governorate)}</span>
        <h2>${esc(item.name)}</h2>
        ${imageNotice}
        <p class="catalog-location">${esc(item.location || '')}</p>
        ${item.summary ? `<p>${esc(item.summary)}</p>` : ''}
        ${facts.length ? `<ul class="plain">${facts.map(f => `<li>${esc(f)}</li>`).join('')}</ul>` : ''}
        ${item.visit_status ? `<p class="catalog-status"><b>حالة الزيارة:</b> ${esc(item.visit_status)}</p>` : ''}
        ${item.visit_note ? `<p class="catalog-note">${esc(item.visit_note)}</p>` : ''}
        ${links ? `<div class="catalog-links">${links}</div>` : ''}
        ${sourceLink ? `<div class="catalog-links">${sourceLink}</div>` : ''}
      </div></article>`;
  }).join('');
  const description = type === 'historical'
    ? `يعرض هذا القسم ${baseRecords.length} سجلًا تاريخيًا من ملف المعالم، مرتبة حسب ترتيبها فيه.`
    : type === 'cultural'
      ? `يعرض هذا القسم ${baseRecords.length} سجلًا ثقافيًا من ملف المعالم حسب ترتيبه، بالإضافة إلى ${extraRecords.length} موقعًا دينيًا وتراثيًا موثقًا.`
      : `يعرض هذا القسم ${baseRecords.length} سجلًا دينيًا من الملف، بالإضافة إلى ${extraRecords.length} معلمًا دينيًا موثقًا من مصادر رسمية.`;
  return `<div class="container"><div class="page-head"><h1>${esc(d.site.types[type])}</h1>
    <p>${esc(description)}</p></div>
    ${records.length ? `<div class="grid catalog-grid">${cards}</div>` : `<p class="notice">${esc(UI.noItems)}</p>`}</div>`;
}

/* ---------- صفحة المدن والمحافظات ---------- */
function renderCities(d) {
  const { site, cities, landmarks } = d;
  const divisions = d.divisions || {};
  const governorates = toArray(divisions.governorates);
  const metadata = divisions.metadata || {};
  document.title = `${UI.citiesTitle} | ${site.name}`;
  const cityCards = cities.map(c => {
    const count = landmarks.filter(l => l.city === c.id).length;
    return `<article class="city-index-card">
      <a class="city-index-photo" href="city.html?id=${encodeURIComponent(c.id)}" data-modal-kind="city" data-city-id="${esc(c.id)}">${imgTag(c.image, c.name)}<span class="photo-info">${count} معالم لها صفحات · ${toArray(c.foods).length} أكلات · ${toArray(c.images).length} صور</span></a>
      <div class="city-index-body"><span class="badge">صفحة تفصيلية</span><h3>${esc(c.name)}</h3>
        <p>${esc(c.summary)}</p>
        <p class="city-index-meta">${count} معالم لها صفحات تفصيلية</p>
        <a class="btn city-index-link" href="city.html?id=${encodeURIComponent(c.id)}" data-modal-kind="city" data-city-id="${esc(c.id)}">استكشف ${esc(c.name)}</a>
        ${favoriteButton({ type: 'city', id: c.id, name: c.name, url: `city.html?id=${encodeURIComponent(c.id)}`, image: c.image, mapUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${c.name}, Egypt`)}` })}
      </div></article>`;
  }).join('');
  const governorateCards = governorates.map((g, index) => {
    const media = toArray(d.media?.governorates).find(item => item.name === g.name);
    const featured = toArray(media?.landmarks).find(item => item.image);
    const trigger = `data-modal-kind="governorate" data-gov-index="${index}"`;
    return `<article class="city-index-card governorate-index-card">
      <button type="button" class="city-index-photo governorate-index-photo" ${trigger} aria-label="فتح نافذة محافظة ${esc(g.name)}">
        <span class="governorate-photo-fallback">${esc(g.name)}</span>${featured ? imgTag(featured.image, featured.alt || featured.name) : ''}
        <span class="governorate-photo-caption">${featured ? `من معالم المحافظة: ${esc(featured.name)}` : 'دليل المحافظة'}</span>
      </button>
      <div class="city-index-body"><span class="badge">محافظة</span><h3>${esc(g.name)}</h3>
        <p>استكشف مراكز وأقسام ووحدات ${esc(g.name)} ومعالمها المسجلة في الدليل.</p>
        <p class="city-index-meta">${esc(g.unit_count)} وحدة إدارية · ${esc(g.settlement_count)} وحدة محلية</p>
        <button type="button" class="btn city-index-link" ${trigger}>استكشف ${esc(g.name)}</button>
        ${favoriteButton({ type: 'governorate', id: g.id, name: g.name, url: `cities.html#governorate-${index}`, mapUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${g.name}, Egypt`)}` })}
      </div></article>`;
  }).join('');
  return `<div class="container cities-index">
    <div class="page-head"><p class="eyebrow">دليل اكتشف مصر</p><h1>المدن والقرى حسب المحافظة</h1>
      <p>اختر محافظة لعرض صفحات تفصيلية لمراكزها وأقسامها ووحداتها المحلية. للنبذات السياحية والمعالم، تتوفر حاليًا صفحات موسعة للجيزة والأقصر.</p>
    </div>
    <section class="section" id="cities">
      <div class="section-heading"><div><h2>صفحات المدن السياحية</h2><p>تتوفر حاليًا نبذات سياحية موسعة للجيزة والأقصر، ولكل الوحدات الأخرى صفحات إدارية عبر قوائم المحافظات.</p></div><span class="section-count">${cities.length} مدن</span></div>
      ${cityCards ? `<div class="city-index-grid">${cityCards}</div>` : `<p class="notice">لا توجد صفحات مدن مضافة حاليًا.</p>`}
    </section>
    <section class="section" id="governorates">
      <div class="section-heading"><div><h2>محافظات مصر</h2><p>اضغط على بطاقة المحافظة لفتح نافذتها، ثم اختر مركزًا أو مدينة أو قرية.</p></div><span class="section-count">${governorates.length} محافظة</span></div>
      <p class="scope-note">تضم البيانات ${esc(metadata.administrative_unit_count)} مركزًا وقسمًا ووحدة إدارية و${esc(metadata.lower_level_unit_count)} وحدة في المستوى المحلي. ${esc(metadata.scope_note || '')}</p>
      <label class="division-search-label" for="division-search">ابحث عن محافظة أو مدينة أو قرية</label>
      <input id="division-search" class="division-search" type="search" placeholder="اكتب اسم المحافظة أو المركز أو القرية">
      <div id="division-search-results" class="division-search-results" aria-live="polite" hidden></div>
      <div id="division-governorates" class="city-index-grid governorate-index-grid">${governorateCards || `<p class="notice">تعذّر تحميل قائمة المحافظات.</p>`}</div>
      <p class="division-attribution">مصدر التقسيمات: <a href="${esc(metadata.source_url || '')}" target="_blank" rel="noopener noreferrer">${esc(metadata.source || 'قاعدة بيانات التقسيمات الإدارية')}</a>، بترخيص ${esc(metadata.license || '')}، وآخر تحديث للمصدر ${esc(metadata.source_updated || '')}. <a href="${esc(metadata.official_reference || '')}" target="_blank" rel="noopener noreferrer">مرجع الجهاز المركزي للتعبئة العامة والإحصاء</a> يوضح استخدام مستوى الشياخة/القرية.</p>
    </section>
    <dialog id="place-dialog" class="place-dialog" aria-labelledby="place-dialog-title">
      <div class="place-dialog-header"><h2 id="place-dialog-title"></h2><button type="button" class="place-dialog-close" data-dialog-close aria-label="إغلاق النافذة">×</button></div>
      <div class="place-dialog-content"></div>
    </dialog>
  </div>`;
}

function showPlaceDialog(d, trigger) {
  const dialog = document.getElementById('place-dialog');
  if (!dialog) return;
  const kind = trigger.dataset.modalKind;
  const govIndex = Number(trigger.dataset.govIndex);
  const governorate = toArray(d.divisions?.governorates)[govIndex];
  let title = '';
  let body = '';

  if (kind === 'city') {
    const city = d.cities.find(item => item.id === trigger.dataset.cityId);
    if (!city) return;
    const count = d.landmarks.filter(item => item.city === city.id).length;
    title = city.name;
    body = `<div class="place-modal-city"><div class="place-modal-cover">${imgTag(city.image, city.name)}</div>
      <span class="badge">صفحة سياحية</span><p>${esc(city.summary)}</p><p class="city-index-meta">${count} معالم لها صفحات تفصيلية</p>
      ${favoriteButton({ type: 'city', id: city.id, name: city.name, url: `city.html?id=${encodeURIComponent(city.id)}`, image: city.image, mapUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${city.name}, Egypt`)}` })}
      <a class="map-link" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${city.name}, Egypt`)}" target="_blank" rel="noopener noreferrer">افتح بحث ${esc(city.name)} على الخريطة</a>
      <a class="btn city-index-link" href="city.html?id=${encodeURIComponent(city.id)}">فتح صفحة ${esc(city.name)} كاملة</a></div>`;
  } else if (kind === 'governorate' && governorate) {
    const units = [...toArray(governorate.units)].sort((a, b) => a.name.localeCompare(b.name, 'ar'));
    const governorateMedia = toArray(d.media?.governorates).find(item => item.name === governorate.name);
    const featuredImage = toArray(governorateMedia?.landmarks).find(item => item.image);
    const records = toArray(d.catalog?.landmarks).filter(item => item.governorate === governorate.name)
      .concat(toArray(d.religiousAdditions).filter(item => item.governorate === governorate.name));
    const highlights = records.slice(0, 5).map(item => `<article class="place-modal-landmark"><h4>${esc(item.name)}</h4>
      ${item.location ? `<p><b>الموقع:</b> ${esc(item.location)}</p>` : ''}${item.summary ? `<p>${esc(item.summary)}</p>` : ''}
      ${item.visit_status ? `<p><b>حالة الزيارة المسجلة:</b> ${esc(item.visit_status)}</p>` : ''}
      ${(item.last_verified || item.last_updated) ? `<p class="atlas-note">آخر تحقق مسجل: ${esc(item.last_verified || item.last_updated)}</p>` : ''}
      ${safeUrl(item.source_url) ? `<a href="${esc(safeUrl(item.source_url))}" target="_blank" rel="noopener noreferrer">${esc(item.source_title || 'مصدر المعلومات')}</a>` : '<small>رابط المصدر التفصيلي غير متوفر في الملف.</small>'}</article>`).join('');
    title = `محافظة ${governorate.name}`;
    body = `${featuredImage ? `<figure class="place-modal-gov-photo"><div class="place-modal-cover">${imgTag(featuredImage.image, featuredImage.alt || featuredImage.name)}</div><figcaption>من معالم المحافظة: ${esc(featuredImage.name)}</figcaption></figure>` : ''}
      <div class="place-modal-facts"><span>${esc(governorate.unit_count)} مراكز وأقسام ووحدات إدارية</span><span>${esc(governorate.settlement_count)} وحدات محلية تابعة</span></div>
      ${favoriteButton({ type: 'governorate', id: governorate.id, name: governorate.name, url: `cities.html#governorate-${govIndex}`, mapUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${governorate.name}, Egypt`)}` })}
      <a class="map-link" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${governorate.name}, Egypt`)}" target="_blank" rel="noopener noreferrer">افتح بحث المحافظة على الخريطة</a>
      <a class="more" href="atlas.html?governorate=${encodeURIComponent(governorate.name)}">عرض المعالم المسجلة لمحافظة ${esc(governorate.name)}</a>
      <h3>معالم مسجلة في الدليل</h3><p class="place-modal-note">هذه سجلات موجودة للمحافظة، وقد لا يقع كل معلم داخل المدينة أو المركز المحدد.</p>${highlights || '<p class="notice">لا توجد سجلات معالم مضافة لهذه المحافظة بعد.</p>'}
      <h3>المدن والمراكز والأقسام</h3><div class="place-modal-list">${units.map(unit => `<button type="button" class="place-modal-choice" data-modal-kind="unit" data-gov-index="${govIndex}" data-unit-id="${esc(unit.id)}"><span><strong>${esc(unit.name)}</strong><small>${esc(unit.type)} · ${toArray(unit.settlements).length} ${esc(unit.children_label)}</small></span><span aria-hidden="true">›</span></button>`).join('')}</div>`;
  } else if (kind === 'unit' && governorate) {
    const unit = toArray(governorate.units).find(item => item.id === trigger.dataset.unitId);
    if (!unit) return;
    const settlements = [...toArray(unit.settlements)].sort((a, b) => a.name.localeCompare(b.name, 'ar'));
    title = unit.name;
    body = `<div class="place-modal-facts"><span>${esc(governorate.name)}</span><span>${esc(unit.type)}</span><span>${settlements.length} ${esc(unit.children_label)}</span></div>
      <p>اختر قرية أو شياخة لعرض نافذتها، أو افتح صفحة الوحدة كاملة.</p>
      ${favoriteButton({ type: 'administrative', id: unit.id, name: unit.name, governorate: governorate.name, url: `city.html?unit=${encodeURIComponent(unit.id)}`, mapUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${unit.name}, ${governorate.name}, Egypt`)}` })}
      <a class="map-link" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${unit.name}, ${governorate.name}, Egypt`)}" target="_blank" rel="noopener noreferrer">افتح بحث الوحدة على الخريطة</a>
      <a class="btn city-index-link" href="city.html?unit=${encodeURIComponent(unit.id)}">فتح الصفحة التفصيلية</a>
      ${settlements.length ? `<h3>${esc(unit.children_label)}</h3><div class="place-modal-list">${settlements.map(item => `<button type="button" class="place-modal-choice" data-modal-kind="local" data-gov-index="${govIndex}" data-unit-id="${esc(unit.id)}" data-local-id="${esc(item.id)}"><span><strong>${esc(item.name)}</strong><small>${esc(item.id)}</small></span><span aria-hidden="true">›</span></button>`).join('')}</div>` : '<p class="notice">لا توجد وحدات محلية مسجلة تحت هذا الاسم في المصدر.</p>'}`;
  } else if (kind === 'local' && governorate) {
    const unit = toArray(governorate.units).find(item => item.id === trigger.dataset.unitId);
    const local = toArray(unit?.settlements).find(item => item.id === trigger.dataset.localId);
    if (!unit || !local) return;
    title = local.name;
    body = `<div class="place-modal-facts"><span>المحافظة: ${esc(governorate.name)}</span><span>تابعة لـ: ${esc(unit.name)}</span><span>${esc(unit.children_label)}</span></div>
      <p>هذه الوحدة المحلية مسجلة تحت ${esc(unit.name)}. تعرض الصفحة الكاملة معلومات المعالم المتاحة المطابقة لهذا الاسم.</p>
      ${favoriteButton({ type: 'administrative', id: local.id, name: local.name, governorate: governorate.name, url: `city.html?local=${encodeURIComponent(local.id)}`, mapUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${local.name}, ${unit.name}, ${governorate.name}, Egypt`)}` })}
      <a class="map-link" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${local.name}, ${unit.name}, ${governorate.name}, Egypt`)}" target="_blank" rel="noopener noreferrer">افتح بحث المكان على الخريطة</a>
      <a class="btn city-index-link" href="city.html?local=${encodeURIComponent(local.id)}">فتح الصفحة التفصيلية</a>`;
  }

  if (!body) return;
  dialog.querySelector('#place-dialog-title').textContent = title;
  dialog.querySelector('.place-dialog-content').innerHTML = body;
  syncFavoriteButtons(document.getElementById('app'));
  if (!dialog.open) dialog.showModal();
}

function bindSettlementExplorer(d) {
  const governorates = toArray(d.divisions?.governorates);
  const list = document.getElementById('division-governorates');
  const search = document.getElementById('division-search');
  const results = document.getElementById('division-search-results');
  const app = document.getElementById('app');
  const dialog = document.getElementById('place-dialog');
  if (!list || !search || !results || !app || !dialog) return;

  app.addEventListener('click', event => {
    const trigger = event.target.closest('[data-modal-kind]');
    if (trigger) {
      event.preventDefault();
      showPlaceDialog(d, trigger);
    }
    if (event.target.closest('[data-dialog-close]')) dialog.close();
  });
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  const hashTarget = location.hash ? document.getElementById(decodeURIComponent(location.hash.slice(1))) : null;
  if (hashTarget?.dataset.modalKind === 'governorate') showPlaceDialog(d, hashTarget);

  search.addEventListener('input', () => {
    const query = search.value.trim().toLocaleLowerCase('ar');
    if (!query) {
      results.hidden = true;
      list.hidden = false;
      results.innerHTML = '';
      return;
    }
    const matches = [];
    governorates.forEach((governorate, govIndex) => {
      if (governorate.name.toLocaleLowerCase('ar').includes(query)) {
        matches.push({ name: governorate.name, type: 'محافظة', path: 'محافظات مصر', govIndex });
      }
      for (const unit of toArray(governorate.units)) {
        if (unit.name.toLocaleLowerCase('ar').includes(query)) {
          matches.push({ name: unit.name, type: unit.type, path: governorate.name, govIndex, unitId: unit.id });
        }
        for (const item of toArray(unit.settlements)) {
          if (item.name.toLocaleLowerCase('ar').includes(query)) {
            matches.push({ name: item.name, type: unit.children_label, path: `${governorate.name} / ${unit.name}`, govIndex, unitId: unit.id, localId: item.id });
          }
        }
      }
    });
    list.hidden = true;
    results.hidden = false;
    const shown = matches.slice(0, 100);
    results.innerHTML = `<p class="division-search-count">${matches.length} نتيجة${matches.length > shown.length ? ` — يعرض أول ${shown.length}` : ''}.</p>${shown.length
      ? `<div class="division-search-list">${shown.map(item => {
          const kind = item.localId ? 'local' : item.unitId ? 'unit' : 'governorate';
          return `<button type="button" class="division-search-result" data-modal-kind="${kind}" data-gov-index="${item.govIndex}"${item.unitId ? ` data-unit-id="${esc(item.unitId)}"` : ''}${item.localId ? ` data-local-id="${esc(item.localId)}"` : ''}><span class="badge">${esc(item.type)}</span><strong>${esc(item.name)}</strong><small>${esc(item.path)}</small></button>`;
        }).join('')}</div>`
      : `<p class="notice">لا توجد نتيجة مطابقة للاسم المكتوب.</p>`}`;
  });
}

/* ---------- صفحة مدينة ---------- */
function renderCity(d) {
  if (param('unit') || param('local')) return renderAdministrativePlace(d);
  const c = cityById(d, param('id'));
  if (!c) return notFound();
  document.title = c.name + ' | ' + d.site.name;
  const ls = d.landmarks.filter(l => l.city === c.id);
  return `<div class="container">
    <div class="page-head"><p class="crumbs"><a href="index.html">${esc(UI.home)}</a> / <a href="cities.html">${esc(UI.citiesTitle)}</a> / ${esc(c.name)}</p><h1>${esc(c.name)}</h1>
      <a class="more" href="atlas.html?governorate=${encodeURIComponent(c.name)}">عرض كل معالم محافظة ${esc(c.name)} في الدليل</a>
    </div>
    <div class="cover">${imgTag(c.image, c.name)}</div>
    ${section(UI.aboutCity, `<div class="prose">${paras(c.summary)}</div>`)}
    ${c.location ? section(UI.location, `<div class="prose">${paras(c.location)}</div>`) : ''}
    ${section(UI.historyCity, `<div class="prose">${paras(c.history)}</div>`)}
    <div class="profile-actions">${favoriteButton({ type: 'city', id: c.id, name: c.name, url: `city.html?id=${encodeURIComponent(c.id)}`, image: c.image, mapUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${c.name}, Egypt`)}` })}<a class="map-link" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${c.name}, Egypt`)}" target="_blank" rel="noopener noreferrer">افتح موقع ${esc(c.name)} على الخريطة</a></div>
    ${section(UI.landmarksOfCity, ls.length ? `<div class="grid">${ls.map(landmarkCard).join('')}</div>` : '')}
    ${section(UI.foodsTitle, toArray(c.foods).length ? `<div class="grid">${c.foods.map(foodCard).join('')}</div>` : '', 'foods')}
    ${section(UI.gallery, gallery(c.images))}
  </div>`;
}

function normalizePlaceName(value) {
  return String(value || '').normalize('NFKC')
    .replace(/[\u064B-\u065F\u0670ـ]/g, '').replace(/[إأآٱ]/g, 'ا')
    .replace(/(^|\s)(مركز|قسم|مدينة|حي)(?=\s|$)/g, '$1')
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim().replace(/\s+/g, ' ');
}

function administrativeLandmarkCard(item, matchedName, governorate, media) {
  const photo = toArray(media?.governorates?.find(g => g.name === governorate)?.landmarks)
    .find(row => row.name === item.name && row.image);
  const categories = toArray(item.categories).map(x => `<span class="badge">${esc(x)}</span>`).join('');
  const facts = toArray(item.facts).length
    ? `<ul class="plain">${toArray(item.facts).map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '';
  const source = safeUrl(item.source_url);
  const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${item.name}, ${item.location || ''}, ${governorate}, Egypt`)}`;
  const sourceLink = source
    ? `<a class="more" href="${esc(source)}" target="_blank" rel="noopener noreferrer">مصدر معلومات المعلم: ${esc(item.source_title || 'الجهة الناشرة')}</a>`
    : `<small class="catalog-note">لم يُرفق رابط مصدر تفصيلي بهذا السجل في ملفات المشروع.</small>`;
  const credit = photo?.image_type === 'illustration'
    ? `<small class="image-credit">رسم توضيحي أصلي؛ ليس صورة فوتوغرافية للمكان.</small>`
    : photo?.source
      ? `<small class="image-credit">الصورة: <a href="${esc(safeUrl(photo.source))}" target="_blank" rel="noopener noreferrer">${esc(photo.artist || 'المصدر')}</a>${photo.license ? ` · ${esc(photo.license)}` : ''}</small>` : '';
  return `<article class="card catalog-card admin-place-landmark"><div class="thumb">${imgTag(photo?.image || '', photo?.alt || item.name)}</div>
    <div class="catalog-card-body"><div>${categories}</div><h2>${esc(item.name)}</h2>
      <p class="catalog-location"><b>الموقع في السجل:</b> ${esc(item.location || 'غير محدد')}</p>
      <p class="catalog-location"><b>الاسم الذي طابق الصفحة:</b> ${esc(matchedName)}</p>
      ${item.summary ? `<p>${esc(item.summary)}</p>` : ''}${facts}
      ${item.visit_status ? `<p class="catalog-status"><b>حالة الزيارة المسجلة:</b> ${esc(item.visit_status)}</p>` : ''}
      ${(item.last_verified || item.last_updated) ? `<p class="catalog-note">آخر تحقق مسجل: ${esc(item.last_verified || item.last_updated)}</p>` : ''}
      ${item.visit_note ? `<p class="catalog-note">${esc(item.visit_note)}</p>` : ''}<div class="catalog-links">${sourceLink}</div>${credit}
      <div class="atlas-actions">${favoriteButton({ type: 'catalog', id: `${governorate}:${item.name}`, name: item.name, governorate, url: `atlas.html?governorate=${encodeURIComponent(governorate)}&search=${encodeURIComponent(item.name)}`, mapUrl, image: photo?.image || '' })}<a class="map-link" href="${mapUrl}" target="_blank" rel="noopener noreferrer">ابحث عن الموقع على الخريطة</a></div>
    </div></article>`;
}

function renderAdministrativePlace(d) {
  const divisions = d.divisions || {};
  const governorates = toArray(divisions.governorates);
  const localId = param('local');
  const unitId = param('unit');
  let found = null;
  for (const governorate of governorates) {
    for (const unit of toArray(governorate.units)) {
      if (localId) {
        const locality = toArray(unit.settlements).find(item => item.id === localId);
        if (locality) { found = { governorate, unit, locality }; break; }
      } else if (unit.id === unitId) {
        found = { governorate, unit, locality: null };
        break;
      }
    }
    if (found) break;
  }
  if (!found) return notFound();

  const { governorate, unit, locality } = found;
  const title = locality ? locality.name : unit.name;
  const kind = locality ? unit.children_label : unit.type;
  const settlements = toArray(unit.settlements);
  const siblings = settlements.map(item => `<li${locality && item.id === locality.id ? ' class="current-place"' : ''}><a href="city.html?local=${encodeURIComponent(item.id)}">${esc(item.name)}</a></li>`).join('');
  const placeMapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${title}, ${unit.name}, ${governorate.name}, Egypt`)}`;
  const candidates = (locality ? [locality.name] : [unit.name, ...settlements.map(item => item.name)])
    .map(raw => ({ raw, normalized: normalizePlaceName(raw) })).filter(item => item.normalized.length >= 4);
  const records = toArray(d.catalog?.landmarks).filter(item => item.governorate === governorate.name)
    .concat(toArray(d.religiousAdditions).filter(item => item.governorate === governorate.name));
  const matched = records.map(item => {
    const place = ` ${normalizePlaceName(item.location)} `;
    const candidate = candidates.find(item => place.includes(` ${item.normalized} `));
    return candidate ? { item, placeName: candidate.raw } : null;
  }).filter(Boolean);
  const localRecords = [...new Map(matched.map(item => [item.item.name, item])).values()];
  const cards = localRecords.map(item => administrativeLandmarkCard(item.item, item.placeName, governorate.name, d.media));
  const photos = localRecords.map(item => ({ ...item, photo: toArray(d.media?.governorates?.find(g => g.name === governorate.name)?.landmarks).find(row => row.name === item.item.name && row.image) })).filter(item => item.photo);
  const galleryContent = photos.length
    ? `<div class="gallery">${photos.map(item => `<figure><div class="ph">${imgTag(item.photo.image, item.photo.alt || item.item.name)}</div><figcaption>${esc(item.item.name)}${item.photo.image_type === 'illustration' ? ' · رسم توضيحي، وليس صورة فوتوغرافية للموقع' : item.photo.source ? ` · <a href="${esc(safeUrl(item.photo.source))}" target="_blank" rel="noopener noreferrer">مصدر الصورة</a>` : ''}${item.photo.license ? ` · ${esc(item.photo.license)}` : ''}</figcaption></figure>`).join('')}</div>`
    : `<p class="notice">لا توجد صورة موثقة ومطابقة لهذا المكان في الملفات الحالية.</p>`;
  const localities = locality ? '' : `<section class="section admin-place-section"><div class="section-heading"><div><h2>${esc(unit.children_label)}</h2><p>اختر اسمًا لفتح صفحته التفصيلية.</p></div><span class="section-count">${settlements.length}</span></div>${settlements.length ? `<ul class="settlement-list admin-place-list">${siblings}</ul>` : '<p class="notice">لا توجد وحدات محلية مسجلة تحت هذا الاسم في المصدر.</p>'}</section>`;
  const history = localRecords.length
    ? `<p>توجد في ملفات الدليل سجلات لمعالم يذكر حقل موقعها ${locality ? 'اسم هذا المكان' : 'اسم الوحدة أو إحدى الوحدات التابعة'} صراحةً. تظهر التفاصيل ومعلومات الزيارة المتاحة في قسم المعالم.</p>`
    : `<p>لا تتوفر في ملفات المشروع الحالية نبذة تاريخية موثقة تخص هذا المكان بالاسم. لن أضيف معلومات غير متحققة.</p>`;
  document.title = `${title} | ${governorate.name} | ${d.site.name}`;

  return `<div class="container admin-place-page">
    <div class="page-head"><p class="crumbs"><a href="index.html">${esc(UI.home)}</a> / <a href="cities.html">${esc(UI.citiesTitle)}</a> / <a href="cities.html#governorates">${esc(governorate.name)}</a> / ${esc(title)}</p>
      <span class="badge">${esc(kind)}</span><h1>${esc(title)}</h1><p>${locality ? `وحدة محلية مسجلة ضمن ${esc(unit.name)} بمحافظة ${esc(governorate.name)}.` : `صفحة معلومات لـ${esc(unit.type)} ضمن محافظة ${esc(governorate.name)}.`}</p>
      <a class="more" href="atlas.html?governorate=${encodeURIComponent(governorate.name)}">عرض المعالم المسجلة على مستوى محافظة ${esc(governorate.name)}</a>
      <div class="profile-actions">${favoriteButton({ type: 'administrative', id: locality ? locality.id : unit.id, name: title, governorate: governorate.name, url: locality ? `city.html?local=${encodeURIComponent(locality.id)}` : `city.html?unit=${encodeURIComponent(unit.id)}`, mapUrl: placeMapUrl })}<a class="map-link" href="${placeMapUrl}" target="_blank" rel="noopener noreferrer">افتح بحث المكان على الخريطة</a></div>
    </div>
    ${section('نبذة عن المكان', `<div class="prose"><p>${locality ? `تقع هذه الوحدة المحلية إداريًا ضمن ${esc(unit.name)} في محافظة ${esc(governorate.name)}.` : `تضم هذه الوحدة الإدارية ${settlements.length} وحدة محلية مسجلة في ملف التقسيمات.`}</p></div>`)}
    ${section('الموقع الإداري', `<div class="facts admin-place-facts"><div class="fact"><b>المحافظة</b><a href="cities.html#governorates">${esc(governorate.name)}</a></div><div class="fact"><b>${locality ? 'الوحدة التابعة لها' : 'نوع الوحدة'}</b>${esc(locality ? unit.name : unit.type)}</div><div class="fact"><b>المعرّف في المصدر</b>${esc(locality ? locality.id : unit.id)}</div><div class="fact"><b>عدد الوحدات المحلية التابعة</b>${settlements.length}</div></div>`)}
    ${section('نبذة تاريخية وثقافية', `<div class="prose">${history}</div>`)}
    ${section('المعالم المسجلة لهذا المكان', localRecords.length ? `<p class="scope-note">أُدرجت المعالم التالية لأن حقل الموقع في سجلها يذكر اسم ${locality ? 'الوحدة المحلية' : 'الوحدة أو إحدى الوحدات التابعة'} صراحةً. تحقق من المصدر قبل التخطيط للزيارة.</p><div class="grid catalog-grid">${cards.join('')}</div>` : `<p class="notice">لم أعثر في ملفات المشروع الحالية على سجل معلم يذكر هذا المكان تحديدًا. يمكنك تصفح المعالم المسجلة على مستوى المحافظة من الرابط أعلاه.</p>`)}
    ${section('معرض الصور', galleryContent)}
    ${!locality ? localities : `<section class="section admin-place-section"><div class="section-heading"><div><h2>الوحدات المحلية ضمن ${esc(unit.name)}</h2><p>الصفحة الحالية محددة ضمن القائمة.</p></div><span class="section-count">${settlements.length}</span></div><ul class="settlement-list admin-place-list">${siblings}</ul></section>`}
    <section class="section admin-place-section"><h2>عن البيانات</h2><p class="scope-note">قاعدة التقسيمات تسجل الاسم والتبعية الإدارية فقط. لا تحتوي جميع المدن والقرى على وصف سياحي موثق، وبعض سجلات المعالم لا تتضمن رابط مصدر تفصيليًا.</p>
      <p class="division-attribution"><a href="https://egymonuments.gov.eg/ar/" target="_blank" rel="noopener noreferrer">بوابة وزارة السياحة والآثار للمعالم والمتاحف</a><br>مصدر التقسيم الإداري: <a href="${esc(divisions.metadata?.source_url || '')}" target="_blank" rel="noopener noreferrer">${esc(divisions.metadata?.source || 'قاعدة بيانات التقسيمات الإدارية')}</a>، بترخيص ${esc(divisions.metadata?.license || '')}، وآخر تحديث للمصدر ${esc(divisions.metadata?.source_updated || '')}.</p>
    </section>
    <p><a class="btn" href="cities.html#governorates">العودة إلى المحافظات والمدن</a></p>
  </div>`;
}
/* ---------- صفحة معلم ---------- */
function renderLandmark(d) {
  const l = d.landmarks.find(x => x.id === param('id'));
  if (!l) return notFound();
  const city = cityById(d, l.city);
  document.title = l.name + ' | ' + d.site.name;
  const badges = toArray(l.types).map(t => `<span class="badge">${esc(d.site.types[t] || t)}</span>`).join('');
  const facts = [[UI.built, l.built], [UI.builder, l.builder]].filter(f => f[1])
    .map(f => `<div class="fact"><b>${esc(f[0])}</b>${esc(f[1])}</div>`).join('');
  const timeline = toArray(l.history).length
    ? `<ol class="timeline">${l.history.map(h => `<li><b>${esc(h.period)}</b><br>${esc(h.text)}</li>`).join('')}</ol>` : '';
  const detail = toArray(l.description).map(x => `<h3>${esc(x.title)}</h3><p>${esc(x.text)}</p>`).join('');
  const videos = toArray(l.videos).filter(v => safeUrl(v.url)).map(v =>
    `<div class="video"><iframe src="${esc(safeUrl(v.url))}" title="${esc(v.title)}" loading="lazy" allowfullscreen></iframe></div>`).join('');
  const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${l.name}, ${city ? city.name : ''}, Egypt`)}`;
  return `<div class="container">
    <div class="page-head"><p class="crumbs"><a href="index.html">${esc(UI.home)}</a>${city ? ` / <a href="city.html?id=${encodeURIComponent(city.id)}">${esc(city.name)}</a>` : ''} / ${esc(l.name)}</p>
    <h1>${esc(l.name)}</h1><div>${badges}</div></div>
    <div class="profile-actions">${favoriteButton({ type: 'landmark', id: l.id, name: l.name, governorate: city?.name || '', url: `landmark.html?id=${encodeURIComponent(l.id)}`, image: l.image, mapUrl })}<a class="map-link" href="${mapUrl}" target="_blank" rel="noopener noreferrer">ابحث عن موقع المعلم على الخريطة</a></div>
    <div class="cover">${imgTag(l.image, l.name)}</div>
    ${facts ? `<div class="facts">${facts}</div>` : ''}
    ${section(UI.intro, `<div class="prose">${paras(l.summary)}</div>`)}
    ${section(UI.historyLandmark, timeline)}
    ${section(UI.importance, `<div class="prose">${paras(l.importance)}</div>`)}
    ${section(UI.detail, `<div class="prose">${detail}</div>`)}
    ${section(UI.events, bullets(l.events))}
    ${section(UI.changes, bullets(l.changes))}
    ${section(UI.gallery, gallery(l.images))}
    ${section(UI.videos, videos)}
  </div>`;
}

function renderTrip({ site }) {
  const saved = getSavedPlaces();
  const typeLabels = { city: 'مدينة', governorate: 'محافظة', administrative: 'مدينة/قرية', landmark: 'معلم', catalog: 'معلم سياحي' };
  const totalMinutes = saved.reduce((sum, item) => sum + (Number(item.durationMinutes) || 0), 0);
  document.title = `خطتي | ${site.name}`;
  const cards = saved.map((item, index) => `<li><article class="trip-card"><span class="badge">${esc(typeLabels[item.type] || 'مكان')}</span>
    <h2><a href="${esc(item.url || 'cities.html')}">${esc(item.name)}</a></h2>${item.governorate ? `<p>المحافظة: ${esc(item.governorate)}</p>` : ''}
    <label class="trip-duration">مدة الزيارة بالدقائق (اختياري)
      <input type="number" min="15" max="720" step="15" value="${item.durationMinutes ? Math.min(720, Math.max(15, Number(item.durationMinutes))) : ''}" data-saved-duration="${esc(item.key)}" inputmode="numeric">
    </label>
    <div class="trip-card-actions"><a class="more" href="${esc(item.url || 'cities.html')}">فتح المكان</a>
      ${item.mapUrl ? `<a class="map-link" href="${esc(item.mapUrl)}" target="_blank" rel="noopener noreferrer">الخريطة</a>` : ''}
      <button type="button" data-saved-move="-1" data-saved-key="${esc(item.key)}" ${index === 0 ? 'disabled' : ''} aria-label="تحريك ${esc(item.name)} لأعلى">↑</button>
      <button type="button" data-saved-move="1" data-saved-key="${esc(item.key)}" ${index === saved.length - 1 ? 'disabled' : ''} aria-label="تحريك ${esc(item.name)} لأسفل">↓</button>
      <button type="button" class="remove-saved" data-saved-remove="${esc(item.key)}">إزالة</button></div></article></li>`).join('');
  return `<div class="container trip-page"><div class="page-head"><p class="eyebrow">دليل اكتشف مصر</p><h1>خطة رحلتي</h1><p>أضف المدن والمعالم من بطاقاتها، ورتّب المحطات وحدد مدة الزيارة المناسبة لك.</p><p class="notice">خطتك تُحفظ على جهازك فقط ولا تُرسَل إلى أي خادم؛ مسح بيانات المتصفح يحذفها.</p></div>
    <div class="trip-toolbar"><span class="section-count">${saved.length} أماكن محفوظة</span>${saved.length ? `<span class="trip-total">إجمالي مدة الزيارة: <b id="trip-total-duration">${esc(totalMinutes ? formatVisitDuration(totalMinutes) : 'لم تُحدَّد بعد')}</b></span><button class="btn" type="button" data-saved-group>تجميع حسب المحافظة</button><button class="btn" type="button" data-print-plan>طباعة الخطة</button><button class="btn remove-saved" type="button" data-saved-clear>مسح الخطة</button>` : ''}</div>
    ${saved.length ? '<p class="trip-duration-note">مدة الزيارة اختيارية ويحددها الزائر؛ لا تمثل توقيتًا رسميًا من جهة المعلم.</p>' : ''}
    ${saved.length ? `<ol class="trip-list">${cards}</ol>` : '<p class="notice">لم تحفظي أماكن بعد. اضغطي «أضف لخطتي» في بطاقة مدينة أو معلم.</p>'}</div>`;
}

function notFound() {
  return `<div class="container"><p class="notice">${esc(UI.notFound)} <a href="index.html">${esc(UI.home)}</a></p></div>`;
}

/* ---------- التشغيل ---------- */
(async function () {
  const app = document.getElementById('app');
  try {
    const data = await loadAll();
    UI = data.site.ui;
    renderLayout(data.site);
    const page = document.body.dataset.page;
    if (page === 'landmarks' && ['historical', 'cultural', 'religious'].includes(param('type'))) {
      [data.catalog, data.media] = await Promise.all([
        getJSON('data/egypt_tourist_attractions_part1.json'),
        getJSON('data/governorate_images.json')
      ]);
      if (['cultural', 'religious'].includes(param('type'))) {
        data.religiousAdditions = await getJSON('data/religious_additions.json');
      }
    }
    if (page === 'cities') {
      [data.divisions, data.media, data.catalog, data.religiousAdditions] = await Promise.all([
        loadAllDivisions(),
        getJSON('data/governorate_images.json'),
        getJSON('data/egypt_tourist_attractions_part1.json'),
        getJSON('data/religious_additions.json')
      ]);
    }
    if (page === 'city' && (param('unit') || param('local'))) {
      [data.divisions, data.catalog, data.media, data.religiousAdditions] = await Promise.all([
        loadDivisionsForPlace(param('unit') || param('local')),
        getJSON('data/egypt_tourist_attractions_part1.json'),
        getJSON('data/governorate_images.json'),
        getJSON('data/religious_additions.json')
      ]);
    }
    const renderers = { home: renderHome, landmarks: renderLandmarks, cities: renderCities, city: renderCity, landmark: renderLandmark, trip: renderTrip };
    app.innerHTML = renderers[page](data);
    bindSavedPlaces(app);
    if (page === 'cities') bindSettlementExplorer(data);
  } catch (err) {
    console.error(err);
    const hint = location.protocol === 'file:'
      ? 'افتح الموقع عبر خادم محلي (مثل: python -m http.server) بدل فتح الملف مباشرة.'
      : 'تأكد من وجود ملفات data وصحة صياغتها.';
    app.innerHTML = `<div class="container"><p class="notice">تعذّر تحميل الموقع. ${esc(hint)}</p></div>`;
  }
})();
