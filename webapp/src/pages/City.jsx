import { mapUrl, oldPage } from '../data.js';
import { Bullets, FavoriteButton, Gallery, Img, LandmarkCard, Notice, PageHead, Prose, Section } from '../ui.jsx';

const FoodCard = ({ f }) => (
  <article className="card">
    <div className="thumb"><Img src={f.image} alt={f.name} /></div>
    <div>
      <h3>{f.name}</h3>
      <p>{f.about}</p>
      {f.ingredients && <p><b>المكونات الأساسية:</b> {(Array.isArray(f.ingredients) ? f.ingredients : [f.ingredients]).join('، ')}</p>}
      {f.origin && <p><b>الأصل والتاريخ:</b> {f.origin}</p>}
      {f.famousIn && <p><b>اشتهرت في:</b> {f.famousIn}</p>}
    </div>
  </article>
);

export default function City({ site, cities, landmarks, id }) {
  const c = cities.find(x => x.id === id);
  if (!c) return <div className="container"><Notice>لم نجد هذه المدينة. <a href="#/">الرئيسية</a></Notice></div>;
  const local = landmarks.filter(l => l.city === c.id);
  return (
    <div className="container">
      <PageHead title={c.name} crumbs={[{ label: 'الرئيسية', href: '#/' }, { label: 'المدن والمحافظات', href: '#/cities' }, { label: c.name }]}>
        <a className="more" href={oldPage(`atlas.html?governorate=${encodeURIComponent(c.name)}`)}>عرض كل معالم محافظة {c.name} في الدليل</a>
      </PageHead>
      <div className="cover"><Img src={c.image} alt={c.name} /></div>
      <Section title="نبذة عن المدينة"><Prose text={c.summary} /></Section>
      {c.location && <Section title="الموقع"><Prose text={c.location} /></Section>}
      <Section title="تاريخ المدينة"><Prose text={c.history} /></Section>
      <div className="profile-actions">
        <FavoriteButton record={{ type: 'city', id: c.id, name: c.name, key: `city:${c.id}`, url: `#/city/${c.id}`, image: c.image, mapUrl: mapUrl(c.name) }} />
        <a className="map-link" href={mapUrl(c.name)} target="_blank" rel="noopener noreferrer">افتح موقع {c.name} على الخريطة</a>
      </div>
      <Section title="معالم المدينة">
        {local.length ? <div className="grid">{local.map(l => <LandmarkCard key={l.id} l={l} />)}</div> : <Notice>لا توجد صفحات معالم لهذه المدينة بعد.</Notice>}
      </Section>
      {c.foods?.length > 0 && (
        <Section title="أشهر الأكلات" id="foods">
          <div className="grid">{c.foods.map((f, i) => <FoodCard key={i} f={f} />)}</div>
        </Section>
      )}
      {c.images?.length > 0 && <Section title="الصور"><Gallery items={c.images} /></Section>}
    </div>
  );
}
