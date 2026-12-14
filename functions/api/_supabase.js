import { createClient } from '@supabase/supabase-js';

const AZ_OPERATOR_CODES = ['10', '50', '51', '55', '60', '70', '77', '99'];
const PBKDF2_ITERATIONS = 100000;
const LOGIN_MAX_FAILS = 5;
const LOGIN_LOCK_MS = 15 * 60 * 1000;
const OTP_TTL_MS = 5 * 60 * 1000;
const OTP_RESEND_MS = 60 * 1000;
const OTP_MAX_ATTEMPTS = 5;
const TELEGRAM_BOT_USERNAME = 'AvtoAlKodBot';
const TG_LINK_TTL_MS = 15 * 60 * 1000;

const toHex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const fromHex = (hex) => new Uint8Array(hex.match(/.{2}/g).map((h) => parseInt(h, 16)));

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
    },
  });
}

function normalizePhone(raw = '') {
  let digits = String(raw).replace(/\D/g, '');
  if (digits.startsWith('994') && digits.length === 12) digits = digits.slice(3);
  else if (digits.startsWith('0') && digits.length === 10) digits = digits.slice(1);
  if (digits.length !== 9 || !AZ_OPERATOR_CODES.includes(digits.slice(0, 2))) return '';
  return `+994${digits}`;
}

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
  const [scheme, iter, saltHex, hashHex] = String(stored).split('$');
  if (scheme !== 'pbkdf2' || !saltHex || !hashHex) return false;
  const hash = toHex(await pbkdf2(password, fromHex(saltHex), Number(iter)));
  if (hash.length !== hashHex.length) return false;
  let diff = 0;
  for (let i = 0; i < hash.length; i += 1) diff |= hash.charCodeAt(i) ^ hashHex.charCodeAt(i);
  return diff === 0;
}

async function signSessionToken(env, user) {
  const secret = env.SESSION_SECRET || env.SUPABASE_SERVICE_ROLE_KEY;
  const payload = btoa(JSON.stringify({ id: user.id, phone: user.phone, name: user.name, exp: Date.now() + 30 * 86400 * 1000 }));
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = toHex(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payload)));
  return `${payload}.${sig}`;
}

