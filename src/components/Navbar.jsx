import { Car, Heart, Plus, SearchCheck, BadgePercent, UserCircle2, LogOut } from 'lucide-react';

export default function Navbar({
  activeTab,
  setActiveTab,
  favoritesCount,
  showFavoritesOnly,
  setShowFavoritesOnly,
  requestsCount,
  onOpenPostModal,
  user,
  onOpenAuth,
  onLogout,
}) {
  return (
    <header className="sticky top-0 z-40 bg-[#0A0D14] text-white border-b border-white/10 shadow-lg">
      {/* Top micro promo bar */}
      <div className="bg-[#0057FF] text-white text-xs font-medium py-1.5 px-4 text-center">
        <span>
          Sadə elanlar <strong className="text-[#FFD7BA]">TAM PULSUZ</strong> • VIP paket cəmi{' '}
          <strong>2.90 AZN</strong> • İrəli çəkmək <strong>0.90 AZN</strong>
        </span>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        {/* Brand */}
        <button
          onClick={() => {
            setActiveTab('listings');
            setShowFavoritesOnly(false);
          }}
          className="flex items-center gap-2.5 group cursor-pointer"
        >
          <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
            <Car className="w-6 h-6 text-[#0057FF]" strokeWidth={2.4} />
          </div>
          <div className="text-left leading-none">
            <div className="text-xl font-extrabold tracking-tight">
              <span className="text-white">Avto</span>
              <span className="text-[#3B82F6]">Al</span>
              <span className="text-[#FF6B00]">.az</span>
            </div>
            <div className="text-[11px] text-slate-400 font-medium mt-0.5">
              Ucuz • Şəffaf • Yoxlanılmış
            </div>
          </div>
        </button>

        {/* Center Nav */}
        <nav className="hidden md:flex items-center gap-1.5 bg-white/5 p-1 rounded-xl border border-white/10">
          <button
            onClick={() => {
              setActiveTab('listings');
              setShowFavoritesOnly(false);
            }}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
              activeTab === 'listings' && !showFavoritesOnly
                ? 'bg-[#0057FF] text-white shadow-sm'
                : 'text-slate-300 hover:text-white hover:bg-white/5'
            }`}
          >
            Elanlar
          </button>

          <button
            onClick={() => setActiveTab('requests')}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'requests'
                ? 'bg-[#0057FF] text-white shadow-sm'
                : 'text-slate-300 hover:text-white hover:bg-white/5'
            }`}
          >
            <SearchCheck className="w-4 h-4 text-[#FF6B00]" />
            <span>Mənə Maşın Tap</span>
            {requestsCount > 0 && (
              <span className="bg-[#FF6B00] text-white text-[11px] font-bold px-1.5 py-0.5 rounded-full">
                {requestsCount}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('pricing')}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'pricing'
                ? 'bg-[#0057FF] text-white shadow-sm'
                : 'text-slate-300 hover:text-white hover:bg-white/5'
            }`}
          >
            <BadgePercent className="w-4 h-4 text-[#3B82F6]" />
            <span>Ucuz Tariflər</span>
          </button>
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => {
              setActiveTab('listings');
              setShowFavoritesOnly((v) => !v);
            }}
            title="Seçilmişlər"
            className={`relative p-2.5 rounded-xl border transition-all cursor-pointer flex items-center gap-1.5 text-sm font-semibold ${
              showFavoritesOnly
                ? 'bg-white text-[#0A0D14] border-white'
                : 'bg-white/5 text-white border-white/15 hover:bg-white/10'
            }`}
          >
            <Heart
              className={`w-4 h-4 ${
                showFavoritesOnly || favoritesCount > 0 ? 'fill-[#FF6B00] text-[#FF6B00]' : ''
              }`}
            />
            <span className="hidden sm:inline">Seçilmiş</span>
            {favoritesCount > 0 && (
              <span className="text-xs font-bold bg-[#FF6B00] text-white px-1.5 py-0.5 rounded-full">
                {favoritesCount}
              </span>
            )}
          </button>

          {user ? (
            <div className="flex items-center gap-1.5 bg-white/5 border border-white/15 rounded-xl pl-3 pr-1 py-1">
              <UserCircle2 className="w-4 h-4 text-[#3B82F6]" />
              <span className="hidden sm:inline text-sm font-semibold max-w-[110px] truncate">{user.name}</span>
              <button
                onClick={onLogout}
                title="Çıxış"
                className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
              >
                <LogOut className="w-4 h-4 text-slate-300" />
              </button>
            </div>
          ) : (
            <button
              onClick={onOpenAuth}
              className="bg-white/5 hover:bg-white/10 border border-white/15 text-white font-semibold px-3.5 py-2.5 rounded-xl text-sm flex items-center gap-1.5 cursor-pointer"
            >
              <UserCircle2 className="w-4 h-4" />
              <span className="hidden sm:inline">Giriş</span>
            </button>
          )}

          <button
            onClick={onOpenPostModal}
            className="bg-[#FF6B00] hover:bg-[#EA580C] text-white font-bold px-4 py-2.5 rounded-xl text-sm flex items-center gap-1.5 shadow-md shadow-[#FF6B00]/25 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" strokeWidth={2.8} />
            <span>Pulsuz Elan</span>
          </button>
        </div>
      </div>

      {/* Mobile bottom tabs */}
      <div className="md:hidden flex border-t border-white/10 bg-[#0A0D14]">
        <button
          onClick={() => {
            setActiveTab('listings');
            setShowFavoritesOnly(false);
          }}
          className={`flex-1 py-2.5 text-xs font-semibold ${
            activeTab === 'listings' ? 'text-[#FF6B00] border-b-2 border-[#FF6B00]' : 'text-slate-300'
          }`}
        >
          Elanlar
        </button>
        <button
          onClick={() => setActiveTab('requests')}
          className={`flex-1 py-2.5 text-xs font-semibold ${
            activeTab === 'requests' ? 'text-[#FF6B00] border-b-2 border-[#FF6B00]' : 'text-slate-300'
          }`}
        >
          Mənə Maşın Tap ({requestsCount})
        </button>
        <button
          onClick={() => setActiveTab('pricing')}
          className={`flex-1 py-2.5 text-xs font-semibold ${
            activeTab === 'pricing' ? 'text-[#FF6B00] border-b-2 border-[#FF6B00]' : 'text-slate-300'
          }`}
        >
          Ucuz Tariflər
        </button>
      </div>
    </header>
  );
}
