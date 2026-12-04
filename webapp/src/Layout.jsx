import { useState } from 'react';
import { link, oldPage } from './data.js';

const CREDITS = 'https://github.com/felobaterayman6-sketch/egypt-guide/blob/main/data/image_credits.md';

function Footer({ site }) {
  const c = site?.creator || {};
  return (
    <div className="container footer-grid">
      <div className="footer-block">
        <h3>عن الموقع</h3>
        <p>{site?.footer} © {new Date().getFullYear()}</p>
      </div>
      <div className="footer-block">
        <h3>عن المعدّ</h3>
        <p><b>{c.name}</b>{c.nameAr ? ` — ${c.nameAr}` : ''}</p>
        <p>{c.about}</p>
        <p className="footer-links">
          <a href={`mailto:${c.email}`}>{c.email}</a>
          {c.whatsapp && <a href={`https://wa.me/${c.whatsapp}`} target="_blank" rel="noopener noreferrer">واتساب {c.whatsappLabel || c.whatsapp}</a>}
        </p>
      </div>
      <div className="footer-block">
        <h3>المصادر والتراخيص</h3>
        <p>نصوص الصفحات مبنية على مقالات ويكيبيديا العربية (رخصة CC BY-SA 4.0) وأُعيدت صياغتها واختصارها.</p>
        <p>الصور من ويكيميديا كومنز، وترخيص كل صورة ومنشئها مذكوران في قائمة مصادر الصور.</p>
        <p>بيانات التقسيمات الإدارية من Open Admin Data — Egypt Administrative Divisions (رخصة CC BY 4.0).</p>
        <p className="footer-links"><a href={CREDITS} target="_blank" rel="noopener noreferrer">قائمة مصادر الصور وتراخيصها</a></p>
      </div>
    </div>
  );
}

const NAV = [
  ['/', 'الرئيسية'],
  ['cities', 'المدن والمحافظات'],
  ['landmarks', 'المعالم'],
  ['trip', 'خطتي']
];

export default function Layout({ site, children }) {
  const [open, setOpen] = useState(false);
  const name = site?.name || 'اكتشف مصر';
  return (
    <>
      <header className="site-header" id="site-header">
        <div className="container bar">
          <div className="brand-cluster">
            <a className="brand" href={link('')}>
              <span className="brand-logo" aria-hidden="true">{site?.logo || '🇪🇬'}</span>
              <span>{name}</span>
            </a>
          </div>
          <button className="menu-btn" aria-expanded={open} aria-controls="nav" aria-label="القائمة"
            onClick={() => setOpen(!open)}>☰</button>
          <nav id="nav" className={'nav' + (open ? ' open' : '')} aria-label="القائمة">
            {NAV.map(([href, label]) => <a key={href} href={link(href)}>{label}</a>)}
            <a href={oldPage('atlas.html')}>الأطلس</a>
            <a href={oldPage('search.html')}>بحث</a>
          </nav>
        </div>
      </header>
      <main id="app">{children}</main>
      <footer className="site-footer" id="site-footer">
        <Footer site={site} />
      </footer>
    </>
  );
}
