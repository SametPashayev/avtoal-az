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
