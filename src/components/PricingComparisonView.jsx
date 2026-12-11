import { Check, Crown, Zap, ShieldCheck, ArrowRight } from 'lucide-react';

export default function PricingComparisonView({ onOpenPostModal }) {
  const plans = [
    {
      name: 'Sadə Elan',
      price: '0 AZN',
      oldMarket: 'Limitdən sonra ödənişli',
      badge: 'Ən Populyar',
      accent: 'black',
      features: [
        'Ayda 5-ə qədər tam pulsuz elan',
        'Avtomatik Bazar Qiyməti Analizi',
        'VIN Kod ilə Mavi Təsdiq Nişanı',
        'Pulsuz Instagram Story/Post şəkli yaratmaq',
      ],
    },
    {
      name: 'İrəli Çək',
      price: '0.90 AZN',
      oldMarket: 'Bazarda ~3-5 AZN',
      badge: '3x Daha Ucuz',
      accent: 'blue',
      features: [
        '24 saat siyahıda ön sıralara qalxır',
        'Mavi "İRƏLİ" diqqət nişanı',
        'Kredit / aylıq ödəniş axtarışında görünürlük',
        'İstənilən vaxt 1 kliklə aktivləşdirmə',
      ],
    },
    {
      name: 'VIP Paket (7 gün)',
      price: '2.90 AZN',
      oldMarket: 'Bazarda ~10-15 AZN',
      badge: 'Maksimum Satış',
      accent: 'orange',
      features: [
        '7 gün ərzində ən üst VIP bölməsində',
        'Narıncı "VIP" çərçivəsi və yüksək kliklənmə',
        '"Mənə Maşın Tap" sorğularına öncəlikli təklif',
        'Avtosalonlar üçün aylıq limitsiz paket: 29 AZN',
      ],
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-10">
      {/* Header */}
      <div className="text-center max-w-2xl mx-auto space-y-3">
        <span className="inline-block bg-orange-50 border border-orange-200 text-[#EA580C] text-xs font-extrabold px-3 py-1 rounded-full">
          DAHA ƏDALƏTLİ VƏ UCUZ QİYMƏT SİYASƏTİ
        </span>
        <h2 className="text-3xl sm:text-4xl font-extrabold text-[#0A0D14]">
          Eyni satış gücü, <span className="text-[#0057FF]">3 dəfə az xərc</span>
        </h2>
        <p className="text-sm sm:text-base text-slate-600">
          AvtoAl.az-da məqsəd elan verməyi bahalaşdırmaq yox, alıcı və satıcını şəffaf məlumatla tez
          görüşdürməkdir.
        </p>
      </div>

      {/* Pricing Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {plans.map((plan) => {
          const isOrange = plan.accent === 'orange';
          const isBlue = plan.accent === 'blue';
          return (
            <div
              key={plan.name}
              className={`rounded-3xl p-6 flex flex-col justify-between border-2 transition ${
                isOrange
                  ? 'bg-[#0A0D14] text-white border-[#FF6B00] shadow-2xl'
                  : isBlue
                  ? 'bg-white text-[#0A0D14] border-[#0057FF] shadow-lg'
                  : 'bg-white text-[#0A0D14] border-slate-200 shadow-sm'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-4">
                  <span
                    className={`text-xs font-extrabold px-3 py-1 rounded-full ${
                      isOrange
                        ? 'bg-[#FF6B00] text-white'
                        : isBlue
                        ? 'bg-[#0057FF] text-white'
                        : 'bg-slate-100 text-[#0A0D14]'
                    }`}
                  >
                    {plan.badge}
                  </span>
                  {isOrange && <Crown className="w-5 h-5 text-[#FF6B00]" />}
                  {isBlue && <Zap className="w-5 h-5 text-[#0057FF]" />}
                  {!isOrange && !isBlue && <ShieldCheck className="w-5 h-5 text-[#0A0D14]" />}
                </div>

                <h3 className="text-xl font-extrabold">{plan.name}</h3>
                <div className="mt-2 flex items-baseline gap-2.5">
                  <span className="text-3xl font-extrabold">{plan.price}</span>
                  <span
                    className={`text-xs line-through ${
                      isOrange ? 'text-slate-400' : 'text-slate-400'
                    }`}
                  >
                    {plan.oldMarket}
                  </span>
                </div>

                <ul className="mt-6 space-y-3">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2.5 text-sm">
                      <Check
                        className={`w-4 h-4 mt-0.5 shrink-0 ${
                          isOrange ? 'text-[#FF6B00]' : 'text-[#0057FF]'
                        }`}
                      />
                      <span className={isOrange ? 'text-slate-200' : 'text-slate-700'}>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                onClick={onOpenPostModal}
                className={`mt-8 w-full py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 cursor-pointer transition ${
                  isOrange
                    ? 'bg-[#FF6B00] hover:bg-[#EA580C] text-white'
                    : isBlue
                    ? 'bg-[#0057FF] hover:bg-[#1D4ED8] text-white'
                    : 'bg-[#0A0D14] hover:bg-slate-800 text-white'
                }`}
              >
                <span>Elan Yerləşdir</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          );
        })}
      </div>

      {/* Comparison Table */}
      <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-sm">
        <div className="bg-[#0A0D14] text-white px-6 py-4 font-extrabold text-base">
          Niyə Klassik Elan Saytlarından Fərqlidir?
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="py-3.5 px-6 font-bold">Özəllik</th>
                <th className="py-3.5 px-6 font-extrabold text-[#0057FF]">AvtoAl.az</th>
                <th className="py-3.5 px-6 font-bold text-slate-500">Klassik Portallar</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {[
                ['Bazar Qiyməti İndikatoru ("Ucuz / Normal")', 'Avtomatik və pulsuz', 'Yoxdur'],
                ['Aylıq kredit ödənişinə görə axtarış', 'Bəli (real kalkulyatorla)', 'Məhdud'],
                ['"Mənə Maşın Tap" (Alıcı sorğusu)', 'Bəli (pulsuz)', 'Yoxdur'],
                ['Instagram Story / Post şəkli generatoru', '1 kliklə pulsuz PNG', 'Yoxdur'],
                ['İrəli çəkmək / VIP qiymətləri', '0.90 AZN / 2.90 AZN', '3-5x daha baha'],
              ].map(([feat, ours, theirs]) => (
                <tr key={feat} className="hover:bg-slate-50/60">
                  <td className="py-3.5 px-6 font-semibold text-[#0A0D14]">{feat}</td>
                  <td className="py-3.5 px-6 font-bold text-[#0057FF]">{ours}</td>
                  <td className="py-3.5 px-6 text-slate-500">{theirs}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
