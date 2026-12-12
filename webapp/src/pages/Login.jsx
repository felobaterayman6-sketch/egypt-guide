import { useEffect, useState } from 'react';
import { useAuth } from '../auth.jsx';
import { link } from '../data.js';
import { PageHead } from '../ui.jsx';

const EMPTY = { name: '', email: '', phone: '', password: '' };

export default function Login() {
  const { user, register, login } = useAuth();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // بعد الدخول نرجع للصفحة الرئيسية
  useEffect(() => {
    if (user) { location.hash = '#/'; window.scrollTo(0, 0); }
  }, [user]);

  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));

  const submit = async e => {
    e.preventDefault();
    if (busy) return;
    setError('');
    setNotice('');
    setBusy(true);
    try {
      if (mode === 'signup') {
        const created = await register({ name: form.name, email: form.email, phone: form.phone, password: form.password });
        if (!created) {
          setNotice('اتعمل الحساب. سجّل الدخول بنفس البيانات.');
          setForm(f => ({ ...f, identifier: form.email || form.phone, password: '' }));
          setMode('login');
        }
      } else {
        await login({ identifier: form.identifier, password: form.password });
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (user) return <div className="container"><p className="notice">جارٍ تحويلك إلى الصفحة الرئيسية…</p></div>;

  return (
    <div className="container auth-page">
      <PageHead title={mode === 'login' ? 'تسجيل الدخول' : 'إنشاء حساب'}>
        <p>الحساب بيحفظ بياناتك معاك، وتقدر تسجّل الدخول بالبريد أو رقم الموبايل.</p>
      </PageHead>
      <div className="auth-card">
        <div className="auth-tabs">
          <button type="button" className={mode === 'login' ? 'active' : ''}
            onClick={() => { setMode('login'); setError(''); setNotice(''); }}>دخول</button>
          <button type="button" className={mode === 'signup' ? 'active' : ''}
            onClick={() => { setMode('signup'); setError(''); setNotice(''); }}>حساب جديد</button>
        </div>

        {/* method="post" احتياطي: لو الجافاسكريبت اتوقف لأي سبب، الفورم مايبعتش كلمة السر في اللينك */}
        <form className="auth-form" autoComplete="on" method="post" onSubmit={submit}>
          {mode === 'signup' && (
            <label>الاسم
              <input type="text" name="name" autoComplete="name" value={form.name} onChange={set('name')} placeholder="اسمك" required />
            </label>
          )}
          {mode === 'signup' ? (
            <>
              <label>البريد الإلكتروني
                <input type="email" name="email" autoComplete="email" value={form.email} onChange={set('email')} placeholder="name@example.com" required />
              </label>
              <label>رقم الموبايل
                <input type="tel" name="phone" autoComplete="tel" value={form.phone} onChange={set('phone')} placeholder="01xxxxxxxxx" required dir="ltr" />
              </label>
            </>
          ) : (
            <label>البريد الإلكتروني أو رقم الموبايل
              <input type="text" name="identifier" autoComplete="username" value={form.identifier || ''} onChange={set('identifier')} placeholder="name@example.com أو 01xxxxxxxxx" required />
            </label>
          )}
          <label>كلمة المرور
            <input type="password" name="password" autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
              value={form.password} onChange={set('password')} placeholder="8 أحرف على الأقل" required minLength={mode === 'signup' ? 8 : undefined} />
          </label>
          <button type="submit" className="auth-submit" disabled={busy}>
            {busy ? 'جارٍ التنفيذ…' : mode === 'login' ? 'دخول' : 'إنشاء الحساب'}
          </button>
        </form>

        {notice && <p className="auth-notice" role="status">{notice}</p>}
        {error && <p className="auth-error" role="alert">{error}</p>}
        <p className="auth-locked">
          بنحفظ الاسم والبريد ورقم الموبايل فقط، وكلمة المرور محفوظة مشفّرة. مش بنشارك بياناتك مع حد.
        </p>
        <p className="auth-locked"><a href={link('reset') + '/'}>نسيت كلمة المرور؟</a></p>
      </div>
    </div>
  );
}
