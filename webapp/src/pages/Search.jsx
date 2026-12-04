import { useEffect, useMemo, useState } from 'react';
import { imageMap, link, loadCatalog, loadDivisions, normalizeName, toArray } from '../data.js';
import { FavoriteButton, Img, PageHead } from '../ui.jsx';

const GMAPS = q => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;

export default function Search({ cities, query }) {
  const [state, setState] = useState(null);
  const [q, setQ] = useState(query.get('q') || '');
  const [gov, setGov] = useState(query.get('governorate') || '');
  const [kind, setKind] = useState('');
  const [category, setCategory] = useState('');

  useEffect(() => {
    Promise.all([loadCatalog(), loadDivisions()]).then(([cat, divisions]) => setState({ ...cat, divisions }))
      .catch(() => setState({ catalog: {}, additions: [], media: {}, divisions: { governorates: [] } }));
  }, []);

  const records = useMemo(() => {
    if (!state) return [];
    const images = imageMap(state.media);
    const list = [];
    const seen = new Set();
    for (const item of [...(state.catalog.landmarks || []), ...state.additions]) {
      const key = `${item.governorate}|${item.name}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const pic = images.get(key);
      list.push({ kind: 'landmark', kindLabel: 'معلم سياحي', id: key, name: item.name, governorate: item.governorate,
        location: item.location || '', summary: item.summary || '', categories: toArray(item.categories),
        image: pic?.image || '', imageType: pic?.image_type || '', alt: pic?.alt || item.name,
        url: `#/atlas?governorate=${encodeURIComponent(item.governorate)}&search=${encodeURIComponent(item.name)}` });
    }
    for (const city of cities) {
      list.push({ kind: 'city', kindLabel: 'صفحة مدينة', id: city.id, name: city.name, governorate: city.name,
        location: city.location || '', summary: city.summary || '', categories: [], image: city.image || '', url: link(`city/${city.id}`) });
    }
    for (const g of toArray(state.divisions.governorates)) {
      list.push({ kind: 'governorate', kindLabel: 'محافظة', id: g.id, name: g.name, governorate: g.name, location: '',
        summary: 'افتح صفحة المحافظة لاستكشاف الوحدات الإدارية والمعالم المسجلة.', categories: [], image: '', url: link(`explorer/${g.id}`) });
      for (const unit of toArray(g.units)) {
        list.push({ kind: 'unit', kindLabel: unit.type || 'وحدة إدارية', id: unit.id, name: unit.name, governorate: g.name,
          location: unit.name, summary: `وحدة إدارية مسجلة ضمن محافظة ${g.name}.`, categories: [], image: '', url: link(`explorer/${g.id}`) });
        for (const s of toArray(unit.settlements)) {
          list.push({ kind: 'settlement', kindLabel: 'وحدة محلية مسجلة', id: s.id, name: s.name, governorate: g.name,
            location: unit.name, summary: `وحدة محلية واردة ضمن ${unit.name} في محافظة ${g.name}.`, categories: [], image: '', url: link(`explorer/${g.id}`) });
        }
      }
    }
    return list;
  }, [state, cities]);

  const govNames = useMemo(() => toArray(state?.divisions.governorates).map(g => g.name), [state]);
  const categories = useMemo(() => [...new Set(records.flatMap(r => r.categories))], [records]);

  const nq = normalizeName(q);
  const active = nq.length >= 2 || gov || kind || category;
  const filtered = useMemo(() => {
    if (!active || nq.length === 1) return [];
    const rows = records.filter(item =>
      (!gov || item.governorate === gov) && (!kind || item.kind === kind) &&
      (!category || item.categories.includes(category)) &&
      (!nq || normalizeName(`${item.name} ${item.governorate} ${item.location} ${item.summary} ${item.categories.join(' ')}`).includes(nq)));
    return rows.sort((a, b) => {
      const an = normalizeName(a.name), bn = normalizeName(b.name);
      const as = an === nq ? 0 : an.startsWith(nq) ? 1 : 2;
      const bs = bn === nq ? 0 : bn.startsWith(nq) ? 1 : 2;
      return as - bs || an.localeCompare(bn, 'ar');
    });
  }, [records, nq, gov, kind, category, active]);

  const shown = filtered.slice(0, 80);

  return (
    <div className="container search-page">
      <PageHead title="ابحث عن مكان">
        <p>ابحث بالاسم بين المعالم السياحية والمدن والمحافظات والوحدات المحلية المسجلة.</p>
        <p className="scope-note">يعرض البحث السجلات الموجودة حاليًا في ملفات الموقع. ظهور اسم إداري لا يعني توفر نبذة سياحية موثقة عنه.</p>
      </PageHead>
      <form className="search-panel" role="search" onSubmit={e => e.preventDefault()}>
        <label htmlFor="s-q">اسم المعلم أو المدينة أو القرية</label>
        <input id="s-q" type="search" autoComplete="off" placeholder="مثال: أبو الهول، الأقصر، سيوة" value={q} onChange={e => setQ(e.target.value)} />
        <div className="search-filter-grid">
          <label>المحافظة
            <select value={gov} onChange={e => setGov(e.target.value)}>
              <option value="">كل المحافظات</option>
              {govNames.map(n => <option key={n} value={n}>{n}</option>)}
            </select>
          </label>
          <label>نوع النتيجة
            <select value={kind} onChange={e => setKind(e.target.value)}>
              <option value="">كل الأنواع</option>
              <option value="landmark">معلم سياحي</option>
              <option value="city">صفحة مدينة</option>
              <option value="governorate">محافظة</option>
              <option value="unit">مركز أو قسم</option>
              <option value="settlement">وحدة محلية</option>
            </select>
          </label>
          <label>تصنيف المعلم
            <select value={category} onChange={e => setCategory(e.target.value)}>
              <option value="">كل التصنيفات</option>
              {categories.map(n => <option key={n} value={n}>{n}</option>)}
            </select>
          </label>
        </div>
        <button className="search-reset" type="button" onClick={() => { setQ(''); setGov(''); setKind(''); setCategory(''); }}>مسح البحث والفلاتر</button>
      </form>
      <div className="search-count">
        {!state ? 'جارٍ التحميل…'
          : !active ? `${records.length.toLocaleString('ar-EG')} سجلًا قابلًا للبحث. اكتب حرفين على الأقل أو اختر فلترًا.`
          : nq.length === 1 ? 'أضف حرفًا آخر لتضييق نتائج البحث.'
          : filtered.length ? `عُثر على ${filtered.length.toLocaleString('ar-EG')} نتيجة${filtered.length > shown.length ? `؛ تظهر أول ${shown.length.toLocaleString('ar-EG')}` : ''}.`
          : 'لا توجد نتائج مطابقة. جرّب جزءًا أقصر من الاسم أو غيّر الفلاتر.'}
      </div>
      <div className="search-results">
        {shown.map(item => {
          const map = GMAPS(`${item.name}, ${item.location || ''}, ${item.governorate || ''}, Egypt`);
          const savedType = item.kind === 'landmark' ? 'catalog' : item.kind === 'governorate' ? 'governorate'
            : ['unit', 'settlement'].includes(item.kind) ? 'administrative' : 'city';
          return (
            <article className="search-result-card" key={`${item.kind}:${item.id}`}>
              <div className="search-result-photo">
                <Img src={item.image} alt={item.alt || item.name} />
                <span className="card-info">{[item.governorate, item.location].filter(Boolean).join(' · ')}</span>
              </div>
              <div className="search-result-body">
                <div>{[item.kindLabel, ...item.categories].map((l, k) => <span className="badge" key={k}>{l}</span>)}</div>
                <h2><a href={item.url}>{item.name}</a></h2>
                <p className="search-result-location">{item.governorate}{item.location ? ` · ${item.location}` : ''}</p>
                <p>{item.summary}</p>
                {item.imageType === 'illustration' && <p className="catalog-note">رسم توضيحي أصلي، وليس صورة فوتوغرافية للمكان.</p>}
                <div className="search-result-actions">
                  <a className="more" href={item.url}>افتح الصفحة</a>
                  <a className="map-link" href={map} target="_blank" rel="noopener noreferrer">ابحث عنه على الخريطة</a>
                  <FavoriteButton record={{ type: savedType, id: item.id, name: item.name, governorate: item.governorate, key: `${savedType}:${item.id}`, url: item.url, image: item.image, mapUrl: map }} />
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
