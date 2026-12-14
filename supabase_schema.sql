-- AvtoAl.az — Supabase PostgreSQL + Storage Sxemi
-- Bu SQL faylını Supabase Dashboard -> SQL Editor bölməsində işə salın.

-- 1. İstifadəçilər (nömrə + şifrə)
CREATE TABLE IF NOT EXISTS public.users (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  phone TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Giriş limitləri (brute-force qoruması)
CREATE TABLE IF NOT EXISTS public.login_fails (
  phone TEXT PRIMARY KEY,
  count INTEGER NOT NULL DEFAULT 0,
  first_at BIGINT NOT NULL
);

-- 3. Təsdiq kodları (OTP)
CREATE TABLE IF NOT EXISTS public.otp_codes (
  phone TEXT PRIMARY KEY,
  code TEXT NOT NULL,
  expires_at BIGINT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  created_at BIGINT NOT NULL
);

-- 4. Telegram bot təsdiq linkləri
CREATE TABLE IF NOT EXISTS public.tg_links (
  token TEXT PRIMARY KEY,
  phone TEXT NOT NULL,
  chat_id BIGINT,
  created_at BIGINT NOT NULL
);

-- 5. Avtomobil elanları
CREATE TABLE IF NOT EXISTS public.cars (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id BIGINT REFERENCES public.users(id) ON DELETE SET NULL,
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
  vin_code TEXT NOT NULL DEFAULT '',
  vin_verified BOOLEAN NOT NULL DEFAULT false,
  inspection_status TEXT NOT NULL DEFAULT 'Yoxlanılmayıb',
  credit_available BOOLEAN NOT NULL DEFAULT false,
  credit_min_down INTEGER NOT NULL DEFAULT 0,
  barter_available BOOLEAN NOT NULL DEFAULT false,
  is_vip BOOLEAN NOT NULL DEFAULT false,
  is_boosted BOOLEAN NOT NULL DEFAULT false,
  seller_name TEXT NOT NULL,
  seller_type TEXT NOT NULL DEFAULT 'Şəxsi',
  seller_phone TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  image_url TEXT NOT NULL,
  gallery JSONB NOT NULL DEFAULT '[]'::jsonb,
  market_avg_price INTEGER NOT NULL,
  views INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Performans indeksləri
CREATE INDEX IF NOT EXISTS idx_cars_brand_model_year ON public.cars (brand, model, year);
CREATE INDEX IF NOT EXISTS idx_cars_city ON public.cars (city);
CREATE INDEX IF NOT EXISTS idx_cars_price ON public.cars (price);
CREATE INDEX IF NOT EXISTS idx_cars_user_id ON public.cars (user_id);
CREATE INDEX IF NOT EXISTS idx_cars_featured ON public.cars (is_vip DESC, is_boosted DESC, id DESC);

-- Row Level Security (RLS) — bütün cədvəllərdə aktivdir
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.login_fails ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.otp_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tg_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cars ENABLE ROW LEVEL SECURITY;

-- Data API icazələri (service_role üçün tam, ictimai oxuma üçün yalnız cars)
GRANT USAGE ON SCHEMA public TO service_role, anon, authenticated;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT SELECT ON public.cars TO anon, authenticated;

-- Yalnız elanların oxunmasına ictimai icazə (yazma/silmə server-side API üzərindən yoxlanılır)
DROP POLICY IF EXISTS "cars_public_select" ON public.cars;
CREATE POLICY "cars_public_select"
  ON public.cars
  FOR SELECT
  TO anon, authenticated
  USING (true);

-- Şəkillər üçün ictimai Storage bucket ("car-images")
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'car-images',
  'car-images',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;

-- Şəkilləri hər kəsin görməsi üçün Storage SELECT siyasəti
DROP POLICY IF EXISTS "car_images_public_read" ON storage.objects;
CREATE POLICY "car_images_public_read"
  ON storage.objects
  FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'car-images');

-- Nümunə elanlar (əgər cars cədvəli boşdursa)
INSERT INTO public.cars (
  brand, model, year, price, mileage, city, body_type, fuel_type,
  transmission, engine_volume, color, vin_code, vin_verified, inspection_status,
  credit_available, credit_min_down, barter_available, is_vip, is_boosted,
  seller_name, seller_type, seller_phone, description, image_url, market_avg_price, views
)
SELECT * FROM (VALUES
  ('Toyota', 'Camry', 2021, 41500, 64000, 'Bakı', 'Sedan', 'Hibrid', 'Variator', '2.5 L Hibrid', 'Ağ', '4T1B11HK5MU148290', true, 'Boyasız / Yoxlanılıb', true, 11000, true, true, true, 'Rəşad Məmmədov', 'Şəxsi', '+994 50 312 44 10', 'Rəsmi servisdən alınıb, bütün baxımları vaxtında olunub. Qətiyyən vuruq və boya yoxdur.', '/cars/camry.jpg', 45800, 412),
  ('Hyundai', 'Elantra', 2020, 25900, 82000, 'Bakı', 'Sedan', 'Benzin', 'Avtomat', '2.0 L', 'Mavi', '5NPD84LF8LH592014', true, '1 detal rənglənib', true, 6500, false, true, false, 'Xəzər Avto Salon', 'Avtosalon', '+994 55 480 19 00', 'Tam ideal vəziyyətdədir. Start-Stop, CarPlay, arxa kamera, ölü zona sensoru mövcuddur.', '/cars/elantra.jpg', 28400, 329),
  ('BMW', '320i', 2019, 46800, 71500, 'Bakı', 'Sedan', 'Benzin', 'Avtomat', '2.0 L Turbo', 'Qara', 'WBA5R1C55KAJ84312', true, 'Boyasız / Yoxlanılıb', true, 14000, true, true, true, 'Tural Əliyev', 'Şəxsi', '+994 50 777 12 88', 'G20 kuzov, M-Tech paket. Orijinal yürüş, qaraj şəraitində saxlanılıb.', '/cars/bmw3.jpg', 48200, 580),
  ('Kia', 'Sportage', 2022, 44900, 38000, 'Sumqayıt', 'Offroader / SUV', 'Benzin', 'Avtomat', '2.0 L', 'Narıncı', 'KNAPU81ABM7921045', true, 'Boyasız / Yoxlanılıb', true, 12000, true, false, true, 'Orxan Həsənov', 'Şəxsi', '+994 70 215 60 30', 'Zəmanəti davam edir. Panorama lyuk, 360 kamera.', '/cars/sportage.jpg', 47500, 267),
  ('BYD', 'Destroyer 05', 2024, 27400, 9500, 'Bakı', 'Sedan', 'Plug-in Hibrid', 'Avtomat', '1.5 L Hibrid', 'Ağ', 'LGXCE4CB4R0194821', true, 'Boyasız / Yoxlanılıb', true, 7000, false, true, false, 'Bakı Eko Avto', 'Avtosalon', '+994 51 900 33 22', 'Şarj kabeli və əlavə ayaqaltılar üstündə verilir. Elektrik rejimi ilə 120 km məsafə.', '/cars/byd_hybrid.jpg', 29900, 615),
  ('Mercedes', 'E 200', 2018, 53500, 98000, 'Bakı', 'Sedan', 'Benzin', 'Avtomat', '2.0 L', 'Qara', 'WDD2130421A491022', true, 'Yürüş təsdiqlənib', true, 16000, true, false, false, 'Kənan Quliyev', 'Şəxsi', '+994 50 511 09 09', 'AMG Line salon, Burmester səs sistemi, Widescreen ekran.', '/cars/mercedes_e.jpg', 52500, 344)
) AS v(brand, model, year, price, mileage, city, body_type, fuel_type, transmission, engine_volume, color, vin_code, vin_verified, inspection_status, credit_available, credit_min_down, barter_available, is_vip, is_boosted, seller_name, seller_type, seller_phone, description, image_url, market_avg_price, views)
WHERE NOT EXISTS (SELECT 1 FROM public.cars LIMIT 1);
