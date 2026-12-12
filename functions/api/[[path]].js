const AZ_OPERATOR_CODES = ['10', '50', '51', '55', '60', '70', '77', '99'];

function normalizePhone(raw = '') {
  let digits = String(raw).replace(/\D/g, '');
  if (digits.startsWith('994') && digits.length === 12) digits = digits.slice(3);
  else if (digits.startsWith('0') && digits.length === 10) digits = digits.slice(1);
  if (digits.length !== 9 || !AZ_OPERATOR_CODES.includes(digits.slice(0, 2))) return '';
  return `+994${digits}`;
}

const PBKDF2_ITERATIONS = 100000;
const toHex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const fromHex = (hex) => new Uint8Array(hex.match(/.{2}/g).map((h) => parseInt(h, 16)));

async function pbkdf2(password, salt, iterations) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, [
    'deriveBits',
  ]);
  return crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations, hash: 'SHA-256' }, key, 256);
}

async function hashPassword(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await pbkdf2(password, salt, PBKDF2_ITERATIONS);
  return `pbkdf2$${PBKDF2_ITERATIONS}$${toHex(salt)}$${toHex(hash)}`;
}

async function verifyPassword(password, stored = '') {
  const [scheme, iter, saltHex, hashHex] = stored.split('$');
  if (scheme !== 'pbkdf2' || !saltHex || !hashHex) return false;
  const hash = toHex(await pbkdf2(password, fromHex(saltHex), Number(iter)));
  if (hash.length !== hashHex.length) return false;
  let diff = 0;
  for (let i = 0; i < hash.length; i += 1) diff |= hash.charCodeAt(i) ^ hashHex.charCodeAt(i);
  return diff === 0;
}

const LOGIN_MAX_FAILS = 5;
const LOGIN_LOCK_MS = 15 * 60 * 1000;

const OTP_TTL_MS = 5 * 60 * 1000;
const OTP_RESEND_MS = 60 * 1000;
const OTP_MAX_ATTEMPTS = 5;

function generateCode() {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return String(1000 + (buf[0] % 9000));
}

async function checkOtp(db, phone, code) {
  const row = await db.prepare('SELECT * FROM otp_codes WHERE phone = ?').bind(phone).first();
  if (!row) return 'Əvvəlcə təsdiq kodu istəyin.';
  if (Date.now() > row.expires_at) {
    await db.prepare('DELETE FROM otp_codes WHERE phone = ?').bind(phone).run();
    return 'Kodun vaxtı bitib. Yeni kod istəyin.';
  }
  if (row.attempts >= OTP_MAX_ATTEMPTS) {
    await db.prepare('DELETE FROM otp_codes WHERE phone = ?').bind(phone).run();
    return 'Çox səhv cəhd edildi. Yeni kod istəyin.';
  }
  if (String(code || '').trim() !== row.code) {
    await db.prepare('UPDATE otp_codes SET attempts = attempts + 1 WHERE phone = ?').bind(phone).run();
    return 'Təsdiq kodu yanlışdır.';
  }
  await db.prepare('DELETE FROM otp_codes WHERE phone = ?').bind(phone).run();
  return null;
}

async function sendSmsTwilio(env, to, text) {
  const sid = env.TWILIO_ACCOUNT_SID;
  const auth = btoa(`${sid}:${env.TWILIO_AUTH_TOKEN}`);
  const body = new URLSearchParams({ To: to, Body: text });
  if (env.TWILIO_MESSAGING_SERVICE_SID) body.set('MessagingServiceSid', env.TWILIO_MESSAGING_SERVICE_SID);
  else body.set('From', env.TWILIO_FROM);
  const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
    method: 'POST',
    headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });
  if (res.ok) return null;
  const data = await res.json().catch(() => ({}));
  if (data.code === 21608) {
    return 'Test hesabı: SMS yalnız Twilio-da təsdiqlənmiş nömrələrə göndərilə bilər.';
  }
  return `SMS göndərilmədi (${data.code || res.status}). Bir az sonra yenidən cəhd edin.`;
}

const TELEGRAM_BOT_USERNAME = 'AvtoAlKodBot';
const TG_LINK_TTL_MS = 15 * 60 * 1000;

async function tgCall(env, method, payload) {
  const res = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return res.json().catch(() => ({}));
}

async function tgWebhookSecret(env) {
  const data = new TextEncoder().encode(`avtoal:${env.TELEGRAM_BOT_TOKEN}`);
  const hash = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 40);
}

