'use strict';
const ID_RE = /^[a-z0-9-]+$/;   // أي id في الرابط لازم يطابق هذا الشكل فقط

async function getJSON(path) {
  const res = await fetch(path);
  if (!res.ok) throw new Error('تعذّر تحميل الملف: ' + path + ' (' + res.status + ')');
  return res.json();
}

/* التقسيم الإداري: فهرس + ملف لكل محافظة، تحميل عند الحاجة مع تخزين مؤقت */
const _govCache = {};
let _govIndexPromise = null;
function loadGovernoratesIndex() {
  if (!_govIndexPromise) _govIndexPromise = getJSON('data/governorates/index.json');
  return _govIndexPromise;
}
async function loadGovernorate(govId) {
  const key = String(govId || '').slice(0, 4).toLowerCase();
  if (!ID_RE.test(key)) throw new Error('معرّف محافظة غير صالح: ' + govId);
  if (!_govCache[key]) _govCache[key] = getJSON(`data/governorates/${key}.json`);
  return _govCache[key];
}
async function loadAllDivisions() {
  const index = await loadGovernoratesIndex();
  const governorates = await Promise.all(index.governorates.map(g => loadGovernorate(g.id)));
  return { metadata: index.metadata, governorates };
}
async function loadDivisionsForPlace(placeId) {
  const index = await loadGovernoratesIndex();
  const gov = await loadGovernorate(placeId);
  return { metadata: index.metadata, governorates: [gov] };
}

