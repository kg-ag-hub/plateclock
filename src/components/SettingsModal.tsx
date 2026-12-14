import { AlertTriangle, Camera, Check, CheckCircle2, Cloud, Database, Dices, Download, Eye, KeyRound, LogIn, LogOut, Megaphone, Palette, RefreshCw, RotateCcw, ShieldCheck, SlidersHorizontal, Smartphone, Upload, User, UserPlus, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { CloudUser } from '../lib/cloudSync';
import { ACCENT_THEMES } from '../lib/theme';
import type { AppSettings } from '../types';
import { AthleteAvatar, AVATAR_PRESETS, compressAvatarFile, EvolvingPhysiqueSvg, isFighterPreset, resolveAvatarGender } from './AthleteAvatar';
import type { AuthMode } from './AuthModal';

interface SettingsModalProps {
  settings: AppSettings;
  sessionsCount: number;
  vaultRecoverableCount: number;
  cloudUser: CloudUser | null;
  cloudSyncStatus: 'idle' | 'syncing' | 'synced' | 'error';
  canInstallNative: boolean;
  isInstalledApp: boolean;
  onInstallApp: () => Promise<boolean>;
  onOpenAuth: (mode: AuthMode) => void;
  onSyncNow: () => void;
  onSignOut: () => void;
  onDeleteCloudAccount: () => Promise<void>;
  onOpenDisclosure: () => void;
  onOpenSponsors: () => void;
  onUpdate: (next: AppSettings) => void;
  onExportBackup: () => void;
  onImportBackup: (rawJson: string) => boolean;
  onLoadDemoHistory: () => void;
  onRestoreHistoryVault: () => void;
  onResetXpKeepPlan: () => void;
  onResetPlanKeepHistory: () => void;
  onFactoryReset: () => void;
  onLaunchSetupWizard: () => void;
  onPreviewSetupWizard: () => void;
  onClose: () => void;
}

export function SettingsModal({
  settings,
  sessionsCount,
  vaultRecoverableCount,
  cloudUser,
  cloudSyncStatus,
  canInstallNative,
  isInstalledApp,
  onInstallApp,
  onOpenAuth,
  onSyncNow,
  onSignOut,
  onDeleteCloudAccount,
  onOpenDisclosure,
  onOpenSponsors,
  onUpdate,
  onExportBackup,
  onImportBackup,
  onLoadDemoHistory,
  onRestoreHistoryVault,
  onResetXpKeepPlan,
  onResetPlanKeepHistory,
  onFactoryReset,
  onLaunchSetupWizard,
  onPreviewSetupWizard,
  onClose,
}: SettingsModalProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const [confirmPlanReset, setConfirmPlanReset] = useState(false);
  const [confirmXpReset, setConfirmXpReset] = useState(false);
  const [confirmWipe, setConfirmWipe] = useState(false);
  const [confirmCloudDelete, setConfirmCloudDelete] = useState(false);
  const [showInstallSteps, setShowInstallSteps] = useState(false);
  const [bodyWeightDraft, setBodyWeightDraft] = useState<string>(
    settings.bodyWeight > 0 ? String(settings.bodyWeight) : ''
  );
  const [heightFeetDraft, setHeightFeetDraft] = useState<string>(
    settings.heightFeet ? String(settings.heightFeet) : ''
  );
  const [heightInchesDraft, setHeightInchesDraft] = useState<string>(
    settings.heightInches !== undefined ? String(settings.heightInches) : ''
  );
  const [heightCmDraft, setHeightCmDraft] = useState<string>(
    settings.heightCm ? String(settings.heightCm) : ''
  );

  // Split username into editable base + locked "_" + required 3-digit tag
  const parseSplitHandle = (raw: string) => {
    const clean = (raw || '').toLowerCase().replace(/^@+/, '');
    const m = clean.match(/^([a-z0-9_-]+?)_(\d{3})$/);
    if (m) {
      return {
        base: m[1].replace(/[^a-z0-9-]/g, '').slice(0, 18),
        digits: m[2],
      };
    }
    return {
      base: clean.replace(/_+\d*$/, '').replace(/[^a-z0-9-]/g, '').slice(0, 18),
      digits: String(Math.floor(100 + Math.random() * 900)),
    };
  };
  const [handleBaseDraft, setHandleBaseDraft] = useState<string>(
    () => parseSplitHandle(settings.userId).base
  );
  const [handleDigitsDraft, setHandleDigitsDraft] = useState<string>(
    () => parseSplitHandle(settings.userId).digits
  );

  const avatarGender = resolveAvatarGender(settings.avatarGender, settings.gender);

  useEffect(() => {
    const parsedDraft = parseFloat(bodyWeightDraft);
    const current = settings.bodyWeight > 0 ? settings.bodyWeight : 0;
    if (
      (current === 0 && bodyWeightDraft.trim() !== '') ||
      (current > 0 && parsedDraft !== current)
    ) {
      setBodyWeightDraft(current > 0 ? String(current) : '');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.bodyWeight]);

  useEffect(() => {
    if (settings.heightFeet && String(settings.heightFeet) !== heightFeetDraft) {
      setHeightFeetDraft(String(settings.heightFeet));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.heightFeet]);

  useEffect(() => {
    if (
      settings.heightInches !== undefined &&
      String(settings.heightInches) !== heightInchesDraft
    ) {
      setHeightInchesDraft(String(settings.heightInches));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.heightInches]);

  useEffect(() => {
    if (settings.heightCm && String(settings.heightCm) !== heightCmDraft) {
      setHeightCmDraft(String(settings.heightCm));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.heightCm]);

  useEffect(() => {
    const combined =
      handleBaseDraft.length >= 2 && /^\d{3}$/.test(handleDigitsDraft)
        ? `${handleBaseDraft}_${handleDigitsDraft}`
        : '';
    if (settings.userId && settings.userId !== combined) {
      const next = parseSplitHandle(settings.userId);
      setHandleBaseDraft(next.base);
      setHandleDigitsDraft(next.digits);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.userId]);

  const commitSplitHandle = (nextBase: string, nextDigits: string) => {
    if (nextBase.length >= 2 && /^\d{3}$/.test(nextDigits)) {
      onUpdate({ ...settings, userId: `${nextBase}_${nextDigits}` });
    }
  };

  const toggle = (key: keyof AppSettings) => {
    onUpdate({ ...settings, [key]: !settings[key] });
  };

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const ok = onImportBackup(text);
    setImportStatus(ok ? 'Backup restored successfully!' : 'Invalid backup JSON file.');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/85 backdrop-blur-sm">
      <div className="max-h-[90dvh] w-full max-w-[480px] md:max-w-[560px] overflow-y-auto rounded-t-3xl sm:rounded-3xl border border-white/15 bg-[#111115] shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-accent">
              STUDIO PREFERENCES
            </p>
            <h2 className="font-display italic text-2xl font-black text-white">
              PlateClock SETTINGS
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Cloud Account & Email Verification Sync Card */}
          <div className="rounded-2xl border border-accent/35 bg-[#161510] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-accent">
                {cloudUser ? <CheckCircle2 className="w-4 h-4" /> : <Cloud className="w-4 h-4" />}
                CLOUD ACCOUNT &amp; SYNC
              </div>
              <span
                className={`rounded px-2 py-0.5 text-[9px] font-black uppercase tracking-wider ${
                  cloudUser
                    ? 'bg-emerald-500/20 text-emerald-400'
                    : 'bg-white/10 text-[#8E8E98]'
                }`}
              >
                {cloudUser
                  ? cloudSyncStatus === 'syncing'
                    ? 'SYNCING...'
                    : 'VERIFIED • SYNCED'
                  : 'DEVICE ONLY'}
              </span>
            </div>

            {cloudUser ? (
              <div className="space-y-2.5">
                <div className="rounded-xl bg-[#0B0B0F] px-3 py-2.5 border border-white/8">
                  <p className="text-xs font-extrabold text-white">{cloudUser.email}</p>
                  <p className="font-mono-num text-[11px] text-accent">@{cloudUser.username}</p>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={onSyncNow}
                    className="flex items-center justify-center gap-1.5 rounded-xl bg-accent/15 border border-accent/35 py-2 text-[11px] font-black uppercase text-accent active:scale-95"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Sync Now
                  </button>
                  <button
                    type="button"
                    onClick={onSignOut}
                    className="flex items-center justify-center gap-1.5 rounded-xl bg-white/8 py-2 text-[11px] font-extrabold uppercase text-white/85 active:scale-95"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Sign Out
                  </button>
                </div>
                {!confirmCloudDelete ? (
                  <button
                    type="button"
                    onClick={() => setConfirmCloudDelete(true)}
                    className="text-[10px] font-bold text-[#8E8E98] hover:text-[#FF6B6B]"
                  >
                    Delete Cloud Account &amp; Server Data…
                  </button>
                ) : (
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-[#FF2A3C]/50 bg-[#241016] px-3 py-2">
                    <span className="text-[11px] text-white/90">Delete cloud copy?</span>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => setConfirmCloudDelete(false)}
                        className="rounded-lg bg-white/10 px-2.5 py-1 text-[10px] font-bold text-white"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          setConfirmCloudDelete(false);
                          await onDeleteCloudAccount();
                        }}
                        className="rounded-lg bg-[#FF2A3C] px-2.5 py-1 text-[10px] font-black uppercase text-white"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-2.5">
                <p className="text-[11px] text-[#C4C4CC] leading-snug">
                  Verify your email with a 6-digit code to sync your Workout Plan and Session
                  History across your phone &amp; computer.
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenAuth('signin');
                    }}
                    className="flex items-center justify-center gap-1.5 rounded-xl bg-accent py-2.5 text-xs font-black uppercase tracking-wider text-accent-ink active:scale-95"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    Existing Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenAuth('signup');
                    }}
                    className="flex items-center justify-center gap-1.5 rounded-xl border border-accent/40 bg-accent/12 py-2.5 text-xs font-black uppercase tracking-wider text-accent active:scale-95"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    New User
                  </button>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={onOpenDisclosure}
              className="flex w-full items-center justify-between rounded-xl border border-white/10 bg-[#0E0E12] px-3 py-2 text-[11px] font-bold text-[#C4C4CC] hover:border-accent/40 hover:text-accent transition-colors"
            >
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-accent" />
                Data Disclosure &amp; Privacy Policy
              </span>
              <span className="text-[10px] font-black text-accent">READ →</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenSponsors();
              }}
              className="flex w-full items-center justify-between rounded-xl border border-white/10 bg-[#0E0E12] px-3 py-2 text-[11px] font-bold text-[#C4C4CC] hover:border-accent/40 hover:text-accent transition-colors"
            >
              <span className="inline-flex items-center gap-1.5">
                <Megaphone className="w-3.5 h-3.5 text-accent" />
                Partners &amp; Sponsors (100% Ad-Free Workouts)
              </span>
              <span className="text-[10px] font-black text-accent">VIEW →</span>
            </button>
          </div>

          {/* Install Phone / Desktop App Card (Always available when running in browser!) */}
          {!isInstalledApp && (
            <div className="rounded-2xl border border-accent/35 bg-[#14141C] p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-accent">
                  <Smartphone className="w-4 h-4" />
                  INSTALL PLATECLOCK APP
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    if (canInstallNative) {
                      await onInstallApp();
                    } else {
                      setShowInstallSteps((prev) => !prev);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-accent-ink active:scale-95"
                >
                  <Download className="w-3.5 h-3.5" />
                  {canInstallNative ? 'Install Now' : showInstallSteps ? 'Hide Steps' : 'How to Install'}
                </button>
              </div>
              <p className="text-[11px] text-[#C4C4CC] leading-snug">
                Add PlateClock to your home screen for full-screen gym mode, louder rest timer alerts &amp; instant 1-tap launch — your logged-in account stays synced automatically.
              </p>
              {(showInstallSteps || !canInstallNative) && (
                <div className="rounded-xl border border-white/8 bg-[#0B0B10] p-3 text-[11px] text-[#C4C4CC] space-y-1">
                  <p>
                    <strong className="text-white">Android Chrome:</strong> Tap <strong className="text-white">⋮</strong> → <strong className="text-white">Install app</strong> (or Add to Home screen).
                  </p>
                  <p>
                    <strong className="text-white">iPhone Safari:</strong> Tap <strong className="text-white">Share ↑</strong> → <strong className="text-white">Add to Home Screen</strong>.
                  </p>
                  <p>
                    <strong className="text-white">Desktop Chrome / Edge:</strong> Click the <strong className="text-white">Install icon</strong> in the right side of the URL bar.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Quick Re-Run Setup Wizard + Safe Preview Mode */}
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onLaunchSetupWizard();
              }}
              className="flex w-full items-center justify-between rounded-2xl border border-accent/45 bg-accent/10 px-4 py-3.5 text-left active:scale-[0.99]"
            >
              <div className="flex items-center gap-3">
                <SlidersHorizontal className="w-5 h-5 text-accent" />
                <div>
                  <p className="text-xs font-black uppercase tracking-wider text-accent">
                    QUICK PLAN WIZARD (2 STEPS)
                  </p>
                  <p className="text-[11px] text-white/75">
                    Pick weekly days &amp; dropdown each day&apos;s workout
                  </p>
                </div>
              </div>
              <span className="text-xs font-black text-accent">OPEN →</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                onPreviewSetupWizard();
              }}
              className="flex w-full items-center justify-between rounded-2xl border border-sky-400/30 bg-sky-500/8 px-4 py-3 text-left active:scale-[0.99]"
            >
              <div className="flex items-center gap-3">
                <Eye className="w-4 h-4 text-sky-300" />
                <div>
                  <p className="text-[11px] font-black uppercase tracking-wider text-sky-200">
                    PREVIEW NEW-USER SETUP (SAFE TEST)
                  </p>
                  <p className="text-[11px] text-[#9A9AA6]">
                    Test the onboarding flow without touching your saved plan or account
                  </p>
                </div>
              </div>
              <span className="text-[10px] font-black text-sky-300">TEST →</span>
            </button>
          </div>

          {/* Athlete Profile Identity + PFP Avatar */}
          <div className="rounded-2xl border border-white/10 bg-[#17171E] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-accent">
                <User className="w-4 h-4" />
                ATHLETE PROFILE &amp; AVATAR
              </div>
              <span className="text-[10px] font-bold uppercase text-[#8E8E98]">
                {cloudUser ? 'CLOUD SYNCED' : 'LOCAL DEVICE'}
              </span>
            </div>

            {/* PFP Upload + Gamified Avatar Badges */}
            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-white/8 bg-[#0E0E12] p-3">
              <AthleteAvatar
                avatarUrl={settings.avatarUrl}
                avatarPreset={settings.avatarPreset}
                avatarGender={avatarGender}
                displayName={settings.displayName}
                userId={settings.userId}
                size="lg"
                showLevelBadge={false}
              />
              <div className="flex-1 min-w-[180px] space-y-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <div className="inline-flex rounded-lg border border-white/12 bg-[#14141C] p-0.5">
                    {(
                      [
                        { id: 'male', label: 'Male' },
                        { id: 'female', label: 'Female' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          onUpdate({ ...settings, avatarGender: opt.id })
                        }
                        className={`rounded-md px-2 py-1 text-[10px] font-black uppercase tracking-wider transition ${
                          avatarGender === opt.id
                            ? 'bg-accent text-accent-ink'
                            : 'text-[#8E8E98] hover:text-white'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => avatarInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-2.5 py-1.5 text-[10px] font-black uppercase tracking-wider text-accent-ink active:scale-95"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    Upload Photo
                  </button>
                  {settings.avatarUrl && (
                    <button
                      type="button"
                      onClick={() => onUpdate({ ...settings, avatarUrl: undefined })}
                      className="rounded-lg border border-white/12 bg-white/5 px-2 py-1.5 text-[10px] font-bold uppercase text-[#A1A1AA] hover:text-white"
                    >
                      Remove
                    </button>
                  )}
                  <input
                    ref={avatarInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      setAvatarError(null);
                      try {
                        const compressed = await compressAvatarFile(f);
                        onUpdate({ ...settings, avatarUrl: compressed });
                      } catch {
                        setAvatarError('Could not process that image.');
                      }
                      e.target.value = '';
                    }}
                  />
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdate({ ...settings, avatarUrl: undefined, avatarPreset: 'evolving' })
                    }
                    title="8-Bit Boxing Circuit Fighter (click your profile card to pick any unlocked fighter!)"
                    className={`flex h-7 w-7 overflow-hidden rounded-full border border-accent/60 transition ${
                      !settings.avatarUrl && isFighterPreset(settings.avatarPreset)
                        ? 'ring-2 ring-white scale-110'
                        : 'opacity-75 hover:opacity-100'
                    }`}
                  >
                    <EvolvingPhysiqueSvg tier={1} gender={avatarGender} />
                  </button>
                  {AVATAR_PRESETS.map((preset) => {
                    const Icon = preset.icon;
                    const active = !settings.avatarUrl && settings.avatarPreset === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() =>
                          onUpdate({ ...settings, avatarUrl: undefined, avatarPreset: preset.id })
                        }
                        title={preset.label}
                        className={`flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br ${preset.bg} ${preset.fg} transition ${
                          active ? 'ring-2 ring-white scale-110' : 'opacity-75 hover:opacity-100'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5 stroke-[2.5]" />
                      </button>
                    );
                  })}
                </div>
                {avatarError && <p className="text-[10px] text-[#FF6B6B]">{avatarError}</p>}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="col-span-2">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#8E8E98]">
                  EMAIL (ACCOUNT RECOVERY)
                </p>
                <input
                  type="email"
                  value={settings.email ?? ''}
                  onChange={(e) => onUpdate({ ...settings, email: e.target.value })}
                  placeholder="you@example.com"
                  className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#0E0E12] px-3 py-2 text-xs font-bold text-white focus:border-accent focus:outline-none"
                />
              </div>
              <div className="col-span-2">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#8E8E98]">
                  FIRST NAME
                </p>
                <input
                  type="text"
                  value={settings.displayName}
                  onChange={(e) => onUpdate({ ...settings, displayName: e.target.value })}
                  placeholder="Optional"
                  maxLength={32}
                  className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#0E0E12] px-3 py-2 text-xs font-bold text-white focus:border-accent focus:outline-none"
                />
              </div>
              <div className="col-span-2">
                <div className="flex items-center justify-between">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#8E8E98]">
                    USERNAME (NAME + _ + 3 DIGITS)
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      const nextDigits = String(Math.floor(100 + Math.random() * 900));
                      setHandleDigitsDraft(nextDigits);
                      commitSplitHandle(handleBaseDraft, nextDigits);
                    }}
                    className="inline-flex items-center gap-1 text-[10px] font-black uppercase text-accent hover:underline"
                    title="Roll a new 3-digit tag"
                  >
                    <Dices className="w-3 h-3" />
                    Roll #
                  </button>
                </div>
                <div className="mt-1.5 flex items-center gap-1.5">
                  <div className="relative flex-1 min-w-0">
                    <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 font-mono-num text-xs font-extrabold text-accent">
                      @
                    </span>
                    <input
                      type="text"
                      value={handleBaseDraft}
                      onChange={(e) => {
                        const cleanBase = e.target.value
                          .toLowerCase()
                          .replace(/^@+/, '')
                          .replace(/[^a-z0-9-]/g, '')
                          .slice(0, 18);
                        setHandleBaseDraft(cleanBase);
                        commitSplitHandle(cleanBase, handleDigitsDraft);
                      }}
                      placeholder="name"
                      maxLength={18}
                      className="w-full rounded-lg border border-white/10 bg-[#0E0E12] py-2 pl-6 pr-2.5 font-mono-num text-xs font-bold text-white focus:border-accent focus:outline-none"
                    />
                  </div>
                  <span
                    className="select-none px-0.5 font-mono-num text-base font-black text-accent"
                    aria-hidden="true"
                  >
                    _
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={handleDigitsDraft}
                    onChange={(e) => {
                      const cleanDigits = e.target.value.replace(/\D/g, '').slice(0, 3);
                      setHandleDigitsDraft(cleanDigits);
                      commitSplitHandle(handleBaseDraft, cleanDigits);
                    }}
                    onBlur={() => {
                      if (!/^\d{3}$/.test(handleDigitsDraft)) {
                        const fallback = parseSplitHandle(settings.userId).digits;
                        setHandleDigitsDraft(fallback);
                      }
                    }}
                    placeholder="001"
                    maxLength={3}
                    aria-label="3-digit username tag"
                    className="w-[62px] shrink-0 rounded-lg border border-accent/35 bg-[#0E0E12] py-2 px-1.5 text-center font-mono-num text-xs font-black tracking-widest text-accent focus:border-accent focus:outline-none"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Studio Accent Color Picker */}
          <div className="rounded-2xl border border-white/10 bg-[#17171E] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-accent">
                <Palette className="w-4 h-4" />
                STUDIO ACCENT COLOR
              </div>
              <span className="text-[10px] font-bold uppercase text-[#8E8E98]">
                {ACCENT_THEMES.find((t) => t.id === settings.accentTheme)?.name ?? 'Solar Gold'}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {ACCENT_THEMES.map((theme) => {
                const selected = settings.accentTheme === theme.id;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => onUpdate({ ...settings, accentTheme: theme.id })}
                    className={`flex items-center gap-2 rounded-xl border px-2.5 py-2 text-left transition-all active:scale-95 ${
                      selected
                        ? 'border-white bg-white/12 text-white'
                        : 'border-white/8 bg-[#101015] text-white/75 hover:border-white/25'
                    }`}
                  >
                    <span
                      className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full"
                      style={{ backgroundColor: theme.swatch, color: theme.ink }}
                    >
                      {selected && <Check className="w-3 h-3 stroke-[3.2]" />}
                    </span>
                    <span className="truncate text-[11px] font-extrabold">{theme.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Body Weight & Height */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-white/10 bg-[#17171E] p-3">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#8E8E98]">
                BODY WEIGHT ({settings.unit})
              </p>
              <input
                type="text"
                inputMode="decimal"
                value={bodyWeightDraft}
                placeholder={settings.unit === 'kg' ? 'e.g. 68' : 'e.g. 150'}
                onChange={(e) => {
                  const cleaned = e.target.value.replace(/[^0-9.]/g, '').slice(0, 6);
                  setBodyWeightDraft(cleaned);
                  if (cleaned === '') return;
                  const parsed = Math.round(parseFloat(cleaned));
                  if (Number.isFinite(parsed) && parsed >= 30 && parsed <= 600) {
                    onUpdate({ ...settings, bodyWeight: parsed });
                  }
                }}
                onBlur={() => {
                  const trimmed = bodyWeightDraft.trim();
                  if (!trimmed) {
                    onUpdate({ ...settings, bodyWeight: 0 });
                    setBodyWeightDraft('');
                    return;
                  }
                  const parsed = Math.round(parseFloat(trimmed));
                  if (!Number.isFinite(parsed) || parsed <= 0) {
                    const fallback = settings.bodyWeight > 0 ? settings.bodyWeight : 0;
                    setBodyWeightDraft(fallback > 0 ? String(fallback) : '');
                    return;
                  }
                  const clamped = Math.min(600, Math.max(30, parsed));
                  setBodyWeightDraft(String(clamped));
                  if (clamped !== settings.bodyWeight) {
                    onUpdate({ ...settings, bodyWeight: clamped });
                  }
                }}
                className="mt-2 w-full rounded-lg border border-white/10 bg-[#0E0E12] px-3 py-2 text-center font-mono-num text-sm font-extrabold text-white placeholder:text-[#5C5C68] focus:border-accent focus:outline-none"
              />
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#17171E] p-3">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#8E8E98]">
                HEIGHT ({settings.unit === 'kg' ? 'cm' : 'ft / in'})
              </p>
              {settings.unit === 'kg' ? (
                <input
                  type="text"
                  inputMode="numeric"
                  value={heightCmDraft}
                  placeholder="e.g. 175"
                  onChange={(e) => {
                    const cleaned = e.target.value.replace(/\D/g, '').slice(0, 3);
                    setHeightCmDraft(cleaned);
                    if (!cleaned) return;
                    const cm = parseInt(cleaned, 10);
                    if (cm >= 90 && cm <= 250) {
                      const totalInches = Math.round(cm / 2.54);
                      onUpdate({
                        ...settings,
                        heightCm: cm,
                        heightFeet: Math.floor(totalInches / 12),
                        heightInches: totalInches % 12,
                      });
                    }
                  }}
                  onBlur={() => {
                    const trimmed = heightCmDraft.trim();
                    if (!trimmed) return;
                    const cm = parseInt(trimmed, 10);
                    if (!Number.isFinite(cm)) return;
                    const clamped = Math.min(250, Math.max(90, cm));
                    setHeightCmDraft(String(clamped));
                    const totalInches = Math.round(clamped / 2.54);
                    onUpdate({
                      ...settings,
                      heightCm: clamped,
                      heightFeet: Math.floor(totalInches / 12),
                      heightInches: totalInches % 12,
                    });
                  }}
                  className="mt-2 w-full rounded-lg border border-white/10 bg-[#0E0E12] px-3 py-2 text-center font-mono-num text-sm font-extrabold text-white placeholder:text-[#5C5C68] focus:border-accent focus:outline-none"
                />
              ) : (
                <div className="mt-2 grid grid-cols-2 gap-1.5">
                  <div className="relative">
                    <input
                      type="text"
                      inputMode="numeric"
                      value={heightFeetDraft}
                      placeholder="5"
                      maxLength={1}
                      aria-label="Height feet"
                      onChange={(e) => {
                        const cleaned = e.target.value.replace(/\D/g, '').slice(0, 1);
                        setHeightFeetDraft(cleaned);
                        if (!cleaned) return;
                        const ft = parseInt(cleaned, 10);
                        if (ft >= 3 && ft <= 8) {
                          const inc = settings.heightInches ?? 0;
                          onUpdate({
                            ...settings,
                            heightFeet: ft,
                            heightCm: Math.round((ft * 12 + inc) * 2.54),
                          });
                        }
                      }}
                      onBlur={() => {
                        const trimmed = heightFeetDraft.trim();
                        if (!trimmed) return;
                        const ft = Math.min(8, Math.max(3, parseInt(trimmed, 10) || 5));
                        setHeightFeetDraft(String(ft));
                        const inc = settings.heightInches ?? 0;
                        onUpdate({
                          ...settings,
                          heightFeet: ft,
                          heightCm: Math.round((ft * 12 + inc) * 2.54),
                        });
                      }}
                      className="w-full rounded-lg border border-white/10 bg-[#0E0E12] py-2 pl-2 pr-6 text-center font-mono-num text-sm font-extrabold text-white placeholder:text-[#5C5C68] focus:border-accent focus:outline-none"
                    />
                    <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[10px] font-black text-[#7A7A86]">
                      ft
                    </span>
                  </div>
                  <div className="relative">
                    <input
                      type="text"
                      inputMode="numeric"
                      value={heightInchesDraft}
                      placeholder="8"
                      maxLength={2}
                      aria-label="Height inches"
                      onChange={(e) => {
                        const cleaned = e.target.value.replace(/\D/g, '').slice(0, 2);
                        setHeightInchesDraft(cleaned);
                        if (!cleaned) return;
                        const inc = parseInt(cleaned, 10);
                        if (inc >= 0 && inc <= 11) {
                          const ft = settings.heightFeet || 5;
                          onUpdate({
                            ...settings,
                            heightInches: inc,
                            heightCm: Math.round((ft * 12 + inc) * 2.54),
                          });
                        }
                      }}
                      onBlur={() => {
                        const trimmed = heightInchesDraft.trim();
                        if (!trimmed) return;
                        const inc = Math.min(11, Math.max(0, parseInt(trimmed, 10) || 0));
                        setHeightInchesDraft(String(inc));
                        const ft = settings.heightFeet || 5;
                        onUpdate({
                          ...settings,
                          heightInches: inc,
                          heightCm: Math.round((ft * 12 + inc) * 2.54),
                        });
                      }}
                      className="w-full rounded-lg border border-white/10 bg-[#0E0E12] py-2 pl-2 pr-6 text-center font-mono-num text-sm font-extrabold text-white placeholder:text-[#5C5C68] focus:border-accent focus:outline-none"
                    />
                    <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[10px] font-black text-[#7A7A86]">
                      in
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Weekly Goal Days */}
          <div className="rounded-2xl border border-white/10 bg-[#17171E] p-3 flex items-center justify-between gap-3">
            <div>
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#8E8E98]">
                WEEKLY GOAL DAYS
              </p>
              <p className="text-[11px] text-[#7A7A86]">Target sessions per week</p>
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() =>
                  onUpdate({
                    ...settings,
                    weeklyGoalDays: Math.max(1, (settings.weeklyGoalDays || 4) - 1),
                  })
                }
                className="h-9 w-9 rounded-lg bg-white/10 text-sm font-black"
              >
                -
              </button>
              <span className="min-w-[36px] text-center font-display text-2xl font-black text-accent">
                {settings.weeklyGoalDays || 4}d
              </span>
              <button
                type="button"
                onClick={() =>
                  onUpdate({
                    ...settings,
                    weeklyGoalDays: Math.min(7, (settings.weeklyGoalDays || 4) + 1),
                  })
                }
                className="h-9 w-9 rounded-lg bg-white/10 text-sm font-black"
              >
                +
              </button>
            </div>
          </div>

          {/* Weight Unit & Default Rest */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-white/10 bg-[#17171E] p-3">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#8E8E98]">
                WEIGHT UNIT
              </p>
              <div className="mt-2 grid grid-cols-2 gap-1.5">
                {(['lbs', 'kg'] as const).map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => onUpdate({ ...settings, unit: u })}
                    className={`rounded-lg py-2 text-xs font-black uppercase ${
                      settings.unit === u
                        ? 'bg-accent text-accent-ink'
                        : 'bg-white/5 text-[#8E8E98]'
                    }`}
                  >
                    {u}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#17171E] p-3">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#8E8E98]">
                DEFAULT REST
              </p>
              <div className="mt-2 grid grid-cols-3 gap-1">
                {[60, 90, 120].map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => onUpdate({ ...settings, defaultRestSeconds: sec })}
                    className={`rounded-lg py-2 text-xs font-black ${
                      settings.defaultRestSeconds === sec
                        ? 'bg-accent text-accent-ink'
                        : 'bg-white/5 text-[#8E8E98]'
                    }`}
                  >
                    {sec}s
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Toggles */}
          <div className="rounded-2xl border border-white/10 bg-[#17171E] divide-y divide-white/8">
            {(
              [
                {
                  key: 'autoStartRestTimer',
                  title: 'Auto-Start Rest Clock',
                  desc: 'Launch countdown right when you confirm a set',
                },
                {
                  key: 'soundEnabled',
                  title: 'Studio Audio Cues',
                  desc: 'Synthesized lock tone + 3-2-1-GO countdown beeps',
                },
                {
                  key: 'hapticsEnabled',
                  title: 'Android Haptic Pulses',
                  desc: 'Vibrate on set lock and countdown finish',
                },
              ] as const
            ).map((item) => (
              <div key={item.key} className="flex items-center justify-between gap-3 px-4 py-3.5">
                <div>
                  <p className="text-sm font-bold text-white">{item.title}</p>
                  <p className="text-[11px] text-[#8E8E98]">{item.desc}</p>
                </div>
                <button
                  type="button"
                  onClick={() => toggle(item.key)}
                  className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
                    settings[item.key] ? 'bg-accent' : 'bg-white/15'
                  }`}
                >
                  <span
                    className={`absolute top-1 h-5 w-5 rounded-full bg-[#09090B] transition-transform ${
                      settings[item.key] ? 'left-6' : 'left-1'
                    }`}
                  />
                </button>
              </div>
            ))}
            <div className="flex items-center justify-between gap-3 px-4 py-3.5">
              <div>
                <p className="text-sm font-bold text-white">Show on Circuit Leaderboard</p>
                <p className="text-[11px] text-[#8E8E98]">
                  Display your public @username &amp; XP rank (emails are never shown)
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onUpdate({
                    ...settings,
                    hideFromLeaderboard: !settings.hideFromLeaderboard,
                  })
                }
                className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
                  !settings.hideFromLeaderboard ? 'bg-accent' : 'bg-white/15'
                }`}
              >
                <span
                  className={`absolute top-1 h-5 w-5 rounded-full bg-[#09090B] transition-transform ${
                    !settings.hideFromLeaderboard ? 'left-6' : 'left-1'
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Optional Gemini API Key */}
          <div className="rounded-2xl border border-white/10 bg-[#17171E] p-4 space-y-2">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-accent">
              <KeyRound className="w-4 h-4" />
              Optional Gemini AI Coach Key
            </div>
            <p className="text-[11px] text-[#8E8E98] leading-relaxed">
              Built-in progressive overload nudges work 100% offline. Add a Gemini API key (stored only on your device) to unlock live conversational Gemini 2.5 Flash coaching in the AI Coach tab.
            </p>
            <input
              type="password"
              value={settings.geminiApiKey}
              onChange={(e) => onUpdate({ ...settings, geminiApiKey: e.target.value })}
              placeholder="AIza... (optional)"
              className="w-full rounded-xl border border-white/10 bg-[#0E0E12] px-3 py-2.5 font-mono-num text-xs text-white focus:border-accent focus:outline-none"
            />
          </div>

          {/* Save Backup & Safe Reset */}
          <div className="space-y-2.5">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#8E8E98]">
              HISTORY PROTECTION, BACKUP &amp; RESET
            </p>

            {/* Always-Safe History Banner */}
            <div className="flex items-start justify-between gap-2.5 rounded-2xl border border-accent/30 bg-accent/8 px-3.5 py-3">
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 shrink-0 text-accent mt-0.5" />
                <div>
                  <p className="text-[11px] font-black uppercase tracking-wider text-accent">
                    WORKOUT HISTORY PROTECTED ({sessionsCount} SESSIONS)
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#C4C4CC] leading-snug">
                    Editing, deleting, or resetting your workout plan never deletes your past sessions, PRs, XP, or badges.
                  </p>
                </div>
              </div>
            </div>

            {vaultRecoverableCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  onRestoreHistoryVault();
                  setImportStatus(`Restored ${vaultRecoverableCount} archived sessions from History Vault!`);
                }}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-accent/50 bg-accent/15 py-2.5 text-xs font-black uppercase tracking-wider text-accent active:scale-95"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Restore {vaultRecoverableCount} Archived Session{vaultRecoverableCount === 1 ? '' : 's'}
              </button>
            )}

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onExportBackup}
                className="flex items-center justify-center gap-2 rounded-xl border border-accent/35 bg-accent/10 py-3 text-xs font-extrabold uppercase text-accent active:scale-95"
              >
                <Download className="w-4 h-4" />
                Save Backup
              </button>
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-[#17171E] py-3 text-xs font-extrabold uppercase text-white active:scale-95"
              >
                <Upload className="w-4 h-4 text-accent" />
                Restore Backup
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="application/json"
                onChange={handleFile}
                className="hidden"
              />
            </div>

            {importStatus && (
              <p className="text-xs font-bold text-accent">{importStatus}</p>
            )}

            <button
              type="button"
              onClick={() => {
                onLoadDemoHistory();
                onClose();
              }}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-white/8 py-2.5 text-[11px] font-extrabold uppercase text-white/90"
            >
              <Database className="w-3.5 h-3.5 text-accent" />
              Load Demo Session Logs
            </button>

            {/* Reset XP & Test History Only (Keeps Workout Plan!) */}
            {!confirmXpReset ? (
              <button
                type="button"
                onClick={() => setConfirmXpReset(true)}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/6 py-2.5 text-xs font-extrabold uppercase tracking-wider text-white/90 hover:border-accent/50 hover:text-accent active:scale-[0.99]"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset XP &amp; History to 0 (Keeps Plan)
              </button>
            ) : (
              <div className="rounded-2xl border border-accent/45 bg-[#19160E] p-3.5 space-y-3">
                <div className="flex items-start gap-2.5">
                  <RotateCcw className="w-4 h-4 shrink-0 text-accent mt-0.5" />
                  <p className="text-xs text-white/90 leading-snug">
                    Reset your XP to <strong className="text-accent">0 XP (Level 1)</strong> and clear all{' '}
                    <strong className="text-white">{sessionsCount} logged sessions</strong>? Your Workout Plans, weights, and profile stay 100% intact.
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmXpReset(false)}
                    className="rounded-xl bg-white/10 py-2.5 text-xs font-extrabold uppercase text-white"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmXpReset(false);
                      onResetXpKeepPlan();
                      onClose();
                    }}
                    className="rounded-xl bg-accent py-2.5 text-xs font-black uppercase text-accent-ink active:scale-95"
                  >
                    Yes, Reset to 0 XP
                  </button>
                </div>
              </div>
            )}

            {/* Primary Safe Reset: Reset Plan Only (Keeps History!) */}
            {!confirmPlanReset ? (
              <button
                type="button"
                onClick={() => setConfirmPlanReset(true)}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-accent/45 bg-accent/12 py-3 text-xs font-black uppercase tracking-wider text-accent hover:bg-accent/20 active:scale-[0.99]"
              >
                <RotateCcw className="w-4 h-4" />
                Reset Plan &amp; Start Over (Keeps History)
              </button>
            ) : (
              <div className="rounded-2xl border border-accent/50 bg-[#1A170E] p-3.5 space-y-3">
                <div className="flex items-start gap-2.5">
                  <ShieldCheck className="w-4 h-4 shrink-0 text-accent mt-0.5" />
                  <p className="text-xs text-white/90 leading-snug">
                    Reset your workout plan &amp; relaunch the Setup Wizard? All{' '}
                    <strong className="text-accent">{sessionsCount} past sessions</strong>, PRs, XP, and badges stay 100% intact.
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmPlanReset(false)}
                    className="rounded-xl bg-white/10 py-2.5 text-xs font-extrabold uppercase text-white"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmPlanReset(false);
                      onResetPlanKeepHistory();
                    }}
                    className="rounded-xl bg-accent py-2.5 text-xs font-black uppercase text-accent-ink active:scale-95"
                  >
                    Yes, Reset Plan
                  </button>
                </div>
              </div>
            )}

            {/* Full Factory Wipe (Secondary, 2-step guarded) */}
            {!confirmWipe ? (
              <button
                type="button"
                onClick={() => setConfirmWipe(true)}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#FF2A3C]/25 bg-[#FF2A3C]/5 py-2.5 text-[11px] font-extrabold uppercase tracking-wider text-[#FF2A3C]/85 hover:bg-[#FF2A3C]/12 active:scale-[0.99]"
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                Erase Everything Including History
              </button>
            ) : (
              <div className="rounded-2xl border border-[#FF2A3C]/60 bg-[#211015] p-3.5 space-y-3">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 shrink-0 text-[#FF2A3C] mt-0.5" />
                  <p className="text-xs text-white/90 leading-snug">
                    Permanently erase <strong className="text-[#FF2A3C]">ALL workout history</strong>, profile, custom plans, XP, and badges? Tap <strong className="text-accent">Save Backup</strong> above first if you want a copy.
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmWipe(false)}
                    className="rounded-xl bg-white/10 py-2.5 text-xs font-extrabold uppercase text-white"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmWipe(false);
                      onFactoryReset();
                    }}
                    className="rounded-xl bg-[#FF2A3C] py-2.5 text-xs font-black uppercase text-white active:scale-95"
                  >
                    Erase All Data
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
