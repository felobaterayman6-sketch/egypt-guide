import crypto from 'node:crypto';
import express from 'express';
import bcrypt from 'bcryptjs';
import { MongoClient } from 'mongodb';
import { sendResetMail } from './mail.js';

const PORT = process.env.PORT || 3000;
const MONGODB_URI = process.env.MONGODB_URI || '';
const DB_NAME = process.env.DB_NAME || 'egypt_guide';
const ALLOWED = (process.env.ALLOWED_ORIGIN || 'https://felobaterayman6-sketch.github.io')
  .split(',').map(s => s.trim()).filter(Boolean);
const SESSION_DAYS = 14;
const PASSWORD_MAX_BYTES = 72;   // bcrypt بيتجاهل أي بايت بعد 72، فبنرفض الأطول بدل ما نقصّه في السر
const LOCK_AFTER_FAILS = 5;      // قفل مؤقت للحساب بعد 5 محاولات فاشلة
const LOCK_MINUTES = 15;
const IP_WINDOW_MS = 60000;      // نافذة حد الـ IP: 10 محاولات في الدقيقة
const IP_LIMIT = 10;
const FAILS_TTL_MS = 24 * 3600 * 1000;  // عدّاد الفشل القديم يتمسح لوحده بعد يوم
const RESET_TTL_MINUTES = 30;      // صلاحية رابط إعادة تعيين كلمة المرور
const RESET_COOLDOWN_SECONDS = 90; // مش أكتر من رابط واحد كل 90 ثانية لنفس الحساب
const SITE_ORIGIN = (process.env.SITE_ORIGIN || 'https://egypt-guide-five.vercel.app').replace(/\/+$/, '');

if (!MONGODB_URI) {
  console.error('MONGODB_URI is not set');
  process.exit(1);
}

const client = new MongoClient(MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
let db, users, sessions, userLists, limits, passwordResets;

async function connect() {
  await client.connect();
  db = client.db(DB_NAME);
  users = db.collection('users');
  sessions = db.collection('sessions');
  userLists = db.collection('user_lists');
  limits = db.collection('rate_limits');
  passwordResets = db.collection('password_resets');
  await userLists.createIndex({ userId: 1 }, { unique: true });
  /* عدادات المحاولات: صف لكل IP ولكل حساب، وTTL بيمسح الصفوف القديمة لوحده */
  await limits.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0, name: 'rate_limits_ttl' });
  await users.createIndexes([
    { key: { email: 1 }, unique: true, name: 'email_unique' },
    { key: { phone: 1 }, unique: true, name: 'phone_unique' }
  ]);
  /* روابط إعادة التعيين: بنخزّن الهاش بس، وTTL بيمسح المنتهي لوحده */
  await passwordResets.createIndex({ tokenHash: 1 }, { unique: true });
  await passwordResets.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0, name: 'password_resets_ttl' });
  await passwordResets.createIndex({ userId: 1 });
  await sessions.createIndex({ tokenHash: 1 }, { unique: true });
  await sessions.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
  console.log('mongo connected:', DB_NAME);
}

/* ---------- helpers ---------- */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function normalizePhone(raw) {
  let s = String(raw || '').replace(/[\s\-().]/g, '');
  if (!s) return '';
  if (s.startsWith('00')) s = '+' + s.slice(2);
  if (s.startsWith('+')) return /^\+\d{8,15}$/.test(s) ? s : '';
  if (/^01\d{9}$/.test(s)) return '+20' + s.slice(1);      // 01xxxxxxxxx
  if (/^1\d{9}$/.test(s)) return '+20' + s;                 // 1xxxxxxxxx
  if (/^20\d{10}$/.test(s)) return '+' + s;                 // 20xxxxxxxxxx
  if (/^\d{8,15}$/.test(s)) return '+' + s;                 // already international digits
  return '';
}

const clean = v => String(v == null ? '' : v).trim();
const publicUser = u => ({ id: String(u._id), name: u.name, email: u.email, phone: u.phone, createdAt: u.createdAt });

function hashToken(t) { return crypto.createHash('sha256').update(t).digest('hex'); }

const passwordBytes = p => Buffer.byteLength(p, 'utf8');

/* هاش وهمي ثابت: بنقارن بيه لما الحساب مش موجود عشان وقت الرد يبقى زي وقت الحساب الموجود */
let dummyHashPromise = null;
const dummyHash = () => (dummyHashPromise ||= bcrypt.hash(crypto.randomBytes(24).toString('hex'), 12));

