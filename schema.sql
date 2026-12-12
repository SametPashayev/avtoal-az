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
  password_hash TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS login_fails (
  phone TEXT PRIMARY KEY,
  count INTEGER NOT NULL DEFAULT 0,
  first_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS otp_codes (
  phone TEXT PRIMARY KEY,
  code TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS tg_links (
  token TEXT PRIMARY KEY,
  phone TEXT NOT NULL,
  chat_id INTEGER,
  created_at INTEGER NOT NULL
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

INSERT INTO cars (
  brand, model, year, price, mileage, city, body_type, fuel_type,
  transmission, engine_volume, color, vin_code, vin_verified, inspection_status,
  credit_available, credit_min_down, barter_available, is_vip, is_boosted,
  seller_name, seller_type, seller_phone, description, image_url, market_avg_price, views
) VALUES
('Toyota', 'Camry', 2021, 41500, 64000, 'Bakı', 'Sedan', 'Hibrid', 'Variator', '2.5 L Hibrid', 'Ağ', '4T1B11HK5MU148290', 1, 'Boyasız / Yoxlanılıb', 1, 11000, 1, 1, 1, 'Rəşad Məmmədov', 'Şəxsi', '+994 50 312 44 10', 'Rəsmi servisdən alınıb, bütün baxımları vaxtında olunub. Qətiyyən vuruq və boya yoxdur.', '/cars/camry.jpg', 45800, 412),
('Hyundai', 'Elantra', 2020, 25900, 82000, 'Bakı', 'Sedan', 'Benzin', 'Avtomat', '2.0 L', 'Mavi', '5NPD84LF8LH592014', 1, '1 detal rənglənib', 1, 6500, 0, 1, 0, 'Xəzər Avto Salon', 'Avtosalon', '+994 55 480 19 00', 'Tam ideal vəziyyətdədir. Start-Stop, CarPlay, arxa kamera, ölü zona sensoru mövcuddur.', '/cars/elantra.jpg', 28400, 329),
('BMW', '320i', 2019, 46800, 71500, 'Bakı', 'Sedan', 'Benzin', 'Avtomat', '2.0 L Turbo', 'Qara', 'WBA5R1C55KAJ84312', 1, 'Boyasız / Yoxlanılıb', 1, 14000, 1, 1, 1, 'Tural Əliyev', 'Şəxsi', '+994 50 777 12 88', 'G20 kuzov, M-Tech paket. Orijinal yürüş, qaraj şəraitində saxlanılıb.', '/cars/bmw3.jpg', 48200, 580),
('Kia', 'Sportage', 2022, 44900, 38000, 'Sumqayıt', 'Offroader / SUV', 'Benzin', 'Avtomat', '2.0 L', 'Narıncı', 'KNAPU81ABM7921045', 1, 'Boyasız / Yoxlanılıb', 1, 12000, 1, 0, 1, 'Orxan Həsənov', 'Şəxsi', '+994 70 215 60 30', 'Zəmanəti davam edir. Panorama lyuk, 360 kamera.', '/cars/sportage.jpg', 47500, 267),
('BYD', 'Destroyer 05', 2024, 27400, 9500, 'Bakı', 'Sedan', 'Plug-in Hibrid', 'Avtomat', '1.5 L Hibrid', 'Ağ', 'LGXCE4CB4R0194821', 1, 'Boyasız / Yoxlanılıb', 1, 7000, 0, 1, 0, 'Bakı Eko Avto', 'Avtosalon', '+994 51 900 33 22', 'Şarj kabeli və əlavə ayaqaltılar üstündə verilir. Elektrik rejimi ilə 120 km məsafə.', '/cars/byd_hybrid.jpg', 29900, 615),
('Mercedes', 'E 200', 2018, 53500, 98000, 'Bakı', 'Sedan', 'Benzin', 'Avtomat', '2.0 L', 'Qara', 'WDD2130421A491022', 1, 'Yürüş təsdiqlənib', 1, 16000, 1, 0, 0, 'Kənan Quliyev', 'Şəxsi', '+994 50 511 09 09', 'AMG Line salon, Burmester səs sistemi, Widescreen ekran.', '/cars/mercedes_e.jpg', 52500, 344),
('Toyota', 'Prius', 2015, 16200, 184000, 'Xırdalan', 'Liftbek', 'Hibrid', 'Variator', '1.8 L Hibrid', 'Ağ', 'JTDKN3DU0F0418902', 1, '1 detal rənglənib', 1, 4500, 0, 0, 1, 'Fərid Nəsirov', 'Şəxsi', '+994 55 612 84 71', 'Batareyalar əla vəziyyətdədir, taksidə sürülməyib.', '/cars/camry.jpg', 17900, 498),
('Hyundai', 'Sonata', 2019, 29400, 109000, 'Gəncə', 'Sedan', 'Benzin', 'Avtomat', '2.4 L', 'Mavi', '', 0, 'Yoxlanılmayıb', 1, 8500, 1, 0, 0, 'Elvin Kərimov', 'Şəxsi', '+994 70 844 21 15', 'Gəncə şəhərində baxa bilərsiniz. Yağı yeni dəyişilib.', '/cars/elantra.jpg', 28800, 175),
('Changan', 'Uni-V', 2023, 31800, 21000, 'Bakı', 'Liftbek', 'Benzin', 'Robot', '1.5 L Turbo', 'Ağ', 'LS4ASE2E2PA092184', 1, 'Boyasız / Yoxlanılıb', 1, 8000, 0, 1, 0, 'Prime Motors Bakı', 'Avtosalon', '+994 50 990 10 20', 'Sport paket, açılan arxa spoyler, 360 kamera.', '/cars/byd_hybrid.jpg', 34500, 302),
('BMW', '528i', 2016, 34900, 142000, 'Bakı', 'Sedan', 'Benzin', 'Avtomat', '2.0 L Turbo', 'Qara', 'WBA5A5C57GD519033', 1, 'Yürüş təsdiqlənib', 0, 0, 1, 0, 0, 'Nihad Babayev', 'Şəxsi', '+994 55 301 99 45', 'F10 M-paket, sep-başmaq dəyişilib.', '/cars/bmw3.jpg', 32000, 218);

INSERT INTO buyer_requests (title, brand, max_budget, min_year, city, transmission, fuel_type, buyer_name, buyer_phone, notes) VALUES
('Ailə üçün təmiz Toyota Prius və ya Elantra axtarıram', 'Toyota', 18500, 2014, 'Bakı', 'Avtomat', 'Hibrid', 'Səməd Vəliyev', '+994 50 412 00 81', 'Taksidə sürülməmiş, vuruğu olmayan maşın olsun.'),
('Kreditlə SUV / Krossover (ilkin 10.000 AZN)', 'Kia', 46000, 2020, 'Bakı', 'Avtomat', 'Benzin', 'Aynur Rzayeva', '+994 55 890 14 23', 'Kia Sportage, Hyundai Tucson və ya Changan modellərinə üstünlük verirəm.'),
('BYD Destroyer 05 və ya Changan Plug-in Hibrid', 'BYD', 28000, 2023, 'Sumqayıt', 'Avtomat', 'Plug-in Hibrid', 'Kamran İsmayılov', '+994 70 555 41 09', 'Yürüşü 30.000 km-dən az olsun.');

INSERT INTO buyer_offers (request_id, seller_name, seller_phone, offered_car, offered_price, message, car_id) VALUES
(1, 'Fərid Nəsirov', '+994 55 612 84 71', 'Toyota Prius 2015 Ağ (184.000 km)', 16200, 'Salam, məndə təmiz ailə Prius-u var, batareyaları yoxlanılıb.', 7),
(2, 'Orxan Həsənov', '+994 70 215 60 30', 'Kia Sportage 2022 Narıncı (38.000 km)', 44900, 'Zəmanətli və boyasız Sportage var. 12.000 AZN ilkinlə lizinqə sala bilərik.', 4);
