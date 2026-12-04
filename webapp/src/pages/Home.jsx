import { asset, link, oldPage } from '../data.js';
import { CityCard, LandmarkCard, Prose, Section } from '../ui.jsx';

// كروت المحافظات على الرئيسية: صفّان × 4 — عدّل الترتيب من هنا
const HOME_CITY_IDS = ['cairo', 'giza', 'luxor', 'aswan', 'alexandria', 'red-sea', 'south-sinai', 'matruh'];

export default function Home({ site, cities, landmarks }) {
  const h = site.hero;
  const byId = new Map(cities.map(c => [c.id, c]));
  const homeCities = HOME_CITY_IDS.map(id => byId.get(id)).filter(Boolean);
  const featured = landmarks.filter(l => l.featured);
  return (
    <>
      <section className="hero">
        <img className="hero-image" src={asset(site.hero.image)} alt="" aria-hidden="true" />
        <div className="hero-content">
          <h1>{h.title}</h1>
          <p>{h.subtitle}</p>
          <div className="hero-actions">
            <a className="btn" href="#cities">{h.button}</a>
            <a className="btn hero-search-link" href={oldPage('search.html')}>ابحث عن مكان</a>
          </div>
        </div>
      </section>
      <div className="container">
        <Section title={site.ui.featured}>
          <div className="grid home-grid">{featured.map(l => <LandmarkCard key={l.id} l={l} extra="home-card" />)}</div>
        </Section>
        <Section title={site.ui.about}><Prose text={site.intro} /></Section>
        <Section title={site.ui.citiesTitle} id="cities">
          <div className="grid home-grid home-grid-4">{homeCities.map(c => <CityCard key={c.id} c={c} extra="home-card" />)}</div>
          <p className="home-cities-more"><a className="btn" href={link('cities')}>عرض كل المحافظات ({cities.length})</a></p>
        </Section>
      </div>
    </>
  );
}
