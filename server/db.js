import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(__dirname, '..', 'data');
fs.mkdirSync(dataDir, { recursive: true });

const dbPath = path.join(dataDir, 'avtoal.sqlite');
export const db = new DatabaseSync(dbPath);

db.exec(`
  PRAGMA journal_mode = WAL;

  CREATE TABLE IF NOT EXISTS cars (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    brand TEXT NOT NULL,
    model TEXT NOT NULL,
    year INTEGER NOT NULL,
    price INTEGER NOT NULL,
    currency TEXT NOT NULL DEFAULT 'AZN',
    mileage INTEGER NOT NULL,
    city TEXT NOT NULL,
    body_type TEXT NOT NULL,
    fuel_type TEXT NOT NULL,
    transmission TEXT NOT NULL,
    engine_volume TEXT NOT NULL,
    color TEXT NOT NULL,
    vin_code TEXT DEFAULT '',
    vin_verified INTEGER NOT NULL DEFAULT 0,
    inspection_status TEXT NOT NULL DEFAULT 'Yoxlanılmayıb',
    credit_available INTEGER NOT NULL DEFAULT 0,
    credit_min_down INTEGER NOT NULL DEFAULT 0,
    barter_available INTEGER NOT NULL DEFAULT 0,
    is_vip INTEGER NOT NULL DEFAULT 0,
    is_boosted INTEGER NOT NULL DEFAULT 0,
    seller_name TEXT NOT NULL,
    seller_type TEXT NOT NULL DEFAULT 'Şəxsi',
    seller_phone TEXT NOT NULL,
    description TEXT DEFAULT '',
    image_url TEXT NOT NULL,
    gallery_json TEXT NOT NULL DEFAULT '[]',
    market_avg_price INTEGER NOT NULL,
    views INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS buyer_requests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    brand TEXT DEFAULT '',
    max_budget INTEGER NOT NULL,
    min_year INTEGER DEFAULT 2010,
    city TEXT NOT NULL,
    transmission TEXT DEFAULT 'Fərqi yoxdur',
    fuel_type TEXT DEFAULT 'Fərqi yoxdur',
    buyer_name TEXT NOT NULL,
    buyer_phone TEXT NOT NULL,
    notes TEXT DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    phone TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    password_hash TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS buyer_offers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    request_id INTEGER NOT NULL,
    seller_name TEXT NOT NULL,
    seller_phone TEXT NOT NULL,
    offered_car TEXT NOT NULL,
    offered_price INTEGER NOT NULL,
    message TEXT DEFAULT '',
    car_id INTEGER,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (request_id) REFERENCES buyer_requests(id) ON DELETE CASCADE
  );

  UPDATE cars SET brand = 'Mercedes' WHERE brand = 'Mercedes-Benz';
  UPDATE cars SET brand = 'LADA (VAZ)' WHERE brand = 'Lada (VAZ)';
`);

const userCols = db.prepare('PRAGMA table_info(users)').all().map((c) => c.name);
if (!userCols.includes('password_hash')) {
  db.exec("DELETE FROM users; ALTER TABLE users ADD COLUMN password_hash TEXT NOT NULL DEFAULT '';");
}

export function calculateMonthlyPayment(price, downPayment = null, months = 36, annualRate = 0.16) {
  const minDown = downPayment !== null ? Number(downPayment) : Math.round(price * 0.25);
  const principal = Math.max(0, price - minDown);
  if (principal === 0) return 0;
  const r = annualRate / 12;
  const payment = (principal * r * Math.pow(1 + r, months)) / (Math.pow(1 + r, months) - 1);
  return Math.round(payment);
}

