import {
  AlertTriangle,
  Check,
  Cloud,
  Dices,
  LogIn,
  Mail,
  RefreshCw,
  ShieldCheck,
  User,
  UserPlus,
  X,
} from 'lucide-react';
import { useState } from 'react';
import {
  CloudApiError,
  requestEmailLoginCode,
  resendVerificationCode,
  verifyEmailCode,
  type CloudUser,
} from '../lib/cloudSync';

export type AuthMode = 'signin' | 'signup';

interface AuthModalProps {
  initialMode?: AuthMode;
  initialEmail?: string;
  initialUsername?: string;
  cloudConfigured: { db: boolean; email: boolean };
  onAuthenticated: (user: CloudUser) => Promise<void> | void;
  onOpenDisclosure: () => void;
  onClose: () => void;
}

function sanitizeHandleBase(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/^@+/, '')
    .replace(/[^a-z0-9-]/g, '')
    .slice(0, 18);
}

function sanitizeDigits(raw: string): string {
  return raw.replace(/\D/g, '').slice(0, 3);
}

function randomThreeDigits(): string {
  return String(Math.floor(100 + Math.random() * 900));
}

function splitTaggedHandle(raw: string, fallbackDigits: string): { base: string; digits: string } {
  const trimmed = raw.trim().toLowerCase().replace(/^@+/, '');
  const match = trimmed.match(/^([a-z0-9_-]+?)_(\d{1,3})$/);
  if (match) {
    return {
      base: sanitizeHandleBase(match[1]),
      digits: match[2].padStart(3, '0').slice(-3),
    };
  }
  return {
    base: sanitizeHandleBase(trimmed.replace(/_+\d*$/, '')),
    digits: fallbackDigits,
  };
}

function baseFromEmail(rawEmail: string): string {
  const localPart = rawEmail.split('@')[0] ?? '';
  const clean = sanitizeHandleBase(localPart.replace(/_+\d{3}$/, ''));
  return clean.length >= 2 ? clean : '';
}

