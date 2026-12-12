import { X, Scale, ShieldCheck, Flame } from 'lucide-react';
import { formatMileage, formatPrice } from '../utils/format';

export default function CompareModal({ cars, onClose, onRemove }) {
  if (!cars || cars.length === 0) return null;

  const rows = [
    {
      label: 'Qiymət',
      render: (c) => (
        <span className="text-base font-extrabold text-[#0A0D14]">{formatPrice(c.price)}</span>
      ),
    },
    {
      label: 'Bazar Müqayisəsi',
      render: (c) =>
        c.price_badge === 'cheap' ? (
          <span className="inline-flex items-center gap-1 bg-[#FF6B00] text-white text-xs font-bold px-2 py-0.5 rounded-md">
            <Flame className="w-3 h-3" /> {Math.abs(c.price_diff_pct)}% ucuz
          </span>
        ) : c.price_badge === 'normal' ? (
          <span className="inline-block bg-[#0057FF] text-white text-xs font-bold px-2 py-0.5 rounded-md">
            Normal qiymət
          </span>
        ) : (
          <span className="inline-block bg-slate-200 text-slate-700 text-xs font-bold px-2 py-0.5 rounded-md">
            +{c.price_diff_pct}% yuxarı
          </span>
        ),
    },
    {
      label: 'Aylıq (təxmini)',
      render: (c) => (
        <span className="font-bold text-[#0057FF]">~{formatPrice(c.monthly_payment)}/ay</span>
      ),
    },
    { label: 'Buraxılış ili', render: (c) => <span className="font-bold">{c.year}</span> },
    { label: 'Yürüş', render: (c) => formatMileage(c.mileage) },
    { label: 'Mühərrik', render: (c) => c.engine_volume },
    { label: 'Yanacaq', render: (c) => c.fuel_type },
    { label: 'Sürətlər qutusu', render: (c) => c.transmission },
    { label: 'Şəhər', render: (c) => c.city },
    {
      label: 'VIN Təsdiq',
      render: (c) =>
        c.vin_verified ? (
          <span className="inline-flex items-center gap-1 text-[#0057FF] font-bold">
            <ShieldCheck className="w-4 h-4" /> Yoxlanılıb
          </span>
        ) : (
          <span className="text-slate-400">Yoxlanılmayıb</span>
        ),
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0A0D14]/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-white text-[#0A0D14] rounded-3xl max-w-5xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 bg-[#0A0D14] text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Scale className="w-5 h-5 text-[#FF6B00]" />
            <h2 className="text-lg font-extrabold">Avtomobillərin Müqayisəsi ({cars.length})</h2>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse">
            <thead>
              <tr>
                <th className="p-3 w-36 text-xs font-bold text-slate-500 uppercase">Parametr</th>
                {cars.map((car) => (
                  <th key={car.id} className="p-3 min-w-[200px] align-top">
                    <div className="relative rounded-xl overflow-hidden border border-slate-200 aspect-[16/10] mb-2">
                      <img
                        src={car.image_url}
                        alt={car.model}
                        className="w-full h-full object-cover"
                      />
                      <button
                        onClick={() => onRemove(car.id)}
                        className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-[#0A0D14]/80 text-white flex items-center justify-center text-xs cursor-pointer hover:bg-[#FF6B00]"
                        title="Müqayisədən çıxar"
                      >
                        ×
                      </button>
                    </div>
                    <div className="font-extrabold text-[#0A0D14]">
                      {car.year} {car.brand} {car.model}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((row) => (
                <tr key={row.label} className="hover:bg-slate-50/70">
                  <td className="p-3 text-xs font-bold text-slate-500">{row.label}</td>
                  {cars.map((car) => (
                    <td key={car.id} className="p-3 text-sm text-[#0A0D14]">
                      {row.render(car)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
