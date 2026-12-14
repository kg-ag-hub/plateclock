import {
  Award,
  Crown,
  Dumbbell,
  Flame,
  Footprints,
  Lock,
  Shield,
  Target,
  Trophy,
  Zap,
} from 'lucide-react';
import { useState } from 'react';
import type { AchievementBadge, AthleteProfile } from '../lib/progression';
import type { AvatarGender } from '../types';
import {
  EvolvingPhysiqueSvg,
  getEvolutionStageForLevel,
  getEvolutionStages,
} from './AthleteAvatar';

interface BadgesProfilePanelProps {
  profile: AthleteProfile;
  locationLabel: string;
  displayName?: string;
  userId?: string;
  avatarGender?: AvatarGender;
}

function BadgeIcon({
  icon,
  className,
}: {
  icon: AchievementBadge['icon'];
  className?: string;
}) {
  switch (icon) {
    case 'flame':
      return <Flame className={className} />;
    case 'dumbbell':
      return <Dumbbell className={className} />;
    case 'trophy':
      return <Trophy className={className} />;
    case 'footprints':
      return <Footprints className={className} />;
    case 'target':
      return <Target className={className} />;
    case 'crown':
      return <Crown className={className} />;
    case 'shield':
      return <Shield className={className} />;
    default:
      return <Zap className={className} />;
  }
}

