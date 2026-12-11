import { useEffect, useState, useCallback } from 'react';
import Navbar from './components/Navbar';
import HeroSearch from './components/HeroSearch';
import CarCard from './components/CarCard';
import CarDetailModal from './components/CarDetailModal';
import PostCarModal from './components/PostCarModal';
import ReverseRequestsView from './components/ReverseRequestsView';
import PricingComparisonView from './components/PricingComparisonView';
import { Car, SearchX } from 'lucide-react';

const INITIAL_FILTERS = {
  q: '',
  brand: '',
  models: [],
  city: '',
  body_type: '',
  fuel_type: '',
  transmission: '',
  min_year: '',
  max_year: '',
  min_price: '',
  max_price: '',
  down_payment: '',
  max_monthly: '',
  months: '36',
  vin_only: false,
  credit_only: false,
  barter_only: false,
  great_price_only: false,
  sort: 'featured',
};

export default function App() {
  const [activeTab, setActiveTab] = useState('listings');
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [cars, setCars] = useState([]);
  const [meta, setMeta] = useState(null);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);

  const [selectedCar, setSelectedCar] = useState(null);
  const [showPostModal, setShowPostModal] = useState(false);
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);
  const [favorites, setFavorites] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('avtoal_favs') || '[]');
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem('avtoal_favs', JSON.stringify(favorites));
  }, [favorites]);

  const fetchMetaAndRequests = useCallback(async () => {
    const [metaRes, reqRes] = await Promise.all([
      fetch('/api/meta'),
      fetch('/api/requests'),
    ]);
    if (metaRes.ok) setMeta(await metaRes.json());
    if (reqRes.ok) setRequests(await reqRes.json());
  }, []);

  const fetchCars = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([k, v]) => {
        if (Array.isArray(v)) {
          if (v.length > 0) params.set(k, v.join(','));
        } else if (v !== '' && v !== false) {
          params.set(k, String(v));
        }
      });
      const res = await fetch(`/api/cars?${params.toString()}`);
      if (res.ok) {
        setCars(await res.json());
      }
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchMetaAndRequests();
  }, [fetchMetaAndRequests]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchCars();
    }, 150);
    return () => clearTimeout(timer);
  }, [fetchCars]);

  const toggleFavorite = (id) => {
    setFavorites((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSelectCar = async (car) => {
    setSelectedCar(car);
    const res = await fetch(`/api/cars/${car.id}`);
    if (res.ok) {
      const fresh = await res.json();
      setSelectedCar(fresh);
      setCars((prev) => prev.map((c) => (c.id === fresh.id ? fresh : c)));
    }
  };

  const handlePromote = async (carId, type) => {
    const res = await fetch(`/api/cars/${carId}/promote`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type }),
    });
    if (res.ok) {
      const updated = await res.json();
      setSelectedCar(updated);
      await fetchCars();
    }
  };

  const handleCreatedCar = async () => {
    await Promise.all([fetchCars(), fetchMetaAndRequests()]);
    setActiveTab('listings');
    setShowFavoritesOnly(false);
  };

  const visibleCars = showFavoritesOnly
    ? cars.filter((c) => favorites.includes(c.id))
    : cars;

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        favoritesCount={favorites.length}
        showFavoritesOnly={showFavoritesOnly}
        setShowFavoritesOnly={setShowFavoritesOnly}
        requestsCount={requests.length}
        onOpenPostModal={() => setShowPostModal(true)}
      />

      <main className="flex-1">
        {activeTab === 'listings' && (
          <>
            <HeroSearch
              filters={filters}
              setFilters={setFilters}
              meta={meta}
              onReset={() => {
                setFilters(INITIAL_FILTERS);
                setShowFavoritesOnly(false);
              }}
              totalResults={visibleCars.length}
              onGoToRequests={() => setActiveTab('requests')}
            />

            <section className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
              {showFavoritesOnly && (
                <div className="mb-5 flex items-center justify-between bg-white border border-slate-200 rounded-2xl px-4 py-3">
                  <span className="text-sm font-bold text-[#0A0D14]">
                    Seçilmiş Elanlarım ({visibleCars.length})
                  </span>
                  <button
                    onClick={() => setShowFavoritesOnly(false)}
                    className="text-xs font-bold text-[#0057FF] hover:underline cursor-pointer"
                  >
                    Bütün elanlara qayıt
                  </button>
                </div>
              )}

              {loading ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                  {[1, 2, 3, 4].map((n) => (
                    <div
                      key={n}
                      className="bg-white rounded-2xl h-80 border border-slate-200 animate-pulse"
                    />
                  ))}
                </div>
              ) : visibleCars.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-3xl p-10 text-center max-w-xl mx-auto space-y-4">
                  <div className="w-14 h-14 rounded-2xl bg-blue-50 text-[#0057FF] flex items-center justify-center mx-auto">
                    <SearchX className="w-7 h-7" />
                  </div>
                  <h3 className="text-lg font-extrabold text-[#0A0D14]">
                    Bu kriteriyalara uyğun elan tapılmadı
                  </h3>
                  <p className="text-sm text-slate-600">
                    Filterləri sıfırlaya bilərsiniz və ya "Mənə Maşın Tap" bölməsində sorğu yaradıb
                    satıcılardan təklif ala bilərsiniz.
                  </p>
                  <div className="flex flex-wrap justify-center gap-3 pt-2">
                    <button
                      onClick={() => {
                        setFilters(INITIAL_FILTERS);
                        setShowFavoritesOnly(false);
                      }}
                      className="bg-[#0A0D14] text-white font-bold px-5 py-2.5 rounded-xl text-sm cursor-pointer"
                    >
                      Filterləri Sıfırla
                    </button>
                    <button
                      onClick={() => setActiveTab('requests')}
                      className="bg-[#FF6B00] text-white font-bold px-5 py-2.5 rounded-xl text-sm cursor-pointer"
                    >
                      Alıcı Elanı Ver
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                  {visibleCars.map((car) => (
                    <CarCard
                      key={car.id}
                      car={car}
                      isFavorite={favorites.includes(car.id)}
                      onToggleFavorite={toggleFavorite}
                      onSelect={handleSelectCar}
                    />
                  ))}
                </div>
              )}
            </section>
          </>
        )}

        {activeTab === 'requests' && (
          <ReverseRequestsView requests={requests} onRefresh={fetchMetaAndRequests} />
        )}

        {activeTab === 'pricing' && (
          <PricingComparisonView onOpenPostModal={() => setShowPostModal(true)} />
        )}
      </main>

      {/* Footer */}
      <footer className="bg-[#0A0D14] text-slate-300 border-t-4 border-[#FF6B00] mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-white flex items-center justify-center">
              <Car className="w-5 h-5 text-[#0057FF]" />
            </div>
            <div>
              <div className="font-extrabold text-white text-base">
                Avto<span className="text-[#3B82F6]">Al</span>
                <span className="text-[#FF6B00]">.az</span>
              </div>
              <div className="text-xs text-slate-400">
                Azərbaycanın şəffaf və sərfəli avtomobil platforması
              </div>
            </div>
          </div>

          <div className="text-xs text-slate-400 text-center sm:text-right">
            Sadə elan: <strong className="text-white">0 AZN</strong> • İrəli çək:{' '}
            <strong className="text-[#3B82F6]">0.90 AZN</strong> • VIP (7 gün):{' '}
            <strong className="text-[#FF6B00]">2.90 AZN</strong>
          </div>
        </div>
      </footer>

      {selectedCar && (
        <CarDetailModal
          car={selectedCar}
          onClose={() => setSelectedCar(null)}
          onPromote={handlePromote}
        />
      )}

      {showPostModal && (
        <PostCarModal
          onClose={() => setShowPostModal(false)}
          onCreated={handleCreatedCar}
        />
      )}
    </div>
  );
}