async function verifySessionToken(env, request) {
  const header = request.headers.get('Authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token || !token.includes('.')) return null;
  const [payload, sig] = token.split('.');
  const secret = env.SESSION_SECRET || env.SUPABASE_SERVICE_ROLE_KEY;
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const expected = toHex(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payload)));
  if (expected.length !== sig.length) return null;
  let diff = 0;
  for (let i = 0; i < expected.length; i += 1) diff |= expected.charCodeAt(i) ^ sig.charCodeAt(i);
  if (diff !== 0) return null;
  try {
    const parsed = JSON.parse(atob(payload));
    if (!parsed.id || Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

function generateCode() {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return String(1000 + (buf[0] % 9000));
}

function randomToken() {
  const buf = new Uint8Array(12);
  crypto.getRandomValues(buf);
  return toHex(buf);
}

function calculateMonthlyPayment(price, downPayment = null, months = 36, annualRate = 0.16) {
  const minDown = downPayment !== null ? Number(downPayment) : Math.round(price * 0.25);
  const principal = Math.max(0, price - minDown);
  if (principal === 0) return 0;
  const r = annualRate / 12;
  return Math.round((principal * r * Math.pow(1 + r, months)) / (Math.pow(1 + r, months) - 1));
}

function enrichCar(car, allCars = [], customDown = null, customMonths = 36) {
  const peers = allCars.filter(
    (c) => c.brand === car.brand && c.model === car.model && Math.abs(c.year - car.year) <= 2
  );
  const computedAvg =
    peers.length >= 2
      ? Math.round(
          (peers.reduce((sum, c) => sum + c.price, 0) / peers.length + car.market_avg_price) / 2
        )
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
  const gallery = Array.isArray(car.gallery) ? car.gallery : [];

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
  return toHex(hash).slice(0, 40);
}

async function checkOtp(supabase, phone, code) {
  const { data: row } = await supabase.from('otp_codes').select('*').eq('phone', phone).maybeSingle();
  if (!row) return 'Əvvəlcə təsdiq kodu istəyin.';
  if (Date.now() > row.expires_at) {
    await supabase.from('otp_codes').delete().eq('phone', phone);
    return 'Kodun vaxtı bitib. Yeni kod istəyin.';
  }
  if (row.attempts >= OTP_MAX_ATTEMPTS) {
    await supabase.from('otp_codes').delete().eq('phone', phone);
    return 'Çox səhv cəhd edildi. Yeni kod istəyin.';
  }
  if (String(code || '').trim() !== row.code) {
    await supabase.from('otp_codes').update({ attempts: row.attempts + 1 }).eq('phone', phone);
    return 'Təsdiq kodu yanlışdır.';
  }
  await supabase.from('otp_codes').delete().eq('phone', phone);
  return null;
}

async function uploadDataUrlToStorage(supabase, dataUrl, index = 0) {
  const match = String(dataUrl).match(/^data:(image\/(png|jpeg|jpg|webp));base64,(.+)$/);
  if (!match) return null;
  const contentType = match[1];
  const ext = match[2] === 'jpeg' ? 'jpg' : match[2];
  const binaryStr = atob(match[3]);
  const bytes = new Uint8Array(binaryStr.length);
  for (let i = 0; i < binaryStr.length; i += 1) bytes[i] = binaryStr.charCodeAt(i);

  const filePath = `cars/${Date.now()}_${index}_${randomToken().slice(0, 8)}.${ext}`;
  const { error } = await supabase.storage
    .from('car-images')
    .upload(filePath, bytes, { contentType, upsert: false });

  if (error) return null;
  const { data } = supabase.storage.from('car-images').getPublicUrl(filePath);
  return data?.publicUrl || null;
}

export async function handleSupabaseRequest(context) {
  const { request, env } = context;

  if (request.method === 'OPTIONS') {
    return new Response(null, {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      },
    });
  }

  const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const url = new URL(request.url);
  const path = url.pathname.replace(/^\/api/, '');

  // POST /api/telegram/webhook
  if (request.method === 'POST' && path === '/telegram/webhook') {
    if (!env.TELEGRAM_BOT_TOKEN) return json({ ok: false }, 404);
    const secret = await tgWebhookSecret(env);
    if (request.headers.get('X-Telegram-Bot-Api-Secret-Token') !== secret) {
      return json({ ok: false }, 403);
    }
    const update = await request.json().catch(() => ({}));
    const msg = update.message;
    if (msg && msg.chat) {
      const chatId = msg.chat.id;
      if (typeof msg.text === 'string' && msg.text.startsWith('/start')) {
        const token = msg.text.split(' ')[1] || '';
        const { data: link } = token
          ? await supabase.from('tg_links').select('*').eq('token', token).maybeSingle()
          : { data: null };
        if (!link || Date.now() - link.created_at > TG_LINK_TTL_MS) {
          await tgCall(env, 'sendMessage', {
            chat_id: chatId,
            text: 'Salam! Təsdiq kodu almaq üçün AvtoAl.az saytında nömrənizi yazıb təsdiq düyməsinə basın.',
          });
        } else {
          await supabase.from('tg_links').update({ chat_id: chatId }).eq('token', token);
          await tgCall(env, 'sendMessage', {
            chat_id: chatId,
            text: 'Nömrənizi təsdiqləmək üçün aşağıdakı "📱 Nömrəmi paylaş" düyməsinə basın.',
            reply_markup: {
              keyboard: [[{ text: '📱 Nömrəmi paylaş', request_contact: true }]],
              resize_keyboard: true,
              one_time_keyboard: true,
            },
          });
        }
      } else if (msg.contact) {
        const removeKb = { remove_keyboard: true };
        if (!msg.from || msg.contact.user_id !== msg.from.id) {
          await tgCall(env, 'sendMessage', {
            chat_id: chatId,
            text: 'Zəhmət olmasa başqasının yox, öz nömrənizi "📱 Nömrəmi paylaş" düyməsi ilə göndərin.',
          });
        } else {
          const { data: link } = await supabase
            .from('tg_links')
            .select('*')
            .eq('chat_id', chatId)
            .order('created_at', { ascending: false })
            .limit(1)
            .maybeSingle();

          if (!link || Date.now() - link.created_at > TG_LINK_TTL_MS) {
            await tgCall(env, 'sendMessage', {
              chat_id: chatId,
              text: 'Sorğunun vaxtı bitib. Saytda yenidən təsdiq kodu istəyin.',
              reply_markup: removeKb,
            });
          } else {
            const sharedPhone = normalizePhone(msg.contact.phone_number);
            if (sharedPhone !== link.phone) {
              await tgCall(env, 'sendMessage', {
                chat_id: chatId,
                text: `Telegram nömrəniz (${sharedPhone}) saytda yazdığınız nömrə (${link.phone}) ilə uyğun gəlmir.`,
                reply_markup: removeKb,
              });
            } else {
              const now = Date.now();
              const { data: prev } = await supabase
                .from('otp_codes')
                .select('*')
                .eq('phone', link.phone)
                .maybeSingle();
              let code;
              if (prev && now - prev.created_at < OTP_RESEND_MS && now < prev.expires_at) {
                code = prev.code;
              } else {
                code = generateCode();
                await supabase.from('otp_codes').upsert({
                  phone: link.phone,
                  code,
                  expires_at: now + OTP_TTL_MS,
                  attempts: 0,
                  created_at: now,
                });
              }
              await supabase.from('tg_links').delete().eq('token', link.token);
              await tgCall(env, 'sendMessage', {
                chat_id: chatId,
                text: `AvtoAl.az təsdiq kodunuz: ${code}\nKod 5 dəqiqə etibarlıdır. Bu kodu heç kimə deməyin.`,
                reply_markup: removeKb,
              });
            }
          }
        }
      }
    }
    return json({ ok: true });
  }

  // GET /api/telegram/setup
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

  // POST /api/auth/send-code
  if (request.method === 'POST' && path === '/auth/send-code') {
    const { phone = '', mode = 'login' } = await request.json().catch(() => ({}));
    const normalized = normalizePhone(phone);
    if (!normalized) return json({ error: 'Zəhmət olmasa düzgün mobil nömrə daxil edin.' }, 400);

    const { data: existing } = await supabase.from('users').select('id').eq('phone', normalized).maybeSingle();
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

    const now = Date.now();
    if (env.TELEGRAM_BOT_TOKEN) {
      await supabase.from('tg_links').delete().lt('created_at', now - TG_LINK_TTL_MS);
      const token = randomToken();
      await supabase.from('tg_links').insert({ token, phone: normalized, created_at: now });
      return json({
        sent: true,
        channel: 'telegram',
        bot_url: `https://t.me/${TELEGRAM_BOT_USERNAME}?start=${token}`,
      });
    }

    const { data: prev } = await supabase.from('otp_codes').select('created_at').eq('phone', normalized).maybeSingle();
    if (prev && now - prev.created_at < OTP_RESEND_MS) {
      const wait = Math.ceil((OTP_RESEND_MS - (now - prev.created_at)) / 1000);
      return json({ error: `Yeni kod üçün ${wait} saniyə gözləyin.` }, 429);
    }
    const code = generateCode();
    await supabase.from('otp_codes').upsert({
      phone: normalized,
      code,
      expires_at: now + OTP_TTL_MS,
      attempts: 0,
      created_at: now,
    });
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
    const { data: existing } = await supabase.from('users').select('id').eq('phone', normalized).maybeSingle();
    if (existing) {
      return json(
        {
          error:
            'Bu nömrə artıq qeydiyyatdan keçib! Eyni nömrə ilə ikinci dəfə qeydiyyat mümkün deyil. Giriş bölməsindən daxil olun.',
        },
        409
      );
    }
    const otpError = await checkOtp(supabase, normalized, code);
    if (otpError) return json({ error: otpError }, 400);

    const passwordHash = await hashPassword(String(password));
    const { data: user, error } = await supabase
      .from('users')
      .insert({ phone: normalized, name: name.trim(), password_hash: passwordHash })
      .select('id, phone, name')
      .single();
    if (error) return json({ error: 'Qeydiyyat zamanı xəta baş verdi.' }, 500);
    const token = await signSessionToken(env, user);
    return json({ user, token }, 201);
  }

  // POST /api/auth/reset-password
  if (request.method === 'POST' && path === '/auth/reset-password') {
    const { phone = '', password = '', code = '' } = await request.json().catch(() => ({}));
    const normalized = normalizePhone(phone);
    if (!normalized) return json({ error: 'Zəhmət olmasa düzgün mobil nömrə daxil edin.' }, 400);
    if (String(password).length < 6) return json({ error: 'Şifrə ən azı 6 simvol olmalıdır.' }, 400);

    const { data: row } = await supabase.from('users').select('id, phone, name').eq('phone', normalized).maybeSingle();
    if (!row) return json({ error: 'Bu nömrə ilə hesab tapılmadı. Əvvəlcə qeydiyyatdan keçin.' }, 404);

    const otpError = await checkOtp(supabase, normalized, code);
    if (otpError) return json({ error: otpError }, 400);

    await supabase
      .from('users')
      .update({ password_hash: await hashPassword(String(password)) })
      .eq('id', row.id);
    await supabase.from('login_fails').delete().eq('phone', normalized);
    const token = await signSessionToken(env, row);
    return json({ user: row, token });
  }

  // POST /api/auth/login
  if (request.method === 'POST' && path === '/auth/login') {
    const { phone = '', password = '' } = await request.json().catch(() => ({}));
    const normalized = normalizePhone(phone);
    if (!normalized || !password) return json({ error: 'Nömrəni və şifrəni daxil edin.' }, 400);

    const now = Date.now();
    const { data: fails } = await supabase.from('login_fails').select('*').eq('phone', normalized).maybeSingle();
    if (fails && fails.count >= LOGIN_MAX_FAILS && now - fails.first_at < LOGIN_LOCK_MS) {
      const mins = Math.ceil((LOGIN_LOCK_MS - (now - fails.first_at)) / 60000);
      return json({ error: `Çox səhv cəhd edildi. ${mins} dəqiqə sonra yenidən yoxlayın.` }, 429);
    }

    const { data: row } = await supabase
      .from('users')
      .select('id, phone, name, password_hash')
      .eq('phone', normalized)
      .maybeSingle();
    const ok = row ? await verifyPassword(String(password), row.password_hash) : false;
    if (!ok) {
      if (!fails || now - fails.first_at >= LOGIN_LOCK_MS) {
        await supabase.from('login_fails').upsert({ phone: normalized, count: 1, first_at: now });
      } else {
        await supabase.from('login_fails').update({ count: fails.count + 1 }).eq('phone', normalized);
      }
      return json({ error: 'Nömrə və ya şifrə yanlışdır.' }, 401);
    }

    await supabase.from('login_fails').delete().eq('phone', normalized);
    const user = { id: row.id, phone: row.phone, name: row.name };
    const token = await signSessionToken(env, user);
    return json({ user, token });
  }

  // GET /api/meta
  if (request.method === 'GET' && path === '/meta') {
    const { data: rows } = await supabase
      .from('cars')
      .select('brand, model, city, body_type, fuel_type, transmission, vin_verified');
    const list = rows || [];
    const brands = Array.from(new Set(list.map((r) => r.brand))).sort();
    const cities = Array.from(new Set(list.map((r) => r.city))).sort();
    const bodyTypes = Array.from(new Set(list.map((r) => r.body_type))).sort();
    const fuelTypes = Array.from(new Set(list.map((r) => r.fuel_type))).sort();
    const transmissions = Array.from(new Set(list.map((r) => r.transmission))).sort();
    const modelsByBrand = {};
    for (const r of list) {
      if (!modelsByBrand[r.brand]) modelsByBrand[r.brand] = [];
      if (!modelsByBrand[r.brand].includes(r.model)) modelsByBrand[r.brand].push(r.model);
    }

    return json({
      brands,
      modelsByBrand,
      cities,
      bodyTypes,
      fuelTypes,
      transmissions,
      stats: {
        totalCars: list.length,
        verifiedCount: list.filter((r) => r.vin_verified).length,
      },
      backend: 'supabase',
    });
  }

  // GET /api/cars
  if (request.method === 'GET' && path === '/cars') {
    const p = url.searchParams;
    const q = (p.get('q') || '').trim().toLowerCase();
    const brand = p.get('brand') || '';
    const model = (p.get('model') || '').trim().toLowerCase();
    const models = (p.get('models') || '')
      .split(',')
      .map((m) => m.trim().toLowerCase())
      .filter(Boolean);
    const city = p.get('city') || '';
    const body_type = p.get('body_type') || '';
    const fuel_type = p.get('fuel_type') || '';
    const transmission = p.get('transmission') || '';
    const min_year = p.get('min_year') ? Number(p.get('min_year')) : null;
    const max_year = p.get('max_year') ? Number(p.get('max_year')) : null;
    const min_price = p.get('min_price') ? Number(p.get('min_price')) : null;
    const max_price = p.get('max_price') ? Number(p.get('max_price')) : null;
    const max_monthly = p.get('max_monthly') ? Number(p.get('max_monthly')) : null;
    const down_payment = p.get('down_payment') !== null && p.get('down_payment') !== '' ? Number(p.get('down_payment')) : null;
    const months = Number(p.get('months') || '36') || 36;
    const vin_only = p.get('vin_only') === 'true';
    const credit_only = p.get('credit_only') === 'true';
    const barter_only = p.get('barter_only') === 'true';
    const great_price_only = p.get('great_price_only') === 'true';
    const sort = p.get('sort') || 'featured';

    let query = supabase.from('cars').select('*');
    if (brand) query = query.eq('brand', brand);
    if (city) query = query.eq('city', city);
    if (body_type) query = query.eq('body_type', body_type);
    if (fuel_type) query = query.eq('fuel_type', fuel_type);
    if (transmission) query = query.eq('transmission', transmission);
    if (min_year !== null) query = query.gte('year', min_year);
    if (max_year !== null) query = query.lte('year', max_year);
    if (min_price !== null) query = query.gte('price', min_price);
    if (max_price !== null) query = query.lte('price', max_price);
    if (vin_only) query = query.eq('vin_verified', true);
    if (credit_only) query = query.eq('credit_available', true);
    if (barter_only) query = query.eq('barter_available', true);

    const { data: rows, error } = await query;
    if (error) return json({ error: 'Elanlar yüklənmədi.' }, 500);
    let filtered = rows || [];

    if (q) {
      filtered = filtered.filter((c) =>
        `${c.brand} ${c.model} ${c.description} ${c.city}`.toLowerCase().includes(q)
      );
    }
    if (models.length > 0) {
      filtered = filtered.filter((c) => models.some((m) => c.model.toLowerCase().includes(m)));
    } else if (model) {
      filtered = filtered.filter((c) => c.model.toLowerCase().includes(model));
    }

    let enriched = filtered.map((c) => enrichCar(c, rows || [], down_payment, months));

    if (great_price_only) enriched = enriched.filter((c) => c.price_badge === 'cheap');
    if (max_monthly !== null) {
      enriched = enriched.filter(
        (c) => calculateMonthlyPayment(c.price, down_payment, months) <= max_monthly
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
    const { data: car } = await supabase.from('cars').select('*').eq('id', id).maybeSingle();
    if (!car) return json({ error: 'Elan tapılmadı' }, 404);

    const { data: updated } = await supabase
      .from('cars')
      .update({ views: (car.views || 0) + 1 })
      .eq('id', id)
      .select('*')
      .single();

    const { data: peers } = await supabase
      .from('cars')
      .select('brand, model, year, price')
      .eq('brand', car.brand)
      .eq('model', car.model);

    return json(enrichCar(updated || car, peers || []));
  }

  // POST /api/cars
  if (request.method === 'POST' && path === '/cars') {
    const sessionUser = await verifySessionToken(env, request);
    const body = await request.json().catch(() => ({}));
    const required = ['brand', 'model', 'year', 'price', 'mileage', 'city', 'seller_name', 'seller_phone'];
    for (const field of required) {
      if (!body[field]) return json({ error: `Zəhmət olmasa "${field}" sahəsini doldurun.` }, 400);
    }

    const uploadedUrls = [];
    const base64List = Array.isArray(body.images_base64)
      ? body.images_base64.slice(0, 6)
      : body.image_base64
      ? [body.image_base64]
      : [];

    for (let i = 0; i < base64List.length; i += 1) {
      const publicUrl = await uploadDataUrlToStorage(supabase, base64List[i], i);
      if (publicUrl) uploadedUrls.push(publicUrl);
    }

    const imageUrl = uploadedUrls[0] || body.image_url || '/cars/camry.jpg';
    const gallery = uploadedUrls.length > 0 ? uploadedUrls : [imageUrl];

    const vinCode = (body.vin_code || '').trim().toUpperCase();
    const vinVerified = vinCode.length >= 11;
    const priceNum = Number(body.price);

    const { data: peers } = await supabase
      .from('cars')
      .select('price')
      .eq('brand', body.brand.trim())
      .ilike('model', `%${body.model.trim()}%`);
    const marketAvg =
      peers && peers.length > 0
        ? Math.round(peers.reduce((s, r) => s + r.price, 0) / peers.length)
        : Math.round(priceNum * 1.04);

    const { data: created, error } = await supabase
      .from('cars')
      .insert({
        user_id: sessionUser?.id || null,
        brand: body.brand.trim(),
        model: body.model.trim(),
        year: Number(body.year),
        price: priceNum,
        mileage: Number(body.mileage),
        city: body.city.trim(),
        body_type: body.body_type || 'Sedan',
        fuel_type: body.fuel_type || 'Benzin',
        transmission: body.transmission || 'Avtomat',
        engine_volume: body.engine_volume || '2.0 L',
        color: body.color || 'Ağ',
        vin_code: vinCode,
        vin_verified: vinVerified,
        inspection_status: body.inspection_status || (vinVerified ? 'Boyasız / Yoxlanılıb' : 'Yoxlanılmayıb'),
        credit_available: Boolean(body.credit_available),
        credit_min_down: Number(body.credit_min_down || 0),
        barter_available: Boolean(body.barter_available),
        is_vip: body.plan === 'vip',
        is_boosted: body.plan === 'boost' || body.plan === 'vip',
        seller_name: body.seller_name.trim(),
        seller_type: body.seller_type || 'Şəxsi',
        seller_phone: body.seller_phone.trim(),
        description: (body.description || '').trim(),
        image_url: imageUrl,
        gallery,
        market_avg_price: marketAvg,
      })
      .select('*')
      .single();

    if (error) return json({ error: 'Elan yaradılarkən xəta baş verdi.' }, 500);
    return json(enrichCar(created), 201);
  }

  // POST /api/cars/:id/promote
  const promoteMatch = path.match(/^\/cars\/(\d+)\/promote$/);
  if (request.method === 'POST' && promoteMatch) {
    const id = Number(promoteMatch[1]);
    const { type } = await request.json().catch(() => ({}));
    const patch =
      type === 'vip'
        ? { is_vip: true, is_boosted: true }
        : type === 'boost'
        ? { is_boosted: true }
        : null;
    if (!patch) return json({ error: 'Yanlış paket növü' }, 400);

    const { data: updated } = await supabase
      .from('cars')
      .update(patch)
      .eq('id', id)
      .select('*')
      .maybeSingle();
    if (!updated) return json({ error: 'Elan tapılmadı' }, 404);
    return json(enrichCar(updated));
  }

  // DELETE /api/cars/:id (owner-checked + auto-cleanup Storage images)
  const carDeleteMatch = path.match(/^\/cars\/(\d+)$/);
  if (request.method === 'DELETE' && carDeleteMatch) {
    const id = Number(carDeleteMatch[1]);
    const { data: car } = await supabase
      .from('cars')
      .select('id, user_id, image_url, gallery')
      .eq('id', id)
      .maybeSingle();
    if (!car) return json({ error: 'Elan tapılmadı' }, 404);

    if (car.user_id) {
      const sessionUser = await verifySessionToken(env, request);
      if (!sessionUser || Number(sessionUser.id) !== Number(car.user_id)) {
        return json({ error: 'Yalnız öz yerləşdirdiyiniz elanı silə bilərsiniz.' }, 403);
      }
    }

    const urls = Array.from(
      new Set([car.image_url, ...(Array.isArray(car.gallery) ? car.gallery : [])].filter(Boolean))
    );
    const storagePaths = urls
      .map((u) => {
        const m = String(u).match(/\/storage\/v1\/object\/public\/car-images\/(.+)$/);
        return m ? decodeURIComponent(m[1]) : null;
      })
      .filter(Boolean);

    if (storagePaths.length > 0) {
      await supabase.storage.from('car-images').remove(storagePaths);
    }

    await supabase.from('cars').delete().eq('id', id);
    return json({ ok: true, id, deletedImages: storagePaths.length });
  }

  return json({ error: 'Endpoint tapılmadı' }, 404);
}
