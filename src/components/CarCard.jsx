import { Heart, ShieldCheck, Flame, Crown, Zap, MapPin, Scale } from 'lucide-react';
import { formatMileage, formatPrice } from '../utils/format';

export default function CarCard({
  car,
  isFavorite,
  onToggleFavorite,
  isCompared,
  onToggleCompare,
  onSelect,
}) {
  const isCheap = car.price_badge === 'cheap';
  const isNormal = car.price_badge === 'normal';

  return (
    <article
      onClick={() => onSelect(car)}
      className={`group bg-white rounded-2xl overflow-hidden border transition-all duration-200 cursor-pointer flex flex-col hover:-translate-y-0.5 hover:shadow-xl ${
        car.is_vip
          ? 'border-[#FF6B00]/60 ring-1 ring-[#FF6B00]/20 shadow-md'
          : 'border-slate-200 shadow-sm'
      }`}
    >
      {/* Image */}
      <div className="relative aspect-[16/10] bg-slate-100 overflow-hidden">
        <img
          src={car.image_url}
          alt={`${car.year} ${car.brand} ${car.model}`}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          loading="lazy"
        />

        {/* Top-left badges */}
        <div className="absolute top-2.5 left-2.5 flex flex-wrap gap-1.5">
          {car.is_vip && (
            <span className="bg-[#FF6B00] text-white text-[11px] font-extrabold px-2 py-0.5 rounded-md flex items-center gap-1 shadow">
              <Crown className="w-3 h-3" />
              VIP
            </span>
          )}
          {!car.is_vip && car.is_boosted && (
            <span className="bg-[#0057FF] text-white text-[11px] font-extrabold px-2 py-0.5 rounded-md flex items-center gap-1 shadow">
              <Zap className="w-3 h-3" />
              İRƏLİ
            </span>
          )}
          {car.vin_verified && (
            <span className="bg-[#0A0D14]/85 backdrop-blur-sm text-white text-[11px] font-bold px-2 py-0.5 rounded-md flex items-center gap-1 border border-[#3B82F6]/60">
              <ShieldCheck className="w-3 h-3 text-[#3B82F6]" />
              VIN
            </span>
          )}
        </div>

        {/* Favorite & Compare Buttons */}
        <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onToggleCompare(car.id);
            }}
            title="Müqayisəyə əlavə et"
            className={`w-8 h-8 rounded-full flex items-center justify-center shadow transition cursor-pointer ${
              isCompared
                ? 'bg-[#0057FF] text-white'
                : 'bg-white/90 hover:bg-white text-[#0A0D14]'
            }`}
          >
            <Scale className="w-4 h-4" />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavorite(car.id);
            }}
            aria-label="Seçilmişlərə əlavə et"
            className="w-8 h-8 rounded-full bg-white/90 hover:bg-white flex items-center justify-center shadow transition cursor-pointer"
          >
            <Heart
              className={`w-4 h-4 ${
                isFavorite ? 'fill-[#FF6B00] text-[#FF6B00]' : 'text-[#0A0D14]'
              }`}
            />
          </button>
        </div>

        {/* Bottom-left Market Price Badge */}
        <div className="absolute bottom-2.5 left-2.5">
          {isCheap && (
            <span className="bg-[#FF6B00] text-white text-[11px] font-extrabold px-2.5 py-1 rounded-lg flex items-center gap-1 shadow-md">
              <Flame className="w-3.5 h-3.5" />
              Bazardan {Math.abs(car.price_diff_pct)}% ucuz
            </span>
          )}
          {isNormal && (
            <span className="bg-[#0057FF] text-white text-[11px] font-bold px-2.5 py-1 rounded-lg shadow-md">
              ✓ Bazar qiyməti
            </span>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div>
          <div className="flex items-baseline justify-between gap-2">
            <div className="text-xl font-extrabold text-[#0A0D14] tracking-tight">
              {formatPrice(car.price)}
            </div>
            <div className="text-xs font-bold text-[#0057FF] bg-blue-50 px-2 py-0.5 rounded-md">
              ~{formatPrice(car.monthly_payment)}/ay
            </div>
          </div>

          <h3 className="font-bold text-base text-[#0A0D14] mt-1.5 group-hover:text-[#0057FF] transition-colors line-clamp-1">
            {car.year} {car.brand} {car.model}
          </h3>

          <p className="text-xs text-slate-600 font-medium mt-1">
            {formatMileage(car.mileage)} • {car.engine_volume} • {car.fuel_type} • {car.transmission}
          </p>
        </div>

        <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs">
          <span className="text-slate-500 font-medium flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5 text-[#0057FF]" />
            {car.city}
          </span>

          <div className="flex items-center gap-1.5">
            {car.credit_available && (
              <span className="px-2 py-0.5 rounded bg-blue-50 text-[#0057FF] font-bold">
                Kredit
              </span>
            )}
            {car.barter_available && (
              <span className="px-2 py-0.5 rounded bg-orange-50 text-[#EA580C] font-bold">
                Barter
              </span>
            )}
            <span
              className={`px-2 py-0.5 rounded font-semibold ${
                car.seller_type === 'Avtosalon'
                  ? 'bg-[#0A0D14] text-white'
                  : 'bg-slate-100 text-slate-700'
              }`}
            >
              {car.seller_type}
            </span>
          </div>
        </div>
      </div>
    </article>
  );
}
