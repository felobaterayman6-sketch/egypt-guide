import { useEffect, useState } from 'react';

// راوتر صغير: روابط حقيقية (‎/city/giza) على GitHub Pages، مع دعم الروابط القديمة بالهاش
const BASE = import.meta.env.BASE_URL;

const stripBase = p => (p.startsWith(BASE) ? p.slice(BASE.length) : p.replace(/^\/egypt-guide\//, ''));

function read() {
  // روابط قديمة بالهاش: #/city/giza → /egypt-guide/city/giza
  if (location.hash.startsWith('#/')) {
    const [p, q = ''] = location.hash.slice(1).split('?');
    const target = BASE + p.replace(/^\//, '') + (q ? '?' + q : '');
    try { history.replaceState(null, '', target); } catch {}
  }
  const path = stripBase(location.pathname).replace(/index\.html$/, '');
  const clean = path.replace(/^\/+|\/+$/g, '');
  return '/' + clean + location.search;
}

export function useRoute() {
  const [route, setRoute] = useState(read);
  useEffect(() => {
    const onChange = () => { setRoute(read()); window.scrollTo(0, 0); };
    addEventListener('popstate', onChange);
    addEventListener('hashchange', onChange);
    return () => { removeEventListener('popstate', onChange); removeEventListener('hashchange', onChange); };
  }, []);
  const [path, qs = ''] = route.split('?');
  const parts = path.split('/').filter(Boolean);
  return { parts, page: parts[0] || '', id: parts[1] || '', query: new URLSearchParams(qs) };
}