export function AuthModal({
  initialMode = 'signin',
  initialEmail = '',
  initialUsername = '',
  cloudConfigured,
  onAuthenticated,
  onOpenDisclosure,
  onClose,
}: AuthModalProps) {
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [step, setStep] = useState<'EMAIL' | 'CODE'>('EMAIL');
  const [email, setEmail] = useState(initialEmail);
  const [initialTag] = useState<string>(randomThreeDigits);
  const parsedInit = splitTaggedHandle(initialUsername, initialTag);
  const [usernameTouched, setUsernameTouched] = useState<boolean>(Boolean(parsedInit.base));
  const [handleBase, setHandleBase] = useState<string>(() => {
    if (parsedInit.base) return parsedInit.base;
    if (initialEmail.trim()) return baseFromEmail(initialEmail);
    return '';
  });
  const [handleDigits, setHandleDigits] = useState<string>(parsedInit.digits);
  const fullUsername = handleBase ? `${handleBase}_${handleDigits}` : '';
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [code, setCode] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setError(null);
    setErrorCode(null);
    setInfo(null);
    if (nextMode === 'signup' && !usernameTouched && !handleBase.trim() && email.trim()) {
      const derived = baseFromEmail(email);
      if (derived) setHandleBase(derived);
    }
  };

  const handleSendCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setErrorCode(null);
    setInfo(null);

    if (mode === 'signup') {
      const cleanBase = sanitizeHandleBase(handleBase);
      if (cleanBase.length < 2) {
        setError('Please enter at least 2 letters/numbers for your username name.');
        return;
      }
      if (!/^\d{3}$/.test(handleDigits)) {
        setError('Please enter 3 numbers after the underscore (e.g. 001 or 256).');
        return;
      }
      if (!consentAccepted) {
        setError('Please check the Data Disclosure & Privacy Policy box to create your account.');
        return;
      }
    }

    setLoading(true);
    try {
      const res = await requestEmailLoginCode({
        email,
        username: mode === 'signup' ? fullUsername : undefined,
        consentAccepted: mode === 'signup' ? consentAccepted : undefined,
        mode,
      });
      setEmail(res.email);
      setInfo(res.message);
      setStep('CODE');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send login code.');
      setErrorCode(err instanceof CloudApiError ? err.code ?? null : null);
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setErrorCode(null);
    setInfo(null);
    setLoading(true);
    try {
      const res = await verifyEmailCode(email, code);
      await onAuthenticated(res.user);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setError(null);
    setErrorCode(null);
    setInfo(null);
    setLoading(true);
    try {
      const res = await resendVerificationCode(email);
      setInfo(res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not resend code.');
    } finally {
      setLoading(false);
    }
  };

  const backendReady = cloudConfigured.db && cloudConfigured.email;

  return (
    <div className="fixed inset-0 z-[85] flex items-end sm:items-center justify-center bg-black/85 backdrop-blur-sm">
      <div className="flex max-h-[92dvh] w-full max-w-[460px] flex-col rounded-t-3xl sm:rounded-3xl border border-accent/40 bg-[#101015] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 bg-[#14141B] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent text-accent-ink shadow-accent-soft">
              <Cloud className="w-4 h-4 stroke-[2.5]" />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.22em] text-accent">
                PASSWORDLESS • 6-DIGIT EMAIL CODE
              </p>
              <h2 className="font-display italic text-2xl font-black uppercase leading-none text-white">
                {step === 'CODE'
                  ? 'ENTER 6-DIGIT CODE'
                  : mode === 'signin'
                  ? 'EXISTING USER SIGN IN'
                  : 'CREATE NEW ACCOUNT'}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white hover:bg-white/15"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {/* Separated Mode Tabs (Existing Sign In vs New User) */}
          {step === 'EMAIL' && (
            <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-white/10 bg-[#0B0B0F] p-1">
              <button
                type="button"
                onClick={() => switchMode('signin')}
                className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-black uppercase tracking-wider transition ${
                  mode === 'signin'
                    ? 'bg-accent text-accent-ink shadow-accent-soft'
                    : 'text-[#8E8E98] hover:text-white'
                }`}
              >
                <LogIn className="w-3.5 h-3.5" />
                Existing Sign In
              </button>
              <button
                type="button"
                onClick={() => switchMode('signup')}
                className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-black uppercase tracking-wider transition ${
                  mode === 'signup'
                    ? 'bg-accent text-accent-ink shadow-accent-soft'
                    : 'text-[#8E8E98] hover:text-white'
                }`}
              >
                <UserPlus className="w-3.5 h-3.5" />
                New User
              </button>
            </div>
          )}

          {!backendReady && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-accent/35 bg-accent/10 px-3.5 py-3 text-xs text-white/90">
              <AlertTriangle className="w-4 h-4 shrink-0 text-accent mt-0.5" />
              <div className="space-y-0.5">
                <p className="font-black uppercase text-[10px] tracking-wider text-accent">
                  CLOUD SETUP IN PROGRESS
                </p>
                <p className="text-[11px] text-[#C4C4CC] leading-snug">
                  {!cloudConfigured.db
                    ? 'Cloudflare D1 database binding (DB) is pending activation on plateclock.org.'
                    : 'Email delivery key (RESEND_API_KEY) is pending activation on plateclock.org.'}{' '}
                  Your data stays saved safely on this device in the meantime.
                </p>
              </div>
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-[#FF2A3C]/50 bg-[#241016] px-3.5 py-2.5 text-xs font-bold text-[#FF6B6B] space-y-2">
              <p>{error}</p>
              {errorCode === 'ACCOUNT_NOT_FOUND' && (
                <button
                  type="button"
                  onClick={() => switchMode('signup')}
                  className="inline-flex items-center gap-1 rounded-lg bg-accent px-2.5 py-1 text-[11px] font-black uppercase text-accent-ink"
                >
                  Create New User Account →
                </button>
              )}
              {errorCode === 'ACCOUNT_EXISTS' && (
                <button
                  type="button"
                  onClick={() => switchMode('signin')}
                  className="inline-flex items-center gap-1 rounded-lg bg-accent px-2.5 py-1 text-[11px] font-black uppercase text-accent-ink"
                >
                  Switch to Existing Sign In →
                </button>
              )}
            </div>
          )}

          {info && (
            <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2.5 text-xs font-bold text-emerald-300">
              {info}
            </div>
          )}

          {step === 'EMAIL' ? (
            <form onSubmit={handleSendCode} className="space-y-4">
              {mode === 'signin' ? (
                <p className="text-xs leading-relaxed text-[#A1A1AA]">
                  Welcome back. Enter your email and we&apos;ll send a quick 6-digit code to pull
                  your saved Workout Plan &amp; History onto this device.
                </p>
              ) : (
                <p className="text-xs leading-relaxed text-[#A1A1AA]">
                  New to PlateClock? Verify your email with a 6-digit code to save your Workout Plan
                  &amp; History in the cloud across your phone and computer.
                </p>
              )}

              <div>
                <label className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#8E8E98]">
                  EMAIL ADDRESS
                </label>
                <div className="relative mt-1.5">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-accent" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => {
                      const val = e.target.value;
                      setEmail(val);
                      if (mode === 'signup' && !usernameTouched) {
                        const derived = baseFromEmail(val);
                        if (derived) {
                          setHandleBase(derived);
                        } else if (!val.trim()) {
                          setHandleBase('');
                        }
                      }
                    }}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-white/12 bg-[#16161E] py-3 pl-9 pr-3 text-sm font-bold text-white placeholder:text-[#5C5C68] focus:border-accent focus:outline-none"
                  />
                </div>
              </div>

              {mode === 'signup' && (
                <>
                  <div>
                    <div className="flex items-center justify-between">
                      <label className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#8E8E98]">
                        USERNAME (NAME + _ + 3 DIGITS)
                      </label>
                      <button
                        type="button"
                        onClick={() => setHandleDigits(randomThreeDigits())}
                        className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase text-accent hover:underline"
                        title="Roll a new 3-digit tag"
                      >
                        <Dices className="w-3 h-3" />
                        Roll #
                      </button>
                    </div>
                    <div className="mt-1.5 flex items-center gap-1.5">
                      <div className="relative flex-1 min-w-0">
                        <User className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-accent" />
                        <input
                          type="text"
                          value={handleBase}
                          onChange={(e) => {
                            setUsernameTouched(true);
                            setHandleBase(sanitizeHandleBase(e.target.value));
                          }}
                          placeholder="name"
                          maxLength={18}
                          className="w-full rounded-xl border border-white/12 bg-[#16161E] py-3 pl-9 pr-3 font-mono-num text-sm font-bold text-white placeholder:text-[#5C5C68] focus:border-accent focus:outline-none"
                        />
                      </div>
                      <span
                        className="select-none px-1 font-mono-num text-lg font-black text-accent"
                        aria-hidden="true"
                      >
                        _
                      </span>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={handleDigits}
                        onChange={(e) => setHandleDigits(sanitizeDigits(e.target.value))}
                        placeholder="001"
                        maxLength={3}
                        aria-label="3-digit tag number"
                        className="w-[74px] shrink-0 rounded-xl border border-accent/35 bg-[#16161E] py-3 px-2 text-center font-mono-num text-sm font-black tracking-widest text-accent placeholder:text-[#5C5C68] focus:border-accent focus:outline-none"
                      />
                    </div>
                    <p className="mt-1 text-[10px] text-[#7A7A86]">
                      Your tag:{' '}
                      <span className="font-mono-num font-bold text-white/90">
                        @{handleBase || 'name'}_{handleDigits.padEnd(3, '#')}
                      </span>{' '}
                      (3 numbers required)
                    </p>
                  </div>

                  {/* Mandatory Data Disclosure Consent (New Users Only) */}
                  <div className="rounded-2xl border border-white/10 bg-[#14141B] p-3.5">
                    <label className="flex items-start gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={consentAccepted}
                        onChange={(e) => setConsentAccepted(e.target.checked)}
                        className="mt-0.5 h-4 w-4 shrink-0 rounded accent-[var(--studio-accent)]"
                      />
                      <span className="text-[11px] leading-snug text-[#C4C4CC]">
                        I agree to store my email, workout plan, optional body stats, and session
                        history securely in PlateClock cloud sync, and acknowledge the{' '}
                        <button
                          type="button"
                          onClick={onOpenDisclosure}
                          className="font-bold text-accent underline underline-offset-2"
                        >
                          Data Disclosure &amp; Privacy Policy
                        </button>
                        . We never sell your data.
                      </span>
                    </label>
                  </div>
                </>
              )}

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-accent py-3.5 font-display text-xl font-black uppercase tracking-wider text-accent-ink shadow-accent-soft disabled:opacity-45 active:scale-95"
              >
                <Mail className="w-4 h-4" />
                {loading
                  ? 'Sending Code...'
                  : mode === 'signin'
                  ? 'Email Me a Sign-In Code'
                  : 'Create Account & Send Code'}
              </button>

              {mode === 'signin' && (
                <p className="text-center text-[11px] text-[#7A7A86]">
                  First time here?{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('signup')}
                    className="font-bold text-accent hover:underline"
                  >
                    Create a New User account
                  </button>
                </p>
              )}
            </form>
          ) : (
            <form onSubmit={handleVerify} className="space-y-4">
              <div className="rounded-2xl border border-accent/30 bg-accent/8 p-4 text-center space-y-1.5">
                <ShieldCheck className="w-8 h-8 text-accent mx-auto" />
                <p className="text-xs font-bold text-white">
                  Enter the 6-digit code sent to <span className="text-accent">{email}</span>
                </p>
                <p className="text-[11px] text-[#A1A1AA]">
                  Check your inbox (and spam folder). Code expires in 15 minutes.
                </p>
              </div>

              <div>
                <label className="block text-center text-[10px] font-extrabold uppercase tracking-[0.22em] text-[#8E8E98]">
                  6-DIGIT VERIFICATION CODE
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="000000"
                  className="mt-2 w-full rounded-2xl border border-accent/50 bg-[#0B0B0F] py-4 text-center font-mono-num text-3xl font-black tracking-[0.35em] text-accent placeholder:text-white/15 focus:border-accent focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={loading || code.length !== 6}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-accent py-3.5 font-display text-xl font-black uppercase tracking-wider text-accent-ink shadow-accent-soft disabled:opacity-40 active:scale-95"
              >
                <Check className="w-5 h-5 stroke-[3]" />
                {loading
                  ? 'Verifying...'
                  : mode === 'signin'
                  ? 'Sign In & Load My Plan'
                  : 'Verify & Activate Account'}
              </button>

              <div className="flex items-center justify-between pt-1 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setStep('EMAIL');
                    setCode('');
                    setError(null);
                    setErrorCode(null);
                  }}
                  className="font-bold text-[#8E8E98] hover:text-white"
                >
                  ← Change Email
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleResend}
                  className="inline-flex items-center gap-1 font-bold text-accent hover:underline disabled:opacity-45"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Resend Code
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
