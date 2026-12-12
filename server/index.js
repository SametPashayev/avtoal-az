import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';
import { db, enrichCar, calculateMonthlyPayment } from './db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.join(__dirname, '..');
const publicDir = path.join(rootDir, 'public');
const uploadsDir = path.join(publicDir, 'uploads');
const distDir = path.join(rootDir, 'dist');

fs.mkdirSync(uploadsDir, { recursive: true });

const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use('/cars', express.static(path.join(publicDir, 'cars')));
app.use('/uploads', express.static(uploadsDir));

const AZ_OPERATOR_CODES = ['10', '50', '51', '55', '60', '70', '77', '99'];

function normalizePhone(raw = '') {
  let digits = String(raw).replace(/\D/g, '');
  if (digits.startsWith('994') && digits.length === 12) digits = digits.slice(3);
  else if (digits.startsWith('0') && digits.length === 10) digits = digits.slice(1);
  if (digits.length !== 9 || !AZ_OPERATOR_CODES.includes(digits.slice(0, 2))) return '';
  return `+994${digits}`;
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const hash = crypto.pbkdf2Sync(password, salt, 100000, 32, 'sha256');
  return `pbkdf2$100000$${salt.toString('hex')}$${hash.toString('hex')}`;
}

function verifyPassword(password, stored = '') {
  const [scheme, iter, saltHex, hashHex] = String(stored).split('$');
  if (scheme !== 'pbkdf2' || !saltHex || !hashHex) return false;
  const hash = crypto.pbkdf2Sync(password, Buffer.from(saltHex, 'hex'), Number(iter), 32, 'sha256');
  const expected = Buffer.from(hashHex, 'hex');
  return expected.length === hash.length && crypto.timingSafeEqual(hash, expected);
}

const loginFails = new Map();

const otpStore = new Map();

function checkOtpLocal(phone, code) {
  const row = otpStore.get(phone);
  if (!row) return 'Əvvəlcə təsdiq kodu istəyin.';
  if (Date.now() > row.expires_at) {
    otpStore.delete(phone);
    return 'Kodun vaxtı bitib. Yeni kod istəyin.';
  }
  if (row.attempts >= 5) {
    otpStore.delete(phone);
    return 'Çox səhv cəhd edildi. Yeni kod istəyin.';
  }
  if (String(code || '').trim() !== row.code) {
    row.attempts += 1;
    return 'Təsdiq kodu yanlışdır.';
  }
  otpStore.delete(phone);
  return null;
}

// POST /api/auth/send-code (TEST MODE)
app.post('/api/auth/send-code', (req, res) => {
  const { phone = '', mode = 'login' } = req.body || {};
  const normalized = normalizePhone(phone);
  if (!normalized) {
    return res.status(400).json({ error: 'Zəhmət olmasa düzgün mobil nömrə daxil edin.' });
  }
  const existing = db.prepare('SELECT id FROM users WHERE phone = ?').get(normalized);
  if (mode === 'register' && existing) {
    return res.status(409).json({
      error: 'Bu nömrə artıq qeydiyyatdan keçib! Eyni nömrə ilə ikinci dəfə qeydiyyat mümkün deyil. Giriş bölməsindən daxil olun.',
    });
  }
  if ((mode === 'login' || mode === 'reset') && !existing) {
    return res.status(404).json({ error: 'Bu nömrə ilə hesab tapılmadı. Əvvəlcə qeydiyyatdan keçin.' });
  }
  const prev = otpStore.get(normalized);
  const now = Date.now();
  if (prev && now - prev.created_at < 60000) {
    const wait = Math.ceil((60000 - (now - prev.created_at)) / 1000);
    return res.status(429).json({ error: `Yeni kod üçün ${wait} saniyə gözləyin.` });
  }
  const code = String(1000 + Math.floor(Math.random() * 9000));
  otpStore.set(normalized, { code, expires_at: now + 300000, attempts: 0, created_at: now });
  res.json({ sent: true, test_mode: true, demo_code: code });
});

