import { useAuth } from '../auth.jsx';
import { link } from '../data.js';
import { minutesText, removeFavorite, replaceTrip, retrySave, useLists } from '../saved.js';
import { PageHead } from '../ui.jsx';

const KIND = { city: 'مدينة', governorate: 'محافظة', landmark: 'معلم' };
const STATUS = { saving: 'جارٍ الحفظ…', saved: 'تم الحفظ على حسابك', error: 'تعذّر الحفظ على حسابك' };

export default function Trip() {
  const { user, loading } = useAuth();
  const { favorites, trip: items, status } = useLists();
  const update = next => replaceTrip(next);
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
      <PageHead title="رحلتي">
        <p>احفظ المحافظات والمعالم في مفضلتك، ورتّب محطات رحلتك وحدد مدة كل زيارة.</p>
        {loading ? null : user ? (
          <p className="notice sync-note" role="status" aria-live="polite">
            مرحبًا {user.name}. مفضلتك ورحلتك محفوظتان على حسابك ({STATUS[status] || 'محفوظة'}).
            {status === 'error' && <> <button type="button" className="btn" onClick={retrySave}>إعادة المحاولة</button></>}
          </p>
        ) : (
          <p className="notice sync-note">رحلتك الآن محفوظة على جهازك فقط. <a href={link('login')}>سجّل دخولك</a> لتحفظ المفضلة والرحلة على حسابك وتفتحهما من أي جهاز.</p>
        )}
      </PageHead>

      <section className="section" id="favorites">
        <h2>♥ المفضلة <span className="section-count">{user ? favorites.length : 0}</span></h2>
        {!user ? (
          <p className="notice">المفضلة متاحة لأصحاب الحسابات. <a href={link('login')}>سجّل دخولك أو أنشئ حسابًا</a>.</p>
        ) : favorites.length === 0 ? (
          <p className="notice">لا توجد عناصر في مفضلتك بعد. اضغط «أضف للمفضلة» في صفحة محافظة أو معلم.</p>
        ) : (
          <ul className="trip-list">
            {favorites.map(item => (
              <li key={item.key}>
                <article className="trip-card">
                  <span className="badge">{KIND[item.type] || 'مكان'}</span>
                  <h3><a href={item.url || link('cities')}>{item.name}</a></h3>
                  {item.governorate && <p>المحافظة: {item.governorate}</p>}
                  <div className="trip-card-actions">
                    <a className="more" href={item.url || link('cities')}>فتح المكان</a>
                    <button type="button" className="remove-saved" onClick={() => removeFavorite(item.key)}>إزالة من المفضلة</button>
                  </div>
                </article>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="section" id="trip">
        <h2>🧭 خطة الرحلة</h2>
        <div className="trip-toolbar">
          <span className="section-count">{items.length} أماكن في الرحلة</span>
          {items.length > 0 && (
            <>
              <span className="trip-total">إجمالي مدة الزيارة: <b>{total ? minutesText(total) : 'لم تُحدَّد بعد'}</b></span>
              <button className="btn remove-saved" type="button" onClick={() => update([])}>مسح الرحلة</button>
            </>
          )}
        </div>
        {items.length === 0
          ? <p className="notice">لم تضف محطات بعد. اضغط «أضف لرحلتي» في بطاقة مدينة أو محافظة أو معلم.</p>
          : (
            <ol className="trip-list">
              {items.map((item, index) => (
                <li key={item.key}>
                  <article className="trip-card">
                    <span className="badge">{KIND[item.type] || 'مكان'}</span>
                    <h3><a href={item.url || link('cities')}>{item.name}</a></h3>
                    {item.governorate && <p>المحافظة: {item.governorate}</p>}
                    <label className="trip-duration">مدة الزيارة بالدقائق (اختياري)
                      <input type="number" min="15" max="720" step="15" value={item.durationMinutes || ''} inputMode="numeric"
                        onChange={e => {
                          const raw = e.target.value;
                          const next = items.map(x => ({ ...x }));
                          if (!raw.trim()) delete next[index].durationMinutes;
                          else next[index].durationMinutes = Math.min(720, Math.max(15, Number(raw) || 15));
                          update(next);
                        }} />
                    </label>
                    <div className="trip-card-actions">
                      <a className="more" href={item.url || link('cities')}>فتح المكان</a>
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
      </section>
    </div>
  );
}
