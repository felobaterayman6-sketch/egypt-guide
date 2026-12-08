import { useState } from 'react';
import { useAuth } from './auth.jsx';
import { link } from './data.js';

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
        <h3>عن المطور</h3>
        <p><b>{c.name}</b>{c.nameAr ? ` — ${c.nameAr}` : ''}</p>
        <p>{c.about}</p>
        <p className="footer-links">
          <a href={`mailto:${c.email}`}>{c.email}</a>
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
  ['atlas', 'الأطلس'],
  ['search', 'بحث'],
  ['trip', 'رحلتي']
];

export default function Layout({ site, page = '', children }) {
  const [open, setOpen] = useState(false);
  const { user, loading, logout } = useAuth();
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
            {NAV.map(([href, label]) => (
              <a key={href} href={link(href)} className={page === href ? 'active' : ''}
                aria-current={page === href ? 'page' : undefined}>{label}</a>
            ))}
          </nav>
          {loading ? null : user ? (
            <div className="account-box">
              <span className="account-name" title={user.email}>{user.name}</span>
              <button type="button" className="account-out" onClick={logout}>خروج</button>
            </div>
          ) : (
            <a className={'login-btn' + (page === 'login' ? ' active' : '')} href={link('login')}>
              <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="8" r="3.4" /><path d="M4.8 20c0-3.6 3.2-6.2 7.2-6.2s7.2 2.6 7.2 6.2" /></svg>
              <span className="login-long">تسجيل دخول</span>
              <span className="login-short">دخول</span>
            </a>
          )}
        </div>
      </header>
      <main id="app">{children}</main>
      <footer className="site-footer" id="site-footer">
        <Footer site={site} />
      </footer>
    </>
  );
}
