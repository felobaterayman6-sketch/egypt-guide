import { useEffect, useMemo, useState } from 'react';
import { imageMap, loadCatalog, normalizeName } from '../data.js';
import { FavoriteButton, Img, Notice, PageHead } from '../ui.jsx';

const MAP_EMBED = q => `https://maps.google.com/maps?q=${encodeURIComponent(q)}&output=embed`;
const GMAPS = q => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;

export default function Atlas({ query }) {
  const [data, setData] = useState(null);
  const [gov, setGov] = useState(query.get('governorate') || '');
  const [cat, setCat] = useState('');
  const [visit, setVisit] = useState('');
  const [text, setText] = useState(query.get('search') || '');
  const [mapSrc, setMapSrc] = useState(MAP_EMBED('Egypt tourist attractions'));
  const [mapNote, setMapNote] = useState('خريطة عامة لمصر. اختر «اعرضه في الخريطة» بجوار معلم لعرض نتيجة بحثه.');
  const PAGE = 24;                      // عدد السجلات المعروضة في المرة، لتخفيف تحميل الصور
  const [shown, setShown] = useState(PAGE);

  useEffect(() => { loadCatalog().then(setData).catch(() => setData({ catalog: {}, additions: [], media: {} })); }, []);

  const records = useMemo(() => data ? [...(data.catalog.landmarks || []), ...data.additions] : [], [data]);
  const govNames = useMemo(() => (data?.catalog.governorates || []).map(g => g.name), [data]);
  const categories = useMemo(() => data?.catalog.categories || [], [data]);
  const visits = useMemo(() => [...new Set(records.map(x => x.visit_status || 'غير معلوم'))], [records]);
  const images = useMemo(() => imageMap(data?.media), [data]);

  const filtered = useMemo(() => {
    const q = normalizeName(text);
    return records.filter(x => (!gov || x.governorate === gov) &&
      (!cat || (x.categories || []).includes(cat)) &&
      (!visit || (x.visit_status || 'غير معلوم') === visit) &&
      (!q || normalizeName(`${x.name} ${x.governorate} ${x.location || ''} ${x.summary || ''} ${(x.facts || []).join(' ')}`).includes(q)));
  }, [records, gov, cat, visit, text]);

  useEffect(() => { setShown(PAGE); }, [gov, cat, visit, text]);

  useEffect(() => {
    setMapSrc(MAP_EMBED(gov ? `معالم سياحية ${gov}, Egypt` : 'Egypt tourist attractions'));
    setMapNote(gov ? `عرض بحث خريطة لمحافظة ${gov}. قد تختلف نتيجة الخريطة عن حدود السجل الإداري.`
      : 'خريطة عامة لمصر. اختر «اعرضه في الخريطة» بجوار معلم لعرض نتيجة بحثه.');
  }, [gov]);

  if (!data) return <div className="container"><p className="notice">جارٍ التحميل…</p></div>;

  return (
    <div className="container">
      <PageHead title={data.catalog.title || 'دليل معالم المحافظات'}>
        <p>{data.catalog.scope_note}</p>
        <p>{`يشمل الدليل ${data.catalog.governorate_count} محافظة و${records.length} سجلًا. الأعداد تصف محتوى الدليل الحالي ولا تعني حصر جميع معالم مصر.`}</p>
      </PageHead>
      <div className="atlas-filters">
        <label>المحافظة
          <select value={gov} onChange={e => setGov(e.target.value)}>
            <option value="">كل المحافظات</option>
            {govNames.map(n => <option key={n} value={n}>{n}</option>)}
          </select>
        </label>
        <label>التصنيف
          <select value={cat} onChange={e => setCat(e.target.value)}>
            <option value="">كل التصنيفات</option>
            {categories.map(n => <option key={n} value={n}>{n}</option>)}
          </select>
        </label>
        <label>حالة الزيارة
          <select value={visit} onChange={e => setVisit(e.target.value)}>
            <option value="">كل الحالات</option>
            {visits.map(n => <option key={n} value={n}>{n}</option>)}
          </select>
        </label>
        <label className="atlas-search-label">بحث
          <input type="search" placeholder="اسم معلم أو مكان" value={text} onChange={e => setText(e.target.value)} />
        </label>
      </div>
      <section className="atlas-map-panel">
        <div className="atlas-map-heading">
          <div><h2>خريطة دليل المعالم</h2><p>{mapNote}</p></div>
        </div>
        <div className="atlas-map-frame">
          <iframe title="خريطة نتائج المعالم السياحية في مصر" loading="lazy" referrerPolicy="no-referrer" src={mapSrc} />
        </div>
      </section>
      <p className="atlas-count">{`عدد النتائج: ${filtered.length} من ${records.length} سجلًا مدرجًا في الدليل الحالي.`}</p>
      {filtered.length === 0 && <Notice>لا توجد نتائج مطابقة.</Notice>}
      <div className="grid">
        {filtered.slice(0, shown).map((x, i) => {
          const pic = images.get(`${x.governorate}|${x.name}`);
          const pics = pic?.images?.length ? pic.images : pic?.image ? [{ image: pic.image, alt: pic.alt }] : [];
          const mapQuery = `${x.name}, ${x.location || ''}, ${x.governorate}, Egypt`;
          return (
            <article className="atlas-card" key={i}>
              {pics.length
                ? <div className="atlas-photo-grid">{pics.map((p, k) => <div className="atlas-photo" key={k}><Img src={p.image} alt={p.alt} /></div>)}</div>
                : <div className="atlas-photo atlas-no-photo">لا تتوفر صورة موثقة</div>}
              {pic?.image_type === 'illustration' && <p className="atlas-note">رسم توضيحي أصلي، وليس صورة فوتوغرافية للموقع.</p>}
              <div className="atlas-card-head"><h2>{x.name}</h2><span className="atlas-gov">{x.governorate}</span></div>
              <p><b>الموقع:</b> {x.location || 'غير محدد'}</p>
              <p><b>التصنيف:</b> {(x.categories || []).join('، ')}</p>
              {x.summary && <p><b>نبذة:</b> {x.summary}</p>}
              {(x.facts || []).length > 0 && <ul className="plain">{x.facts.map((f, k) => <li key={k}>{f}</li>)}</ul>}
              <p><b>حالة الزيارة:</b> {x.visit_status || 'غير معلوم'}</p>
              {x.visit_note && <p className="atlas-note">{x.visit_note}</p>}
              {(x.last_verified || x.last_updated) && <p className="atlas-note">آخر تحقق مسجل: {x.last_verified || x.last_updated}</p>}
              <div className="atlas-actions">
                <FavoriteButton record={{ type: 'catalog', id: `${x.governorate}:${x.name}`, name: x.name, governorate: x.governorate, key: `catalog:${x.governorate}:${x.name}`, url: `#/atlas?governorate=${encodeURIComponent(x.governorate)}&search=${encodeURIComponent(x.name)}`, mapUrl: GMAPS(mapQuery), image: pic?.image || '' }} />
                <button type="button" className="map-link atlas-map-select" onClick={() => { setMapSrc(MAP_EMBED(mapQuery)); setMapNote(`نتيجة خريطة مقترحة: ${mapQuery}. راجع الموقع قبل الزيارة.`); }}>اعرضه في الخريطة</button>
                <a className="map-link" href={GMAPS(mapQuery)} target="_blank" rel="noopener noreferrer">افتح خرائط Google</a>
              </div>
              {x.source_url && /^https:\/\//.test(x.source_url) && (
                <p><a href={x.source_url} target="_blank" rel="noopener noreferrer">{x.source_title || 'مصدر المعلومات'}</a></p>
              )}
            </article>
          );
        })}
      </div>
      {filtered.length > shown && (
        <p className="atlas-more">
          <button type="button" className="btn" onClick={() => setShown(s => s + PAGE)}>
            {`عرض المزيد (باقي ${filtered.length - shown} سجلًا)`}
          </button>
        </p>
      )}
    </div>
  );
}
