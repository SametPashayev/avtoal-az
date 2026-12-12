import { useEffect, useState } from 'react';
import { X, Phone, User, AlertTriangle, LogIn, UserPlus, KeyRound, MessageSquareText, ArrowLeft, Send } from 'lucide-react';

export default function AuthModal({ onClose, onAuthenticated }) {
  const [mode, setMode] = useState('login');
  const [step, setStep] = useState('phone');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('+994 ');
  const [code, setCode] = useState('');
  const [demoCode, setDemoCode] = useState('');
  const [botUrl, setBotUrl] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const post = async (url, body) => {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    return { res, data };
  };

  const sendCode = async (e) => {
    e?.preventDefault();
    setError('');
    if (mode === 'register' && !name.trim()) {
      setError('Zəhmət olmasa adınızı yazın.');
      return;
    }
    setSubmitting(true);
    try {
      const { res, data } = await post('/api/auth/send-code', { phone, mode });
      if (!res.ok) {
        setError(data.error || 'Xəta baş verdi.');
        if (res.status === 409) setMode('login');
        return;
      }
      setDemoCode(data.demo_code || '');
      setBotUrl(data.bot_url || '');
      setCode('');
      setStep('code');
      setCooldown(60);
    } catch {
      setError('Serverə qoşulmaq mümkün olmadı.');
    } finally {
      setSubmitting(false);
    }
  };

  const verify = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const body = mode === 'register' ? { name, phone, code } : { phone, code };
      const { res, data } = await post(`/api/auth/${mode}`, body);
      if (!res.ok) {
        setError(data.error || 'Xəta baş verdi.');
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
    setStep('phone');
    setError('');
    setDemoCode('');
  };

  const inputCls =
    'w-full pl-10 pr-3 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#0057FF] focus:outline-none text-sm font-medium';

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

        <div className="p-5 space-y-3">
          {error && (
            <div className="bg-orange-50 border border-[#FF6B00] text-[#C2410C] text-sm font-semibold p-3 rounded-xl flex gap-2">
              <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {step === 'phone' ? (
            <form onSubmit={sendCode} className="space-y-3">
              {mode === 'register' && (
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    required
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Adınız"
                    className={inputCls}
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
                  className={inputCls}
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className={`w-full text-white font-extrabold py-3 rounded-xl text-sm cursor-pointer transition ${
                  mode === 'login' ? 'bg-[#0057FF] hover:bg-[#1D4ED8]' : 'bg-[#FF6B00] hover:bg-[#EA580C]'
                }`}
              >
                {submitting ? 'Göndərilir...' : 'Kodu Telegram-da al'}
              </button>
              <p className="text-xs text-slate-500 text-center">
                Hər mobil nömrə ilə yalnız <strong>bir dəfə</strong> qeydiyyat mümkündür.
              </p>
            </form>
          ) : (
            <form onSubmit={verify} className="space-y-3">
              {botUrl ? (
                <div className="bg-[#EFF6FF] border border-[#BFDBFE] rounded-xl p-3.5 space-y-2.5">
                  <div className="text-sm text-slate-700">
                    <div className="font-bold text-[#0057FF] mb-1">Kodu Telegram-da alın</div>
                    1. Aşağıdakı düymə ilə botu açın və <strong>Start</strong> basın.
                    <br />
                    2. Botda <strong>"📱 Nömrəmi paylaş"</strong> düyməsinə basın.
                    <br />
                    3. Bot göndərdiyi 4 rəqəmli kodu buraya yazın.
                  </div>
                  <a
                    href={botUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="w-full bg-[#229ED9] hover:bg-[#1C8BC0] text-white font-extrabold py-2.5 rounded-xl text-sm flex items-center justify-center gap-2 transition"
                  >
                    <Send className="w-4 h-4" /> Telegram-da botu aç
                  </a>
                </div>
              ) : demoCode ? (
                <div className="bg-[#EFF6FF] border border-[#BFDBFE] rounded-xl p-3 flex gap-2.5">
                  <MessageSquareText className="w-5 h-5 text-[#0057FF] shrink-0 mt-0.5" />
                  <div className="text-sm">
                    <div className="font-bold text-[#0057FF]">Test rejimi — real SMS göndərilmir</div>
                    <div className="text-slate-700">
                      {phone} nömrəsi üçün kod:{' '}
                      <strong className="text-lg tracking-[0.3em] text-[#0A0D14]">{demoCode}</strong>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="bg-[#EFF6FF] border border-[#BFDBFE] rounded-xl p-3 flex gap-2.5">
                  <MessageSquareText className="w-5 h-5 text-[#0057FF] shrink-0 mt-0.5" />
                  <div className="text-sm text-slate-700">
                    4 rəqəmli kod <strong className="text-[#0A0D14]">{phone}</strong> nömrəsinə SMS ilə göndərildi.
                  </div>
                </div>
              )}

              <div className="relative">
                <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  required
                  autoFocus
                  inputMode="numeric"
                  maxLength={4}
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                  placeholder="4 rəqəmli kod"
                  className={`${inputCls} tracking-[0.4em] text-center text-lg font-bold`}
                />
              </div>

              <button
                type="submit"
                disabled={submitting || code.length !== 4}
                className={`w-full text-white font-extrabold py-3 rounded-xl text-sm cursor-pointer transition disabled:opacity-50 ${
                  mode === 'login' ? 'bg-[#0057FF] hover:bg-[#1D4ED8]' : 'bg-[#FF6B00] hover:bg-[#EA580C]'
                }`}
              >
                {submitting ? 'Yoxlanılır...' : mode === 'login' ? 'Daxil ol' : 'Qeydiyyatı tamamla'}
              </button>

              <div className="flex items-center justify-between text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => {
                    setStep('phone');
                    setError('');
                  }}
                  className="text-slate-500 hover:text-[#0A0D14] flex items-center gap-1 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Nömrəni dəyiş
                </button>
                <button
                  type="button"
                  disabled={cooldown > 0 || submitting}
                  onClick={sendCode}
                  className="text-[#0057FF] disabled:text-slate-400 cursor-pointer disabled:cursor-not-allowed"
                >
                  {cooldown > 0 ? `Yenidən göndər (${cooldown})` : 'Kodu yenidən göndər'}
                </button>
              </div>
              <p className="text-[11px] text-slate-400 text-center">Kod 5 dəqiqə etibarlıdır.</p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
