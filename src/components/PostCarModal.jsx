import { useState } from 'react';
import { X, Upload, ShieldCheck, Check, Crown, Zap } from 'lucide-react';
import { BRANDS_LIST, getModelsForBrand } from '../data/carCatalog';
import { AZ_CITIES } from '../data/azCities';

const PRESET_IMAGES = [
  { label: 'Toyota / Sedan', url: '/cars/camry.jpg' },
  { label: 'Hyundai / Mavi', url: '/cars/elantra.jpg' },
  { label: 'BMW / Qara', url: '/cars/bmw3.jpg' },
  { label: 'Kia / SUV', url: '/cars/sportage.jpg' },
  { label: 'BYD / Hibrid', url: '/cars/byd_hybrid.jpg' },
  { label: 'Mercedes / Biznes', url: '/cars/mercedes_e.jpg' },
];

function compressImageFile(file, maxWidth = 1280, quality = 0.78) {
  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        let dataUrl = canvas.toDataURL('image/webp', quality);
        if (!dataUrl.startsWith('data:image/webp')) {
          dataUrl = canvas.toDataURL('image/jpeg', quality);
        }
        resolve(dataUrl);
      } catch {
        resolve('');
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve('');
    };
    img.src = objectUrl;
  });
}

export default function PostCarModal({ onClose, onCreated, user, token }) {
  const [form, setForm] = useState({
    brand: 'Toyota',
    model: '',
    year: 2020,
    price: '',
    mileage: '',
    city: 'Bakı',
    body_type: 'Sedan',
    fuel_type: 'Benzin',
    transmission: 'Avtomat',
    engine_volume: '2.0 L',
    color: 'Ağ',
    vin_code: '',
    inspection_status: 'Boyasız / Yoxlanılıb',
    credit_available: false,
    credit_min_down: '',
    barter_available: false,
    seller_name: user?.name || '',
    seller_type: 'Şəxsi',
    seller_phone: user?.phone || '+994 ',
    description: '',
    image_url: '/cars/camry.jpg',
    image_base64: '',
    images_base64: [],
    plan: 'free',
  });

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files || []).slice(0, 6);
    if (files.length === 0) return;
    Promise.all(files.map((file) => compressImageFile(file, 1280, 0.78))).then((results) => {
      const valid = results.filter(Boolean);
      setForm((prev) => ({
        ...prev,
        images_base64: [...prev.images_base64, ...valid].slice(0, 6),
        image_base64: prev.image_base64 || valid[0] || '',
      }));
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const headers = { 'Content-Type': 'application/json' };
      if (token) headers.Authorization = `Bearer ${token}`;
      const res = await fetch('/api/cars', {
        method: 'POST',
        headers,
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Xəta baş verdi.');
      } else {
        onCreated(data);
        onClose();
      }
    } catch {
      setError('Serverə qoşulmaq mümkün olmadı.');
    } finally {
      setSubmitting(false);
    }
  };

  const update = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0A0D14]/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-white text-[#0A0D14] rounded-3xl max-w-3xl w-full max-h-[92vh] overflow-y-auto shadow-2xl border border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 bg-[#0A0D14] text-white px-6 py-4 flex items-center justify-between">
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold">Pulsuz Elan Yerləşdir</h2>
            <p className="text-xs text-slate-400">
              İlk elanlar 0 AZN • VIN əlavə etdikdə mavi təsdiq nişanı qazanırsınız
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <div className="bg-orange-50 border border-[#FF6B00] text-[#EA580C] text-sm font-bold p-3 rounded-xl">
              {error}
            </div>
          )}

          {/* Photo upload or preset */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-bold text-[#0A0D14]">
                Avtomobil Şəkilləri (6-ya qədər)
              </span>
              <label className="bg-[#0057FF] hover:bg-[#1D4ED8] text-white text-xs font-bold px-3.5 py-2 rounded-xl flex items-center gap-1.5 cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>Şəkil Yüklə</span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            </div>

            {form.images_base64.length > 0 ? (
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {form.images_base64.map((src, idx) => (
                  <div
                    key={idx}
                    className="relative h-20 rounded-xl overflow-hidden border border-blue-300"
                  >
                    <img src={src} alt={`Şəkil ${idx + 1}`} className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() =>
                        setForm((prev) => {
                          const next = prev.images_base64.filter((_, i) => i !== idx);
                          return { ...prev, images_base64: next, image_base64: next[0] || '' };
                        })
                      }
                      className="absolute top-1 right-1 bg-[#0A0D14]/85 text-white text-[10px] w-5 h-5 rounded-full cursor-pointer"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div>
                <div className="text-xs text-slate-500 mb-2">Və ya test üçün hazır şəkil seçin:</div>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {PRESET_IMAGES.map((item) => (
                    <button
                      type="button"
                      key={item.url}
                      onClick={() => update('image_url', item.url)}
                      className={`rounded-xl overflow-hidden border-2 transition cursor-pointer ${
                        form.image_url === item.url
                          ? 'border-[#FF6B00] ring-2 ring-[#FF6B00]/30'
                          : 'border-transparent opacity-75 hover:opacity-100'
                      }`}
                    >
                      <img src={item.url} alt={item.label} className="h-14 w-full object-cover" />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Core car details */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Marka *</label>
              <select
                required
                value={form.brand}
                onChange={(e) => {
                  const b = e.target.value;
                  const firstModel = getModelsForBrand(b)[0] || '';
                  setForm((p) => ({ ...p, brand: b, model: firstModel }));
                }}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:border-[#0057FF] focus:outline-none"
              >
                {BRANDS_LIST.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Model *</label>
              <select
                required
                value={form.model}
                onChange={(e) => update('model', e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:border-[#0057FF] focus:outline-none"
              >
                <option value="">Model seçin</option>
                {getModelsForBrand(form.brand).map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Buraxılış ili *</label>
              <input
                required
                type="number"
                min="1970"
                max="2027"
                value={form.year}
                onChange={(e) => update('year', e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:border-[#0057FF] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Qiymət (AZN) *</label>
              <input
                required
                type="number"
                min="500"
                value={form.price}
                onChange={(e) => update('price', e.target.value)}
                placeholder="Məs: 24500"
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:border-[#0057FF] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Yürüş (km) *</label>
              <input
                required
                type="number"
                min="0"
                value={form.mileage}
                onChange={(e) => update('mileage', e.target.value)}
                placeholder="Məs: 95000"
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:border-[#0057FF] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Şəhər *</label>
              <select
                value={form.city}
                onChange={(e) => update('city', e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
              >
                {AZ_CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Ban növü</label>
              <select
                value={form.body_type}
                onChange={(e) => update('body_type', e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
              >
                {['Sedan', 'Offroader / SUV', 'Hetçbek', 'Liftbek', 'Kupe', 'Universal', 'Miniven'].map(
                  (b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  )
                )}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Yanacaq</label>
              <select
                value={form.fuel_type}
                onChange={(e) => update('fuel_type', e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
              >
                {['Benzin', 'Hibrid', 'Plug-in Hibrid', 'Dizel', 'Elektro', 'Qaz'].map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Sürətlər qutusu</label>
              <select
                value={form.transmission}
                onChange={(e) => update('transmission', e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
              >
                {['Avtomat', 'Variator', 'Robot', 'Mexanika'].map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Mühərrik</label>
              <input
                type="text"
                value={form.engine_volume}
                onChange={(e) => update('engine_volume', e.target.value)}
                placeholder="2.0 L"
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Rəng</label>
              <input
                type="text"
                value={form.color}
                onChange={(e) => update('color', e.target.value)}
                placeholder="Ağ"
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Vəziyyət</label>
              <select
                value={form.inspection_status}
                onChange={(e) => update('inspection_status', e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
              >
                <option value="Boyasız / Yoxlanılıb">Boyasız / Yoxlanılıb</option>
                <option value="1 detal rənglənib">1 detal rənglənib</option>
                <option value="Yürüş təsdiqlənib">Yürüş təsdiqlənib</option>
                <option value="Yoxlanılmayıb">Yoxlanılmayıb</option>
              </select>
            </div>
          </div>

          {/* VIN + Options */}
          <div className="bg-[#EFF6FF] border border-[#BFDBFE] rounded-2xl p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-[#0057FF]">
              <ShieldCheck className="w-4 h-4" />
              <span>VIN Kod (İstəyə bağlı — əlavə etdikdə mavi təsdiq nişanı aktivləşir)</span>
            </div>
            <input
              type="text"
              value={form.vin_code}
              onChange={(e) => update('vin_code', e.target.value)}
              placeholder="Məs: 4T1B11HK5MU148290 (minimum 11 simvol)"
              className="w-full px-3 py-2.5 rounded-xl border border-blue-200 bg-white font-mono text-sm"
            />
            <div className="flex flex-wrap gap-4 pt-1">
              <label className="flex items-center gap-2 text-sm font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.credit_available}
                  onChange={(e) => update('credit_available', e.target.checked)}
                  className="accent-[#0057FF] w-4 h-4"
                />
                <span>Kredit / Lizinq mümkündür</span>
              </label>

              {form.credit_available && (
                <input
                  type="number"
                  value={form.credit_min_down}
                  onChange={(e) => update('credit_min_down', e.target.value)}
                  placeholder="Min ilkin ödəniş (AZN)"
                  className="px-3 py-1.5 rounded-lg border border-blue-200 bg-white text-xs w-44"
                />
              )}

              <label className="flex items-center gap-2 text-sm font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.barter_available}
                  onChange={(e) => update('barter_available', e.target.checked)}
                  className="accent-[#FF6B00] w-4 h-4"
                />
                <span>Barter mümkündür</span>
              </label>
            </div>
          </div>

          {/* Seller info */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Adınız / Salon *</label>
              <input
                required
                type="text"
                value={form.seller_name}
                onChange={(e) => update('seller_name', e.target.value)}
                placeholder="Məs: Elşən Məmmədov"
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Telefon *</label>
              <input
                required
                type="text"
                value={form.seller_phone}
                onChange={(e) => update('seller_phone', e.target.value)}
                placeholder="+994 50 123 45 67"
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Satıcı tipi</label>
              <select
                value={form.seller_type}
                onChange={(e) => update('seller_type', e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
              >
                <option value="Şəxsi">Şəxsi</option>
                <option value="Avtosalon">Avtosalon</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Əlavə məlumat</label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => update('description', e.target.value)}
              placeholder="Avtomobilin baxımları, komplektasiyası və şərtləri barədə qısa məlumat..."
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>

          {/* Affordable Package Selection */}
          <div>
            <div className="text-xs font-bold text-slate-600 mb-2">Elan Paketini Seçin</div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() => update('plan', 'free')}
                className={`p-3 rounded-xl border-2 text-left transition cursor-pointer ${
                  form.plan === 'free'
                    ? 'border-[#0A0D14] bg-slate-50'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex justify-between items-center">
                  <span className="font-bold text-sm">Sadə Elan</span>
                  <span className="text-xs font-extrabold bg-[#0A0D14] text-white px-2 py-0.5 rounded">
                    0 AZN
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-1">Tam pulsuz dərc olunur</p>
              </button>

              <button
                type="button"
                onClick={() => update('plan', 'boost')}
                className={`p-3 rounded-xl border-2 text-left transition cursor-pointer ${
                  form.plan === 'boost'
                    ? 'border-[#0057FF] bg-blue-50'
                    : 'border-slate-200 hover:border-blue-200'
                }`}
              >
                <div className="flex justify-between items-center">
                  <span className="font-bold text-sm flex items-center gap-1 text-[#0057FF]">
                    <Zap className="w-3.5 h-3.5" /> İrəli Çək
                  </span>
                  <span className="text-xs font-extrabold bg-[#0057FF] text-white px-2 py-0.5 rounded">
                    0.90 AZN
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-1">24 saat siyahıda yuxarıda</p>
              </button>

              <button
                type="button"
                onClick={() => update('plan', 'vip')}
                className={`p-3 rounded-xl border-2 text-left transition cursor-pointer ${
                  form.plan === 'vip'
                    ? 'border-[#FF6B00] bg-orange-50'
                    : 'border-slate-200 hover:border-orange-200'
                }`}
              >
                <div className="flex justify-between items-center">
                  <span className="font-bold text-sm flex items-center gap-1 text-[#EA580C]">
                    <Crown className="w-3.5 h-3.5" /> VIP Paket
                  </span>
                  <span className="text-xs font-extrabold bg-[#FF6B00] text-white px-2 py-0.5 rounded">
                    2.90 AZN
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-1">7 gün VIP + ən üst sıra</p>
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-[#FF6B00] hover:bg-[#EA580C] text-white font-extrabold py-3.5 rounded-2xl text-sm shadow-lg shadow-[#FF6B00]/25 flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <Check className="w-4 h-4" />
            <span>{submitting ? 'Yerləşdirilir...' : 'Elanı Dərc Et'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
