import { useEffect, useState } from 'react';
import { imageMap, loadCatalog, link } from '../data.js';
import { FavoriteButton, Img, Notice, PageHead } from '../ui.jsx';

const CATEGORY = { historical: 'تاريخي/أثري', cultural: 'ثقافي/تراثي', religious: 'ديني' };
const DETAILS = [
  ['هضبة الجيزة', ['pyramids-of-giza', 'great-sphinx']],
  ['المتحف المصري الكبير', ['grand-egyptian-museum']],
  ['طيبة القديمة', ['karnak-temple', 'luxor-temple']]
];

export default function Catalog({ site, landmarks, type }) {
  const [data, setData] = useState(null);
  useEffect(() => { loadCatalog().then(setData).catch(() => setData({ catalog: {}, additions: [], media: {} })); }, []);
  if (!data) return <div className="container"><p className="notice">جارٍ التحميل…</p></div>;

  const category = CATEGORY[type];
  const base = (data.catalog.landmarks || []).filter(x => (x.categories || []).includes(category));
  const extra = data.additions.filter(x => (x.categories || []).includes(category));
  const records = [...base, ...extra];
  const images = imageMap(data.media);

  return (
    <div className="container">
      <PageHead title={site.types[type] || 'المعالم'}>
        <p>{`يعرض هذا القسم ${base.length} سجلًا من ملف المعالم${extra.length ? `، بالإضافة إلى ${extra.length} سجلًا موثقًا إضافيًا` : ''}.`}</p>
      </PageHead>
      {records.length === 0 && <Notice>لا توجد عناصر في هذا القسم بعد.</Notice>}
      <div className="grid catalog-grid">
        {records.map((item, i) => {
          const photo = images.get(`${item.governorate}|${item.name}`);
          const facts = (item.facts || []).slice(0, 2);
          const links = DETAILS.filter(([needle]) => item.name.includes(needle))
            .flatMap(([, ids]) => ids).map(id => landmarks.find(l => l.id === id)).filter(Boolean);
          const meta = [item.governorate, item.location].filter(Boolean).join(' · ');
          return (
            <article className="card catalog-card" key={i}>
              <div className="thumb">
                <Img src={photo?.image} alt={photo?.alt || item.name} />
                {meta && <span className="card-info">{meta}</span>}
              </div>
              <div className="catalog-card-body">
                <span className="badge">{item.governorate}</span>
                <h2>{item.name}</h2>
                {photo?.image_type === 'illustration' && <p className="catalog-note">رسم توضيحي أصلي؛ ليس صورة فوتوغرافية للمكان.</p>}
                {item.location && <p className="catalog-location">{item.location}</p>}
                {item.summary && <p>{item.summary}</p>}
                {facts.length > 0 && <ul className="plain">{facts.map((f, k) => <li key={k}>{f}</li>)}</ul>}
                {item.visit_status && <p className="catalog-status"><b>حالة الزيارة:</b> {item.visit_status}</p>}
                {item.visit_note && <p className="catalog-note">{item.visit_note}</p>}
                {links.length > 0 && (
                  <div className="catalog-links">{links.map(l => <a className="more" key={l.id} href={link(`landmark/${l.id}`)}>تفاصيل {l.name}</a>)}</div>
                )}
                {item.source_url && /^https:\/\//.test(item.source_url) && (
                  <div className="catalog-links"><a className="more source-link" href={item.source_url} target="_blank" rel="noopener noreferrer">{item.source_title || 'مصدر المعلومات'}</a></div>
                )}
                <FavoriteButton record={{ type: 'catalog', id: `${item.governorate}:${item.name}`, name: item.name, governorate: item.governorate, key: `catalog:${item.governorate}:${item.name}`, url: `#/atlas?governorate=${encodeURIComponent(item.governorate)}&search=${encodeURIComponent(item.name)}`, image: photo?.image || '' }} />
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