function randomToken() {
  const buf = new Uint8Array(12);
  crypto.getRandomValues(buf);
  return [...buf].map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function handleTelegramUpdate(env, db, update) {
  const msg = update.message;
  if (!msg || !msg.chat) return;
  const chatId = msg.chat.id;

  if (typeof msg.text === 'string' && msg.text.startsWith('/start')) {
    const token = msg.text.split(' ')[1] || '';
    const link = token
      ? await db.prepare('SELECT * FROM tg_links WHERE token = ?').bind(token).first()
      : null;
    if (!link || Date.now() - link.created_at > TG_LINK_TTL_MS) {
      await tgCall(env, 'sendMessage', {
        chat_id: chatId,
        text: 'Salam! Təsdiq kodu almaq üçün AvtoAl.az saytında nömrənizi yazıb təsdiq düyməsinə basın.',
      });
      return;
    }
    await db.prepare('UPDATE tg_links SET chat_id = ? WHERE token = ?').bind(chatId, token).run();
    await tgCall(env, 'sendMessage', {
      chat_id: chatId,
      text: 'Nömrənizi təsdiqləmək üçün aşağıdakı "📱 Nömrəmi paylaş" düyməsinə basın.',
      reply_markup: {
        keyboard: [[{ text: '📱 Nömrəmi paylaş', request_contact: true }]],
        resize_keyboard: true,
        one_time_keyboard: true,
      },
    });
    return;
  }

  if (msg.contact) {
    const removeKb = { remove_keyboard: true };
    if (!msg.from || msg.contact.user_id !== msg.from.id) {
      await tgCall(env, 'sendMessage', {
        chat_id: chatId,
        text: 'Zəhmət olmasa başqasının yox, öz nömrənizi "📱 Nömrəmi paylaş" düyməsi ilə göndərin.',
      });
      return;
    }
    const link = await db
      .prepare('SELECT * FROM tg_links WHERE chat_id = ? ORDER BY created_at DESC LIMIT 1')
      .bind(chatId)
      .first();
    if (!link || Date.now() - link.created_at > TG_LINK_TTL_MS) {
      await tgCall(env, 'sendMessage', {
        chat_id: chatId,
        text: 'Sorğunun vaxtı bitib. Saytda yenidən təsdiq kodu istəyin.',
        reply_markup: removeKb,
      });
      return;
    }
    const sharedPhone = normalizePhone(msg.contact.phone_number);
    if (sharedPhone !== link.phone) {
      await tgCall(env, 'sendMessage', {
        chat_id: chatId,
        text: `Telegram nömrəniz (${sharedPhone}) saytda yazdığınız nömrə (${link.phone}) ilə uyğun gəlmir. Saytda Telegram-dakı nömrənizi yazın.`,
        reply_markup: removeKb,
      });
      return;
    }
    const now = Date.now();
    const prev = await db.prepare('SELECT * FROM otp_codes WHERE phone = ?').bind(link.phone).first();
    let code;
    if (prev && now - prev.created_at < OTP_RESEND_MS && now < prev.expires_at) {
      code = prev.code;
    } else {
      code = generateCode();
      await db
        .prepare(
          'INSERT OR REPLACE INTO otp_codes (phone, code, expires_at, attempts, created_at) VALUES (?, ?, ?, 0, ?)'
        )
        .bind(link.phone, code, now + OTP_TTL_MS, now)
        .run();
    }
    await db.prepare('DELETE FROM tg_links WHERE token = ?').bind(link.token).run();
    await tgCall(env, 'sendMessage', {
      chat_id: chatId,
      text: `AvtoAl.az təsdiq kodunuz: ${code}\nKod 5 dəqiqə etibarlıdır. Bu kodu heç kimə deməyin.`,
      reply_markup: removeKb,
    });
  }
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
    },
  });
}

function calculateMonthlyPayment(price, downPayment = null, months = 36, annualRate = 0.16) {
  const minDown = downPayment !== null ? Number(downPayment) : Math.round(price * 0.25);
  const principal = Math.max(0, price - minDown);
  if (principal === 0) return 0;
  const r = annualRate / 12;
  const payment = (principal * r * Math.pow(1 + r, months)) / (Math.pow(1 + r, months) - 1);
  return Math.round(payment);
}