// POST /api/auth/register
app.post('/api/auth/register', (req, res) => {
  const { name = '', phone = '', password = '', code = '' } = req.body || {};
  const normalized = normalizePhone(phone);
  if (!name.trim() || !normalized) {
    return res.status(400).json({ error: 'Zəhmət olmasa adınızı və düzgün mobil nömrəni daxil edin.' });
  }
  if (String(password).length < 6) {
    return res.status(400).json({ error: 'Şifrə ən azı 6 simvol olmalıdır.' });
  }
  const existing = db.prepare('SELECT id FROM users WHERE phone = ?').get(normalized);
  if (existing) {
    return res.status(409).json({
      error: 'Bu nömrə artıq qeydiyyatdan keçib! Eyni nömrə ilə ikinci dəfə qeydiyyat mümkün deyil. Giriş bölməsindən daxil olun.',
    });
  }
  const otpError = checkOtpLocal(normalized, code);
  if (otpError) return res.status(400).json({ error: otpError });
  const info = db
    .prepare('INSERT INTO users (phone, name, password_hash) VALUES (?, ?, ?)')
    .run(normalized, name.trim(), hashPassword(String(password)));
  const user = db.prepare('SELECT id, phone, name FROM users WHERE id = ?').get(info.lastInsertRowid);
  res.status(201).json({ user });
});

// POST /api/auth/reset-password
app.post('/api/auth/reset-password', (req, res) => {
  const { phone = '', password = '', code = '' } = req.body || {};
  const normalized = normalizePhone(phone);
  if (!normalized) {
    return res.status(400).json({ error: 'Zəhmət olmasa düzgün mobil nömrə daxil edin.' });
  }
  if (String(password).length < 6) {
    return res.status(400).json({ error: 'Şifrə ən azı 6 simvol olmalıdır.' });
  }
  const row = db.prepare('SELECT id, phone, name FROM users WHERE phone = ?').get(normalized);
  if (!row) {
    return res.status(404).json({ error: 'Bu nömrə ilə hesab tapılmadı. Əvvəlcə qeydiyyatdan keçin.' });
  }
  const otpError = checkOtpLocal(normalized, code);
  if (otpError) return res.status(400).json({ error: otpError });
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hashPassword(String(password)), row.id);
  loginFails.delete(normalized);
  res.json({ user: row });
});

// POST /api/auth/login
app.post('/api/auth/login', (req, res) => {
  const { phone = '', password = '' } = req.body || {};
  const normalized = normalizePhone(phone);
  if (!normalized || !password) {
    return res.status(400).json({ error: 'Nömrəni və şifrəni daxil edin.' });
  }
  const now = Date.now();
  const fails = loginFails.get(normalized);
  if (fails && fails.count >= 5 && now - fails.first_at < 900000) {
    const mins = Math.ceil((900000 - (now - fails.first_at)) / 60000);
    return res.status(429).json({ error: `Çox səhv cəhd edildi. ${mins} dəqiqə sonra yenidən yoxlayın.` });
  }
  const row = db.prepare('SELECT id, phone, name, password_hash FROM users WHERE phone = ?').get(normalized);
  if (!row || !verifyPassword(String(password), row.password_hash)) {
    if (!fails || now - fails.first_at >= 900000) loginFails.set(normalized, { count: 1, first_at: now });
    else fails.count += 1;
    return res.status(401).json({ error: 'Nömrə və ya şifrə yanlışdır.' });
  }
  loginFails.delete(normalized);
  res.json({ user: { id: row.id, phone: row.phone, name: row.name } });
});

// GET /api/meta - filter metadata & counts
app.get('/api/meta', (req, res) => {
  const brands = db.prepare('SELECT DISTINCT brand FROM cars ORDER BY brand').all().map((r) => r.brand);
  const brandModelRows = db.prepare('SELECT DISTINCT brand, model FROM cars ORDER BY brand, model').all();
  const modelsByBrand = {};
  for (const row of brandModelRows) {
    if (!modelsByBrand[row.brand]) modelsByBrand[row.brand] = [];
    modelsByBrand[row.brand].push(row.model);
  }
  const cities = db.prepare('SELECT DISTINCT city FROM cars ORDER BY city').all().map((r) => r.city);
  const bodyTypes = db.prepare('SELECT DISTINCT body_type FROM cars ORDER BY body_type').all().map((r) => r.body_type);
  const fuelTypes = db.prepare('SELECT DISTINCT fuel_type FROM cars ORDER BY fuel_type').all().map((r) => r.fuel_type);
  const transmissions = db.prepare('SELECT DISTINCT transmission FROM cars ORDER BY transmission').all().map((r) => r.transmission);
  const totalCars = db.prepare('SELECT COUNT(*) as cnt FROM cars').get().cnt;
  const totalRequests = db.prepare('SELECT COUNT(*) as cnt FROM buyer_requests').get().cnt;
  const verifiedCount = db.prepare('SELECT COUNT(*) as cnt FROM cars WHERE vin_verified = 1').get().cnt;

  res.json({
    brands,
    modelsByBrand,
    cities,
    bodyTypes,
    fuelTypes,
    transmissions,
    stats: {
      totalCars,
      totalRequests,
      verifiedCount,
    },
  });
});