/* ---------- عدادات المحاولات في الداتابيز ----------
   كلها في collection واحدة اسمها rate_limits عشان تفضل شغالة بعد أي restart
   أو لو Railway شغّل أكتر من نسخة، وTTL بيمسح الصفوف القديمة لوحده.
   نوعان من الصفوف:
     ip:<ip>    -> hits: مصفوفة أوقات المحاولات في آخر دقيقة
     acct:<مفتاح الحساب> -> n: عدد المحاولات الفاشلة، lockedUntil: نهاية القفل */
const ipKey = ip => 'ip:' + ip;
const acctKey = key => 'acct:' + key;

/* لو طلبين عملوا upsert لنفس الصف في نفس اللحظة ممكن واحد ياخد E11000، فبنعيد مرة واحدة */
async function onceOnDup(fn) {
  try { return await fn(); }
  catch (e) {
    if (e && e.code === 11000) return await fn();
    throw e;
  }
}

/* نافذة متحركة: بنشيل المحاولات الأقدم من دقيقة، وبعدين إما نسجّل المحاولة
   أو نرفضها لو العدد وصل الحد. الحساب والكتابة في عملية واحدة ذرّية. */
async function takeIpSlot(ip) {
  const now = Date.now();
  const cutoff = now - IP_WINDOW_MS;
  const recent = { $filter: { input: { $ifNull: ['$hits', []] }, as: 't', cond: { $gte: ['$$t', cutoff] } } };
  const doc = await onceOnDup(() => limits.findOneAndUpdate(
    { _id: ipKey(ip) },
    [
      { $set: { limited: { $gte: [{ $size: recent }, IP_LIMIT] } } },
      {
        $set: {
          hits: { $cond: ['$limited', recent, { $concatArrays: [recent, [now]] }] },
          expiresAt: new Date(now + 2 * IP_WINDOW_MS)
        }
      }
    ],
    { upsert: true, returnDocument: 'after' }
  ));
  return !!doc && doc.limited !== true;
}

/* قفل مؤقت لكل حساب بعد محاولات فاشلة متكررة، فوق حد الـ IP */
async function isLocked(key) {
  const doc = await limits.findOne({ _id: acctKey(key) }, { projection: { lockedUntil: 1 } });
  return !!doc && !!doc.lockedUntil && doc.lockedUntil.getTime() > Date.now();
}
async function noteFail(key) {
  const now = new Date();
  const lockUntil = new Date(now.getTime() + LOCK_MINUTES * 60000);
  await onceOnDup(() => limits.updateOne(
    { _id: acctKey(key) },
    [
      {
        $set: {
          n: {
            $cond: [
              { $gt: [{ $ifNull: ['$lockedUntil', new Date(0)] }, now] },   // مقفول بالفعل: منعدّش
              { $ifNull: ['$n', 0] },
              { $add: [{ $ifNull: ['$n', 0] }, 1] }
            ]
          }
        }
      },
      {
        $set: {
          lockedUntil: { $cond: [{ $gte: ['$n', LOCK_AFTER_FAILS] }, lockUntil, '$lockedUntil'] },
          n: { $cond: [{ $gte: ['$n', LOCK_AFTER_FAILS] }, 0, '$n'] },
          expiresAt: {
            $cond: [
              { $gte: ['$n', LOCK_AFTER_FAILS] },
              new Date(lockUntil.getTime() + 60000),
              new Date(now.getTime() + FAILS_TTL_MS)
            ]
          }
        }
      }
    ],
    { upsert: true }
  ));
}
async function clearFails(key) { await limits.deleteOne({ _id: acctKey(key) }); }

async function createSession(userId) {
  const token = crypto.randomBytes(32).toString('hex');
  const now = new Date();
  await sessions.insertOne({
    userId, tokenHash: hashToken(token), createdAt: now,
    expiresAt: new Date(now.getTime() + SESSION_DAYS * 864e5)
  });
  return token;
}

async function userFromRequest(req) {
  const auth = req.get('authorization') || '';
  const m = auth.match(/^Bearer\s+([a-f0-9]{64})$/i);
  if (!m) return null;
  const s = await sessions.findOne({ tokenHash: hashToken(m[1]), expiresAt: { $gt: new Date() } });
  if (!s) return null;
  const u = await users.findOne({ _id: s.userId });
  return u ? { user: u, session: s } : null;
}