async function enrichCar(db, car, customDown = null, customMonths = 36) {
  const avgRow = await db
    .prepare(
      `SELECT AVG(price) as avg_price, COUNT(*) as cnt
       FROM cars
       WHERE brand = ? AND model = ? AND ABS(year - ?) <= 2`
    )
    .bind(car.brand, car.model, car.year)
    .first();

  const computedAvg =
    avgRow && avgRow.cnt >= 2
      ? Math.round((avgRow.avg_price + car.market_avg_price) / 2)
      : car.market_avg_price;

  const diffPct = Math.round(((car.price - computedAvg) / computedAvg) * 100);
  let price_badge = 'normal';
  if (diffPct <= -6) price_badge = 'cheap';
  else if (diffPct >= 8) price_badge = 'above';

  const down =
    customDown !== null && !Number.isNaN(Number(customDown))
      ? Number(customDown)
      : car.credit_min_down > 0
      ? car.credit_min_down
      : Math.round(car.price * 0.25);

  const monthly_payment = calculateMonthlyPayment(car.price, down, customMonths);

  let gallery = [];
  try {
    gallery = JSON.parse(car.gallery_json || '[]');
  } catch {
    gallery = [];
  }

  return {
    ...car,
    vin_verified: Boolean(car.vin_verified),
    credit_available: Boolean(car.credit_available),
    barter_available: Boolean(car.barter_available),
    is_vip: Boolean(car.is_vip),
    is_boosted: Boolean(car.is_boosted),
    gallery,
    computed_market_avg: computedAvg,
    price_diff_pct: diffPct,
    price_badge,
    monthly_payment,
    assumed_down_payment: down,
  };
}

