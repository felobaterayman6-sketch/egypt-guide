/* إرسال إيميلات الموقع عبر Brevo (خطة مجانية، بدون كارت).
   لو BREVO_API_KEY مش متظبط، مبنبعتش حاجة وبنكتب في اللوج إن الإرسال مش متفعّل
   (ورابط إعادة التعيين بيظهر في اللوج بس لو MAIL_DEBUG=1، للتجربة المحلية). */

const BREVO_URL = 'https://api.brevo.com/v3/smtp/email';

function parseFrom(raw) {
  const s = String(raw || '').trim();
  if (!s) return null;
  const m = s.match(/^(.*)<([^>]+)>$/);
  if (m) return { name: m[1].trim().replace(/^"|"$/g, '') || 'اكتشف مصر', email: m[2].trim() };
  return { name: 'اكتشف مصر', email: s };
}

export function mailConfigured() {
  return !!process.env.BREVO_API_KEY && !!parseFrom(process.env.MAIL_FROM);
}

export async function sendResetMail({ to, name, link }) {
  const key = process.env.BREVO_API_KEY || '';
  const from = parseFrom(process.env.MAIL_FROM);

  if (!key || !from) {
    if (process.env.MAIL_DEBUG === '1') console.log('[mail:debug] reset link for', to, '->', link);
    else console.log('[mail:disabled] reset requested for', to, '- BREVO_API_KEY or MAIL_FROM is not set, nothing sent');
    return { sent: false, reason: 'not_configured' };
  }

  const subject = 'إعادة تعيين كلمة المرور | اكتشف مصر';
  const text = [
    `مرحبًا ${name || ''},`.trim(),
    '',
    'وصلنا طلب لإعادة تعيين كلمة المرور على موقع اكتشف مصر.',
    'افتح الرابط ده عشان تحدد كلمة مرور جديدة:',
    link,
    '',
    'الرابط صالح لمدة 30 دقيقة ولمرة واحدة بس.',
    'لو ما طلبتش إعادة التعيين، تجاهل الرسالة دي وكلمة مرورك هتفضل زي ما هي.'
  ].join('\n');

  const html = `<!doctype html><html lang="ar" dir="rtl"><body style="margin:0;background:#0e1517;padding:24px;font-family:Tahoma,Segoe UI,sans-serif;color:#f2efe9">
  <div style="max-width:520px;margin:0 auto;background:#141c1f;border:1px solid #263033;border-radius:16px;padding:24px">
    <p style="margin:0 0 16px;font-size:20px;font-weight:700">اكتشف مصر</p>
    <p style="margin:0 0 12px;line-height:1.9">مرحبًا ${escapeHtml(name || '')},</p>
    <p style="margin:0 0 12px;line-height:1.9">وصلنا طلب لإعادة تعيين كلمة المرور على حسابك.</p>
    <p style="margin:24px 0"><a href="${escapeHtml(link)}" style="display:inline-block;background:#1d6f5c;color:#fff;text-decoration:none;font-weight:700;padding:12px 28px;border-radius:12px">حدّد كلمة مرور جديدة</a></p>
    <p style="margin:0 0 8px;line-height:1.9;color:#a9b4b6;font-size:14px">الرابط صالح لمدة 30 دقيقة ولمرة واحدة بس.</p>
    <p style="margin:0;line-height:1.9;color:#a9b4b6;font-size:14px">لو ما طلبتش إعادة التعيين، تجاهل الرسالة دي وكلمة مرورك هتفضل زي ما هي.</p>
  </div>
</body></html>`;

  const res = await fetch(BREVO_URL, {
    method: 'POST',
    headers: { 'api-key': key, 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({ sender: from, to: [{ email: to, name: name || to }], subject, htmlContent: html, textContent: text })
  });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`brevo ${res.status}: ${body.slice(0, 200)}`);
  }
  return { sent: true };
}

function escapeHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