/* rate limit: 10 محاولات في الدقيقة لكل IP على مسارات الحسابات */
async function rateLimit(req, res, next) {
  try {
    const allowed = await takeIpSlot(req.ip || 'unknown');
    if (!allowed) return res.status(429).json({ error: 'محاولات كثيرة. جرّب بعد دقيقة.' });
    next();
  } catch (e) {
    next(e);
  }
}

/* ---------- app ---------- */
const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(express.json({ limit: '300kb' }));
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Strict-Transport-Security', 'max-age=31536000');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Cache-Control', 'no-store');
  next();
});
app.use((req, res, next) => {
  const origin = req.get('origin');
  if (origin && ALLOWED.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, OPTIONS');
    res.setHeader('Access-Control-Max-Age', '600');
  }
  if (req.method === 'OPTIONS') return res.sendStatus(origin && ALLOWED.includes(origin) ? 204 : 403);
  next();
});

app.get('/api/health', (req, res) => res.json({ ok: true }));

app.post('/api/auth/register', rateLimit, async (req, res) => {
  try {
    const name = clean(req.body?.name);
    const email = clean(req.body?.email).toLowerCase();
    const phone = normalizePhone(req.body?.phone);
    const password = String(req.body?.password || '');

    if (name.length < 2 || name.length > 60) return res.status(400).json({ error: 'الاسم لازم يكون بين حرفين و60 حرفًا.' });
    if (!EMAIL_RE.test(email) || email.length > 120) return res.status(400).json({ error: 'البريد الإلكتروني غير صحيح.' });
    if (!phone) return res.status(400).json({ error: 'رقم الموبايل غير صحيح. اكتبه بالشكل 01xxxxxxxxx أو بالكود الدولي.' });
    if (password.length < 8) return res.status(400).json({ error: 'كلمة المرور لازم تكون 8 أحرف على الأقل.' });
    if (passwordBytes(password) > PASSWORD_MAX_BYTES) return res.status(400).json({ error: 'كلمة المرور طويلة جدًا. خليها 72 حرفًا إنجليزيًا كحد أقصى.' });

    /* بنحسب الهاش في كل الحالات، وبعدين نسجّل لو الإيميل والرقم مش مستخدمين.
       الرد واحد سواء الحساب اتعمل أو كان موجود، عشان محدش يعرف مين مسجّل في الموقع. */
    const passwordHash = await bcrypt.hash(password, 12);
    const clash = await users.findOne({ $or: [{ email }, { phone }] }, { projection: { _id: 1 } });
    if (!clash) {
      try {
        await users.insertOne({ name, email, phone, passwordHash, createdAt: new Date(), lastLoginAt: null });
      } catch (e) {
        if (e.code !== 11000) throw e;   // سباق نادر: حد سجّل بنفس البيانات في نفس اللحظة
      }
    }
    res.status(201).json({ ok: true, message: 'لو البيانات دي متاحة، الحساب اتعمل. سجّل الدخول بنفس البيانات.' });
  } catch (e) {
    console.error('register failed', e.message);
    res.status(500).json({ error: 'حصل خطأ غير متوقع. جرّب تاني.' });
  }
});

app.post('/api/auth/login', rateLimit, async (req, res) => {
  try {
    const identifier = clean(req.body?.identifier);
    const password = String(req.body?.password || '');
    if (!identifier || !password) return res.status(400).json({ error: 'اكتب البريد أو رقم الموبايل وكلمة المرور.' });

    const email = identifier.includes('@') ? identifier.toLowerCase() : '';
    const phone = email ? '' : normalizePhone(identifier);
    const badCredentials = () => res.status(401).json({ error: 'البريد أو الرقم أو كلمة المرور غير صحيحة.' });
    if (!email && !phone) return badCredentials();

    const key = email ? 'e:' + email : 'p:' + phone;
    const user = await users.findOne(email ? { email } : { phone });
    /* مقارنة bcrypt بتشتغل في الحالتين (بهاش وهمي لو الحساب مش موجود) عشان وقت الرد يبقى واحد */
    const hash = user ? user.passwordHash : await dummyHash();
    const ok = await bcrypt.compare(password, hash);
    if (!user || !ok) {
      if (user) await noteFail(key);
      return badCredentials();
    }
    if (await isLocked(key)) {
      return res.status(429).json({
        error: `الحساب مقفول مؤقتًا بعد محاولات دخول فاشلة كتيرة. جرّب تاني بعد ${LOCK_MINUTES} دقيقة.`
      });
    }
    await clearFails(key);

    await users.updateOne({ _id: user._id }, { $set: { lastLoginAt: new Date() } });
    const token = await createSession(user._id);
    res.json({ token, user: publicUser(user) });
  } catch (e) {
    console.error('login failed', e.message);
    res.status(500).json({ error: 'حصل خطأ غير متوقع. جرّب تاني.' });
  }
});

