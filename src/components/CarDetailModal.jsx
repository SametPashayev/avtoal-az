import { useState } from 'react';
import {
  X,
  ShieldCheck,
  Phone,
  MessageCircle,
  Crown,
  Zap,
  Share2,
  Flame,
  Eye,
  CheckCircle2,
  Calculator,
  Trash2,
} from 'lucide-react';
import { calculateMonthly, downloadInstagramCard, formatMileage, formatPrice } from '../utils/format';

export default function CarDetailModal({ car, user, onClose, onPromote, onDelete }) {
  const photos = Array.isArray(car.gallery) && car.gallery.length > 0 ? car.gallery : [car.image_url];
  const [activePhoto, setActivePhoto] = useState(photos[0] || car.image_url);
  const canDelete = !car.user_id || (user && Number(user.id) === Number(car.user_id));
  const [downPayment, setDownPayment] = useState(
    car.credit_min_down > 0 ? car.credit_min_down : Math.round(car.price * 0.25)
  );
  const [months, setMonths] = useState(36);
  const [promoting, setPromoting] = useState('');
  const [promoMsg, setPromoMsg] = useState('');
  const [downloadingIg, setDownloadingIg] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const monthly = calculateMonthly(car.price, downPayment, months);

  const handlePromote = async (type) => {
    setPromoting(type);
    setPromoMsg('');
    try {
      await onPromote(car.id, type);
      setPromoMsg(
        type === 'vip'
          ? 'Elanınız 7 günlük VIP edildi (2.90 AZN)!'
          : 'Elanınız 24 saatlıq İrəli çəkildi (0.90 AZN)!'
      );
    } finally {
      setPromoting('');
    }
  };

  const handleIgDownload = async () => {
    setDownloadingIg(true);
    try {
      await downloadInstagramCard(car);
    } finally {
      setDownloadingIg(false);
    }
  };

  const whatsappUrl = `https://wa.me/${car.seller_phone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
    `Salam! AvtoAl.az saytındakı ${car.year} ${car.brand} ${car.model} (${formatPrice(car.price)}) elanınızla maraqlanıram.`
  )}`;

  const marketPositionPct = Math.min(
    95,
    Math.max(5, 50 + car.price_diff_pct * 2.2)
  );

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0A0D14]/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-white text-[#0A0D14] rounded-3xl max-w-5xl w-full max-h-[92vh] overflow-y-auto shadow-2xl border border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar */}
        <div className="sticky top-0 z-10 bg-[#0A0D14] text-white px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3 flex-wrap">
            <h2 className="text-lg sm:text-xl font-extrabold">
              {car.year} {car.brand} {car.model}
            </h2>
            {car.is_vip && (
              <span className="bg-[#FF6B00] text-white text-xs font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1">
                <Crown className="w-3.5 h-3.5" /> VIP
              </span>
            )}
            {car.vin_verified && (
              <span className="bg-[#0057FF] text-white text-xs font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" /> VIN Yoxlanılıb
              </span>
            )}
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left column */}
          <div className="lg:col-span-7 space-y-5">
            <div className="space-y-2.5">
              <div className="relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 aspect-[16/10]">
                <img
                  src={activePhoto}
                  alt={`${car.brand} ${car.model}`}
                  className="w-full h-full object-cover"
                />
                <div className="absolute bottom-3 right-3 bg-[#0A0D14]/80 text-white text-xs font-semibold px-3 py-1.5 rounded-full flex items-center gap-1.5">
                  <Eye className="w-3.5 h-3.5 text-[#3B82F6]" />
                  {car.views} baxış
                </div>
              </div>
              {photos.length > 1 && (
                <div className="grid grid-cols-6 gap-2">
                  {photos.map((src, i) => (
                    <button
                      type="button"
                      key={i}
                      onClick={() => setActivePhoto(src)}
                      className={`h-14 rounded-xl overflow-hidden border-2 cursor-pointer transition ${
                        activePhoto === src ? 'border-[#0057FF]' : 'border-transparent opacity-75 hover:opacity-100'
                      }`}
                    >
                      <img src={src} alt={`Foto ${i + 1}`} className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Market Price Analysis Box */}
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div className="font-bold text-sm text-[#0A0D14] flex items-center gap-2">
                  <Flame className="w-4 h-4 text-[#FF6B00]" />
                  <span>AvtoAl Bazar Qiyməti Analizi</span>
                </div>
                {car.price_badge === 'cheap' && (
                  <span className="bg-[#FF6B00] text-white text-xs font-extrabold px-2.5 py-1 rounded-lg">
                    Bazar qiymətindən {Math.abs(car.price_diff_pct)}% ucuz!
                  </span>
                )}
                {car.price_badge === 'normal' && (
                  <span className="bg-[#0057FF] text-white text-xs font-bold px-2.5 py-1 rounded-lg">
                    Bazar qiymətinə uyğun
                  </span>
                )}
                {car.price_badge === 'above' && (
                  <span className="bg-[#0A0D14] text-white text-xs font-bold px-2.5 py-1 rounded-lg">
                    Ortadan +{car.price_diff_pct}% yuxarı
                  </span>
                )}
              </div>

              <div className="relative h-3 rounded-full bg-gradient-to-r from-[#FF6B00] via-[#0057FF] to-[#0A0D14] mb-2">
                <div
                  style={{ left: `${marketPositionPct}%` }}
                  className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-5 h-5 rounded-full bg-white border-4 border-[#0A0D14] shadow"
                />
              </div>
              <div className="flex justify-between text-xs text-slate-500 font-medium">
                <span>Ucuz fürsət</span>
                <span>Orta bazar: <strong className="text-[#0A0D14]">{formatPrice(car.computed_market_avg)}</strong></span>
                <span>Yuxarı seqment</span>
              </div>
            </div>

            {/* Specs Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {[
                ['Şəhər', car.city],
                ['Buraxılış ili', car.year],
                ['Yürüş', formatMileage(car.mileage)],
                ['Ban növü', car.body_type],
                ['Mühərrik', car.engine_volume],
                ['Yanacaq', car.fuel_type],
                ['Sürətlər qutusu', car.transmission],
                ['Rəng', car.color],
                ['Ekspertiza', car.inspection_status],
              ].map(([label, val]) => (
                <div key={label} className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                  <div className="text-[11px] text-slate-500 font-semibold">{label}</div>
                  <div className="text-sm font-bold text-[#0A0D14] mt-0.5">{val}</div>
                </div>
              ))}
            </div>

            {/* VIN Info */}
            {car.vin_code && (
              <div className="bg-[#EFF6FF] border border-[#BFDBFE] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <ShieldCheck className="w-5 h-5 text-[#0057FF] shrink-0" />
                  <div>
                    <div className="text-xs font-bold text-[#0057FF]">Təsdiqlənmiş VIN Kod</div>
                    <div className="font-mono text-sm font-bold text-[#0A0D14]">{car.vin_code}</div>
                  </div>
                </div>
                <span className="text-xs font-semibold text-blue-900 bg-white px-3 py-1 rounded-lg border border-blue-200">
                  {car.inspection_status}
                </span>
              </div>
            )}

            {/* Description */}
            <div className="bg-white border border-slate-200 rounded-2xl p-4">
              <h4 className="font-bold text-sm text-[#0A0D14] mb-2">Satıcı Qeydi</h4>
              <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                {car.description || 'Əlavə məlumat qeyd edilməyib.'}
              </p>
            </div>
          </div>

          {/* Right column */}
          <div className="lg:col-span-5 space-y-4">
            {/* Price & Seller Box */}
            <div className="bg-[#0A0D14] text-white rounded-2xl p-5 space-y-4">
              <div>
                <div className="text-xs text-slate-400 font-semibold">Satış Qiyməti</div>
                <div className="text-3xl font-extrabold text-white mt-0.5">
                  {formatPrice(car.price)}
                </div>
              </div>

              <div className="border-t border-white/10 pt-3 flex items-center justify-between">
                <div>
                  <div className="text-sm font-bold">{car.seller_name}</div>
                  <div className="text-xs text-slate-400">{car.seller_type} • {car.city}</div>
                </div>
                <span className="bg-[#0057FF] text-white text-xs font-bold px-2.5 py-1 rounded-lg">
                  Aktiv satıcı
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <a
                  href={`tel:${car.seller_phone.replace(/\s+/g, '')}`}
                  className="bg-[#FF6B00] hover:bg-[#EA580C] text-white font-bold py-3 px-4 rounded-xl text-sm flex items-center justify-center gap-2 transition"
                >
                  <Phone className="w-4 h-4" />
                  <span>{car.seller_phone}</span>
                </a>
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="bg-[#0057FF] hover:bg-[#1D4ED8] text-white font-bold py-3 px-4 rounded-xl text-sm flex items-center justify-center gap-2 transition"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>WhatsApp Yaz</span>
                </a>
              </div>
            </div>

            {/* Interactive Credit Calculator */}
            <div className="bg-[#EFF6FF] border border-[#BFDBFE] rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="font-bold text-sm text-[#0057FF] flex items-center gap-1.5">
                  <Calculator className="w-4 h-4" />
                  <span>Kredit / Lizinq Kalkulyatoru</span>
                </div>
                <span className="text-xs font-semibold text-blue-800">~16% illik</span>
              </div>

              <div>
                <div className="flex justify-between text-xs font-semibold mb-1">
                  <span className="text-slate-600">İlkin ödəniş</span>
                  <span className="text-[#0A0D14]">{formatPrice(downPayment)}</span>
                </div>
                <input
                  type="range"
                  min={Math.round(car.price * 0.1)}
                  max={Math.round(car.price * 0.8)}
                  step={500}
                  value={downPayment}
                  onChange={(e) => setDownPayment(Number(e.target.value))}
                  className="w-full accent-[#0057FF]"
                />
              </div>

              <div className="flex gap-2">
                {[12, 24, 36, 48].map((m) => (
                  <button
                    key={m}
                    onClick={() => setMonths(m)}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer ${
                      months === m
                        ? 'bg-[#0057FF] text-white border-[#0057FF]'
                        : 'bg-white text-[#0A0D14] border-blue-200'
                    }`}
                  >
                    {m} ay
                  </button>
                ))}
              </div>

              <div className="bg-white rounded-xl p-3 border border-blue-200 flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-600">Təxmini aylıq ödəniş:</span>
                <span className="text-lg font-extrabold text-[#0057FF]">
                  {formatPrice(monthly)} / ay
                </span>
              </div>
            </div>

            {/* Seller Tools: Instagram Generator + Affordable Boost */}
            <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
              <div className="font-bold text-sm text-[#0A0D14]">Satıcı Alətləri (Daha Sərfəli)</div>

              <button
                onClick={handleIgDownload}
                disabled={downloadingIg}
                className="w-full bg-slate-100 hover:bg-slate-200 text-[#0A0D14] font-bold py-2.5 px-4 rounded-xl text-xs sm:text-sm flex items-center justify-center gap-2 border border-slate-200 transition cursor-pointer"
              >
                <Share2 className="w-4 h-4 text-[#FF6B00]" />
                <span>
                  {downloadingIg ? 'Hazırlanır...' : 'Instagram Story/Post Şəkli Endir (Pulsuz)'}
                </span>
              </button>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  onClick={() => handlePromote('boost')}
                  disabled={promoting !== ''}
                  className="bg-[#0057FF] hover:bg-[#1D4ED8] text-white font-bold py-2.5 px-3 rounded-xl text-xs flex flex-col items-center justify-center gap-0.5 transition cursor-pointer"
                >
                  <span className="flex items-center gap-1">
                    <Zap className="w-3.5 h-3.5" /> İrəli Çək
                  </span>
                  <span className="text-[11px] text-blue-100">cəmi 0.90 AZN</span>
                </button>

                <button
                  onClick={() => handlePromote('vip')}
                  disabled={promoting !== ''}
                  className="bg-[#FF6B00] hover:bg-[#EA580C] text-white font-bold py-2.5 px-3 rounded-xl text-xs flex flex-col items-center justify-center gap-0.5 transition cursor-pointer"
                >
                  <span className="flex items-center gap-1">
                    <Crown className="w-3.5 h-3.5" /> VIP Et (7 gün)
                  </span>
                  <span className="text-[11px] text-orange-100">cəmi 2.90 AZN</span>
                </button>
              </div>

              {promoMsg && (
                <div className="bg-blue-50 border border-blue-200 text-[#0057FF] text-xs font-bold p-2.5 rounded-xl flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{promoMsg}</span>
                </div>
              )}

              {canDelete && (
                <div className="pt-2 border-t border-slate-100">
                  {!confirmDelete ? (
                    <button
                      onClick={() => setConfirmDelete(true)}
                      className="w-full text-xs font-semibold text-slate-500 hover:text-red-600 py-1.5 flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Elanı Sil (Satıldı)</span>
                    </button>
                  ) : (
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => onDelete(car.id)}
                        className="flex-1 bg-red-600 hover:bg-red-700 text-white text-xs font-bold py-2 rounded-xl cursor-pointer"
                      >
                        Bəli, Sil
                      </button>
                      <button
                        onClick={() => setConfirmDelete(false)}
                        className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold py-2 rounded-xl cursor-pointer"
                      >
                        Ləğv et
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
