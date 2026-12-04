import { useEffect, useState } from 'react';
import { getJSON, mapUrl, oldPage, toArray } from '../data.js';
import { FavoriteButton, Img, Notice, PageHead } from '../ui.jsx';

export default function Cities({ cities, landmarks }) {
  const [divisions, setDivisions] = useState(null);
  useEffect(() => { getJSON('data/governorates/index.json').then(setDivisions).catch(() => setDivisions({ governorates: [] })); }, []);
  const governorates = toArray(divisions?.governorates);
  return (
    <div className="container cities-index">
      <PageHead title="المدن والقرى حسب المحافظة">
        <p>صفحات تفصيلية للمدن السياحية، وقائمة بكل محافظات مصر. لتصفح المراكز والقرى داخل محافظة، افتح صفحة المحافظة الإدارية.</p>
      </PageHead>
      <section className="section" id="cities">
        <div className="section-heading">
          <div><h2>صفحات المدن السياحية</h2></div>
          <span className="section-count">{cities.length} مدن</span>
        </div>
        <div className="city-index-grid">
          {cities.map(c => {
            const count = landmarks.filter(l => l.city === c.id).length;
            return (
              <article className="city-index-card" key={c.id}>
                <a className="city-index-photo" href={`#/city/${c.id}`}>
                  <Img src={c.image} alt={c.name} />
                  <span className="photo-info">{count} معالم لها صفحات · {(c.foods || []).length} أكلات · {(c.images || []).length} صور</span>
                </a>
                <div className="city-index-body">
                  <span className="badge">صفحة تفصيلية</span>
                  <h3>{c.name}</h3>
                  <p>{c.summary}</p>
                  <p className="city-index-meta">{count} معالم لها صفحات تفصيلية</p>
                  <a className="btn city-index-link" href={`#/city/${c.id}`}>استكشف {c.name}</a>
                  <FavoriteButton record={{ type: 'city', id: c.id, name: c.name, key: `city:${c.id}`, url: `#/city/${c.id}`, image: c.image, mapUrl: mapUrl(c.name) }} />
                </div>
              </article>
            );
          })}
        </div>
      </section>
      <section className="section" id="governorates">
        <div className="section-heading">
          <div><h2>محافظات مصر</h2><p>اضغط على المحافظة لعرض مراكزها ومدنها وقرىها.</p></div>
          <span className="section-count">{governorates.length} محافظة</span>
        </div>
        {governorates.length === 0 && <Notice>جارٍ تحميل قائمة المحافظات…</Notice>}
        <div className="city-index-grid governorate-index-grid">
          {governorates.map((g, i) => (
            <article className="city-index-card governorate-index-card" key={g.id}>
              <a className="city-index-photo governorate-index-photo" href={oldPage(`city.html?unit=${g.id}`)}>
                <span className="governorate-photo-fallback">{g.name}</span>
                <span className="governorate-photo-caption">دليل المحافظة</span>
              </a>
              <div className="city-index-body">
                <span className="badge">محافظة</span>
                <h3>{g.name}</h3>
                <p>استكشف مراكز وأقسام ووحدات {g.name} ومعالمها المسجلة في الدليل.</p>
                <p className="city-index-meta">{g.unit_count} وحدة إدارية · {g.settlement_count} وحدة محلية</p>
                <a className="btn city-index-link" href={oldPage(`city.html?unit=${g.id}`)}>استكشف {g.name}</a>
                <FavoriteButton record={{ type: 'governorate', id: g.id, name: g.name, key: `governorate:${g.id}`, url: oldPage(`city.html?unit=${g.id}`), mapUrl: mapUrl(g.name) }} />
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