app.get('/api/auth/me', async (req, res) => {
  try {
    const found = await userFromRequest(req);
    if (!found) return res.status(401).json({ error: 'الجلسة منتهية. سجّل الدخول من جديد.' });
    res.json({ user: publicUser(found.user) });
  } catch (e) {
    console.error('me failed', e.message);
    res.status(500).json({ error: 'حصل خطأ غير متوقع.' });
  }
});

app.post('/api/auth/logout', async (req, res) => {
  try {
    const found = await userFromRequest(req);
    if (found) await sessions.deleteOne({ _id: found.session._id });
    res.json({ ok: true });
  } catch (e) {
    console.error('logout failed', e.message);
    res.status(500).json({ error: 'حصل خطأ غير متوقع.' });
  }
});

/* ---------- إعادة تعيين كلمة المرور ---------- */
/* الرد واحد دايمًا: سواء الحساب موجود أو لا، وسواء بعتنا إيميل أو لا،
   عشان محدش يعرف مين مسجل في الموقع ولا يغرق إيميل حد. */
const FORGOT_MESSAGE = 'لو البيانات دي مسجّلة عندنا، هيوصلك رابط لإعادة تعيين كلمة المرور. الرابط صالح 30 دقيقة.';

app.post('/api/auth/forgot', rateLimit, async (req, res) => {
  const same = () => res.json({ ok: true, message: FORGOT_MESSAGE });
  try {
    const identifier = clean(req.body?.identifier);
    const email = identifier.includes('@') ? identifier.toLowerCase() : '';
    const phone = email ? '' : normalizePhone(identifier);
    if (!email && !phone) return same();

    const user = await users.findOne(email ? { email } : { phone });
    if (!user || !user.email) return same();

    /* رابط واحد كل فترة قصيرة لكل حساب، فوق حد الـ IP، عشان مفيش إغراق للإيميل */
    const now = Date.now();
    const last = await passwordResets.findOne({ userId: user._id }, { sort: { createdAt: -1 } });
    if (last && now - last.createdAt.getTime() < RESET_COOLDOWN_SECONDS * 1000) return same();

    const token = crypto.randomBytes(32).toString('hex');
    await passwordResets.insertOne({
      userId: user._id,
      tokenHash: hashToken(token),
      createdAt: new Date(now),
      expiresAt: new Date(now + RESET_TTL_MINUTES * 60000),
      usedAt: null
    });

    const link = `${SITE_ORIGIN}/reset/?token=${token}`;
    try {
      await sendResetMail({ to: user.email, name: user.name, link });
    } catch (e) {
      console.error('reset mail failed', e.message);
    }
    return same();
  } catch (e) {
    console.error('forgot failed', e.message);
    return same();
  }
});

app.post('/api/auth/reset', rateLimit, async (req, res) => {
  const bad = () => res.status(400).json({ error: 'الرابط غير صحيح أو انتهت صلاحيته. اطلب رابط جديد.' });
  try {
    const token = clean(req.body?.token);
    const password = String(req.body?.password || '');
    if (!/^[a-f0-9]{64}$/.test(token)) return bad();
    if (password.length < 8) return res.status(400).json({ error: 'كلمة المرور لازم تكون 8 أحرف على الأقل.' });
    if (passwordBytes(password) > PASSWORD_MAX_BYTES) {
      return res.status(400).json({ error: 'كلمة المرور طويلة جدًا. خليها 72 حرفًا إنجليزيًا كحد أقصى.' });
    }

    const doc = await passwordResets.findOne({ tokenHash: hashToken(token), usedAt: null, expiresAt: { $gt: new Date() } });
    if (!doc) return bad();

    /* مرة واحدة بس: بنعلّم الرابط مستعمل في نفس اللحظة اللي بنستخدمه فيها */
    const claim = await passwordResets.findOneAndUpdate({ _id: doc._id, usedAt: null }, { $set: { usedAt: new Date() } });
    if (!claim) return bad();

    const user = await users.findOne({ _id: doc.userId });
    if (!user) return bad();

    const passwordHash = await bcrypt.hash(password, 12);
    await users.updateOne({ _id: user._id }, { $set: { passwordHash } });

    /* كل الجلسات القديمة تموت، والروابط الباقية تتمسح، والقفل المؤقت يتفك */
    await sessions.deleteMany({ userId: user._id });
    await passwordResets.deleteMany({ userId: user._id });
    if (user.email) await limits.deleteOne({ _id: acctKey('e:' + user.email) });
    if (user.phone) await limits.deleteOne({ _id: acctKey('p:' + user.phone) });

    res.json({ ok: true, message: 'تم تغيير كلمة المرور. سجّل الدخول بالكلمة الجديدة.' });
  } catch (e) {
    console.error('reset failed', e.message);
    res.status(500).json({ error: 'حصل خطأ غير متوقع. جرّب تاني.' });
  }
});

