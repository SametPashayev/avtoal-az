import { Search, ShieldCheck, Flame, RotateCcw, CreditCard, ArrowLeftRight, SlidersHorizontal } from 'lucide-react';
import { useState, useMemo } from 'react';
import { BRANDS_LIST } from '../data/carCatalog';
import { AZ_CITIES } from '../data/azCities';
import ModelMultiSelect from './ModelMultiSelect';

export default function HeroSearch({
  filters,
  setFilters,
  meta,
  onReset,
  totalResults,
  onGoToRequests,
}) {
  const [showAdvanced, setShowAdvanced] = useState(false);

  const update = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const allBrands = useMemo(() => {
    const dbBrands = meta?.brands || [];
    return Array.from(new Set([...BRANDS_LIST, ...dbBrands])).sort((a, b) =>
      a.localeCompare(b, 'en', { numeric: true, sensitivity: 'base' })
    );
  }, [meta?.brands]);

  const allCities = useMemo(() => {
    const dbCities = meta?.cities || [];
    return Array.from(new Set([...AZ_CITIES, ...dbCities]));
  }, [meta?.cities]);

  const handleBrandChange = (newBrand) => {
    setFilters((prev) => ({
      ...prev,
      brand: newBrand,
      models: [],
    }));
  };

  return (
    <section className="bg-[#0A0D14] text-white pt-6 pb-10 border-b-4 border-[#0057FF]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        {/* Hero Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6">
          <div>
            <div className="inline-flex items-center gap-2 bg-[#0057FF]/20 border border-[#0057FF]/40 text-blue-300 px-3 py-1 rounded-full text-xs font-semibold mb-3">
              <span className="w-2 h-2 rounded-full bg-[#FF6B00]" />
              <span>Turbo.az-dan fərqli: Bazar qiyməti analizi + VIN yoxlanışı + 3x ucuz VIP</span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white">
              Doğru maşını <span className="text-[#3B82F6]">şəffaf qiymətlə</span> tap,{' '}
              <span className="text-[#FF6B00]">pulsuz</span> sat.
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm">
            <div className="bg-white/5 border border-white/10 px-3.5 py-2 rounded-xl">
              <span className="text-slate-400">Aktiv elan: </span>
              <strong className="text-white">{meta?.stats?.totalCars || 0}</strong>
            </div>
            <div className="bg-white/5 border border-white/10 px-3.5 py-2 rounded-xl">
              <span className="text-slate-400">VIN təsdiqli: </span>
              <strong className="text-[#3B82F6]">{meta?.stats?.verifiedCount || 0}</strong>
            </div>
            <button
              onClick={onGoToRequests}
              className="bg-[#FF6B00]/15 hover:bg-[#FF6B00]/25 border border-[#FF6B00]/40 text-[#FF8A33] px-3.5 py-2 rounded-xl font-semibold transition cursor-pointer"
            >
              Tapmadın? Alıcı elanı yerləşdir →
            </button>
          </div>
        </div>

        {/* White Search Card - Spacious 2-Row Grid */}
        <div className="bg-white text-[#0A0D14] rounded-2xl p-4 sm:p-6 shadow-2xl border border-slate-200 space-y-3">
          {/* Row 1: Marka, Model, Şəhər/Rayon */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-4">
              <select
                value={filters.brand}
                onChange={(e) => handleBrandChange(e.target.value)}
                className="w-full px-3.5 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#0057FF] focus:outline-none text-sm font-semibold"
              >
                <option value="">Marka (Hamısı)</option>
                {allBrands.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-4">
              <ModelMultiSelect
                brand={filters.brand}
                selectedModels={filters.models}
                onChange={(nextModels) => update('models', nextModels)}
                extraModels={meta?.modelsByBrand?.[filters.brand] || []}
              />
            </div>

            <div className="md:col-span-4">
              <select
                value={filters.city}
                onChange={(e) => update('city', e.target.value)}
                className="w-full px-3.5 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#0057FF] focus:outline-none text-sm font-semibold"
              >
                <option value="">Bütün şəhər və rayonlar</option>
                {allCities.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Row 2: Qiymət, İl, Açar söz, Ətraflı */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
            <div className="lg:col-span-3 flex gap-2">
              <input
                type="number"
                value={filters.min_price}
                onChange={(e) => update('min_price', e.target.value)}
                placeholder="Min AZN"
                className="w-1/2 min-w-0 px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#0057FF] focus:outline-none text-sm font-medium"
              />
              <input
                type="number"
                value={filters.max_price}
                onChange={(e) => update('max_price', e.target.value)}
                placeholder="Max AZN"
                className="w-1/2 min-w-0 px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#0057FF] focus:outline-none text-sm font-medium"
              />
            </div>

            <div className="lg:col-span-3 flex gap-2">
              <input
                type="number"
                value={filters.min_year}
                onChange={(e) => update('min_year', e.target.value)}
                placeholder="İl (min)"
                className="w-1/2 min-w-0 px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#0057FF] focus:outline-none text-sm font-medium"
              />
              <input
                type="number"
                value={filters.max_year}
                onChange={(e) => update('max_year', e.target.value)}
                placeholder="İl (max)"
                className="w-1/2 min-w-0 px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#0057FF] focus:outline-none text-sm font-medium"
              />
            </div>

            <div className="lg:col-span-4 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={filters.q}
                onChange={(e) => update('q', e.target.value)}
                placeholder="Açar söz (məs: Hibrid, AMG, Boyasız)"
                className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#0057FF] focus:outline-none text-sm font-medium"
              />
            </div>

            <div className="lg:col-span-2">
              <button
                onClick={() => setShowAdvanced((s) => !s)}
                className={`w-full h-full px-4 py-2.5 rounded-xl border text-sm font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
                  showAdvanced
                    ? 'bg-[#0A0D14] text-white border-[#0A0D14]'
                    : 'bg-slate-100 hover:bg-slate-200 text-[#0A0D14] border-slate-200'
                }`}
              >
                <SlidersHorizontal className="w-4 h-4 text-[#0057FF] shrink-0" />
                <span>Ətraflı & Kredit</span>
              </button>
            </div>
          </div>

          {/* Advanced + Monthly Payment Filter */}
          {showAdvanced && (
            <div className="pt-3 border-t border-slate-200 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <select
                  value={filters.body_type}
                  onChange={(e) => update('body_type', e.target.value)}
                  className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-medium"
                >
                  <option value="">Ban növü (Hamısı)</option>
                  {(meta?.bodyTypes || []).map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>

                <select
                  value={filters.fuel_type}
                  onChange={(e) => update('fuel_type', e.target.value)}
                  className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-medium"
                >
                  <option value="">Yanacaq növü (Hamısı)</option>
                  {(meta?.fuelTypes || []).map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>

                <select
                  value={filters.transmission}
                  onChange={(e) => update('transmission', e.target.value)}
                  className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-medium"
                >
                  <option value="">Sürətlər qutusu (Hamısı)</option>
                  {(meta?.transmissions || []).map((tr) => (
                    <option key={tr} value={tr}>
                      {tr}
                    </option>
                  ))}
                </select>
              </div>

              {/* Monthly Budget Search Box (Blue Accent) */}
              <div className="bg-[#EFF6FF] border border-[#BFDBFE] rounded-xl p-3.5 flex flex-col md:flex-row md:items-center gap-3">
                <div className="flex items-center gap-2 text-[#0057FF] font-bold text-sm shrink-0">
                  <CreditCard className="w-4 h-4" />
                  <span>Aylıq Ödənişə Görə Axtar:</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 flex-1">
                  <input
                    type="number"
                    value={filters.down_payment}
                    onChange={(e) => update('down_payment', e.target.value)}
                    placeholder="İlkin ödənişin (AZN)"
                    className="px-3 py-2 rounded-lg border border-blue-200 bg-white text-sm focus:border-[#0057FF] focus:outline-none"
                  />
                  <input
                    type="number"
                    value={filters.max_monthly}
                    onChange={(e) => update('max_monthly', e.target.value)}
                    placeholder="Max aylıq ödəniş (məs: 700 AZN)"
                    className="px-3 py-2 rounded-lg border border-blue-200 bg-white text-sm focus:border-[#0057FF] focus:outline-none"
                  />
                  <select
                    value={filters.months}
                    onChange={(e) => update('months', e.target.value)}
                    className="px-3 py-2 rounded-lg border border-blue-200 bg-white text-sm focus:border-[#0057FF] focus:outline-none"
                  >
                    <option value="24">24 ay müddət</option>
                    <option value="36">36 ay müddət</option>
                    <option value="48">48 ay müddət</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* Quick Chips & Sort Row */}
          <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => update('great_price_only', !filters.great_price_only)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 border transition cursor-pointer ${
                  filters.great_price_only
                    ? 'bg-[#FF6B00] text-white border-[#FF6B00]'
                    : 'bg-orange-50 text-[#EA580C] border-orange-200 hover:bg-orange-100'
                }`}
              >
                <Flame className="w-3.5 h-3.5" />
                <span>Əla Qiymət (Ucuz)</span>
              </button>

              <button
                onClick={() => update('vin_only', !filters.vin_only)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 border transition cursor-pointer ${
                  filters.vin_only
                    ? 'bg-[#0057FF] text-white border-[#0057FF]'
                    : 'bg-blue-50 text-[#0057FF] border-blue-200 hover:bg-blue-100'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>VIN Yoxlanılıb</span>
              </button>

              <button
                onClick={() => update('credit_only', !filters.credit_only)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 border transition cursor-pointer ${
                  filters.credit_only
                    ? 'bg-[#0A0D14] text-white border-[#0A0D14]'
                    : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
                }`}
              >
                <CreditCard className="w-3.5 h-3.5" />
                <span>Kredit</span>
              </button>

              <button
                onClick={() => update('barter_only', !filters.barter_only)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 border transition cursor-pointer ${
                  filters.barter_only
                    ? 'bg-[#0A0D14] text-white border-[#0A0D14]'
                    : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
                }`}
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                <span>Barter</span>
              </button>

              <button
                onClick={onReset}
                className="px-2.5 py-1.5 rounded-full text-xs font-semibold text-slate-500 hover:text-[#0A0D14] flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Sıfırla</span>
              </button>
            </div>

            <div className="flex items-center gap-2.5 ml-auto">
              <span className="text-xs font-semibold text-slate-500">
                <strong className="text-[#0A0D14]">{totalResults}</strong> nəticə
              </span>
              <select
                value={filters.sort}
                onChange={(e) => update('sort', e.target.value)}
                className="px-3.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs font-bold text-[#0A0D14] focus:border-[#0057FF] focus:outline-none"
              >
                <option value="featured">VIP və Tövsiyə olunanlar</option>
                <option value="best_deal">Bazar qiymətindən ən ucuz</option>
                <option value="price_asc">Əvvəlcə ucuz</option>
                <option value="price_desc">Əvvəlcə bahalı</option>
                <option value="year_desc">İlinə görə (yeni)</option>
                <option value="mileage_asc">Az yürüş</option>
              </select>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
