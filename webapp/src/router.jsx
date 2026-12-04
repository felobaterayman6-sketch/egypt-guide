import { useEffect, useState } from 'react';
// راوتر صغير يعتمد على الـ hash: يعمل على GitHub Pages بدون إعدادات خادم
export function useRoute() {
  const read = () => (location.hash.replace(/^#/, '') || '/');
  const [route, setRoute] = useState(read);
  useEffect(() => {
    const onChange = () => { setRoute(read()); window.scrollTo(0, 0); };
    addEventListener('hashchange', onChange);
    return () => removeEventListener('hashchange', onChange);
  }, []);
  const [path, qs = ''] = route.split('?');
  const parts = path.split('/').filter(Boolean);
  return { parts, page: parts[0] || '', id: parts[1] || '', query: new URLSearchParams(qs) };
}