/* ---------- المفضلة والرحلة ---------- */
const MAX_ITEMS = 200;
const TYPES = new Set(['city', 'governorate', 'landmark', 'catalog']);
const str = (v, n) => String(v == null ? '' : v).slice(0, n);
function cleanItem(x) {
  if (!x || typeof x !== 'object') return null;
  const type = str(x.type, 20), key = str(x.key, 200), name = str(x.name, 160);
  if (!TYPES.has(type) || !key || !name) return null;
  const out = { type, key, id: str(x.id, 200), name };
  if (x.governorate) out.governorate = str(x.governorate, 120);
  const url = str(x.url, 400);
  if (/^(\/|#\/)/.test(url) && !url.startsWith('//')) out.url = url;
  const image = str(x.image, 300);
  if (image && !/^\s*(javascript|data):/i.test(image)) out.image = image;
  const map = str(x.mapUrl, 500);
  if (/^https:\/\/www\.google\.com\/maps\//.test(map)) out.mapUrl = map;
  const d = Number(x.durationMinutes);
  if (Number.isFinite(d) && d > 0) out.durationMinutes = Math.min(720, Math.max(15, Math.round(d)));
  return out;
}
function cleanList(v) {
  if (!Array.isArray(v)) return null;
  const seen = new Set(), out = [];
  for (const raw of v.slice(0, MAX_ITEMS)) {
    const it = cleanItem(raw);
    if (it && !seen.has(it.key)) { seen.add(it.key); out.push(it); }
  }
  return out;
}

app.get('/api/me/lists', async (req, res) => {
  try {
    const found = await userFromRequest(req);
    if (!found) return res.status(401).json({ error: 'الجلسة منتهية. سجّل الدخول من جديد.' });
    const doc = await userLists.findOne({ userId: found.user._id });
    res.json({ favorites: doc?.favorites || [], trip: doc?.trip || [], updatedAt: doc?.updatedAt || null });
  } catch (e) {
    console.error('lists get failed', e.message);
    res.status(500).json({ error: 'حصل خطأ غير متوقع.' });
  }
});

app.put('/api/me/lists', async (req, res) => {
  try {
    const found = await userFromRequest(req);
    if (!found) return res.status(401).json({ error: 'الجلسة منتهية. سجّل الدخول من جديد.' });
    const favorites = cleanList(req.body?.favorites), trip = cleanList(req.body?.trip);
    if (!favorites || !trip) return res.status(400).json({ error: 'بيانات غير صحيحة.' });
    const updatedAt = new Date();
    await userLists.updateOne({ userId: found.user._id }, { $set: { favorites, trip, updatedAt } }, { upsert: true });
    res.json({ ok: true, favorites: favorites.length, trip: trip.length, updatedAt });
  } catch (e) {
    console.error('lists put failed', e.message);
    res.status(500).json({ error: 'حصل خطأ غير متوقع.' });
  }
});

app.use((req, res) => res.status(404).json({ error: 'not found' }));

/* أي خطأ (JSON مكسور، جسم كبير، خطأ داخلي) يرد JSON بدل صفحة HTML بتاعة Express */
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  const status = err.status || err.statusCode || 500;
  if (status >= 400 && status < 500) {
    return res.status(status).json({ error: status === 413 ? 'الطلب كبير جدًا.' : 'الطلب غير صحيح.' });
  }
  console.error('unhandled error', err.message);
  res.status(500).json({ error: 'حصل خطأ غير متوقع. جرّب تاني.' });
});

connect().then(() => {
  app.listen(PORT, () => console.log('api listening on', PORT));
}).catch(e => {
  console.error('mongo connection failed:', e.message);
  process.exit(1);
});
