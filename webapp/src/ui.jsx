import { useEffect, useState } from 'react';
import { asset, hasThumbs, link, thumb } from './data.js';
import { hasKey, toggleFavorite, toggleTrip, useLists } from './saved.js';
import { useAuth } from './auth.jsx';

export const Img = ({ src, alt = '', sizes = '(max-width: 700px) 92vw, 340px' }) => src ? (
  <img src={asset(src)} alt={alt} loading="lazy" decoding="async"
    srcSet={hasThumbs(src) ? `${asset(thumb(src, 480))} 480w, ${asset(thumb(src, 900))} 900w` : undefined}
    sizes={hasThumbs(src) ? sizes : undefined}
    onError={e => { e.currentTarget.style.display = 'none'; }} />
) : null;

export const Section = ({ title, id, children }) => (title && children) ? (
  <section className="section" id={id}><h2>{title}</h2>{children}</section>
) : null;

export const Prose = ({ text }) => <div className="prose">{(Array.isArray(text) ? text : [text]).filter(Boolean).map((t, i) => <p key={i}>{t}</p>)}</div>;

export const Bullets = ({ items }) => {
  const list = (Array.isArray(items) ? items : [items]).filter(Boolean);
  return list.length ? <ul className="plain">{list.map((t, i) => <li key={i}>{t}</li>)}</ul> : null;
};

export function FavoriteButton({ record }) {
  const { favorites, trip } = useLists();
  const { user } = useAuth();
  const inTrip = hasKey(trip, record.key), fav = hasKey(favorites, record.key);
  return (
    <>
      <button type="button" className={'favorite-btn' + (inTrip ? ' is-saved' : '')} aria-pressed={inTrip}
        onClick={e => { e.preventDefault(); toggleTrip(record); }}>
        {inTrip ? '✓ في رحلتي' : '+ أضف لرحلتي'}
      </button>
      {user ? (
        <button type="button" className={'favorite-btn heart-btn' + (fav ? ' is-saved' : '')} aria-pressed={fav}
          onClick={e => { e.preventDefault(); toggleFavorite(record); }}>
          {fav ? '♥ في المفضلة' : '♡ أضف للمفضلة'}
        </button>
      ) : (
        <a className="favorite-btn heart-btn" href={link('login')} title="سجّل دخولك لحفظ المفضلة على حسابك">♡ المفضلة (سجّل دخولك)</a>
      )}
    </>
  );
}

export function Gallery({ items }) {
  const list = Array.isArray(items) ? items.filter(i => i && i.src) : [];
  return list.length ? (
    <div className="gallery">{list.map((i, k) => (
      <figure key={k}><div className="ph"><Img src={i.src} alt={i.caption} /></div><figcaption>{i.caption}</figcaption></figure>
    ))}</div>
  ) : null;
}

export function PageHead({ crumbs = [], title, children }) {
  useEffect(() => { if (title) document.title = title; }, [title]);
  return (
    <div className="page-head">
      {crumbs.length > 0 && (
        <p className="crumbs">{crumbs.map((c, i) => (
          <span key={i}>{i > 0 && ' / '}{c.href ? <a href={c.href}>{c.label}</a> : c.label}</span>
        ))}</p>
      )}
      <h1>{title}</h1>
      {children}
    </div>
  );
}

export const Notice = ({ children }) => <p className="notice">{children}</p>;

export const LandmarkCard = ({ l, extra = '' }) => {
  const info = [l.governorate, l.built, l.visit_status].filter(Boolean).slice(0, 2).join(' · ');
  return (
    <article className={'card' + (extra ? ' ' + extra : '')}>
      <div className="thumb"><Img src={l.image} alt={l.name} />{info && <span className="card-info">{info}</span>}</div>
      <div>
        <h3>{l.name}</h3>
        <p>{l.summary}</p>
        <a className="more" href={link(`landmark/${l.id}`)}>اقرأ المزيد</a>
        <FavoriteButton record={{ type: 'landmark', id: l.id, name: l.name, governorate: l.governorate || '', key: `landmark:${l.id}`, url: `#/landmark/${l.id}`, image: l.image }} />
      </div>
    </article>
  );
};

export const CityCard = ({ c, extra = '' }) => {
  const bits = [
    c.images?.length ? `${c.images.length} صور` : '',
    c.foods?.length ? `${c.foods.length} أكلات` : '',
    c.history?.length ? `${c.history.length} محطات تاريخية` : ''
  ].filter(Boolean).join(' · ');
  return (
    <article className={'card' + (extra ? ' ' + extra : '')}>
      <div className="thumb"><Img src={c.image} alt={c.name} />{bits && <span className="card-info">{bits}</span>}</div>
      <div>
        <h3>{c.name}</h3>
        <p>{c.summary}</p>
        <a className="more" href={link(`city/${c.id}`)}>اقرأ المزيد</a>
        <FavoriteButton record={{ type: 'city', id: c.id, name: c.name, key: `city:${c.id}`, url: `#/city/${c.id}`, image: c.image }} />
      </div>
    </article>
  );
};
