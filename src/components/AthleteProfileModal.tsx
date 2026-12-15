import { Award, Camera, Check, CheckCircle2, Cloud, Dumbbell, Flame, Lock, Settings, Sparkles, Trophy, X, Zap } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { getSessionActiveCalories } from '../data/catalog';
import type { CloudUser } from '../lib/cloudSync';
import { totalXpForLevel, type AthleteProfile } from '../lib/progression';
import type { AppSettings, WorkoutSession } from '../types';
import {
  AthleteAvatar,
  AVATAR_PRESETS,
  compressAvatarFile,
  EvolvingPhysiqueSvg,
  getEvolutionStages,
  getStageByTier,
  isFighterPreset,
  resolveAvatarGender,
  resolveEquippedFighterStage,
  type EvolutionStage,
  type FighterTier,
} from './AthleteAvatar';
import { BadgesProfilePanel } from './BadgesProfilePanel';
import { LeaderboardPanel } from './LeaderboardPanel';

export type ProfileModalTab = 'FIGHTER' | 'BADGES' | 'LEADERBOARD';

interface AthleteProfileModalProps {
  settings: AppSettings;
  profile: AthleteProfile;
  sessions: WorkoutSession[];
  cloudUser: CloudUser | null;
  initialTab?: ProfileModalTab;
  onUpdateSettings: (next: AppSettings) => void;
  onOpenSettings: () => void;
  onOpenAuth: () => void;
  onClose: () => void;
}

