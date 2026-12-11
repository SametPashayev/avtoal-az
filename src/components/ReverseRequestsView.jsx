import { useState } from 'react';
import { SearchCheck, Plus, Send, MapPin, Calendar, Wallet, Phone, MessageSquare } from 'lucide-react';
import { formatPrice } from '../utils/format';
import { AZ_CITIES } from '../data/azCities';

export default function ReverseRequestsView({ requests, onRefresh }) {
  const [showNewForm, setShowNewForm] = useState(false);
  const [activeOfferReqId, setActiveOfferReqId] = useState(null);

  const [reqForm, setReqForm] = useState({
    title: '',
    brand: '',
    max_budget: '',
    min_year: 2015,
    city: 'Bakı',
    transmission: 'Avtomat',
    fuel_type: 'Fərqi yoxdur',
    buyer_name: '',
    buyer_phone: '+994 ',
    notes: '',
  });

  const [offerForm, setOfferForm] = useState({
    seller_name: '',
    seller_phone: '+994 ',
    offered_car: '',
    offered_price: '',
    message: '',
  });

  const [submitting, setSubmitting] = useState(false);

  const createRequest = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch('/api/requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(reqForm),
      });
      if (res.ok) {
        setShowNewForm(false);
        setReqForm({
          title: '',
          brand: '',
          max_budget: '',
          min_year: 2015,
          city: 'Bakı',
          transmission: 'Avtomat',
          fuel_type: 'Fərqi yoxdur',
          buyer_name: '',
          buyer_phone: '+994 ',
          notes: '',
        });
        await onRefresh();
      }
    } finally {
      setSubmitting(false);
    }
  };

  const sendOffer = async (e, requestId) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch(`/api/requests/${requestId}/offers`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(offerForm),
      });
      if (res.ok) {
        setActiveOfferReqId(null);
        setOfferForm({
          seller_name: '',
          seller_phone: '+994 ',
          offered_car: '',
          offered_price: '',
          message: '',
        });
        await onRefresh();
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Header Banner */}
      <div className="bg-[#0A0D14] text-white rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-5 border-b-4 border-[#FF6B00]">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-2 bg-[#0057FF]/20 border border-[#0057FF]/50 text-blue-300 text-xs font-bold px-3 py-1 rounded-full mb-3">
            <SearchCheck className="w-3.5 h-3.5 text-[#FF6B00]" />
            <span>AvtoAl.az Özəlliyi — Turbo.az-da yoxdur!</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold">
            "Mənə Maşın Tap" — <span className="text-[#FF6B00]">Satıcılar sizə yazsın</span>
          </h2>
          <p className="text-sm text-slate-300 mt-2">
            İstədiyiniz maşını və büdcənizi elan edin. Avtosalonlar və real satıcılar əllərindəki uyğun
            avtomobilləri qiyməti ilə sizə təklif etsin.
          </p>
        </div>

        <button
          onClick={() => setShowNewForm((s) => !s)}
          className="bg-[#FF6B00] hover:bg-[#EA580C] text-white font-extrabold px-5 py-3.5 rounded-2xl text-sm flex items-center justify-center gap-2 shadow-lg shrink-0 cursor-pointer transition"
        >
          <Plus className="w-4 h-4" />
          <span>{showNewForm ? 'Formu Bağla' : 'Pulsuz Alıcı Elanı Ver'}</span>
        </button>
      </div>

      {/* Create Buyer Request Form */}
      {showNewForm && (
        <form
          onSubmit={createRequest}
          className="bg-white border-2 border-[#0057FF] rounded-3xl p-6 shadow-xl space-y-4"
        >
          <h3 className="text-lg font-extrabold text-[#0A0D14]">Hansı maşını axtarırsınız?</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <input
              required
              type="text"
              value={reqForm.title}
              onChange={(e) => setReqForm((p) => ({ ...p, title: e.target.value }))}
              placeholder="Başlıq (məs: Təmiz Elantra axtarıram)"
              className="sm:col-span-2 px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
            <input
              type="text"
              value={reqForm.brand}
              onChange={(e) => setReqForm((p) => ({ ...p, brand: e.target.value }))}
              placeholder="Marka (məs: Hyundai)"
              className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
            <input
              required
              type="number"
              value={reqForm.max_budget}
              onChange={(e) => setReqForm((p) => ({ ...p, max_budget: e.target.value }))}
              placeholder="Max büdcə (AZN)"
              className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
            <input
              type="number"
              value={reqForm.min_year}
              onChange={(e) => setReqForm((p) => ({ ...p, min_year: e.target.value }))}
              placeholder="Minimum il"
              className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
            <select
              value={reqForm.city}
              onChange={(e) => setReqForm((p) => ({ ...p, city: e.target.value }))}
              className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
            >
              {AZ_CITIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <input
              required
              type="text"
              value={reqForm.buyer_name}
              onChange={(e) => setReqForm((p) => ({ ...p, buyer_name: e.target.value }))}
              placeholder="Adınız"
              className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
            <input
              required
              type="text"
              value={reqForm.buyer_phone}
              onChange={(e) => setReqForm((p) => ({ ...p, buyer_phone: e.target.value }))}
              placeholder="Telefon (+994 ...)"
              className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <textarea
            rows={2}
            value={reqForm.notes}
            onChange={(e) => setReqForm((p) => ({ ...p, notes: e.target.value }))}
            placeholder="Əlavə şərtlər (kredit/nağd, rəng, probeq və s.)"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
          />
          <button
            type="submit"
            disabled={submitting}
            className="bg-[#0057FF] hover:bg-[#1D4ED8] text-white font-bold px-6 py-3 rounded-xl text-sm cursor-pointer"
          >
            {submitting ? 'Göndərilir...' : 'Sorğunu Dərc Et (Pulsuz)'}
          </button>
        </form>
      )}

      {/* List of Buyer Requests */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {requests.map((req) => (
          <div
            key={req.id}
            className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex flex-col justify-between gap-4"
          >
            <div className="space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <h3 className="text-lg font-extrabold text-[#0A0D14]">{req.title}</h3>
                <span className="bg-[#FF6B00] text-white text-xs font-extrabold px-3 py-1 rounded-lg flex items-center gap-1 shrink-0">
                  <Wallet className="w-3.5 h-3.5" />
                  Max {formatPrice(req.max_budget)}
                </span>
              </div>

              <div className="flex flex-wrap gap-2 text-xs font-semibold">
                <span className="bg-blue-50 text-[#0057FF] px-2.5 py-1 rounded-lg flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" /> {req.city}
                </span>
                <span className="bg-slate-100 text-slate-700 px-2.5 py-1 rounded-lg flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" /> {req.min_year}+ il
                </span>
                {req.transmission && (
                  <span className="bg-slate-100 text-slate-700 px-2.5 py-1 rounded-lg">
                    {req.transmission}
                  </span>
                )}
              </div>

              {req.notes && <p className="text-sm text-slate-600">{req.notes}</p>}

              <div className="text-xs text-slate-500 flex items-center gap-3 pt-1">
                <span>
                  Alıcı: <strong className="text-[#0A0D14]">{req.buyer_name}</strong>
                </span>
                <span className="flex items-center gap-1 text-[#0057FF] font-bold">
                  <Phone className="w-3 h-3" /> {req.buyer_phone}
                </span>
              </div>
            </div>

            {/* Existing Offers */}
            <div className="border-t border-slate-100 pt-3 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-[#0A0D14] flex items-center gap-1.5">
                  <MessageSquare className="w-3.5 h-3.5 text-[#0057FF]" />
                  Gələn Təkliflər ({req.offers?.length || 0})
                </span>
                <button
                  onClick={() =>
                    setActiveOfferReqId(activeOfferReqId === req.id ? null : req.id)
                  }
                  className="bg-[#0057FF] hover:bg-[#1D4ED8] text-white text-xs font-bold px-3 py-1.5 rounded-lg cursor-pointer transition"
                >
                  {activeOfferReqId === req.id ? 'Ləğv et' : '+ Təklif Göndər'}
                </button>
              </div>

              {(req.offers || []).map((offer) => (
                <div
                  key={offer.id}
                  className="bg-[#EFF6FF] border border-blue-200 rounded-xl p-3 text-xs space-y-1"
                >
                  <div className="flex justify-between font-bold text-[#0A0D14]">
                    <span>{offer.offered_car}</span>
                    <span className="text-[#FF6B00]">{formatPrice(offer.offered_price)}</span>
                  </div>
                  {offer.message && <p className="text-slate-700">{offer.message}</p>}
                  <div className="text-slate-500 font-semibold">
                    {offer.seller_name} • {offer.seller_phone}
                  </div>
                </div>
              ))}

              {activeOfferReqId === req.id && (
                <form
                  onSubmit={(e) => sendOffer(e, req.id)}
                  className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2.5"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      required
                      type="text"
                      placeholder="Təklif etdiyiniz maşın (məs: Prius 2016)"
                      value={offerForm.offered_car}
                      onChange={(e) =>
                        setOfferForm((p) => ({ ...p, offered_car: e.target.value }))
                      }
                      className="px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs"
                    />
                    <input
                      required
                      type="number"
                      placeholder="Qiymət (AZN)"
                      value={offerForm.offered_price}
                      onChange={(e) =>
                        setOfferForm((p) => ({ ...p, offered_price: e.target.value }))
                      }
                      className="px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs"
                    />
                    <input
                      required
                      type="text"
                      placeholder="Adınız / Salon"
                      value={offerForm.seller_name}
                      onChange={(e) =>
                        setOfferForm((p) => ({ ...p, seller_name: e.target.value }))
                      }
                      className="px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs"
                    />
                    <input
                      required
                      type="text"
                      placeholder="Telefon"
                      value={offerForm.seller_phone}
                      onChange={(e) =>
                        setOfferForm((p) => ({ ...p, seller_phone: e.target.value }))
                      }
                      className="px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs"
                    />
                  </div>
                  <input
                    type="text"
                    placeholder="Qısa mesaj (məs: Boyasızdır, Bakıda baxa bilərsiniz)"
                    value={offerForm.message}
                    onChange={(e) => setOfferForm((p) => ({ ...p, message: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs"
                  />
                  <button
                    type="submit"
                    disabled={submitting}
                    className="bg-[#FF6B00] hover:bg-[#EA580C] text-white font-bold px-4 py-2 rounded-lg text-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Təklifi Göndər</span>
                  </button>
                </form>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