export function enrichCar(car, customDown = null, customMonths = 36) {
  const avgRow = db
    .prepare(
      `SELECT AVG(price) as avg_price, COUNT(*) as cnt
       FROM cars
       WHERE brand = ? AND model = ? AND ABS(year - ?) <= 2`
    )
    .get(car.brand, car.model, car.year);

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

const existingCount = db.prepare('SELECT COUNT(*) as cnt FROM cars').get().cnt;

if (existingCount === 0) {
  const seedCars = [
    {
      brand: 'Toyota',
      model: 'Camry',
      year: 2021,
      price: 41500,
      mileage: 64000,
      city: 'Bakı',
      body_type: 'Sedan',
      fuel_type: 'Hibrid',
      transmission: 'Variator',
      engine_volume: '2.5 L Hibrid',
      color: 'Ağ',
      vin_code: '4T1B11HK5MU148290',
      vin_verified: 1,
      inspection_status: 'Boyasız / Yoxlanılıb',
      credit_available: 1,
      credit_min_down: 11000,
      barter_available: 1,
      is_vip: 1,
      is_boosted: 1,
      seller_name: 'Rəşad Məmmədov',
      seller_type: 'Şəxsi',
      seller_phone: '+994 50 312 44 10',
      description:
        'Rəsmi servisdən alınıb, bütün baxımları vaxtında olunub. Qətiyyən vuruq və boya yoxdur. 100 km-ə ortalama 5.2L yanacaq sərfiyyatı. İstənilən yerdə yoxlatdırmaq mümkündür.',
      image_url: '/cars/camry.jpg',
      market_avg_price: 45800,
      views: 412,
    },
    {
      brand: 'Hyundai',
      model: 'Elantra',
      year: 2020,
      price: 25900,
      mileage: 82000,
      city: 'Bakı',
      body_type: 'Sedan',
      fuel_type: 'Benzin',
      transmission: 'Avtomat',
      engine_volume: '2.0 L',
      color: 'Mavi',
      vin_code: '5NPD84LF8LH592014',
      vin_verified: 1,
      inspection_status: '1 detal rənglənib',
      credit_available: 1,
      credit_min_down: 6500,
      barter_available: 0,
      is_vip: 1,
      is_boosted: 0,
      seller_name: 'Xəzər Avto Salon',
      seller_type: 'Avtosalon',
      seller_phone: '+994 55 480 19 00',
      description:
        'Tam ideal vəziyyətdədir. Start-Stop, CarPlay, arxa kamera, ölü zona sensoru mövcuddur. İlkin ödəniş 6500 AZN olmaqla 36 aylıq lizinq mümkündür.',
      image_url: '/cars/elantra.jpg',
      market_avg_price: 28400,
      views: 329,
    },
    {
      brand: 'BMW',
      model: '320i',
      year: 2019,
      price: 46800,
      mileage: 71500,
      city: 'Bakı',
      body_type: 'Sedan',
      fuel_type: 'Benzin',
      transmission: 'Avtomat',
      engine_volume: '2.0 L Turbo',
      color: 'Qara',
      vin_code: 'WBA5R1C55KAJ84312',
      vin_verified: 1,
      inspection_status: 'Boyasız / Yoxlanılıb',
      credit_available: 1,
      credit_min_down: 14000,
      barter_available: 1,
      is_vip: 1,
      is_boosted: 1,
      seller_name: 'Tural Əliyev',
      seller_type: 'Şəxsi',
      seller_phone: '+994 50 777 12 88',
      description:
        'G20 kuzov, M-Tech paket. Orijinal yürüş, qaraj şəraitində saxlanılıb. Təkərlər yenidir. Real alıcı ilə maşının yanında endirim olacaq.',
      image_url: '/cars/bmw3.jpg',
      market_avg_price: 48200,
      views: 580,
    },
    {
      brand: 'Kia',
      model: 'Sportage',
      year: 2022,
      price: 44900,
      mileage: 38000,
      city: 'Sumqayıt',
      body_type: 'Offroader / SUV',
      fuel_type: 'Benzin',
      transmission: 'Avtomat',
      engine_volume: '2.0 L',
      color: 'Narıncı',
      vin_code: 'KNAPU81ABM7921045',
      vin_verified: 1,
      inspection_status: 'Boyasız / Yoxlanılıb',
      credit_available: 1,
      credit_min_down: 12000,
      barter_available: 1,
      is_vip: 0,
      is_boosted: 1,
      seller_name: 'Orxan Həsənov',
      seller_type: 'Şəxsi',
      seller_phone: '+994 70 215 60 30',
      description:
        'Zəmanəti davam edir. Panorama lyuk, oturacaqların isidilməsi və soyudulması, 360 kamera. Çox səliqəli sürülüb.',
      image_url: '/cars/sportage.jpg',
      market_avg_price: 47500,
      views: 267,
    },
    {
      brand: 'BYD',
      model: 'Destroyer 05',
      year: 2024,
      price: 27400,
      mileage: 9500,
      city: 'Bakı',
      body_type: 'Sedan',
      fuel_type: 'Plug-in Hibrid',
      transmission: 'Avtomat',
      engine_volume: '1.5 L Hibrid',
      color: 'Ağ',
      vin_code: 'LGXCE4CB4R0194821',
      vin_verified: 1,
      inspection_status: 'Boyasız / Yoxlanılıb',
      credit_available: 1,
      credit_min_down: 7000,
      barter_available: 0,
      is_vip: 1,
      is_boosted: 0,
      seller_name: 'Bakı Eko Avto',
      seller_type: 'Avtosalon',
      seller_phone: '+994 51 900 33 22',
      description:
        'Şarj kabeli və əlavə ayaqaltılar üstündə verilir. Elektrik rejimi ilə 120 km məsafə, qarışıq rejimdə 3.8L sərfiyyat. Kreditlə əldə etmək mümkündür.',
      image_url: '/cars/byd_hybrid.jpg',
      market_avg_price: 29900,
      views: 615,
    },
    {
      brand: 'Mercedes',
      model: 'E 200',
      year: 2018,
      price: 53500,
      mileage: 98000,
      city: 'Bakı',
      body_type: 'Sedan',
      fuel_type: 'Benzin',
      transmission: 'Avtomat',
      engine_volume: '2.0 L',
      color: 'Qara',
      vin_code: 'WDD2130421A491022',
      vin_verified: 1,
      inspection_status: 'Yürüş təsdiqlənib',
      credit_available: 1,
      credit_min_down: 16000,
      barter_available: 1,
      is_vip: 0,
      is_boosted: 0,
      seller_name: 'Kənan Quliyev',
      seller_type: 'Şəxsi',
      seller_phone: '+994 50 511 09 09',
      description:
        'AMG Line salon, Burmester səs sistemi, ambient işıqlandırma, Widescreen ekran. Heç bir xərc tələb etmir.',
      image_url: '/cars/mercedes_e.jpg',
      market_avg_price: 52500,
      views: 344,
    },
    {
      brand: 'Toyota',
      model: 'Prius',
      year: 2015,
      price: 16200,
      mileage: 184000,
      city: 'Xırdalan',
      body_type: 'Liftbek',
      fuel_type: 'Hibrid',
      transmission: 'Variator',
      engine_volume: '1.8 L Hibrid',
      color: 'Ağ',
      vin_code: 'JTDKN3DU0F0418902',
      vin_verified: 1,
      inspection_status: '1 detal rənglənib',
      credit_available: 1,
      credit_min_down: 4500,
      barter_available: 0,
      is_vip: 0,
      is_boosted: 1,
      seller_name: 'Fərid Nəsirov',
      seller_type: 'Şəxsi',
      seller_phone: '+994 55 612 84 71',
      description:
        'Batareyalar əla vəziyyətdədir, ABS və invertor yoxlanılıb. Taksidə sürülməyib, ailə maşını olub.',
      image_url: '/cars/camry.jpg',
      market_avg_price: 17900,
      views: 498,
    },
    {
      brand: 'Hyundai',
      model: 'Sonata',
      year: 2019,
      price: 29400,
      mileage: 109000,
      city: 'Gəncə',
      body_type: 'Sedan',
      fuel_type: 'Benzin',
      transmission: 'Avtomat',
      engine_volume: '2.4 L',
      color: 'Mavi',
      vin_code: '',
      vin_verified: 0,
      inspection_status: 'Yoxlanılmayıb',
      credit_available: 1,
      credit_min_down: 8500,
      barter_available: 1,
      is_vip: 0,
      is_boosted: 0,
      seller_name: 'Elvin Kərimov',
      seller_type: 'Şəxsi',
      seller_phone: '+994 70 844 21 15',
      description:
        'Gəncə şəhərində baxa bilərsiniz. Yağı yeni dəyişilib, kondisioner buz kimi vurur.',
      image_url: '/cars/elantra.jpg',
      market_avg_price: 28800,
      views: 175,
    },
    {
      brand: 'Changan',
      model: 'Uni-V',
      year: 2023,
      price: 31800,
      mileage: 21000,
      city: 'Bakı',
      body_type: 'Liftbek',
      fuel_type: 'Benzin',
      transmission: 'Robot',
      engine_volume: '1.5 L Turbo',
      color: 'Ağ',
      vin_code: 'LS4ASE2E2PA092184',
      vin_verified: 1,
      inspection_status: 'Boyasız / Yoxlanılıb',
      credit_available: 1,
      credit_min_down: 8000,
      barter_available: 0,
      is_vip: 1,
      is_boosted: 0,
      seller_name: 'Prime Motors Bakı',
      seller_type: 'Avtosalon',
      seller_phone: '+994 50 990 10 20',
      description:
        'Sport paket, açılan arxa spoyler, 360 kamera, adaptiv kruiz kontrol. İdeal vəziyyətdə.',
      image_url: '/cars/byd_hybrid.jpg',
      market_avg_price: 34500,
      views: 302,
    },
    {
      brand: 'BMW',
      model: '528i',
      year: 2016,
      price: 34900,
      mileage: 142000,
      city: 'Bakı',
      body_type: 'Sedan',
      fuel_type: 'Benzin',
      transmission: 'Avtomat',
      engine_volume: '2.0 L Turbo',
      color: 'Qara',
      vin_code: 'WBA5A5C57GD519033',
      vin_verified: 1,
      inspection_status: 'Yürüş təsdiqlənib',
      credit_available: 0,
      credit_min_down: 0,
      barter_available: 1,
      is_vip: 0,
      is_boosted: 0,
      seller_name: 'Nihad Babayev',
      seller_type: 'Şəxsi',
      seller_phone: '+994 55 301 99 45',
      description:
        'F10 M-paket, sep-başmaq dəyişilib. Barter yalnız özündən ucuz maşınla mümkündür.',
      image_url: '/cars/bmw3.jpg',
      market_avg_price: 32000,
      views: 218,
    },
  ];

  const insertCar = db.prepare(`
    INSERT INTO cars (
      brand, model, year, price, mileage, city, body_type, fuel_type,
      transmission, engine_volume, color, vin_code, vin_verified, inspection_status,
      credit_available, credit_min_down, barter_available, is_vip, is_boosted,
      seller_name, seller_type, seller_phone, description, image_url, market_avg_price, views
    ) VALUES (
      @brand, @model, @year, @price, @mileage, @city, @body_type, @fuel_type,
      @transmission, @engine_volume, @color, @vin_code, @vin_verified, @inspection_status,
      @credit_available, @credit_min_down, @barter_available, @is_vip, @is_boosted,
      @seller_name, @seller_type, @seller_phone, @description, @image_url, @market_avg_price, @views
    )
  `);

  for (const car of seedCars) {
    insertCar.run(car);
  }

  const insertReq = db.prepare(`
    INSERT INTO buyer_requests (title, brand, max_budget, min_year, city, transmission, fuel_type, buyer_name, buyer_phone, notes)
    VALUES (@title, @brand, @max_budget, @min_year, @city, @transmission, @fuel_type, @buyer_name, @buyer_phone, @notes)
  `);

  const r1 = insertReq.run({
    title: 'Ailə üçün təmiz Toyota Prius və ya Elantra axtarıram',
    brand: 'Toyota',
    max_budget: 18500,
    min_year: 2014,
    city: 'Bakı',
    transmission: 'Avtomat',
    fuel_type: 'Hibrid',
    buyer_name: 'Səməd Vəliyev',
    buyer_phone: '+994 50 412 00 81',
    notes: 'Taksidə sürülməmiş, vuruğu olmayan maşın olsun. Nağd alıcıyam, bu həftə baxıb almaq istəyirəm.',
  });

  const r2 = insertReq.run({
    title: 'Kreditlə SUV / Krossover (ilkin 10.000 AZN)',
    brand: 'Kia',
    max_budget: 46000,
    min_year: 2020,
    city: 'Bakı',
    transmission: 'Avtomat',
    fuel_type: 'Benzin',
    buyer_name: 'Aynur Rzayeva',
    buyer_phone: '+994 55 890 14 23',
    notes: 'Kia Sportage, Hyundai Tucson və ya Changan modellərinə üstünlük verirəm. Aylıq ödəniş 1200 AZN-dən az olsun.',
  });

  const r3 = insertReq.run({
    title: 'BYD Destroyer 05 və ya Changan Plug-in Hibrid',
    brand: 'BYD',
    max_budget: 28000,
    min_year: 2023,
    city: 'Sumqayıt',
    transmission: 'Avtomat',
    fuel_type: 'Plug-in Hibrid',
    buyer_name: 'Kamran İsmayılov',
    buyer_phone: '+994 70 555 41 09',
    notes: 'Yürüşü 30.000 km-dən az olsun. Nəğd və ya qısa müddətli kredit.',
  });

  const insertOffer = db.prepare(`
    INSERT INTO buyer_offers (request_id, seller_name, seller_phone, offered_car, offered_price, message, car_id)
    VALUES (@request_id, @seller_name, @seller_phone, @offered_car, @offered_price, @message, @car_id)
  `);

  insertOffer.run({
    request_id: r1.lastInsertRowid,
    seller_name: 'Fərid Nəsirov',
    seller_phone: '+994 55 612 84 71',
    offered_car: 'Toyota Prius 2015 Ağ (184.000 km)',
    offered_price: 16200,
    message: 'Salam, məndə təmiz ailə Prius-u var, batareyaları yoxlanılıb. Xırdalanda baxa bilərsiniz.',
    car_id: 7,
  });

  insertOffer.run({
    request_id: r2.lastInsertRowid,
    seller_name: 'Orxan Həsənov',
    seller_phone: '+994 70 215 60 30',
    offered_car: 'Kia Sportage 2022 Narıncı (38.000 km)',
    offered_price: 44900,
    message: 'Zəmanətli və boyasız Sportage var. 12.000 AZN ilkinlə lizinqə sala bilərik.',
    car_id: 4,
  });
}
