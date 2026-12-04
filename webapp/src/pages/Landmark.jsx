import { mapUrl } from '../data.js';
import { Bullets, FavoriteButton, Gallery, Img, Notice, PageHead, Prose, Section } from '../ui.jsx';

export default function Landmark({ site, cities, landmarks, id }) {
  const l = landmarks.find(x => x.id === id);
  if (!l) return <div className="container"><Notice>لم نجد هذا المعلم. <a href="#/">الرئيسية</a></Notice></div>;
  const city = cities.find(c => c.id === l.city);
  const facts = [['تاريخ البناء', l.built], ['البناء والتوسعة', l.builder]].filter(f => f[1]);
  return (
    <div className="container">
      <PageHead title={l.name} crumbs={[{ label: 'الرئيسية', href: '#/' }, ...(city ? [{ label: city.name, href: `#/city/${city.id}` }] : []), { label: l.name }]}>
        <div>{(l.types || []).map(t => <span key={t} className="badge">{site.types[t] || t}</span>)}</div>
      </PageHead>
      <div className="profile-actions">
        <FavoriteButton record={{ type: 'landmark', id: l.id, name: l.name, governorate: city?.name || '', key: `landmark:${l.id}`, url: `#/landmark/${l.id}`, image: l.image, mapUrl: mapUrl(`${l.name}, ${city?.name || ''}`) }} />
        <a className="map-link" href={mapUrl(`${l.name}, ${city?.name || ''}`)} target="_blank" rel="noopener noreferrer">ابحث عن موقع المعلم على الخريطة</a>
      </div>
      <div className="cover"><Img src={l.image} alt={l.name} /></div>
      {facts.length > 0 && (
        <div className="facts">{facts.map(([k, v]) => <div className="fact" key={k}><b>{k}</b>{v}</div>)}</div>
      )}
      <Section title="نبذة"><Prose text={l.summary} /></Section>
      {l.history?.length > 0 && (
        <Section title="تاريخ المعلم">
          <ol className="timeline">{l.history.map((h, i) => <li key={i}><b>{h.period}</b><br />{h.text}</li>)}</ol>
        </Section>
      )}
      {l.importance && <Section title="أهميته"><Prose text={l.importance} /></Section>}
      {l.description?.length > 0 && (
        <Section title="التفاصيل">
          <div className="prose">{l.description.map((d, i) => <div key={i}><h3>{d.title}</h3><p>{d.text}</p></div>)}</div>
        </Section>
      )}
      {l.events?.length > 0 && <Section title="أحداث بارزة"><Bullets items={l.events} /></Section>}
      {l.changes?.length > 0 && <Section title="تغييرات عبر الزمن"><Bullets items={l.changes} /></Section>}
      {l.images?.length > 0 && <Section title="الصور"><Gallery items={l.images} /></Section>}
    </div>
  );
}