export function BadgesProfilePanel({
  profile,
  locationLabel,
  displayName,
  userId,
  avatarGender = 'male',
}: BadgesProfilePanelProps) {
  const [catFilter, setCatFilter] = useState<'ALL' | AchievementBadge['category']>('ALL');
  const roster = getEvolutionStages(avatarGender);
  const currentStage = getEvolutionStageForLevel(profile.level, avatarGender);
  const sortedBadges = [...profile.badges]
    .filter((b) => catFilter === 'ALL' || b.category === catFilter)
    .sort((a, b) => {
      if (a.unlocked !== b.unlocked) return a.unlocked ? -1 : 1;
      return b.progress - a.progress;
    });

  return (
    <div className="space-y-5">
      {/* Athlete Profile Level & XP Card */}
      <div className="relative overflow-hidden rounded-3xl border border-accent/40 bg-[#121216] p-5 studio-stripes">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl border-2 border-accent bg-[#14141C] shadow-accent-glow">
              <EvolvingPhysiqueSvg tier={currentStage.tier} gender={avatarGender} />
              <span className="absolute bottom-0 right-0 rounded-tl-lg bg-accent px-1.5 py-0.5 font-mono-num text-[9px] font-black text-accent-ink">
                L{profile.level}
              </span>
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="rounded bg-white/10 px-2 py-0.5 text-[10px] font-black uppercase tracking-widest text-accent">
                  {locationLabel} ATHLETE
                </span>
                {userId && (
                  <span className="rounded bg-white/6 px-2 py-0.5 font-mono-num text-[10px] font-bold text-white/80">
                    @{userId}
                  </span>
                )}
              </div>
              <h2 className="mt-1 font-display italic text-3xl font-black uppercase leading-none text-white">
                {displayName ? `${displayName} • ${profile.rankTitle}` : profile.rankTitle}
              </h2>
              <p className="mt-1 font-mono-num text-xs font-bold text-[#A1A1AA]">
                {profile.totalXP.toLocaleString()} TOTAL XP • {profile.unlockedCount}/
                {profile.badges.length} BADGES
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-[#0D0D11]/90 px-3.5 py-2.5">
            <Award className="w-5 h-5 text-accent" />
            <div>
              <p className="text-[9px] font-bold uppercase tracking-widest text-[#8E8E98]">
                NEXT LEVEL
              </p>
              <p className="font-mono-num text-xs font-extrabold text-white">
                {profile.currentLevelXP}/{profile.nextLevelXP} XP
              </p>
            </div>
          </div>
        </div>

        {/* XP Bar */}
        <div className="mt-4 space-y-1.5">
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-black/50 border border-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-accent to-accent-end transition-[width] duration-500"
              style={{ width: `${Math.max(4, Math.round(profile.levelProgress * 100))}%` }}
            />
          </div>
          <div className="flex justify-between text-[10px] font-bold uppercase tracking-wider text-[#A1A1AA]">
            <span>LEVEL {profile.level}</span>
            <span>
              {Math.max(0, profile.nextLevelXP - profile.currentLevelXP)} XP TO LEVEL{' '}
              {profile.level + 1}
            </span>
          </div>
        </div>
      </div>

      {/* 12-Fighter 8-Bit Circuit Evolution Roadmap */}
      <div className="rounded-3xl border border-white/10 bg-[#121216] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-accent">
              8-BIT CIRCUIT ROSTER
            </p>
            <p className="text-xs text-[#A1A1AA]">
              Exponential 1-year climb — tap your top-left avatar anytime to equip any unlocked fighter!
            </p>
          </div>
          <span className="rounded-lg bg-accent/15 px-2.5 py-1 font-mono-num text-[10px] font-black uppercase text-accent">
            FIGHTER {currentStage.tier} OF {roster.length} • {currentStage.nickname}
          </span>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
          {roster.map((st) => {
            const unlocked = profile.level >= st.minLevel;
            const isCurrent = currentStage.tier === st.tier;
            return (
              <div
                key={st.tier}
                className={`flex flex-col items-center rounded-2xl border p-2 text-center transition ${
                  isCurrent
                    ? 'border-accent bg-accent/14 shadow-accent-soft'
                    : unlocked
                    ? 'border-white/15 bg-[#17171F]'
                    : 'border-white/6 bg-[#0D0D12] opacity-75'
                }`}
              >
                <div className="relative h-14 w-14 overflow-hidden rounded-full border border-white/12 bg-[#14141C]">
                  <EvolvingPhysiqueSvg
                    tier={st.tier}
                    gender={avatarGender}
                    locked={!unlocked}
                  />
                  {!unlocked && (
                    <span className="absolute inset-0 flex items-center justify-center bg-black/35">
                      <Lock className="w-4 h-4 text-white/70" />
                    </span>
                  )}
                </div>
                <p className="mt-1.5 text-[10px] font-black uppercase tracking-wider text-white">
                  {st.nickname}
                </p>
                <p className="font-mono-num text-[9px] font-bold text-accent">
                  LVL {st.minLevel}+
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Achievements Grid */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[11px] font-black uppercase tracking-[0.2em] text-[#8E8E98]">
            ACHIEVEMENT BADGES ({profile.unlockedCount}/{profile.badges.length})
          </p>
          <div className="flex w-full sm:w-auto overflow-x-auto rounded-xl border border-white/10 bg-[#121216] p-0.5 gap-0.5">
            {(['ALL', 'CONSISTENCY', 'STRENGTH', 'PERFORMANCE', 'ENDURANCE'] as const).map(
              (cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCatFilter(cat)}
                  className={`shrink-0 rounded-lg px-2.5 py-1 text-[9px] font-black uppercase tracking-wider transition-all ${
                    catFilter === cat
                      ? 'bg-accent text-accent-ink'
                      : 'text-[#8E8E98] hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              )
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {sortedBadges.map((badge) => (
            <div
              key={badge.id}
              className={`relative flex flex-col justify-between rounded-2xl border p-3.5 transition-all ${
                badge.unlocked
                  ? 'border-accent/55 bg-accent-tint shadow-accent-soft'
                  : 'border-white/8 bg-[#121216]'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                      badge.unlocked
                        ? 'bg-accent text-accent-ink shadow-accent-glow'
                        : 'bg-white/6 text-[#6E6E78]'
                    }`}
                  >
                    <BadgeIcon icon={badge.icon} className="w-5 h-5 stroke-[2.3]" />
                  </div>
                  {badge.unlocked ? (
                    <span className="rounded-md bg-accent/18 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider text-accent">
                      UNLOCKED
                    </span>
                  ) : (
                    <Lock className="w-3.5 h-3.5 text-[#52525E]" />
                  )}
                </div>

                <h3
                  className={`mt-2.5 font-display text-lg font-black uppercase leading-tight ${
                    badge.unlocked ? 'text-white' : 'text-white/70'
                  }`}
                >
                  {badge.title}
                </h3>
                <p className="mt-1 text-[11px] leading-snug text-[#8E8E98]">
                  {badge.description}
                </p>
              </div>

              <div className="mt-3 space-y-1">
                <div className="flex justify-between font-mono-num text-[10px] font-bold">
                  <span className="text-[#6E6E78]">{badge.category}</span>
                  <span className={badge.unlocked ? 'text-accent' : 'text-white/70'}>
                    {badge.progressLabel}
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/8">
                  <div
                    className={`h-full rounded-full ${
                      badge.unlocked ? 'bg-accent' : 'bg-white/30'
                    }`}
                    style={{ width: `${Math.round(badge.progress * 100)}%` }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
