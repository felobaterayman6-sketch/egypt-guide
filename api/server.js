import crypto from 'node:crypto';
import express from 'express';
import bcrypt from 'bcryptjs';
import { MongoClient } from 'mongodb';

const PORT = process.env.PORT || 3000;
const MONGODB_URI = process.env.MONGODB_URI || '';
const DB_NAME = process.env.DB_NAME || 'egypt_guide';
const ALLOWED = (process.env.ALLOWED_ORIGIN || 'https://felobaterayman6-sketch.github.io')
  .split(',').map(s => s.trim()).filter(Boolean);
const SESSION_DAYS = 30;

if (!MONGODB_URI) {
  console.error('MONGODB_URI is not set');
  process.exit(1);
}

const client = new MongoClient(MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
let db, users, sessions, userLists;

async function connect() {
  await client.connect();
  db = client.db(DB_NAME);
  users = db.collection('users');
  sessions = db.collection('sessions');
  userLists = db.collection('user_lists');
  await userLists.createIndex({ userId: 1 }, { unique: true });
  await users.createIndexes([
    { key: { email: 1 }, unique: true, name: 'email_unique' },
    { key: { phone: 1 }, unique: true, name: 'phone_unique' }
  ]);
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
const hits = new Map();
function rateLimit(req, res, next) {
  const ip = req.ip || 'unknown';
  const now = Date.now();
  const list = (hits.get(ip) || []).filter(t => now - t < 60000);
  if (list.length >= 10) return res.status(429).json({ error: 'محاولات كثيرة. جرّب بعد دقيقة.' });
  list.push(now); hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  next();
}

/* ---------- app ---------- */
const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '300kb' }));
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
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

app.get('/api/health', async (req, res) => {
  try { await db.command({ ping: 1 }); res.json({ ok: true, db: 'up' }); }
  catch { res.status(503).json({ ok: false, db: 'down' }); }
});

app.post('/api/auth/register', rateLimit, async (req, res) => {
  try {
    const name = clean(req.body?.name);
    const email = clean(req.body?.email).toLowerCase();
    const phone = normalizePhone(req.body?.phone);
    const password = String(req.body?.password || '');

    if (name.length < 2 || name.length > 60) return res.status(400).json({ error: 'الاسم لازم يكون بين حرفين و60 حرفًا.' });
    if (!EMAIL_RE.test(email) || email.length > 120) return res.status(400).json({ error: 'البريد الإلكتروني غير صحيح.' });
    if (!phone) return res.status(400).json({ error: 'رقم الموبايل غير صحيح. اكتبه بالشكل 01xxxxxxxxx أو بالكود الدولي.' });
    if (password.length < 8 || password.length > 200) return res.status(400).json({ error: 'كلمة المرور لازم تكون 8 أحرف على الأقل.' });

    const clash = await users.findOne({ $or: [{ email }, { phone }] }, { projection: { email: 1, phone: 1 } });
    if (clash) {
      return res.status(409).json({
        error: clash.email === email ? 'البريد الإلكتروني مسجّل بالفعل.' : 'رقم الموبايل مسجّل بالفعل.'
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const now = new Date();
    let inserted;
    try {
      inserted = await users.insertOne({ name, email, phone, passwordHash, createdAt: now, lastLoginAt: now });
    } catch (e) {
      if (e.code === 11000) return res.status(409).json({ error: 'البريد أو الرقم مسجّل بالفعل.' });
      throw e;
    }
    const token = await createSession(inserted.insertedId);
    res.status(201).json({ token, user: publicUser({ _id: inserted.insertedId, name, email, phone, createdAt: now }) });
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
    if (!email && !phone) return res.status(401).json({ error: 'البريد أو الرقم أو كلمة المرور غير صحيحة.' });

    const user = await users.findOne(email ? { email } : { phone });
    const ok = user ? await bcrypt.compare(password, user.passwordHash) : false;
    if (!ok) return res.status(401).json({ error: 'البريد أو الرقم أو كلمة المرور غير صحيحة.' });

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

connect().then(() => {
  app.listen(PORT, () => console.log('api listening on', PORT));
}).catch(e => {
  console.error('mongo connection failed:', e.message);
  process.exit(1);
});
