import { useState } from 'react';
import { getSaved, minutesText, setSaved } from '../saved.js';
import { PageHead } from '../ui.jsx';

export default function Trip() {
  const [items, setItems] = useState(getSaved);
  const update = next => { setSaved(next); setItems(next); };
  const total = items.reduce((s, i) => s + (Number(i.durationMinutes) || 0), 0);
  const move = (from, dir) => {
    const to = from + dir;
    if (to < 0 || to >= items.length) return;
    const next = items.slice();
    [next[from], next[to]] = [next[to], next[from]];
    update(next);
  };
  return (
    <div className="container trip-page">
      <PageHead title="خطة رحلتي">
        <p>أضف المدن والمعالم من بطاقاتها، ورتّب المحطات وحدد مدة الزيارة المناسبة لك.</p>
        <p className="notice">خطتك تُحفظ على جهازك فقط ولا تُرسَل إلى أي خادم.</p>
      </PageHead>
      <div className="trip-toolbar">
        <span className="section-count">{items.length} أماكن محفوظة</span>
        {items.length > 0 && (
          <>
            <span className="trip-total">إجمالي مدة الزيارة: <b>{total ? minutesText(total) : 'لم تُحدَّد بعد'}</b></span>
            <button className="btn remove-saved" type="button" onClick={() => update([])}>مسح الخطة</button>
          </>
        )}
      </div>
      {items.length === 0
        ? <p className="notice">لم تحفظ أماكن بعد. اضغط «أضف لخطتي» في بطاقة مدينة أو معلم.</p>
        : (
          <ol className="trip-list">
            {items.map((item, index) => (
              <li key={item.key}>
                <article className="trip-card">
                  <span className="badge">{{ city: 'مدينة', governorate: 'محافظة', landmark: 'معلم' }[item.type] || 'مكان'}</span>
                  <h2><a href={item.url || '#/cities'}>{item.name}</a></h2>
                  {item.governorate && <p>المحافظة: {item.governorate}</p>}
                  <label className="trip-duration">مدة الزيارة بالدقائق (اختياري)
                    <input type="number" min="15" max="720" step="15" value={item.durationMinutes || ''} inputMode="numeric"
                      onChange={e => {
                        const raw = e.target.value;
                        const next = items.slice();
                        if (!raw.trim()) delete next[index].durationMinutes;
                        else next[index].durationMinutes = Math.min(720, Math.max(15, Number(raw) || 15));
                        update(next);
                      }} />
                  </label>
                  <div className="trip-card-actions">
                    <a className="more" href={item.url || '#/cities'}>فتح المكان</a>
                    {item.mapUrl && <a className="map-link" href={item.mapUrl} target="_blank" rel="noopener noreferrer">الخريطة</a>}
                    <button type="button" disabled={index === 0} onClick={() => move(index, -1)} aria-label={`تحريك ${item.name} لأعلى`}>↑</button>
                    <button type="button" disabled={index === items.length - 1} onClick={() => move(index, 1)} aria-label={`تحريك ${item.name} لأسفل`}>↓</button>
                    <button type="button" className="remove-saved" onClick={() => update(items.filter(x => x.key !== item.key))}>إزالة</button>
                  </div>
                </article>
              </li>
            ))}
          </ol>
        )}
    </div>
  );
}
