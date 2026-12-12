import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { SITE_BASE, byId, getJSON } from './data.js';
import { useRoute } from './router.jsx';
import { AuthProvider } from './auth.jsx';
import Layout from './Layout.jsx';
import Home from './pages/Home.jsx';
import Cities from './pages/Cities.jsx';
import City from './pages/City.jsx';
import Landmarks from './pages/Landmarks.jsx';
import Landmark from './pages/Landmark.jsx';
import Trip from './pages/Trip.jsx';
import Atlas from './pages/Atlas.jsx';
import Search from './pages/Search.jsx';
import Explorer from './pages/Explorer.jsx';
import Login from './pages/Login.jsx';
import Reset from './pages/Reset.jsx';
import NotFound from './pages/NotFound.jsx';

// تنسيقات الموقع (style.css و react.css و fonts.css) صارت في index.html مباشرة،
// فالمتصفح يبدأ تحميلها مع الصفحة بدل ما يستنى ملف الجافاسكريبت يشتغل الأول.
const CITY_PAGES = ['', 'cities', 'city', 'landmark', 'search'];
const LANDMARK_PAGES = ['', 'cities', 'city', 'landmarks', 'landmark'];

async function loadFor(page) {
  const site = await getJSON('data/site.json');
  const wantCities = CITY_PAGES.includes(page);
  const wantLandmarks = LANDMARK_PAGES.includes(page);
  if (!wantCities && !wantLandmarks) return { site, cities: [], landmarks: [], index: null };
  const index = await getJSON('data/index.json');
  const [cities, landmarks] = await Promise.all([
    wantCities ? byId('cities')(index.cities) : [],
    wantLandmarks ? byId('landmarks')(index.landmarks) : []
  ]);
  return { site, cities, landmarks, index };
}

function App() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const { page, id, query } = useRoute();

  // تحميل ما تحتاجه الصفحة فقط، بدل تحميل كل المدن والمعالم في كل صفحة
  useEffect(() => {
    let alive = true;
    setData(null);
    loadFor(page).then(d => { if (alive) setData(d); }).catch(e => { if (alive) setError(e.message); });
    return () => { alive = false; };
  }, [page]);
  useEffect(() => {
    if (!data) return;
    const t = { cities: 'المدن والمحافظات', city: data.cities.find(c => c.id === id)?.name,
      landmarks: 'المعالم', landmark: data.landmarks.find(l => l.id === id)?.name, trip: 'رحلتي',
      atlas: 'دليل معالم المحافظات', search: 'ابحث عن مكان', explorer: 'استكشاف المحافظات',
      login: 'تسجيل الدخول', reset: 'استرجاع كلمة المرور' }[page || 'home'];
    document.title = page && t ? `${t} | ${data.site.name}` : data.site.name;
  }, [data, page, id]);

  if (error) return <div className="container"><p className="notice">تعذّر تحميل الموقع. {error}</p></div>;
  if (!data) return <div className="container"><p className="notice">جارٍ التحميل…</p></div>;

  const routes = {
    '': () => <Home {...data} />,
    cities: () => <Cities {...data} />,
    city: () => <City {...data} id={id} />,
    landmarks: () => <Landmarks {...data} query={query} />,
    landmark: () => <Landmark {...data} id={id} />,
    atlas: () => <Atlas query={query} />,
    search: () => <Search {...data} query={query} />,
    explorer: () => <Explorer id={id} />,
    trip: () => <Trip />,
    login: () => <Login />,
    reset: () => <Reset query={query} />
  };
  const View = routes[page];
  return <Layout site={data.site} page={page}>{View ? <View /> : <NotFound />}</Layout>;
}

createRoot(document.getElementById('app')).render(<AuthProvider><App /></AuthProvider>);
