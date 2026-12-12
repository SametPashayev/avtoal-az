import { useState } from 'react';
import { X, Phone, User, AlertTriangle, LogIn, UserPlus } from 'lucide-react';

export default function AuthModal({ onClose, onAuthenticated }) {
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('+994 ');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await fetch(`/api/auth/${mode}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(mode === 'register' ? { name, phone } : { phone }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Xəta baş verdi.');
        if (res.status === 409) setMode('login');
        return;
      }
      onAuthenticated(data.user);
      onClose();
    } catch {
      setError('Serverə qoşulmaq mümkün olmadı.');
    } finally {
      setSubmitting(false);
    }
  };

  const switchMode = (m) => {
    setMode(m);
    setError('');
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0A0D14]/75 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white text-[#0A0D14] rounded-3xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-[#0A0D14] text-white px-6 py-4 flex items-center justify-between">
          <h2 className="text-lg font-extrabold">
            {mode === 'login' ? 'Nömrə ilə Giriş' : 'Nömrə ilə Qeydiyyat'}
          </h2>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1 p-1.5 m-5 mb-0 bg-slate-100 rounded-xl">
          <button
            type="button"
            onClick={() => switchMode('login')}
            className={`py-2 rounded-lg text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
              mode === 'login' ? 'bg-white shadow text-[#0057FF]' : 'text-slate-500'
            }`}
          >
            <LogIn className="w-4 h-4" /> Giriş
          </button>
          <button
            type="button"
            onClick={() => switchMode('register')}
            className={`py-2 rounded-lg text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
              mode === 'register' ? 'bg-white shadow text-[#FF6B00]' : 'text-slate-500'
            }`}
          >
            <UserPlus className="w-4 h-4" /> Qeydiyyat
          </button>
        </div>

        <form onSubmit={submit} className="p-5 space-y-3">
          {error && (
            <div className="bg-orange-50 border border-[#FF6B00] text-[#C2410C] text-sm font-semibold p-3 rounded-xl flex gap-2">
              <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {mode === 'register' && (
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                required
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Adınız"
                className="w-full pl-10 pr-3 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#0057FF] focus:outline-none text-sm font-medium"
              />
            </div>
          )}

          <div className="relative">
            <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              required
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+994 50 123 45 67"
              className="w-full pl-10 pr-3 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#0057FF] focus:outline-none text-sm font-medium"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className={`w-full text-white font-extrabold py-3 rounded-xl text-sm cursor-pointer transition ${
              mode === 'login' ? 'bg-[#0057FF] hover:bg-[#1D4ED8]' : 'bg-[#FF6B00] hover:bg-[#EA580C]'
            }`}
          >
            {submitting ? 'Gözləyin...' : mode === 'login' ? 'Daxil ol' : 'Qeydiyyatdan keç'}
          </button>

          <p className="text-xs text-slate-500 text-center">
            Hər mobil nömrə ilə yalnız <strong>bir dəfə</strong> qeydiyyat mümkündür.
          </p>
        </form>
      </div>
    </div>
  );
}
