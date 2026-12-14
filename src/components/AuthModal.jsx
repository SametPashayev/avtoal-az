import { useEffect, useState } from 'react';
import {
  X,
  User,
  AlertTriangle,
  LogIn,
  UserPlus,
  KeyRound,
  MessageSquareText,
  ArrowLeft,
  Send,
  Lock,
  Eye,
  EyeOff,
} from 'lucide-react';

const AZ_OPERATOR_CODES = ['10', '50', '51', '55', '60', '70', '77', '99'];

function formatPhone(digits) {
  return [digits.slice(0, 2), digits.slice(2, 5), digits.slice(5, 7), digits.slice(7, 9)]
    .filter(Boolean)
    .join(' ');
}

function phoneError(digits) {
  if (digits.length !== 9) return 'Mobil nömrə 9 rəqəmdən ibarət olmalıdır (məs: 55 304 15 28).';
  if (!AZ_OPERATOR_CODES.includes(digits.slice(0, 2))) {
    return 'Nömrə 10, 50, 51, 55, 60, 70, 77 və ya 99 ilə başlamalıdır.';
  }
  return '';
}

function PhoneField({ digits, onChange }) {
  return (
    <div className="flex items-stretch rounded-xl border border-slate-200 bg-slate-50 focus-within:bg-white focus-within:border-[#0057FF] overflow-hidden">
      <span className="px-3.5 flex items-center text-sm font-bold text-[#0A0D14] bg-slate-100 border-r border-slate-200 select-none">
        +994
      </span>
      <input
        required
        type="tel"
        inputMode="numeric"
        autoComplete="tel-national"
        value={formatPhone(digits)}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, 9))}
        placeholder="55 304 15 28"
        maxLength={12}
        className="flex-1 min-w-0 px-3 py-3 bg-transparent focus:outline-none text-sm font-semibold tracking-wide"
      />
    </div>
  );
}

function PasswordField({ value, onChange, placeholder, autoComplete }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
      <input
        required
        type={show ? 'text' : 'password'}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete={autoComplete}
        className="w-full pl-10 pr-10 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#0057FF] focus:outline-none text-sm font-medium"
      />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#0A0D14] cursor-pointer"
        title={show ? 'Şifrəni gizlət' : 'Şifrəni göstər'}
      >
        {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
      </button>
    </div>
  );
}

