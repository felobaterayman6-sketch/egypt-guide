import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { link } from '../data.js';
import { PageHead } from '../ui.jsx';

/* صفحة إعادة تعيين كلمة المرور:
   - من غير توكن: بتطلب الإيميل أو الموبايل وتبعت رابط.
   - مع ?token=...: بتحدد كلمة مرور جديدة. */
export default function Reset({ query }) {
  const token = (query && query.get('token')) || '';
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [done, setDone] = useState(false);

  useEffect(() => { setError(''); setNotice(''); }, [token]);

  const askForLink = async e => {
    e.preventDefault();
    if (busy) return;
    setBusy(true); setError(''); setNotice('');
    try {
      const d = await api.forgot({ identifier });
      setNotice(d.message || 'لو البيانات دي مسجّلة عندنا، هيوصلك رابط لإعادة تعيين كلمة المرور.');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const setNewPassword = async e => {
    e.preventDefault();
    if (busy) return;
    if (password !== confirm) { setError('كلمتا المرور مش متطابقتين.'); return; }
    setBusy(true); setError('');
    try {
      const d = await api.reset({ token, password });
      setNotice(d.message || 'تم تغيير كلمة المرور.');
      setDone(true);
      try { history.replaceState(null, '', link('reset') + '/'); } catch {}
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <div className="container auth-page">
        <PageHead title="تم تغيير كلمة المرور">
          <p>كلمة المرور الجديدة شغالة خلاص، وكل الأجهزة اللي كانت داخلة خرجت.</p>
        </PageHead>
        <div className="auth-card">
          <p className="auth-notice" role="status">{notice}</p>
          <p><a className="auth-submit" href={link('login') + '/'} style={{ display: 'block', textAlign: 'center', textDecoration: 'none' }}>تسجيل الدخول</a></p>
        </div>
      </div>
    );
  }

  return (
    <div className="container auth-page">
      <PageHead title={token ? 'كلمة مرور جديدة' : 'استرجاع كلمة المرور'}>
        <p>{token ? 'اختار كلمة مرور جديدة لحسابك.' : 'اكتب بريدك الإلكتروني أو رقم موبايلك، ونبعتلك رابط تحدّد منه كلمة مرور جديدة.'}</p>
      </PageHead>
      <div className="auth-card">
        {token ? (
          <form className="auth-form" method="post" autoComplete="on" onSubmit={setNewPassword}>
            <label>كلمة المرور الجديدة
              <input type="password" name="password" autoComplete="new-password" value={password}
                onChange={e => setPassword(e.target.value)} placeholder="8 أحرف على الأقل" required minLength={8} />
            </label>
            <label>تأكيد كلمة المرور
              <input type="password" name="confirm" autoComplete="new-password" value={confirm}
                onChange={e => setConfirm(e.target.value)} placeholder="اكتبها تاني" required minLength={8} />
            </label>
            <button type="submit" className="auth-submit" disabled={busy}>
              {busy ? 'جارٍ التنفيذ…' : 'احفظ كلمة المرور'}
            </button>
          </form>
        ) : (
          <form className="auth-form" method="post" autoComplete="on" onSubmit={askForLink}>
            <label>البريد الإلكتروني أو رقم الموبايل
              <input type="text" name="identifier" autoComplete="username" value={identifier}
                onChange={e => setIdentifier(e.target.value)} placeholder="name@example.com أو 01xxxxxxxxx" required />
            </label>
            <button type="submit" className="auth-submit" disabled={busy}>
              {busy ? 'جارٍ الإرسال…' : 'ابعتلي رابط'}
            </button>
          </form>
        )}

        {notice && <p className="auth-notice" role="status">{notice}</p>}
        {error && <p className="auth-error" role="alert">{error}</p>}
        <p className="auth-locked">
          <a href={link('login') + '/'}>رجوع لتسجيل الدخول</a>
        </p>
      </div>
    </div>
  );
}