function esc(v) {
  return String(v == null ? '' : v).replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
const toArray = v => (v == null || v === '' ? [] : Array.isArray(v) ? v : [v]);
const param = n => new URLSearchParams(location.search).get(n);
const safeUrl = u => (/^https:\/\//i.test(u || '') ? u : '');
const SAVED_PLACES_KEY = 'egypt-guide-saved-places-v1';
function getSavedPlaces() {
  try {
    const value = JSON.parse(localStorage.getItem(SAVED_PLACES_KEY) || '[]');
    return Array.isArray(value) ? value : [];
  } catch { return []; }
}
function setSavedPlaces(items) {
  try { localStorage.setItem(SAVED_PLACES_KEY, JSON.stringify(items)); } catch (err) { console.warn('تعذّر حفظ خطة الرحلة محليًا.', err); }
}
function formatVisitDuration(minutes) {
  const total = Math.max(0, Number(minutes) || 0);
  const hours = Math.floor(total / 60), rest = total % 60;
  const hourText = hours === 1 ? 'ساعة' : hours === 2 ? 'ساعتان' : `${hours} ساعات`;
  const minuteText = rest === 1 ? 'دقيقة' : rest === 2 ? 'دقيقتان' : `${rest} دقيقة`;
  return hours ? `${hourText}${rest ? ` و${minuteText}` : ''}` : minuteText;
}
function updateTripDurationSummary() {
  const output = document.getElementById('trip-total-duration');
  if (!output) return;
  const total = [...document.querySelectorAll('[data-saved-duration]')]
    .reduce((sum, input) => sum + (Number(input.value) || 0), 0);
  output.textContent = total ? formatVisitDuration(total) : 'لم تُحدَّد بعد';
}
function favoriteButton(item) {
  const record = { ...item, governorate: item.governorate || (item.type === 'governorate' || item.type === 'city' ? item.name : ''), key: `${item.type}:${item.id}` };
  return `<button type="button" class="favorite-btn" data-favorite-record="${esc(encodeURIComponent(JSON.stringify(record)))}" aria-pressed="false">♡ أضف لخطتي</button>`;
}
function syncFavoriteButtons(root = document) {
  const saved = new Set(getSavedPlaces().map(item => item.key));
  root.querySelectorAll('[data-favorite-record]').forEach(button => {
    try {
      const record = JSON.parse(decodeURIComponent(button.dataset.favoriteRecord));
      const active = saved.has(record.key);
      button.setAttribute('aria-pressed', String(active));
      button.classList.toggle('is-saved', active);
      button.textContent = active ? '♥ أُضيفت لخطتي' : '♡ أضف لخطتي';
    } catch {}
  });
}
function bindSavedPlaces(root) {
  if (!root || root.dataset.savedPlacesBound === 'true') return;
  root.dataset.savedPlacesBound = 'true';
  root.addEventListener('click', event => {
    const favorite = event.target.closest('[data-favorite-record]');
    if (favorite) {
      event.preventDefault();
      try {
        const record = JSON.parse(decodeURIComponent(favorite.dataset.favoriteRecord));
        const items = getSavedPlaces();
        const index = items.findIndex(item => item.key === record.key);
        if (index >= 0) items.splice(index, 1); else items.push(record);
        setSavedPlaces(items);
        syncFavoriteButtons(root);
        if (document.body.dataset.page === 'trip') location.reload();
      } catch (err) { console.warn('تعذّر تحديث خطة الرحلة.', err); }
    }
    const remove = event.target.closest('[data-saved-remove]');
    if (remove) {
      setSavedPlaces(getSavedPlaces().filter(item => item.key !== remove.dataset.savedRemove));
      location.reload();
    }
    const move = event.target.closest('[data-saved-move]');
    if (move) {
      const items = getSavedPlaces();
      const from = items.findIndex(item => item.key === move.dataset.savedKey);
      const to = from + Number(move.dataset.savedMove);
      if (from >= 0 && to >= 0 && to < items.length) {
        [items[from], items[to]] = [items[to], items[from]];
        setSavedPlaces(items);
        location.reload();
      }
    }
    if (event.target.closest('[data-saved-group]')) {
      const items = getSavedPlaces().map((item, index) => ({ ...item, _tripOrder: index }));
      items.sort((a, b) => (a.governorate || 'غير محددة').localeCompare(b.governorate || 'غير محددة', 'ar') || a._tripOrder - b._tripOrder);
      setSavedPlaces(items.map(({ _tripOrder, ...item }) => item));
      location.reload();
    }
    if (event.target.closest('[data-saved-clear]')) {
      setSavedPlaces([]);
      location.reload();
    }
    if (event.target.closest('[data-print-plan]')) window.print();
  });
  root.addEventListener('change', event => {
    const input = event.target.closest('[data-saved-duration]');
    if (!input) return;
    const items = getSavedPlaces();
    const item = items.find(place => place.key === input.dataset.savedDuration);
    if (item) {
      if (!input.value.trim()) delete item.durationMinutes;
      else {
        const minutes = Math.min(720, Math.max(15, Number(input.value) || 15));
        input.value = String(minutes);
        item.durationMinutes = minutes;
      }
      setSavedPlaces(items);
    }
    updateTripDurationSummary();
  });
  root.addEventListener('input', event => {
    if (event.target.closest('[data-saved-duration]')) updateTripDurationSummary();
  });
  syncFavoriteButtons(root);
  updateTripDurationSummary();
}
// الصورة: لو الملف غير موجود تُحذف ويبقى الخلفية المتدرجة
const imgTag = (src, alt) => src
  ? `<img src="${esc(src)}" alt="${esc(alt)}" loading="lazy" decoding="async" onerror="this.remove()">` : '';

async function loadAll() {
  const [site, index] = await Promise.all([getJSON('data/site.json'), getJSON('data/index.json')]);
  const load = async (folder, ids) => {
    const results = await Promise.allSettled(
      toArray(ids).filter(id => ID_RE.test(id)).map(id => getJSON(`data/${folder}/${id}.json`)));
    return results.filter(r => {
      if (r.status === 'rejected') console.warn(r.reason.message);
      return r.status === 'fulfilled';
    }).map(r => r.value);
  };
  const [cities, landmarks] = await Promise.all([
    load('cities', index.cities), load('landmarks', index.landmarks)]);
  return { site, cities, landmarks };
}

/* تذييل الصفحة: بيانات المعدّ والمصادر والتراخيص */
function footerHTML(site) {
  const c = site.creator || {};
  const credits = 'https://github.com/felobaterayman6-sketch/egypt-guide/blob/main/data/image_credits.md';
  return `<div class="container footer-grid">
    <div class="footer-block">
      <h3>عن الموقع</h3>
      <p>${esc(site.footer)} © ${new Date().getFullYear()}</p>
    </div>
    <div class="footer-block">
      <h3>عن المعدّ</h3>
      <p><b>${esc(c.name || '')}</b>${c.nameAr ? ` — ${esc(c.nameAr)}` : ''}</p>
      <p>${esc(c.about || '')}</p>
      <p class="footer-links">
        <a href="mailto:${esc(c.email || '')}">${esc(c.email || '')}</a>
        ${c.whatsapp ? `<a href="https://wa.me/${esc(c.whatsapp)}" target="_blank" rel="noopener noreferrer">واتساب ${esc(c.whatsappLabel || c.whatsapp)}</a>` : ''}
      </p>
    </div>
    <div class="footer-block">
      <h3>المصادر والتراخيص</h3>
      <p>نصوص الصفحات مبنية على مقالات ويكيبيديا العربية (رخصة CC BY-SA 4.0) وأُعيدت صياغتها واختصارها.</p>
      <p>الصور من ويكيميديا كومنز، وترخيص كل صورة ومنشئها مذكوران في قائمة مصادر الصور.</p>
      <p>بيانات التقسيمات الإدارية من Open Admin Data — Egypt Administrative Divisions (رخصة CC BY 4.0).</p>
      <p class="footer-links"><a href="${credits}" target="_blank" rel="noopener noreferrer">قائمة مصادر الصور وتراخيصها</a></p>
    </div>
  </div>`;
}

function renderLayout(site) {
  const here = location.pathname.split('/').pop() || 'index.html';
  const cur = here + location.search;
  const links = site.nav.map(n => {
    const active = n.href === cur ? ' class="active" aria-current="page"' : '';
    return `<a href="${esc(n.href)}"${active}>${esc(n.label)}</a>`;
  }).join('');
  document.getElementById('site-header').innerHTML = `
    <div class="container bar">
      <div class="brand-cluster">
        <a class="brand" href="index.html"><span class="brand-logo" aria-hidden="true">${esc(site.logo)}</span><span>${esc(site.name)}</span></a>
      </div>
      <button class="menu-btn" aria-expanded="false" aria-controls="nav" aria-label="${esc(site.ui.menu)}">☰</button>
      <nav id="nav" class="nav" aria-label="${esc(site.ui.menu)}">${links}</nav>
    </div>`;
  document.getElementById('site-footer').innerHTML = footerHTML(site);
  const btn = document.querySelector('.menu-btn');
  const nav = document.getElementById('nav');
  btn.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    btn.setAttribute('aria-expanded', String(open));
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && nav.classList.contains('open')) {
      nav.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); btn.focus();
    }
  });
}

/* تفاعل اللمس: تكبير الكارت وطبقة اللون عند الضغط (بدون تعطيل الروابط) */
(function () {
  var SEL = '.card,.home-card,.catalog-card,.city-index-card,.search-result-card,.governorate-card,.atlas-card';
  function isTouch() {
    return window.matchMedia && window.matchMedia('(hover: none)').matches;
  }
  document.addEventListener('touchstart', function (e) {
    if (!isTouch() || !e.target || !e.target.closest) return;
    var card = e.target.closest(SEL);
    if (!card) return;
    card.classList.add('is-tapped');
    clearTimeout(card._tapTimer);
    card._tapTimer = setTimeout(function () { card.classList.remove('is-tapped'); }, 1000);
  }, { passive: true });
})();