export function AthleteProfileModal({
  settings,
  profile,
  sessions,
  cloudUser,
  initialTab = 'FIGHTER',
  onUpdateSettings,
  onOpenSettings,
  onOpenAuth,
  onClose,
}: AthleteProfileModalProps) {
  const [modalTab, setModalTab] = useState<ProfileModalTab>(initialTab);
  useEffect(() => {
    setModalTab(initialTab);
  }, [initialTab]);

  const locationLabel =
    settings.workoutLocation === 'gym'
      ? 'COMMERCIAL GYM'
      : settings.workoutLocation === 'garage'
      ? 'HOME / GARAGE GYM'
      : settings.workoutLocation === 'home'
      ? 'NO / LIMITED WEIGHTS'
      : 'OUTDOOR & RUN';
  const fileRef = useRef<HTMLInputElement>(null);
  const avatarGender = resolveAvatarGender(settings.avatarGender, settings.gender);
  const roster = getEvolutionStages(avatarGender);
  const equippedStage = resolveEquippedFighterStage(
    settings.avatarPreset,
    profile.level,
    avatarGender
  );
  const [previewTier, setPreviewTier] = useState<FighterTier>(equippedStage.tier);
  const previewStage = getStageByTier(previewTier, avatarGender);
  const [inspectingRoster, setInspectingRoster] = useState<boolean>(
    !settings.avatarUrl && isFighterPreset(settings.avatarPreset)
  );
  const [avatarError, setAvatarError] = useState<string | null>(null);

  const isUsingFighter = !settings.avatarUrl && isFighterPreset(settings.avatarPreset);
  const isAutoEvolve = !settings.avatarUrl && (!settings.avatarPreset || settings.avatarPreset === 'evolving');
  const previewUnlocked = profile.level >= previewStage.minLevel;
  const isPreviewEquipped = isUsingFighter && equippedStage.tier === previewStage.tier;
  const unlockedFightersCount = roster.filter((s) => profile.level >= s.minLevel).length;

  const xpPct = Math.min(100, Math.round(profile.levelProgress * 100));
  const xpToNext = Math.max(0, profile.nextLevelXP - profile.currentLevelXP);

  const totalVolume = sessions.reduce((sum, s) => sum + (s.totalVolume || 0), 0);
  const totalCalories = sessions
    .filter((s) => !s.id.startsWith('demo-'))
    .reduce((sum, s) => sum + getSessionActiveCalories(s, settings), 0);

  const handleEquipFighter = (stage: EvolutionStage) => {
    if (profile.level < stage.minLevel) return;
    onUpdateSettings({
      ...settings,
      avatarUrl: undefined,
      avatarPreset: stage.presetId,
    });
    setPreviewTier(stage.tier);
    setInspectingRoster(true);
  };

  const handleEnableAutoEvolve = () => {
    const autoStage = resolveEquippedFighterStage('evolving', profile.level, avatarGender);
    onUpdateSettings({
      ...settings,
      avatarUrl: undefined,
      avatarPreset: 'evolving',
    });
    setPreviewTier(autoStage.tier);
    setInspectingRoster(true);
  };

  return (
    <div
      className="fixed inset-0 z-[85] flex items-end sm:items-center justify-center bg-black/85 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92dvh] w-full max-w-[640px] flex-col rounded-t-3xl sm:rounded-3xl border border-accent/45 bg-[#101015] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header */}
        <div className="flex items-center justify-between border-b border-white/10 bg-[#14141B] px-5 py-3.5">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.22em] text-accent">
              ATHLETE PROFILE &amp; TROPHY ROOM
            </p>
            <h2 className="font-display italic text-2xl font-black uppercase leading-none text-white">
              {settings.userId
                ? `@${settings.userId}`
                : settings.displayName?.trim() || 'GUEST ATHLETE'}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            {cloudUser ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/35 bg-emerald-500/12 px-2.5 py-1 text-[10px] font-black uppercase text-emerald-300">
                <CheckCircle2 className="w-3 h-3" />
                Synced
              </span>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAuth();
                }}
                className="inline-flex items-center gap-1 rounded-full border border-accent/45 bg-accent/15 px-2.5 py-1 text-[10px] font-black uppercase text-accent"
              >
                <Cloud className="w-3 h-3" />
                Sign In
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white hover:bg-white/15"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Clean 3-Tab Switcher: FIGHTERS & XP | BADGES (28) | RANKS */}
        <div className="border-b border-white/8 bg-[#121218] px-5 py-2.5">
          <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-white/10 bg-[#0B0B10] p-1">
            <button
              type="button"
              onClick={() => setModalTab('FIGHTER')}
              className={`inline-flex items-center justify-center gap-1 rounded-lg py-2 px-1 text-[10px] sm:text-[11px] font-black uppercase tracking-wider transition-all ${
                modalTab === 'FIGHTER'
                  ? 'bg-accent text-accent-ink'
                  : 'text-[#8E8E98] hover:text-white'
              }`}
            >
              <Zap className="w-3.5 h-3.5 shrink-0" />
              Fighters
            </button>
            <button
              type="button"
              onClick={() => setModalTab('BADGES')}
              className={`inline-flex items-center justify-center gap-1 rounded-lg py-2 px-1 text-[10px] sm:text-[11px] font-black uppercase tracking-wider transition-all ${
                modalTab === 'BADGES'
                  ? 'bg-accent text-accent-ink'
                  : 'text-[#8E8E98] hover:text-white'
              }`}
            >
              <Award className="w-3.5 h-3.5 shrink-0" />
              Badges ({profile.unlockedCount})
            </button>
            <button
              type="button"
              onClick={() => setModalTab('LEADERBOARD')}
              className={`inline-flex items-center justify-center gap-1 rounded-lg py-2 px-1 text-[10px] sm:text-[11px] font-black uppercase tracking-wider transition-all ${
                modalTab === 'LEADERBOARD'
                  ? 'bg-accent text-accent-ink'
                  : 'text-[#8E8E98] hover:text-white'
              }`}
            >
              <Trophy className="w-3.5 h-3.5 shrink-0" />
              Ranks
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
          {modalTab === 'BADGES' ? (
            <BadgesProfilePanel
              profile={profile}
              locationLabel={locationLabel}
              displayName={settings.displayName}
              userId={settings.userId}
              avatarGender={avatarGender}
            />
          ) : modalTab === 'LEADERBOARD' ? (
            <LeaderboardPanel
              unit={settings.unit}
              isSignedIn={Boolean(cloudUser)}
              isHiddenSelf={settings.hideFromLeaderboard !== false}
              onOpenAuth={() => {
                onClose();
                onOpenAuth();
              }}
            />
          ) : (
          <>
          {/* HUGE Crisp Avatar Showcase + Fighter Bio + Equip Action + XP Bar */}
          <div className="rounded-3xl border border-accent/35 bg-[#14141D] p-5 studio-stripes flex flex-col sm:flex-row items-center gap-5">
            <div className="relative shrink-0">
              {inspectingRoster ? (
                <div className="relative h-36 w-36 overflow-hidden rounded-3xl border-[3px] border-accent bg-[#0F1733] shadow-accent-glow">
                  <EvolvingPhysiqueSvg
                    tier={previewStage.tier}
                    gender={avatarGender}
                    locked={!previewUnlocked}
                  />
                  {!previewUnlocked && (
                    <span className="absolute inset-0 flex flex-col items-center justify-center bg-black/45">
                      <Lock className="w-7 h-7 text-white/90" />
                      <span className="mt-1 rounded bg-black/75 px-2 py-0.5 font-mono-num text-[10px] font-black text-accent">
                        UNLOCKS LVL {previewStage.minLevel}
                      </span>
                    </span>
                  )}
                  <span className="absolute bottom-1.5 right-1.5 rounded-lg bg-accent px-2 py-0.5 font-mono-num text-[10px] font-black text-accent-ink shadow">
                    LVL {profile.level}
                  </span>
                </div>
              ) : (
                <AthleteAvatar
                  avatarUrl={settings.avatarUrl}
                  avatarPreset={settings.avatarPreset}
                  avatarGender={avatarGender}
                  displayName={settings.displayName}
                  userId={settings.userId}
                  level={profile.level}
                  size="xl"
                />
              )}
            </div>

            <div className="flex-1 min-w-0 w-full text-center sm:text-left space-y-2.5">
              <div>
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-1.5">
                  <span className="rounded bg-accent px-2 py-0.5 font-mono-num text-[10px] font-black uppercase text-accent-ink">
                    {inspectingRoster ? previewStage.record : `LVL ${profile.level}`}
                  </span>
                  <span className="text-[10px] font-black uppercase tracking-widest text-accent">
                    {inspectingRoster ? previewStage.circuit : profile.rankTitle}
                  </span>
                </div>
                <h3 className="mt-1 font-display italic text-3xl font-black uppercase leading-none text-white">
                  {inspectingRoster
                    ? previewStage.nickname
                    : settings.displayName || `@${settings.userId || 'athlete'}`}
                </h3>
                <p className="mt-1 text-xs text-[#B4B4BE] leading-snug">
                  {inspectingRoster
                    ? previewStage.blurb
                    : 'Custom photo or icon preset active. Tap any unlocked 8-bit fighter below to equip them.'}
                </p>
              </div>

              {/* Equip / Locked action button for currently previewed fighter */}
              {inspectingRoster && (
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                  {previewUnlocked ? (
                    isPreviewEquipped ? (
                      <span className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/45 bg-emerald-500/15 px-3 py-1.5 text-[11px] font-black uppercase tracking-wider text-emerald-300">
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                        Equipped as PFP{isAutoEvolve ? ' (Auto)' : ''}
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleEquipFighter(previewStage)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-3.5 py-1.5 text-[11px] font-black uppercase tracking-wider text-accent-ink shadow-accent-soft active:scale-95"
                      >
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                        Equip {previewStage.label}
                      </button>
                    )
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-white/5 px-3 py-1.5 text-[11px] font-black uppercase tracking-wider text-[#9A9AA6]">
                      <Lock className="w-3.5 h-3.5 text-accent" />
                      Reach LVL {previewStage.minLevel} ({totalXpForLevel(previewStage.minLevel).toLocaleString()} XP)
                    </span>
                  )}
                </div>
              )}

              {/* Big XP Progress Bar */}
              <div className="rounded-2xl border border-white/10 bg-[#0B0B10] p-3 space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-black">
                  <span className="inline-flex items-center gap-1 text-accent">
                    <Zap className="w-3.5 h-3.5" />
                    {profile.totalXP.toLocaleString()} XP
                  </span>
                  <span className="font-mono-num text-[#9A9AA6]">
                    {xpToNext.toLocaleString()} XP to LVL {profile.level + 1}
                  </span>
                </div>
                <div className="h-3 w-full rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-accent transition-all duration-500"
                    style={{ width: `${Math.max(profile.totalXP > 0 ? 6 : 2, xpPct)}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* 3 Career Stat Tiles */}
          <div className="grid grid-cols-3 gap-2.5 text-center">
            <div className="rounded-2xl border border-white/8 bg-[#14141B] p-3">
              <p className="text-[9px] font-black uppercase tracking-wider text-[#7A7A86]">
                WORKOUTS
              </p>
              <p className="mt-1 font-mono-num text-lg font-black text-white inline-flex items-center gap-1">
                <Dumbbell className="w-3.5 h-3.5 text-accent" />
                {sessions.length}
              </p>
            </div>
            <div className="rounded-2xl border border-white/8 bg-[#14141B] p-3">
              <p className="text-[9px] font-black uppercase tracking-wider text-[#7A7A86]">
                ACTIVE BURN
              </p>
              <p className="mt-1 font-mono-num text-lg font-black text-white inline-flex items-center gap-1">
                <Flame className="w-3.5 h-3.5 text-accent" />
                {totalCalories >= 1000
                  ? `${(totalCalories / 1000).toFixed(1)}k`
                  : totalCalories}
              </p>
            </div>
            <div className="rounded-2xl border border-white/8 bg-[#14141B] p-3">
              <p className="text-[9px] font-black uppercase tracking-wider text-[#7A7A86]">
                {totalVolume > 0 ? 'VOLUME' : 'BADGES'}
              </p>
              <p className="mt-1 font-mono-num text-lg font-black text-accent">
                {totalVolume > 0
                  ? totalVolume >= 1000
                    ? `${Math.round(totalVolume / 1000)}k`
                    : totalVolume
                  : `${profile.unlockedCount}/${profile.badges.length}`}
              </p>
            </div>
          </div>

          {/* Interactive 12-Fighter 8-Bit Boxing Circuit Roster (Preview ANY, Equip ANY Unlocked!) */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-accent">
                  8-BIT CIRCUIT ROSTER ({unlockedFightersCount}/{roster.length} UNLOCKED)
                </p>
                <p className="text-[11px] text-[#8E8E98]">
                  Unlocks carry across Male &amp; Female fighters — switch anytime!
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                {/* Male / Female Fighter Style Toggle */}
                <div className="inline-flex rounded-lg border border-white/12 bg-[#0B0B0F] p-0.5">
                  {(
                    [
                      { id: 'male', label: 'MALE' },
                      { id: 'female', label: 'FEMALE' },
                    ] as const
                  ).map((opt) => {
                    const active = avatarGender === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          onUpdateSettings({
                            ...settings,
                            avatarGender: opt.id,
                          })
                        }
                        className={`rounded-md px-2.5 py-1 text-[10px] font-black uppercase tracking-wider transition ${
                          active
                            ? 'bg-accent text-accent-ink'
                            : 'text-[#8E8E98] hover:text-white'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={handleEnableAutoEvolve}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[10px] font-black uppercase tracking-wider transition ${
                    isAutoEvolve
                      ? 'border-accent bg-accent/20 text-accent'
                      : 'border-white/12 bg-white/5 text-[#A1A1AA] hover:text-white'
                  }`}
                  title="Automatically switch to your highest unlocked fighter as you level up"
                >
                  <Sparkles className="w-3 h-3" />
                  Auto {isAutoEvolve ? 'ON' : 'OFF'}
                </button>
              </div>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
              {roster.map((st) => {
                const unlocked = profile.level >= st.minLevel;
                const isEquipped = isUsingFighter && equippedStage.tier === st.tier;
                const isPreviewed = inspectingRoster && previewStage.tier === st.tier;
                const reqXp = totalXpForLevel(st.minLevel);
                return (
                  <button
                    key={st.tier}
                    type="button"
                    onClick={() => {
                      setPreviewTier(st.tier);
                      setInspectingRoster(true);
                    }}
                    className={`relative flex flex-col items-center rounded-2xl border p-2 transition ${
                      isPreviewed
                        ? 'border-accent bg-accent/18 scale-[1.03]'
                        : isEquipped
                        ? 'border-emerald-500/55 bg-emerald-500/10'
                        : unlocked
                        ? 'border-white/15 bg-[#17171F] hover:border-white/30'
                        : 'border-white/6 bg-[#0D0D12] opacity-80 hover:opacity-100'
                    }`}
                  >
                    {isEquipped && (
                      <span
                        className="absolute -top-1.5 -right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 text-[#09090B] shadow"
                        title="Currently Equipped"
                      >
                        <Check className="w-2.5 h-2.5 stroke-[3.5]" />
                      </span>
                    )}
                    <div className="relative h-14 w-14 overflow-hidden rounded-xl border border-white/10">
                      <EvolvingPhysiqueSvg
                        tier={st.tier}
                        gender={avatarGender}
                        locked={!unlocked}
                      />
                      {!unlocked && (
                        <span className="absolute inset-0 flex items-center justify-center bg-black/35">
                          <Lock className="w-3.5 h-3.5 text-white/85" />
                        </span>
                      )}
                    </div>
                    <span className="mt-1.5 truncate max-w-full text-[9px] font-black uppercase text-white">
                      {st.label}
                    </span>
                    <span
                      className={`font-mono-num text-[8px] font-black ${
                        unlocked ? 'text-accent' : 'text-[#7A7A86]'
                      }`}
                    >
                      {unlocked
                        ? isEquipped
                          ? 'ACTIVE'
                          : `LVL ${st.minLevel}`
                        : `L${st.minLevel} • ${
                            reqXp >= 1000 ? `${(reqXp / 1000).toFixed(reqXp >= 10000 ? 0 : 1)}k` : reqXp
                          } XP`}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quick Avatar Picker (Upload Photo or Icon Badges) */}
          <div className="rounded-2xl border border-white/10 bg-[#14141B] p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[10px] font-black uppercase tracking-[0.2em] text-[#8E8E98]">
                OR USE PHOTO / ICON BADGE
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="inline-flex items-center gap-1 rounded-lg bg-accent px-2.5 py-1 text-[10px] font-black uppercase text-accent-ink active:scale-95"
                >
                  <Camera className="w-3 h-3" />
                  Upload Photo
                </button>
              </div>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  setAvatarError(null);
                  try {
                    const compressed = await compressAvatarFile(f);
                    onUpdateSettings({ ...settings, avatarUrl: compressed });
                    setInspectingRoster(false);
                  } catch {
                    setAvatarError('Could not process that photo.');
                  }
                  e.target.value = '';
                }}
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {AVATAR_PRESETS.map((preset) => {
                const Icon = preset.icon;
                const active = !settings.avatarUrl && settings.avatarPreset === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      onUpdateSettings({
                        ...settings,
                        avatarUrl: undefined,
                        avatarPreset: preset.id,
                      });
                      setInspectingRoster(false);
                    }}
                    title={preset.label}
                    className={`flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br ${preset.bg} ${preset.fg} transition ${
                      active ? 'ring-2 ring-white scale-110' : 'opacity-75 hover:opacity-100'
                    }`}
                  >
                    <Icon className="w-4 h-4 stroke-[2.5]" />
                  </button>
                );
              })}
            </div>
            {avatarError && <p className="text-[10px] text-[#FF6B6B]">{avatarError}</p>}
          </div>
          </>
          )}
        </div>

        {/* Footer Shortcuts */}
        <div className="grid grid-cols-2 gap-2.5 border-t border-white/10 bg-[#14141B] px-5 py-3.5">
          <button
            type="button"
            onClick={() =>
              setModalTab(modalTab === 'LEADERBOARD' ? 'FIGHTER' : 'LEADERBOARD')
            }
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/12 bg-white/6 py-2.5 text-xs font-black uppercase tracking-wider text-white hover:border-accent/45 hover:text-accent active:scale-95"
          >
            <Trophy className="w-4 h-4 text-accent" />
            {modalTab === 'LEADERBOARD' ? 'Back to Fighters' : 'Circuit Ranks'}
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenSettings();
            }}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/12 bg-white/6 py-2.5 text-xs font-black uppercase tracking-wider text-white hover:border-accent/45 hover:text-accent active:scale-95"
          >
            <Settings className="w-4 h-4 text-accent" />
            Account Settings
          </button>
        </div>
      </div>
    </div>
  );
}
