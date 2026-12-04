import { oldPage } from '../data.js';
import { LandmarkCard, Notice, PageHead } from '../ui.jsx';

export default function Landmarks({ site, landmarks, query }) {
  const type = query.get('type');
  const list = type ? landmarks.filter(l => (l.types || []).includes(type)) : landmarks;
  const title = (type && site.types[type]) || 'كل المعالم';
  return (
    <div className="container">
      <PageHead title={title} />
      <div className="filters">
        <a href="#/landmarks" className={!type ? 'active' : ''}>كل الأنواع</a>
        {Object.entries(site.types).map(([k, v]) => (
          <a key={k} href={`#/landmarks?type=${k}`} className={k === type ? 'active' : ''}>{v}</a>
        ))}
      </div>
      {list.length
        ? <div className="grid">{list.map(l => <LandmarkCard key={l.id} l={l} />)}</div>
        : <Notice>لا توجد عناصر في هذا القسم بعد.</Notice>}
      <p className="notice">للقائمة الكاملة للمعالم السياحية المسجلة في الدليل (بمصادرها)، <a href={oldPage('landmarks.html') + (type ? '?type=' + type : '')}>افتح صفحة المعالم الكاملة</a>.</p>
    </div>
  );
}