export async function onRequest(context) {
  const { request, env } = context;
  const db = env.DB;

  if (!db) {
    return json({ error: 'D1 database binding "DB" tapılmadı.' }, 500);
  }

  if (request.method === 'OPTIONS') {
    return new Response(null, {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
      },
    });
  }

  const url = new URL(request.url);
  const path = url.pathname.replace(/^\/api/, '');

  // POST /api/telegram/webhook (called by Telegram)
  if (request.method === 'POST' && path === '/telegram/webhook') {
    if (!env.TELEGRAM_BOT_TOKEN) return json({ ok: false }, 404);
    const secret = await tgWebhookSecret(env);
    if (request.headers.get('X-Telegram-Bot-Api-Secret-Token') !== secret) {
      return json({ ok: false }, 403);
    }
    const update = await request.json().catch(() => ({}));
    await handleTelegramUpdate(env, db, update);
    return json({ ok: true });
  }

  // GET /api/telegram/setup (registers webhook with Telegram)
  if (request.method === 'GET' && path === '/telegram/setup') {
    if (!env.TELEGRAM_BOT_TOKEN) return json({ ok: false, error: 'TELEGRAM_BOT_TOKEN təyin edilməyib.' }, 400);
    const result = await tgCall(env, 'setWebhook', {
      url: `${url.origin}/api/telegram/webhook`,
      secret_token: await tgWebhookSecret(env),
      allowed_updates: ['message'],
      drop_pending_updates: true,
    });
    return json({ ok: !!result.ok, description: result.description || '' });
  }

  // POST /api/auth/send-code  (TEST MODE: code is returned in response, no real SMS)
  if (request.method === 'POST' && path === '/auth/send-code') {
    const { phone = '', mode = 'login' } = await request.json().catch(() => ({}));
    const normalized = normalizePhone(phone);
    if (!normalized) {
      return json({ error: 'Zəhmət olmasa düzgün mobil nömrə daxil edin.' }, 400);
    }
    const existing = await db.prepare('SELECT id FROM users WHERE phone = ?').bind(normalized).first();
    if (mode === 'register' && existing) {
      return json(
        {
          error:
            'Bu nömrə artıq qeydiyyatdan keçib! Eyni nömrə ilə ikinci dəfə qeydiyyat mümkün deyil. Giriş bölməsindən daxil olun.',
        },
        409
      );
    }
    if ((mode === 'login' || mode === 'reset') && !existing) {
      return json({ error: 'Bu nömrə ilə hesab tapılmadı. Əvvəlcə qeydiyyatdan keçin.' }, 404);
    }
    const prev = await db.prepare('SELECT created_at FROM otp_codes WHERE phone = ?').bind(normalized).first();
    const now = Date.now();
    if (env.TELEGRAM_BOT_TOKEN) {
      await db.prepare('DELETE FROM tg_links WHERE created_at < ?').bind(now - TG_LINK_TTL_MS).run();
      const token = randomToken();
      await db
        .prepare('INSERT INTO tg_links (token, phone, created_at) VALUES (?, ?, ?)')
        .bind(token, normalized, now)
        .run();
      return json({
        sent: true,
        channel: 'telegram',
        bot_url: `https://t.me/${TELEGRAM_BOT_USERNAME}?start=${token}`,
      });
    }
    if (prev && now - prev.created_at < OTP_RESEND_MS) {
      const wait = Math.ceil((OTP_RESEND_MS - (now - prev.created_at)) / 1000);
      return json({ error: `Yeni kod üçün ${wait} saniyə gözləyin.` }, 429);
    }
    const code = generateCode();
    await db
      .prepare(
        'INSERT OR REPLACE INTO otp_codes (phone, code, expires_at, attempts, created_at) VALUES (?, ?, ?, 0, ?)'
      )
      .bind(normalized, code, now + OTP_TTL_MS, now)
      .run();
    const smsEnabled =
      env.TWILIO_ACCOUNT_SID && env.TWILIO_AUTH_TOKEN && (env.TWILIO_FROM || env.TWILIO_MESSAGING_SERVICE_SID);
    if (smsEnabled) {
      const smsError = await sendSmsTwilio(env, normalized, `AvtoAl.az təsdiq kodunuz: ${code}. Kod 5 dəqiqə etibarlıdır.`);
      if (smsError) {
        await db.prepare('DELETE FROM otp_codes WHERE phone = ?').bind(normalized).run();
        return json({ error: smsError }, 502);
      }
      return json({ sent: true, test_mode: false });
    }
    return json({ sent: true, test_mode: true, demo_code: code });
  }

  // POST /api/auth/register
  if (request.method === 'POST' && path === '/auth/register') {
    const { name = '', phone = '', password = '', code = '' } = await request.json().catch(() => ({}));
    const normalized = normalizePhone(phone);
    if (!name.trim() || !normalized) {
      return json({ error: 'Zəhmət olmasa adınızı və düzgün mobil nömrəni daxil edin.' }, 400);
    }
    if (String(password).length < 6) {
      return json({ error: 'Şifrə ən azı 6 simvol olmalıdır.' }, 400);
    }
    const existing = await db.prepare('SELECT id FROM users WHERE phone = ?').bind(normalized).first();
    if (existing) {
      return json(
        {
          error:
            'Bu nömrə artıq qeydiyyatdan keçib! Eyni nömrə ilə ikinci dəfə qeydiyyat mümkün deyil. Giriş bölməsindən daxil olun.',
        },
        409
      );
    }
    const otpError = await checkOtp(db, normalized, code);
    if (otpError) return json({ error: otpError }, 400);
    const passwordHash = await hashPassword(String(password));
    const info = await db
      .prepare('INSERT INTO users (phone, name, password_hash) VALUES (?, ?, ?)')
      .bind(normalized, name.trim(), passwordHash)
      .run();
    const user = await db
      .prepare('SELECT id, phone, name FROM users WHERE id = ?')
      .bind(info.meta.last_row_id)
      .first();
    return json({ user }, 201);
  }

  // POST /api/auth/reset-password
  if (request.method === 'POST' && path === '/auth/reset-password') {
    const { phone = '', password = '', code = '' } = await request.json().catch(() => ({}));
    const normalized = normalizePhone(phone);
    if (!normalized) {
      return json({ error: 'Zəhmət olmasa düzgün mobil nömrə daxil edin.' }, 400);
    }
    if (String(password).length < 6) {
      return json({ error: 'Şifrə ən azı 6 simvol olmalıdır.' }, 400);
    }
    const row = await db.prepare('SELECT id, phone, name FROM users WHERE phone = ?').bind(normalized).first();
    if (!row) {
      return json({ error: 'Bu nömrə ilə hesab tapılmadı. Əvvəlcə qeydiyyatdan keçin.' }, 404);
    }
    const otpError = await checkOtp(db, normalized, code);
    if (otpError) return json({ error: otpError }, 400);
    await db
      .prepare('UPDATE users SET password_hash = ? WHERE id = ?')
      .bind(await hashPassword(String(password)), row.id)
      .run();
    await db.prepare('DELETE FROM login_fails WHERE phone = ?').bind(normalized).run();
    return json({ user: row });
  }

  // POST /api/auth/login
  if (request.method === 'POST' && path === '/auth/login') {
    const { phone = '', password = '' } = await request.json().catch(() => ({}));
    const normalized = normalizePhone(phone);
    if (!normalized || !password) {
      return json({ error: 'Nömrəni və şifrəni daxil edin.' }, 400);
    }
    const now = Date.now();
    const fails = await db.prepare('SELECT * FROM login_fails WHERE phone = ?').bind(normalized).first();
    if (fails && fails.count >= LOGIN_MAX_FAILS && now - fails.first_at < LOGIN_LOCK_MS) {
      const mins = Math.ceil((LOGIN_LOCK_MS - (now - fails.first_at)) / 60000);
      return json({ error: `Çox səhv cəhd edildi. ${mins} dəqiqə sonra yenidən yoxlayın.` }, 429);
    }
    const row = await db
      .prepare('SELECT id, phone, name, password_hash FROM users WHERE phone = ?')
      .bind(normalized)
      .first();
    const ok = row ? await verifyPassword(String(password), row.password_hash) : false;
    if (!ok) {
      if (!fails || now - fails.first_at >= LOGIN_LOCK_MS) {
        await db
          .prepare('INSERT OR REPLACE INTO login_fails (phone, count, first_at) VALUES (?, 1, ?)')
          .bind(normalized, now)
          .run();
      } else {
        await db.prepare('UPDATE login_fails SET count = count + 1 WHERE phone = ?').bind(normalized).run();
      }
      return json({ error: 'Nömrə və ya şifrə yanlışdır.' }, 401);
    }
    await db.prepare('DELETE FROM login_fails WHERE phone = ?').bind(normalized).run();
    const user = { id: row.id, phone: row.phone, name: row.name };
    return json({ user });
  }

  // GET /api/meta
  if (request.method === 'GET' && path === '/meta') {
    const brandsRes = await db.prepare('SELECT DISTINCT brand FROM cars ORDER BY brand').all();
    const brandModelRes = await db
      .prepare('SELECT DISTINCT brand, model FROM cars ORDER BY brand, model')
      .all();
    const citiesRes = await db.prepare('SELECT DISTINCT city FROM cars ORDER BY city').all();
    const bodyTypesRes = await db.prepare('SELECT DISTINCT body_type FROM cars ORDER BY body_type').all();
    const fuelTypesRes = await db.prepare('SELECT DISTINCT fuel_type FROM cars ORDER BY fuel_type').all();
    const transmissionsRes = await db
      .prepare('SELECT DISTINCT transmission FROM cars ORDER BY transmission')
      .all();

    const totalCars = (await db.prepare('SELECT COUNT(*) as cnt FROM cars').first())?.cnt || 0;
    const totalRequests =
      (await db.prepare('SELECT COUNT(*) as cnt FROM buyer_requests').first())?.cnt || 0;
    const verifiedCount =
      (await db.prepare('SELECT COUNT(*) as cnt FROM cars WHERE vin_verified = 1').first())?.cnt || 0;

    const modelsByBrand = {};
    for (const row of brandModelRes.results || []) {
      if (!modelsByBrand[row.brand]) modelsByBrand[row.brand] = [];
      modelsByBrand[row.brand].push(row.model);
    }

    return json({
      brands: (brandsRes.results || []).map((r) => r.brand),
      modelsByBrand,
      cities: (citiesRes.results || []).map((r) => r.city),
      bodyTypes: (bodyTypesRes.results || []).map((r) => r.body_type),
      fuelTypes: (fuelTypesRes.results || []).map((r) => r.fuel_type),
      transmissions: (transmissionsRes.results || []).map((r) => r.transmission),
      stats: { totalCars, totalRequests, verifiedCount },
    });
  }

  // GET /api/cars
  if (request.method === 'GET' && path === '/cars') {
    const p = url.searchParams;
    const q = p.get('q') || '';
    const brand = p.get('brand') || '';
    const model = p.get('model') || '';
    const models = p.get('models') || '';
    const city = p.get('city') || '';
    const body_type = p.get('body_type') || '';
    const fuel_type = p.get('fuel_type') || '';
    const transmission = p.get('transmission') || '';
    const min_year = p.get('min_year') || '';
    const max_year = p.get('max_year') || '';
    const min_price = p.get('min_price') || '';
    const max_price = p.get('max_price') || '';
    const max_monthly = p.get('max_monthly') || '';
    const down_payment = p.get('down_payment') || '';
    const months = p.get('months') || '36';
    const vin_only = p.get('vin_only') || '';
    const credit_only = p.get('credit_only') || '';
    const barter_only = p.get('barter_only') || '';
    const great_price_only = p.get('great_price_only') || '';
    const sort = p.get('sort') || 'featured';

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
        for (const m of list) params.push(`%${m.toLowerCase()}%`);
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
    if (vin_only === 'true') conditions.push('vin_verified = 1');
    if (credit_only === 'true') conditions.push('credit_available = 1');
    if (barter_only === 'true') conditions.push('barter_available = 1');

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const rowsRes = await db.prepare(`SELECT * FROM cars ${where}`).bind(...params).all();
    const rows = rowsRes.results || [];

    const customDown = down_payment !== '' ? Number(down_payment) : null;
    const customMonths = Number(months) || 36;

    let enriched = await Promise.all(
      rows.map((row) => enrichCar(db, row, customDown, customMonths))
    );

    if (great_price_only === 'true') {
      enriched = enriched.filter((c) => c.price_badge === 'cheap');
    }
    if (max_monthly) {
      const maxM = Number(max_monthly);
      enriched = enriched.filter(
        (c) => calculateMonthlyPayment(c.price, customDown, customMonths) <= maxM
      );
    }

    if (sort === 'price_asc') enriched.sort((a, b) => a.price - b.price);
    else if (sort === 'price_desc') enriched.sort((a, b) => b.price - a.price);
    else if (sort === 'year_desc') enriched.sort((a, b) => b.year - a.year || a.price - b.price);
    else if (sort === 'mileage_asc') enriched.sort((a, b) => a.mileage - b.mileage);
    else if (sort === 'best_deal') enriched.sort((a, b) => a.price_diff_pct - b.price_diff_pct);
    else {
      enriched.sort((a, b) => {
        const scoreA = (a.is_vip ? 2 : 0) + (a.is_boosted ? 1 : 0);
        const scoreB = (b.is_vip ? 2 : 0) + (b.is_boosted ? 1 : 0);
        if (scoreB !== scoreA) return scoreB - scoreA;
        return b.id - a.id;
      });
    }

    return json(enriched);
  }

  // GET /api/cars/:id
  const carDetailMatch = path.match(/^\/cars\/(\d+)$/);
  if (request.method === 'GET' && carDetailMatch) {
    const id = Number(carDetailMatch[1]);
    const car = await db.prepare('SELECT * FROM cars WHERE id = ?').bind(id).first();
    if (!car) return json({ error: 'Elan tapılmadı' }, 404);

    await db.prepare('UPDATE cars SET views = views + 1 WHERE id = ?').bind(id).run();
    const updated = await db.prepare('SELECT * FROM cars WHERE id = ?').bind(id).first();
    return json(await enrichCar(db, updated));
  }

  // POST /api/cars
  if (request.method === 'POST' && path === '/cars') {
    const body = await request.json().catch(() => ({}));
    const required = ['brand', 'model', 'year', 'price', 'mileage', 'city', 'seller_name', 'seller_phone'];
    for (const field of required) {
      if (!body[field]) {
        return json({ error: `Zəhmət olmasa "${field}" sahəsini doldurun.` }, 400);
      }
    }

    let imageUrl = body.image_url || '/cars/camry.jpg';
    if (typeof body.image_base64 === 'string' && body.image_base64.startsWith('data:image/')) {
      imageUrl = body.image_base64;
    }

    const vinCode = (body.vin_code || '').trim().toUpperCase();
    const vinVerified = vinCode.length >= 11 ? 1 : 0;
    const priceNum = Number(body.price);

    const avgRow = await db
      .prepare('SELECT AVG(price) as avg_price FROM cars WHERE brand = ? AND model LIKE ?')
      .bind(body.brand, `%${body.model}%`)
      .first();
    const marketAvg =
      avgRow && avgRow.avg_price ? Math.round(avgRow.avg_price) : Math.round(priceNum * 1.04);

    const result = await db
      .prepare(`
        INSERT INTO cars (
          brand, model, year, price, mileage, city, body_type, fuel_type,
          transmission, engine_volume, color, vin_code, vin_verified, inspection_status,
          credit_available, credit_min_down, barter_available, is_vip, is_boosted,
          seller_name, seller_type, seller_phone, description, image_url, market_avg_price
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .bind(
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
      )
      .run();

    const created = await db
      .prepare('SELECT * FROM cars WHERE id = ?')
      .bind(result.meta.last_row_id)
      .first();
    return json(await enrichCar(db, created), 201);
  }

  // POST /api/cars/:id/promote
  const promoteMatch = path.match(/^\/cars\/(\d+)\/promote$/);
  if (request.method === 'POST' && promoteMatch) {
    const id = Number(promoteMatch[1]);
    const { type } = await request.json().catch(() => ({}));
    const car = await db.prepare('SELECT * FROM cars WHERE id = ?').bind(id).first();
    if (!car) return json({ error: 'Elan tapılmadı' }, 404);

    if (type === 'vip') {
      await db.prepare('UPDATE cars SET is_vip = 1, is_boosted = 1 WHERE id = ?').bind(id).run();
    } else if (type === 'boost') {
      await db.prepare('UPDATE cars SET is_boosted = 1 WHERE id = ?').bind(id).run();
    } else {
      return json({ error: 'Yanlış paket növü' }, 400);
    }

    const updated = await db.prepare('SELECT * FROM cars WHERE id = ?').bind(id).first();
    return json(await enrichCar(db, updated));
  }

  // DELETE /api/cars/:id
  const carDeleteMatch = path.match(/^\/cars\/(\d+)$/);
  if (request.method === 'DELETE' && carDeleteMatch) {
    const id = Number(carDeleteMatch[1]);
    const car = await db.prepare('SELECT id FROM cars WHERE id = ?').bind(id).first();
    if (!car) return json({ error: 'Elan tapılmadı' }, 404);
    await db.prepare('DELETE FROM cars WHERE id = ?').bind(id).run();
    return json({ ok: true, id });
  }

  // GET /api/requests
  if (request.method === 'GET' && path === '/requests') {
    const reqRes = await db.prepare('SELECT * FROM buyer_requests ORDER BY id DESC').all();
    const requests = reqRes.results || [];

    const enriched = await Promise.all(
      requests.map(async (r) => {
        const offersRes = await db
          .prepare('SELECT * FROM buyer_offers WHERE request_id = ? ORDER BY id DESC')
          .bind(r.id)
          .all();
        return { ...r, offers: offersRes.results || [] };
      })
    );

    return json(enriched);
  }

  // POST /api/requests
  if (request.method === 'POST' && path === '/requests') {
    const body = await request.json().catch(() => ({}));
    if (!body.title || !body.max_budget || !body.city || !body.buyer_name || !body.buyer_phone) {
      return json({ error: 'Bütün vacib sahələri doldurun.' }, 400);
    }

    const info = await db
      .prepare(`
        INSERT INTO buyer_requests (title, brand, max_budget, min_year, city, transmission, fuel_type, buyer_name, buyer_phone, notes)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .bind(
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
      )
      .run();

    const created = await db
      .prepare('SELECT * FROM buyer_requests WHERE id = ?')
      .bind(info.meta.last_row_id)
      .first();
    return json({ ...created, offers: [] }, 201);
  }

  // POST /api/requests/:id/offers
  const offerMatch = path.match(/^\/requests\/(\d+)\/offers$/);
  if (request.method === 'POST' && offerMatch) {
    const requestId = Number(offerMatch[1]);
    const reqRow = await db
      .prepare('SELECT * FROM buyer_requests WHERE id = ?')
      .bind(requestId)
      .first();
    if (!reqRow) return json({ error: 'Sorğu tapılmadı' }, 404);

    const body = await request.json().catch(() => ({}));
    if (!body.seller_name || !body.seller_phone || !body.offered_car || !body.offered_price) {
      return json({ error: 'Təklif məlumatlarını tam doldurun.' }, 400);
    }

    const info = await db
      .prepare(`
        INSERT INTO buyer_offers (request_id, seller_name, seller_phone, offered_car, offered_price, message, car_id)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `)
      .bind(
        requestId,
        body.seller_name.trim(),
        body.seller_phone.trim(),
        body.offered_car.trim(),
        Number(body.offered_price),
        (body.message || '').trim(),
        body.car_id ? Number(body.car_id) : null
      )
      .run();

    const offer = await db
      .prepare('SELECT * FROM buyer_offers WHERE id = ?')
      .bind(info.meta.last_row_id)
      .first();
    return json(offer, 201);
  }

  return json({ error: 'Endpoint tapılmadı' }, 404);
}
