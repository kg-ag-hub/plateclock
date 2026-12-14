import { Award, Calendar, CheckCircle2, Cloud, CloudOff, Loader2, Sparkles, Trophy, Zap } from 'lucide-react';
import type { AchievementBadge } from '../lib/progression';
import type { SessionDebrief, WeightUnit, WorkoutSession } from '../types';
import { formatClock } from './RestTimerDock';

interface PostWorkoutModalProps {
  session: WorkoutSession;
  debrief: SessionDebrief;
  unit: WeightUnit;
  baselineUpdated: boolean;
  xpEarned: number;
  leveledUpTo?: number | null;
  newBadges: AchievementBadge[];
  isCloudSignedIn?: boolean;
  cloudSyncStatus?: 'idle' | 'syncing' | 'synced' | 'error';
  onRetryCloudSync?: () => void;
  onViewCalendar?: () => void;
  onClose: () => void;
}

export function PostWorkoutModal({
  session,
  debrief,
  unit,
  baselineUpdated,
  xpEarned,
  leveledUpTo,
  newBadges,
  isCloudSignedIn,
  cloudSyncStatus,
  onRetryCloudSync,
  onViewCalendar,
  onClose,
}: PostWorkoutModalProps) {
  const timeRangeLabel = (() => {
    try {
      const start = new Date(session.startedAt);
      const end = new Date(session.completedAt);
      const fmt: Intl.DateTimeFormatOptions = { hour: 'numeric', minute: '2-digit' };
      return `${start.toLocaleTimeString([], fmt)} – ${end.toLocaleTimeString([], fmt)}`;
    } catch {
      return 'total time';
    }
  })();
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-md">
      <div className="max-h-[90dvh] w-full max-w-[440px] overflow-y-auto rounded-3xl border border-accent/50 bg-[#101014] shadow-2xl">
        <div className="studio-stripes border-b border-white/10 px-5 pt-6 pb-5 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-accent text-accent-ink shadow-accent-glow">
            {session.prs.length > 0 ? (
              <Trophy className="w-7 h-7 stroke-[2.5]" />
            ) : (
              <Zap className="w-7 h-7 stroke-[2.5]" />
            )}
          </div>
          <p className="mt-3 text-[11px] font-black uppercase tracking-[0.25em] text-accent">
            SESSION COMPLETE
          </p>
          <h2 className="mt-1 font-display italic text-4xl font-black uppercase leading-none text-white">
            {debrief.headline}
          </h2>
          <p className="mt-1 text-xs font-bold uppercase tracking-wider text-[#8E8E98]">
            {session.routineName.replace(/\s*\/\/\s*/g, ' — ')}
          </p>
        </div>

        <div className="p-5 space-y-4">
          {/* Core metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
            <div className="rounded-2xl bg-[#181820] p-3 border border-white/5">
              <p className="text-[10px] font-bold uppercase tracking-widest text-[#8E8E98]">
                VOLUME
              </p>
              <p className="mt-1 font-display italic text-3xl font-black leading-none text-accent">
                {session.totalVolume.toLocaleString()}
              </p>
              <p className="text-[9px] font-bold uppercase text-[#6E6E78]">{unit}</p>
            </div>
            <div className="rounded-2xl bg-[#181820] p-3 border border-white/5">
              <p className="text-[10px] font-bold uppercase tracking-widest text-[#8E8E98]">
                ACTIVE BURN
              </p>
              <p className="mt-1 font-display italic text-3xl font-black leading-none text-[#FF2A3C]">
                ~{session.estimatedCalories ?? Math.round((session.durationSeconds / 60) * 5)}
              </p>
              <p className="text-[9px] font-bold uppercase text-[#6E6E78]">active kcal</p>
            </div>
            <div className="rounded-2xl bg-[#181820] p-3 border border-white/5">
              <p className="text-[10px] font-bold uppercase tracking-widest text-[#8E8E98]">REPS</p>
              <p className="mt-1 font-display italic text-3xl font-black leading-none text-white">
                {session.totalReps}
              </p>
              <p className="text-[9px] font-bold uppercase text-[#6E6E78]">
                {session.totalSets} sets
              </p>
            </div>
            <div className="rounded-2xl bg-[#181820] p-3 border border-white/5">
              <p className="text-[10px] font-bold uppercase tracking-widest text-[#8E8E98]">TOTAL TIME</p>
              <p className="mt-1 font-display italic text-3xl font-black leading-none text-white">
                {formatClock(session.durationSeconds)}
              </p>
              <p className="mt-0.5 truncate text-[9px] font-bold text-[#6E6E78]" title={timeRangeLabel}>
                {timeRangeLabel}
              </p>
            </div>
          </div>

          {/* XP Earned & Badge Unlocks */}
          <div className="rounded-2xl border border-accent/40 bg-accent-tint p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-accent">
                <Award className="w-4 h-4" />
                {leveledUpTo ? `LEVEL UP! REACHED LEVEL ${leveledUpTo}` : 'ATHLETE XP EARNED'}
              </div>
              <span className="rounded-lg bg-accent px-2 py-0.5 font-mono-num text-xs font-black text-accent-ink">
                +{xpEarned} XP
              </span>
            </div>
            {newBadges.length > 0 && (
              <div className="pt-1.5 border-t border-white/10 space-y-1">
                <p className="text-[10px] font-black uppercase tracking-widest text-white/80">
                  NEW ACHIEVEMENT{newBadges.length > 1 ? 'S' : ''} UNLOCKED:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {newBadges.map((b) => (
                    <span
                      key={b.id}
                      className="inline-flex items-center gap-1 rounded-lg bg-accent/20 border border-accent/45 px-2.5 py-1 text-[11px] font-black uppercase text-accent"
                    >
                      <Award className="w-3 h-3" />
                      {b.title}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* PR Trophies */}
          {session.prs.length > 0 && (
            <div className="rounded-2xl border border-[#FF2A3C]/40 bg-[#1E1014] p-3.5 space-y-2">
              <div className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-[#FF2A3C]">
                <Trophy className="w-4 h-4" />
                PERSONAL RECORDS UNLOCKED
              </div>
              {session.prs.map((pr, idx) => (
                <div key={idx} className="flex items-center justify-between text-xs">
                  <span className="font-bold text-white">{pr.exerciseName}</span>
                  <span className="font-mono-num font-extrabold text-accent">
                    {pr.value.toLocaleString()} {unit} ({pr.kind.replace('_', ' ')})
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* AI Debrief */}
          <div className="rounded-2xl border border-white/10 bg-[#16161D] p-4 space-y-2.5">
            <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-[0.2em] text-accent">
              <Sparkles className="w-3.5 h-3.5" />
              AI COACH DEBRIEF
            </div>
            <p className="text-xs leading-relaxed text-white/90">{debrief.summary}</p>
            <p className="text-xs font-semibold text-accent/90">{debrief.callout}</p>

            {debrief.nextTargets.length > 0 && (
              <div className="pt-2 border-t border-white/8 space-y-1.5">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#8E8E98]">
                  NEXT SESSION TARGETS
                </p>
                {debrief.nextTargets.map((t, i) => (
                  <div key={i} className="flex items-center justify-between gap-2 text-xs">
                    <span className="truncate font-semibold text-white">{t.exerciseName}</span>
                    <span className="shrink-0 font-mono-num text-[11px] text-accent">
                      {t.suggestion}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Save & Cloud Sync Verification Strip */}
          {isCloudSignedIn ? (
            cloudSyncStatus === 'syncing' ? (
              <div className="flex items-center justify-between gap-2 rounded-xl border border-accent/35 bg-accent/10 px-3.5 py-2.5 text-[11px] font-bold text-accent">
                <span className="inline-flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                  Saved to device • Syncing workout to cloud...
                </span>
              </div>
            ) : cloudSyncStatus === 'error' ? (
              <div className="flex items-center justify-between gap-2 rounded-xl border border-[#FF2A3C]/45 bg-[#FF2A3C]/12 px-3.5 py-2.5 text-[11px] font-bold text-white">
                <span className="inline-flex items-center gap-2">
                  <CloudOff className="w-4 h-4 text-[#FF6B6B] shrink-0" />
                  Saved on device • Cloud sync paused (auto-retries online)
                </span>
                {onRetryCloudSync && (
                  <button
                    type="button"
                    onClick={onRetryCloudSync}
                    className="shrink-0 rounded-lg bg-white/15 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-white hover:bg-white/25"
                  >
                    Retry
                  </button>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/12 px-3.5 py-2.5 text-[11px] font-bold text-emerald-300">
                <Cloud className="w-4 h-4 text-emerald-400 shrink-0" />
                Saved to device &amp; synced to your PlateClock cloud history.
              </div>
            )
          ) : (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3.5 py-2.5 text-[11px] font-bold text-emerald-300">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              Workout saved to your device history &amp; backup vault.
            </div>
          )}

          {baselineUpdated && (
            <div className="flex items-center gap-2 rounded-xl bg-accent/10 px-3 py-2 text-[11px] font-bold text-accent">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              Routine baseline updated automatically with today&apos;s working weights &amp; reps.
            </div>
          )}

          <div className="space-y-2">
            <button
              type="button"
              onClick={onClose}
              className="w-full rounded-2xl bg-accent py-4 font-display text-2xl font-black uppercase tracking-wider text-accent-ink active:scale-[0.98]"
            >
              DONE • BACK TO STUDIO
            </button>
            {onViewCalendar && (
              <button
                type="button"
                onClick={onViewCalendar}
                className="flex w-full items-center justify-center gap-2 rounded-2xl border border-white/12 bg-white/6 py-3 text-xs font-black uppercase tracking-wider text-white/85 hover:border-accent/45 hover:text-accent active:scale-[0.98]"
              >
                <Calendar className="w-4 h-4 text-accent" />
                View Logged Activity on Calendar
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