export default function AuthModal({ onClose, onAuthenticated }) {
  const [mode, setMode] = useState('login');
  const [step, setStep] = useState('form');
  const [name, setName] = useState('');
  const [digits, setDigits] = useState('');
  const [password, setPassword] = useState('');
  const [password2, setPassword2] = useState('');
  const [code, setCode] = useState('');
  const [demoCode, setDemoCode] = useState('');
  const [botUrl, setBotUrl] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const phone = `+994${digits}`;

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

  const run = async (fn) => {
    setError('');
    setSubmitting(true);
    try {
      await fn();
    } catch {
      setError('Serverə qoşulmaq mümkün olmadı.');
    } finally {
      setSubmitting(false);
    }
  };

  const login = (e) => {
    e.preventDefault();
    const pErr = phoneError(digits);
    if (pErr) return setError(pErr);
    return run(async () => {
      const { res, data } = await post('/api/auth/login', { phone, password });
      if (!res.ok) return setError(data.error || 'Xəta baş verdi.');
      onAuthenticated(data.user, data.token || '');
      onClose();
    });
  };

  const sendCode = (e) => {
    e?.preventDefault();
    const isReset = mode === 'reset';
    if (!isReset && !name.trim()) return setError('Zəhmət olmasa adınızı yazın.');
    const pErr = phoneError(digits);
    if (pErr) return setError(pErr);
    if (password.length < 6) return setError('Şifrə ən azı 6 simvol olmalıdır.');
    if (password !== password2) return setError('Şifrələr eyni deyil.');
    return run(async () => {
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
    });
  };

  const register = (e) => {
    e.preventDefault();
    const isReset = mode === 'reset';
    return run(async () => {
      const { res, data } = isReset
        ? await post('/api/auth/reset-password', { phone, password, code })
        : await post('/api/auth/register', { name, phone, password, code });
      if (!res.ok) return setError(data.error || 'Xəta baş verdi.');
      onAuthenticated(data.user, data.token || '');
      onClose();
    });
  };

  const switchMode = (m) => {
    setMode(m);
    setStep('form');
    setError('');
    setPassword('');
    setPassword2('');
  };

  const isLogin = mode === 'login';
  const isRegister = mode === 'register';
  const isReset = mode === 'reset';
  const primaryBtn = `w-full text-white font-extrabold py-3 rounded-xl text-sm cursor-pointer transition disabled:opacity-50 ${
    !isRegister ? 'bg-[#0057FF] hover:bg-[#1D4ED8]' : 'bg-[#FF6B00] hover:bg-[#EA580C]'
  }`;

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
            {isLogin ? 'Hesaba Giriş' : isReset ? 'Şifrəni Yenilə' : 'Qeydiyyat'}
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
              isLogin ? 'bg-white shadow text-[#0057FF]' : 'text-slate-500'
            }`}
          >
            <LogIn className="w-4 h-4" /> Giriş
          </button>
          <button
            type="button"
            onClick={() => switchMode('register')}
            className={`py-2 rounded-lg text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
              !isRegister ? '' : 'bg-white shadow text-[#FF6B00]'
            } ${isRegister ? '' : 'text-slate-500'}`}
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

          {isLogin && (
            <form onSubmit={login} className="space-y-3">
              <PhoneField digits={digits} onChange={setDigits} />
              <PasswordField
                value={password}
                onChange={setPassword}
                placeholder="Şifrə"
                autoComplete="current-password"
              />
              <button type="submit" disabled={submitting} className={primaryBtn}>
                {submitting ? 'Yoxlanılır...' : 'Daxil ol'}
              </button>
              <button
                type="button"
                onClick={() => switchMode('reset')}
                className="w-full text-xs font-semibold text-[#0057FF] hover:underline cursor-pointer"
              >
                Şifrəni unutmusunuz?
              </button>
            </form>
          )}

          {isReset && step === 'form' && (
            <form onSubmit={sendCode} className="space-y-3">
              <p className="text-xs text-slate-600">
                Nömrənizi və yeni şifrəni yazın. Nömrəni Telegram kodu ilə təsdiqlədikdən sonra şifrə yenilənəcək.
              </p>
              <PhoneField digits={digits} onChange={setDigits} />
              <PasswordField
                value={password}
                onChange={setPassword}
                placeholder="Yeni şifrə (ən azı 6 simvol)"
                autoComplete="new-password"
              />
              <PasswordField
                value={password2}
                onChange={setPassword2}
                placeholder="Yeni şifrəni təkrar yazın"
                autoComplete="new-password"
              />
              <button type="submit" disabled={submitting} className={primaryBtn}>
                {submitting ? 'Göndərilir...' : 'Nömrəni təsdiqlə'}
              </button>
              <button
                type="button"
                onClick={() => switchMode('login')}
                className="w-full text-xs font-semibold text-slate-500 hover:text-[#0A0D14] flex items-center justify-center gap-1 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Girişə qayıt
              </button>
            </form>
          )}

          {isRegister && step === 'form' && (
            <form onSubmit={sendCode} className="space-y-3">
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
              <PhoneField digits={digits} onChange={setDigits} />
              <PasswordField
                value={password}
                onChange={setPassword}
                placeholder="Şifrə (ən azı 6 simvol)"
                autoComplete="new-password"
              />
              <PasswordField
                value={password2}
                onChange={setPassword2}
                placeholder="Şifrəni təkrar yazın"
                autoComplete="new-password"
              />
              <button type="submit" disabled={submitting} className={primaryBtn}>
                {submitting ? 'Göndərilir...' : 'Nömrəni təsdiqlə'}
              </button>
              <p className="text-xs text-slate-500 text-center">
                Hər mobil nömrə ilə yalnız <strong>bir dəfə</strong> qeydiyyat mümkündür.
              </p>
            </form>
          )}

          {!isLogin && step === 'code' && (
            <form onSubmit={register} className="space-y-3">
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
              ) : (
                <div className="bg-[#EFF6FF] border border-[#BFDBFE] rounded-xl p-3 flex gap-2.5">
                  <MessageSquareText className="w-5 h-5 text-[#0057FF] shrink-0 mt-0.5" />
                  <div className="text-sm text-slate-700">
                    {demoCode ? (
                      <>
                        <div className="font-bold text-[#0057FF]">Test rejimi — real SMS göndərilmir</div>
                        Kod: <strong className="text-lg tracking-[0.3em] text-[#0A0D14]">{demoCode}</strong>
                      </>
                    ) : (
                      <>
                        4 rəqəmli kod <strong className="text-[#0A0D14]">+994 {formatPhone(digits)}</strong>{' '}
                        nömrəsinə göndərildi.
                      </>
                    )}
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
                  className="w-full pl-10 pr-3 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#0057FF] focus:outline-none tracking-[0.4em] text-center text-lg font-bold"
                />
              </div>

              <button type="submit" disabled={submitting || code.length !== 4} className={primaryBtn}>
                {submitting ? 'Yoxlanılır...' : isReset ? 'Şifrəni yenilə' : 'Qeydiyyatı tamamla'}
              </button>

              <div className="flex items-center justify-between text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => {
                    setStep('form');
                    setError('');
                  }}
                  className="text-slate-500 hover:text-[#0A0D14] flex items-center gap-1 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Geri qayıt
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
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