// GET /api/cars - filtered & sorted listings
app.get('/api/cars', (req, res) => {
  const {
    q = '',
    brand = '',
    model = '',
    models = '',
    city = '',
    body_type = '',
    fuel_type = '',
    transmission = '',
    min_year = '',
    max_year = '',
    min_price = '',
    max_price = '',
    max_monthly = '',
    down_payment = '',
    months = '36',
    vin_only = '',
    credit_only = '',
    barter_only = '',
    great_price_only = '',
    sort = 'featured',
  } = req.query;

  const conditions = [];
  const params = [];

  if (q.trim()) {
    conditions.push('(brand LIKE ? OR model LIKE ? OR description LIKE ? OR city LIKE ?)');
    const like = `%${q.trim()}%`;
    params.push(like, like, like, like);
  }
  if (brand) {
    conditions.push('brand = ?');
    params.push(brand);
  }
  if (models.trim()) {
    const list = models
      .split(',')
      .map((m) => m.trim())
      .filter(Boolean);
    if (list.length > 0) {
      conditions.push(`(${list.map(() => 'LOWER(model) LIKE ?').join(' OR ')})`);
      for (const m of list) {
        params.push(`%${m.toLowerCase()}%`);
      }
    }
  } else if (model.trim()) {
    conditions.push('model LIKE ?');
    params.push(`%${model.trim()}%`);
  }
  if (city) {
    conditions.push('city = ?');
    params.push(city);
  }
  if (body_type) {
    conditions.push('body_type = ?');
    params.push(body_type);
  }
  if (fuel_type) {
    conditions.push('fuel_type = ?');
    params.push(fuel_type);
  }
  if (transmission) {
    conditions.push('transmission = ?');
    params.push(transmission);
  }
  if (min_year) {
    conditions.push('year >= ?');
    params.push(Number(min_year));
  }
  if (max_year) {
    conditions.push('year <= ?');
    params.push(Number(max_year));
  }
  if (min_price) {
    conditions.push('price >= ?');
    params.push(Number(min_price));
  }
  if (max_price) {
    conditions.push('price <= ?');
    params.push(Number(max_price));
  }
  if (vin_only === 'true') {
    conditions.push('vin_verified = 1');
  }
  if (credit_only === 'true') {
    conditions.push('credit_available = 1');
  }
  if (barter_only === 'true') {
    conditions.push('barter_available = 1');
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const rows = db.prepare(`SELECT * FROM cars ${where}`).all(...params);

  const customDown = down_payment !== '' ? Number(down_payment) : null;
  const customMonths = Number(months) || 36;

  let enriched = rows.map((row) => enrichCar(row, customDown, customMonths));

  if (great_price_only === 'true') {
    enriched = enriched.filter((c) => c.price_badge === 'cheap');
  }

  if (max_monthly) {
    const maxM = Number(max_monthly);
    enriched = enriched.filter((c) => {
      const m = calculateMonthlyPayment(c.price, customDown, customMonths);
      return m <= maxM;
    });
  }

  if (sort === 'price_asc') {
    enriched.sort((a, b) => a.price - b.price);
  } else if (sort === 'price_desc') {
    enriched.sort((a, b) => b.price - a.price);
  } else if (sort === 'year_desc') {
    enriched.sort((a, b) => b.year - a.year || a.price - b.price);
  } else if (sort === 'mileage_asc') {
    enriched.sort((a, b) => a.mileage - b.mileage);
  } else if (sort === 'best_deal') {
    enriched.sort((a, b) => a.price_diff_pct - b.price_diff_pct);
  } else {
    // featured: VIP & Boosted first, then newest
    enriched.sort((a, b) => {
      const scoreA = (a.is_vip ? 2 : 0) + (a.is_boosted ? 1 : 0);
      const scoreB = (b.is_vip ? 2 : 0) + (b.is_boosted ? 1 : 0);
      if (scoreB !== scoreA) return scoreB - scoreA;
      return b.id - a.id;
    });
  }

  res.json(enriched);
});

// GET /api/cars/:id
app.get('/api/cars/:id', (req, res) => {
  const id = Number(req.params.id);
  const car = db.prepare('SELECT * FROM cars WHERE id = ?').get(id);
  if (!car) return res.status(404).json({ error: 'Elan tapılmadı' });

  db.prepare('UPDATE cars SET views = views + 1 WHERE id = ?').run(id);
  const updated = db.prepare('SELECT * FROM cars WHERE id = ?').get(id);
  res.json(enrichCar(updated));
});

// DELETE /api/cars/:id - remove listing
app.delete('/api/cars/:id', (req, res) => {
  const id = Number(req.params.id);
  const car = db.prepare('SELECT id FROM cars WHERE id = ?').get(id);
  if (!car) return res.status(404).json({ error: 'Elan tapılmadı' });
  db.prepare('DELETE FROM cars WHERE id = ?').run(id);
  res.json({ ok: true, id });
});

// POST /api/cars - create new car listing (free!)
app.post('/api/cars', (req, res) => {
  const body = req.body || {};
  const required = ['brand', 'model', 'year', 'price', 'mileage', 'city', 'seller_name', 'seller_phone'];
  for (const field of required) {
    if (!body[field]) {
      return res.status(400).json({ error: `Zəhmət olmasa "${field}" sahəsini doldurun.` });
    }
  }

  let imageUrl = body.image_url || '/cars/camry.jpg';
  if (typeof body.image_base64 === 'string' && body.image_base64.startsWith('data:image/')) {
    const match = body.image_base64.match(/^data:image\/(png|jpeg|jpg|webp);base64,(.+)$/);
    if (match) {
      const ext = match[1] === 'jpeg' ? 'jpg' : match[1];
      const fileName = `car_${Date.now()}_${Math.random().toString(36).slice(2, 7)}.${ext}`;
      fs.writeFileSync(path.join(uploadsDir, fileName), Buffer.from(match[2], 'base64'));
      imageUrl = `/uploads/${fileName}`;
    }
  }

  const vinCode = (body.vin_code || '').trim().toUpperCase();
  const vinVerified = vinCode.length >= 11 ? 1 : 0;
  const priceNum = Number(body.price);

  // Estimate market average based on similar cars or slight baseline
  const avgRow = db
    .prepare('SELECT AVG(price) as avg_price FROM cars WHERE brand = ? AND model LIKE ?')
    .get(body.brand, `%${body.model}%`);
  const marketAvg = avgRow && avgRow.avg_price ? Math.round(avgRow.avg_price) : Math.round(priceNum * 1.04);

  const result = db
    .prepare(`
      INSERT INTO cars (
        brand, model, year, price, mileage, city, body_type, fuel_type,
        transmission, engine_volume, color, vin_code, vin_verified, inspection_status,
        credit_available, credit_min_down, barter_available, is_vip, is_boosted,
        seller_name, seller_type, seller_phone, description, image_url, market_avg_price
      ) VALUES (
        ?, ?, ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?, ?
      )
    `)
    .run(
      body.brand.trim(),
      body.model.trim(),
      Number(body.year),
      priceNum,
      Number(body.mileage),
      body.city.trim(),
      body.body_type || 'Sedan',
      body.fuel_type || 'Benzin',
      body.transmission || 'Avtomat',
      body.engine_volume || '2.0 L',
      body.color || 'Ağ',
      vinCode,
      vinVerified,
      body.inspection_status || (vinVerified ? 'Boyasız / Yoxlanılıb' : 'Yoxlanılmayıb'),
      body.credit_available ? 1 : 0,
      Number(body.credit_min_down || 0),
      body.barter_available ? 1 : 0,
      body.plan === 'vip' ? 1 : 0,
      body.plan === 'boost' || body.plan === 'vip' ? 1 : 0,
      body.seller_name.trim(),
      body.seller_type || 'Şəxsi',
      body.seller_phone.trim(),
      (body.description || '').trim(),
      imageUrl,
      marketAvg
    );

  const created = db.prepare('SELECT * FROM cars WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json(enrichCar(created));
});

// POST /api/cars/:id/promote - affordable VIP (2.90 AZN) or Boost (0.90 AZN)
app.post('/api/cars/:id/promote', (req, res) => {
  const id = Number(req.params.id);
  const { type } = req.body || {};
  const car = db.prepare('SELECT * FROM cars WHERE id = ?').get(id);
  if (!car) return res.status(404).json({ error: 'Elan tapılmadı' });

  if (type === 'vip') {
    db.prepare('UPDATE cars SET is_vip = 1, is_boosted = 1 WHERE id = ?').run(id);
  } else if (type === 'boost') {
    db.prepare('UPDATE cars SET is_boosted = 1 WHERE id = ?').run(id);
  } else {
    return res.status(400).json({ error: 'Yanlış paket növü' });
  }

  const updated = db.prepare('SELECT * FROM cars WHERE id = ?').get(id);
  res.json(enrichCar(updated));
});

// DELETE /api/cars/:id - remove listing
app.delete('/api/cars/:id', (req, res) => {
  const id = Number(req.params.id);
  const car = db.prepare('SELECT id FROM cars WHERE id = ?').get(id);
  if (!car) return res.status(404).json({ error: 'Elan tapılmadı' });
  db.prepare('DELETE FROM cars WHERE id = ?').run(id);
  res.json({ ok: true, id });
});

// GET /api/requests - "Mənə Maşın Tap" buyer requests with offers
app.get('/api/requests', (req, res) => {
  const requests = db.prepare('SELECT * FROM buyer_requests ORDER BY id DESC').all();
  const offersStmt = db.prepare('SELECT * FROM buyer_offers WHERE request_id = ? ORDER BY id DESC');

  const result = requests.map((r) => ({
    ...r,
    offers: offersStmt.all(r.id),
  }));

  res.json(result);
});

// POST /api/requests - create a buyer request
app.post('/api/requests', (req, res) => {
  const body = req.body || {};
  if (!body.title || !body.max_budget || !body.city || !body.buyer_name || !body.buyer_phone) {
    return res.status(400).json({ error: 'Bütün vacib sahələri doldurun.' });
  }

  const info = db
    .prepare(`
      INSERT INTO buyer_requests (title, brand, max_budget, min_year, city, transmission, fuel_type, buyer_name, buyer_phone, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      body.title.trim(),
      (body.brand || '').trim(),
      Number(body.max_budget),
      Number(body.min_year || 2010),
      body.city.trim(),
      body.transmission || 'Fərqi yoxdur',
      body.fuel_type || 'Fərqi yoxdur',
      body.buyer_name.trim(),
      body.buyer_phone.trim(),
      (body.notes || '').trim()
    );

  const created = db.prepare('SELECT * FROM buyer_requests WHERE id = ?').get(info.lastInsertRowid);
  res.status(201).json({ ...created, offers: [] });
});

// POST /api/requests/:id/offers - seller submits an offer to a buyer request
app.post('/api/requests/:id/offers', (req, res) => {
  const requestId = Number(req.params.id);
  const reqRow = db.prepare('SELECT * FROM buyer_requests WHERE id = ?').get(requestId);
  if (!reqRow) return res.status(404).json({ error: 'Sorğu tapılmadı' });

  const body = req.body || {};
  if (!body.seller_name || !body.seller_phone || !body.offered_car || !body.offered_price) {
    return res.status(400).json({ error: 'Təklif məlumatlarını tam doldurun.' });
  }

  const info = db
    .prepare(`
      INSERT INTO buyer_offers (request_id, seller_name, seller_phone, offered_car, offered_price, message, car_id)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      requestId,
      body.seller_name.trim(),
      body.seller_phone.trim(),
      body.offered_car.trim(),
      Number(body.offered_price),
      (body.message || '').trim(),
      body.car_id ? Number(body.car_id) : null
    );

  const offer = db.prepare('SELECT * FROM buyer_offers WHERE id = ?').get(info.lastInsertRowid);
  res.status(201).json(offer);
});

// Serve production frontend if dist exists
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('/{*splat}', (req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

const PORT = Number(process.env.PORT || 3001);
app.listen(PORT, () => {
  console.log(`AvtoAl.az server running on http://localhost:${PORT}`);
});
