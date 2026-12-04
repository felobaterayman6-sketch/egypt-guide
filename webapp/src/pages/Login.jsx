import { useState } from 'react';
import { PageHead } from '../ui.jsx';

/* صفحة عرض فقط: لا تُرسل أي بيانات ولا تُخزَّن، لأن قاعدة البيانات لم تُربط بعد */
export default function Login() {
  const [mode, setMode] = useState('login');
  const [note, setNote] = useState('');

  return (
    <div className="container auth-page">
      <PageHead title={mode === 'login' ? 'تسجيل الدخول' : 'إنشاء حساب'}>
        <p>الحسابات هتكون متاحة بعد ربط قاعدة البيانات.</p>
      </PageHead>
      <div className="auth-card">
        <div className="auth-tabs">
          <button type="button" className={mode === 'login' ? 'active' : ''}
            onClick={() => { setMode('login'); setNote(''); }}>دخول</button>
          <button type="button" className={mode === 'signup' ? 'active' : ''}
            onClick={() => { setMode('signup'); setNote(''); }}>حساب جديد</button>
        </div>
        <p className="auth-notice">
          الدخول والتسجيل مش مفعّلين لسه. الحسابات هتشتغل بعد ربط قاعدة البيانات،
          وأي بيانات تتكتب هنا مش بتتسجل ولا بتتبعت لأي مكان.
        </p>
        <form className="auth-form" autoComplete="off"
          onSubmit={e => {
            e.preventDefault();
            setNote('مفيش قاعدة بيانات مربوطة بعد، فمفيش حساب اتسجل. البيانات اللي كتبتها لم تُحفظ.');
          }}>
          {mode === 'signup' && (
            <label>الاسم
              <input type="text" autoComplete="off" placeholder="اسمك" disabled />
            </label>
          )}
          <label>البريد الإلكتروني
            <input type="email" autoComplete="off" placeholder="name@example.com" disabled />
          </label>
          <label>كلمة المرور
            <input type="password" autoComplete="new-password" placeholder="••••••••" disabled />
          </label>
          <p className="auth-locked">الحقول مقفولة للعرض بس، عشان محدش يكتب كلمة مرور حقيقية في صفحة مش بتسجل حاجة.</p>
          <button type="submit" className="auth-submit">
            {mode === 'login' ? 'دخول' : 'إنشاء الحساب'}
          </button>
        </form>
        {note && <p className="auth-note" role="status">{note}</p>}
      </div>
    </div>
  );
}
