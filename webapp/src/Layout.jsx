import { useState } from 'react';
import { link, oldPage } from './data.js';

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
        <p>{site?.footer} © {new Date().getFullYear()}</p>
      </footer>
    </>
  );
}
