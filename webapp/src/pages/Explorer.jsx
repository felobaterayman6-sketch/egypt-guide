import { useEffect, useMemo, useState } from 'react';
import { link, loadCatalog, loadDivisions, loadGovernorate, normalizeName, toArray } from '../data.js';
import { FavoriteButton, Notice, PageHead } from '../ui.jsx';

const GMAPS = q => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;

export default function Explorer({ id }) {
  const [index, setIndex] = useState(null);
  const [gov, setGov] = useState(null);
  const [catalog, setCatalog] = useState(null);
  const [text, setText] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    loadDivisions().then(setIndex).catch(() => setIndex({ governorates: [], metadata: {} }));
    loadCatalog().then(d => setCatalog(d)).catch(() => setCatalog({ catalog: {}, additions: [] }));
  }, []);
  useEffect(() => {
    if (!id) { setGov(null); return; }
    loadGovernorate(id).then(setGov).catch(() => setError('لم نجد هذه المحافظة في قاعدة التقسيمات.'));
  }, [id]);

  const records = useMemo(() => {
    if (!catalog || !gov) return [];
    return [...(catalog.catalog.landmarks || []), ...catalog.additions].filter(x => x.governorate === gov.name);
  }, [catalog, gov]);

  if (error) return <div className="container"><Notice>{error} <a href={link('explorer')}>كل المحافظات</a></Notice></div>;

  if (!id) {
    const rows = toArray(index?.governorates);
    return (
      <div className="container">
        <PageHead title="استكشاف المحافظات">
          <p>اختر محافظة لعرض مراكزها وأقسامها ووحداتها المحلية كما هي مسجلة في قاعدة التقسيمات.</p>
          <p className="scope-note">{index?.metadata?.scope_note || ''}</p>
        </PageHead>
        {rows.length === 0 && <p className="notice">جارٍ التحميل…</p>}
        <div className="city-index-grid governorate-index-grid">
          {rows.map(g => (
            <article className="city-index-card governorate-index-card" key={g.id}>
              <a className="city-index-photo governorate-index-photo" href={link(`explorer/${g.id}`)}>
                <span className="governorate-photo-fallback">{g.name}</span>
                <span className="governorate-photo-caption">دليل المحافظة</span>
              </a>
              <div className="city-index-body">
                <span className="badge">محافظة</span>
                <h3>{g.name}</h3>
                <p className="city-index-meta">{g.unit_count} وحدة إدارية · {g.settlement_count} وحدة محلية</p>
                <a className="btn city-index-link" href={link(`explorer/${g.id}`)}>استكشف {g.name}</a>
              </div>
            </article>
          ))}
        </div>
      </div>
    );
  }

  if (!gov) return <div className="container"><p className="notice">جارٍ التحميل…</p></div>;

  const units = [...toArray(gov.units)].sort((a, b) => a.name.localeCompare(b.name, 'ar'));
  const nq = normalizeName(text);
  const visible = nq ? units.map(u => ({
    ...u,
    settlements: toArray(u.settlements).filter(s => normalizeName(s.name).includes(nq))
  })).filter(u => normalizeName(u.name).includes(nq) || u.settlements.length) : units;

  return (
    <div className="container admin-place-page">
      <PageHead title={`محافظة ${gov.name}`} crumbs={[{ label: 'الرئيسية', href: '#/' }, { label: 'استكشاف المحافظات', href: link('explorer') }, { label: gov.name }]}>
        <p>{`${gov.unit_count} مراكز وأقسام ووحدات إدارية، و${gov.settlement_count} وحدة محلية تابعة.`}</p>
        <a className="more" href={`#/atlas?governorate=${encodeURIComponent(gov.name)}`}>عرض المعالم المسجلة لمحافظة {gov.name}</a>
        <div className="profile-actions">
          <FavoriteButton record={{ type: 'governorate', id: gov.id, name: gov.name, key: `governorate:${gov.id}`, url: link(`explorer/${gov.id}`), mapUrl: GMAPS(`${gov.name}, Egypt`) }} />
        </div>
      </PageHead>

      <label className="division-search-label" htmlFor="div-search">ابحث داخل المحافظة</label>
      <input id="div-search" className="division-search" type="search" placeholder="اكتب اسم مركز أو مدينة أو قرية" value={text} onChange={e => setText(e.target.value)} />

      <section className="section">
        <div className="section-heading">
          <div><h2>المراكز والأقسام والوحدات</h2><p>اضغط على أي اسم لعرض وحداته المحلية.</p></div>
          <span className="section-count">{visible.length}</span>
        </div>
        {visible.length === 0 && <Notice>لا توجد نتيجة مطابقة للاسم المكتوب.</Notice>}
        {visible.map(u => (
          <details className="admin-unit" key={u.id}>
            <summary>
              <strong>{u.name}</strong>
              <small>{u.type} · {toArray(u.settlements).length} {u.children_label}</small>
            </summary>
            <p>
              <a className="map-link" href={GMAPS(`${u.name}, ${gov.name}, Egypt`)} target="_blank" rel="noopener noreferrer">ابحث عن {u.name} على الخريطة</a>
            </p>
            {toArray(u.settlements).length === 0
              ? <p className="notice">لا توجد وحدات محلية مسجلة تحت هذا الاسم في المصدر.</p>
              : (
                <ul className="settlement-list admin-place-list">
                  {toArray(u.settlements).map(s => (
                    <li key={s.id}>
                      <a href={GMAPS(`${s.name}, ${u.name}, ${gov.name}, Egypt`)} target="_blank" rel="noopener noreferrer">{s.name}</a>
                      <small> {s.id}</small>
                    </li>
                  ))}
                </ul>
              )}
          </details>
        ))}
      </section>

      <section className="section">
        <div className="section-heading">
          <div><h2>المعالم المسجلة في المحافظة</h2><p>سجلات الدليل التي تذكر هذه المحافظة، مع مصدر كل سجل.</p></div>
          <span className="section-count">{records.length}</span>
        </div>
        {records.length === 0
          ? <Notice>لا توجد سجلات معالم مضافة لهذه المحافظة بعد.</Notice>
          : (
            <div className="grid catalog-grid">
              {records.map((x, i) => (
                <article className="card catalog-card" key={i}>
                  <div className="catalog-card-body">
                    <span className="badge">{x.governorate}</span>
                    <h2>{x.name}</h2>
                    {x.location && <p className="catalog-location">{x.location}</p>}
                    {x.summary && <p>{x.summary}</p>}
                    {x.visit_status && <p className="catalog-status"><b>حالة الزيارة:</b> {x.visit_status}</p>}
                    {x.source_url && /^https:\/\//.test(x.source_url) && (
                      <div className="catalog-links"><a className="more source-link" href={x.source_url} target="_blank" rel="noopener noreferrer">{x.source_title || 'مصدر المعلومات'}</a></div>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
      </section>

      <p className="scope-note">{index?.metadata?.scope_note || ''}</p>
      <p><a className="btn" href={link('explorer')}>العودة إلى المحافظات</a></p>
    </div>
  );
}
