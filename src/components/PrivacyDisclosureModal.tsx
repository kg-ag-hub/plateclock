import { Database, Lock, ShieldCheck, Trash2, X } from 'lucide-react';

interface PrivacyDisclosureModalProps {
  onClose: () => void;
}

export const DISCLOSURE_VERSION = '2026-12-13';

export function PrivacyDisclosureModal({ onClose }: PrivacyDisclosureModalProps) {
  return (
    <div className="fixed inset-0 z-[95] flex items-end sm:items-center justify-center bg-black/85 backdrop-blur-sm">
      <div className="flex max-h-[90dvh] w-full max-w-[560px] flex-col rounded-t-3xl sm:rounded-3xl border border-accent/40 bg-[#101015] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 bg-[#14141B] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent text-accent-ink">
              <ShieldCheck className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.22em] text-accent">
                PLAIN-ENGLISH DATA DISCLOSURE
              </p>
              <h2 className="font-display italic text-2xl font-black uppercase leading-none text-white">
                PRIVACY &amp; YOUR DATA
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white hover:bg-white/15"
            aria-label="Close disclosure"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4 text-xs leading-relaxed text-[#C4C4CC]">
          <p className="text-white/90">
            PlateClock is built with a <strong className="text-accent">zero-BS privacy promise</strong>.
            Here is exactly what we collect, why we collect it, and how you stay in full control.
          </p>

          <div className="rounded-2xl border border-white/10 bg-[#15151C] p-4 space-y-2">
            <div className="flex items-center gap-2 text-[11px] font-black uppercase tracking-wider text-accent">
              <Database className="w-4 h-4" />
              1. What Information We Store
            </div>
            <ul className="list-disc pl-4 space-y-1">
              <li>
                <strong className="text-white">Account Info:</strong> Your email address (verified by
                a one-time 6-digit login code — no passwords stored) and your chosen `@username`.
              </li>
              <li>
                <strong className="text-white">Workout Data:</strong> Your weekly workout plan,
                exercise order, sets, weights, rest intervals, custom exercises, effort ratings
                (`Easy`/`Medium`/`Challenging`), and completed session history.
              </li>
              <li>
                <strong className="text-white">Optional Body Context:</strong> First name, body
                weight, height, and gender (all optional) — used strictly to calculate bodyweight
                percentage loads (e.g., Pull-Ups, Squats, Crunches) and rough calorie estimates.
              </li>
            </ul>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#15151C] p-4 space-y-2">
            <div className="flex items-center gap-2 text-[11px] font-black uppercase tracking-wider text-accent">
              <Lock className="w-4 h-4" />
              2. Where It Lives &amp; What We Never Do
            </div>
            <ul className="list-disc pl-4 space-y-1">
              <li>
                <strong className="text-white">Local + Cloud Sync:</strong> Data saves on your
                device (`localStorage`) for offline garage-gym reliability and syncs over HTTPS to
                our Cloudflare D1 database when you are signed in so you can switch between phone
                and computer seamlessly.
              </li>
              <li>
                <strong className="text-white">Zero Selling or Ad Trackers:</strong> We never sell,
                rent, or share your email, body stats, or workout logs with advertisers or data
                brokers.
              </li>
              <li>
                <strong className="text-white">Optional AI Coach Key:</strong> If you add your own
                Gemini API key in Settings, it stays only on your device and is stripped before
                cloud sync.
              </li>
            </ul>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#15151C] p-4 space-y-2">
            <div className="flex items-center gap-2 text-[11px] font-black uppercase tracking-wider text-accent">
              <Trash2 className="w-4 h-4" />
              3. Your Controls &amp; Fitness Disclaimer
            </div>
            <ul className="list-disc pl-4 space-y-1">
              <li>
                <strong className="text-white">Export or Delete Anytime:</strong> Download a full
                JSON backup or permanently delete your cloud account &amp; all synced records from
                Settings at any time.
              </li>
              <li>
                <strong className="text-white">Not Medical Advice:</strong> PlateClock, its calorie
                estimates, bodyweight percentages, and AI Coach suggestions are for general fitness
                tracking only — consult a qualified physician before starting any new training
                program.
              </li>
            </ul>
          </div>

          <p className="text-[10px] text-[#7A7A86]">
            Effective version: {DISCLOSURE_VERSION} • Questions? Contact support@plateclock.org
          </p>
        </div>

        <div className="border-t border-white/10 bg-[#0D0D11] px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-2xl bg-accent py-3 font-display text-xl font-black uppercase tracking-wider text-accent-ink active:scale-95"
          >
            Got It
          </button>
        </div>
      </div>
    </div>
  );
}
