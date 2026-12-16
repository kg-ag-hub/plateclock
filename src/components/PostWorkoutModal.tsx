import { Award, Bot, Calendar, CheckCircle2, Cloud, CloudOff, Flame, Loader2, Save, Sparkles, Trophy, Zap } from 'lucide-react';
import { useEffect, useState } from 'react';
import { getSessionActiveCalories } from '../data/catalog';
import type { AchievementBadge } from '../lib/progression';
import type { AppSettings, SessionDebrief, WeightUnit, WorkoutSession } from '../types';
import { formatClock } from './RestTimerDock';

interface PostWorkoutModalProps {
  session: WorkoutSession;
  debrief: SessionDebrief;
  settings: AppSettings;
  unit: WeightUnit;
  baselineUpdated: boolean;
  planChanges?: string[];
  onApplyChangesToPlan?: () => void;
  xpEarned: number;
  leveledUpTo?: number | null;
  newBadges: AchievementBadge[];
  isCloudSignedIn?: boolean;
  cloudSyncStatus?: 'idle' | 'syncing' | 'synced' | 'error';
  onRetryCloudSync?: () => void;
  onViewCalendar?: () => void;
  onOpenCoach?: () => void;
  onClose: () => void;
}

function buildFallbackHype(
  session: WorkoutSession,
  athleteName: string,
  activeKcal: number,
  unit: WeightUnit
): string {
  const who = athleteName && athleteName !== 'Athlete' ? `${athleteName}, ` : '';
  if (session.groupClass) {
    const rating = (
      session.groupClass.effortRating ??
      (session.groupClass.effortScore <= 5
        ? 'easy'
        : session.groupClass.effortScore <= 7
        ? 'medium'
        : 'challenging')
    ).toUpperCase();
    return `${who}that's how you own a room — ${session.groupClass.durationMinutes} minutes of ${session.groupClass.className} on ${rating} with ${activeKcal} active calories torched. While most people were making excuses, you showed up and handled business!`;
  }
  const mins = Math.max(1, Math.round(session.durationSeconds / 60));
  const challenging = session.exercises.filter((e) => !e.skipped && e.effort === 'challenging');
  const prLine =
    session.prs.length > 0
      ? ` Plus ${session.prs.length} brand-new PR${session.prs.length > 1 ? 's' : ''} — absolute beast mode.`
      : '';
  const gritLine =
    challenging.length > 0
      ? ` Grinding through ${challenging[0].exerciseName} on Challenging shows real grit.`
      : '';
  return `${who}${session.totalVolume.toLocaleString()} ${unit} moved across ${session.totalSets} sets in ${mins} minutes — that's straight-up monster work.${gritLine}${prLine} Recovery meal earned!`;
}

export function PostWorkoutModal({
  session,
  debrief,
  settings,
  unit,
  baselineUpdated,
  planChanges = [],
  onApplyChangesToPlan,
  xpEarned,
  leveledUpTo,
  newBadges,
  isCloudSignedIn,
  cloudSyncStatus,
  onRetryCloudSync,
  onViewCalendar,
  onOpenCoach,
  onClose,
}: PostWorkoutModalProps) {
  const isClass = Boolean(session.groupClass);
  const activeKcal = getSessionActiveCalories(session, settings);
  const athleteName = settings.displayName?.trim() || settings.userId || 'Athlete';

  const [aiHype, setAiHype] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState<boolean>(true);
  const [dismissedPlanPrompt, setDismissedPlanPrompt] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 10000);

    const summaryLines = isClass && session.groupClass
      ? `JUST FINISHED GROUP CLASS: ${session.groupClass.className} (${session.groupClass.category}), ${session.groupClass.durationMinutes} min, rated ${(session.groupClass.effortRating ?? 'medium').toUpperCase()} (${session.groupClass.effortScore}/10), ${activeKcal} active kcal burned${session.groupClass.notes ? `, notes: ${session.groupClass.notes}` : ''}.`
      : [
          `JUST FINISHED WORKOUT: ${session.routineName.replace(/\s*\/\/\s*/g, ' — ')}`,
          `Duration: ${formatClock(session.durationSeconds)} | Total Weight: ${session.totalVolume.toLocaleString()} ${unit} | Sets: ${session.totalSets} | Reps: ${session.totalReps} | Active Burn: ~${activeKcal} kcal | XP Earned: +${xpEarned}${leveledUpTo ? ` (LEVELED UP TO LVL ${leveledUpTo}!)` : ''}${session.prs.length > 0 ? ` | PRs: ${session.prs.map((p) => p.exerciseName).join(', ')}` : ''}`,
          ...session.exercises
            .filter((e) => !e.skipped && e.sets.some((st) => st.completed))
            .map((e) => {
              const done = e.sets.filter((st) => st.completed);
              return `- ${e.exerciseName}: ${done.length} sets${e.effort ? ` [${e.effort.toUpperCase()}]` : ''}`;
            }),
        ].join('\n');

    void fetch('/api/coach', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        messages: [
          {
            role: 'user',
            text: `I just finished this workout right now! Give me a short, high-energy, ego-boosting 2-to-3 sentence victory hype message (under 65 words, no bullet points, no questions at the end). Call out my specific real numbers from this session to make me feel like an absolute beast who just earned their rest!`,
          },
        ],
        profile: {
          name: athleteName,
          bodyWeight: settings.bodyWeight > 0 ? settings.bodyWeight : 185,
          unit,
          experienceLevel: settings.experienceLevel ?? 'consistent',
          location: settings.workoutLocation,
          planName: settings.planName || 'My Plan',
        },
        planSummary: '',
        recentSessionsSummary: summaryLines,
      }),
    })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('Coach unavailable'))))
      .then((data: { reply?: string }) => {
        if (cancelled) return;
        const text = data.reply?.trim();
        setAiHype(text || buildFallbackHype(session, athleteName, activeKcal, unit));
      })
      .catch(() => {
        if (cancelled) return;
        setAiHype(buildFallbackHype(session, athleteName, activeKcal, unit));
      })
      .finally(() => {
        window.clearTimeout(timer);
        if (!cancelled) setAiLoading(false);
      });

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [session, athleteName, activeKcal, isClass, settings, unit, xpEarned, leveledUpTo]);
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
            {isClass && session.groupClass ? (
              <>
                <div className="rounded-2xl bg-[#181820] p-3 border border-white/5">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-[#8E8E98]">
                    EFFORT
                  </p>
                  <p className="mt-1 font-display italic text-2xl font-black leading-none text-accent uppercase">
                    {session.groupClass.effortRating ?? 'MEDIUM'}
                  </p>
                  <p className="text-[9px] font-bold uppercase text-[#6E6E78]">
                    {session.groupClass.category}
                  </p>
                </div>
                <div className="rounded-2xl bg-[#181820] p-3 border border-white/5">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-[#8E8E98]">
                    ACTIVE BURN
                  </p>
                  <p className="mt-1 font-display italic text-3xl font-black leading-none text-[#FF2A3C]">
                    {session.groupClass.customCalories ? '' : '~'}
                    {activeKcal}
                  </p>
                  <p className="text-[9px] font-bold uppercase text-[#6E6E78]">active kcal</p>
                </div>
                <div className="rounded-2xl bg-[#181820] p-3 border border-white/5">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-[#8E8E98]">
                    CLASS TIME
                  </p>
                  <p className="mt-1 font-display italic text-3xl font-black leading-none text-white">
                    {session.groupClass.durationMinutes}m
                  </p>
                  <p className="text-[9px] font-bold uppercase text-[#6E6E78]">completed</p>
                </div>
                <div className="rounded-2xl bg-[#181820] p-3 border border-white/5">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-[#8E8E98]">
                    XP EARNED
                  </p>
                  <p className="mt-1 font-display italic text-3xl font-black leading-none text-emerald-400">
                    +{xpEarned}
                  </p>
                  <p className="text-[9px] font-bold uppercase text-[#6E6E78]">circuit xp</p>
                </div>
              </>
            ) : (
              <>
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
                    ~{activeKcal}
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
              </>
            )}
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

          {/* Live AI Coach Victory Hype Card */}
          <div className="rounded-2xl border border-accent/45 bg-gradient-to-br from-[#19170F] via-[#15151C] to-[#111117] p-4 space-y-2.5 shadow-accent-soft">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-[0.2em] text-accent">
                <Flame className="w-3.5 h-3.5" />
                AI COACH SAYS
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-accent/15 px-2 py-0.5 text-[8px] font-black uppercase tracking-widest text-accent">
                <Sparkles className="w-2.5 h-2.5" />
                LIVE
              </span>
            </div>

            {aiLoading ? (
              <div className="flex items-center gap-2 py-1 text-xs font-bold text-accent/90 animate-pulse">
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                AI Coach is hyping up your session...
              </div>
            ) : (
              <p className="text-sm font-semibold leading-relaxed text-white">
                {aiHype}
              </p>
            )}

            {debrief.nextTargets.length > 0 && (
              <div className="pt-2 border-t border-white/10 space-y-1.5">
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

            {onOpenCoach && (
              <button
                type="button"
                onClick={onOpenCoach}
                className="mt-1 inline-flex items-center gap-1.5 rounded-xl border border-accent/35 bg-accent/10 px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-accent hover:bg-accent hover:text-accent-ink transition-colors"
              >
                <Bot className="w-3.5 h-3.5" />
                Talk to AI Coach →
              </button>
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

          {/* Optional Prompt: Save Today's Changes to Overwrite Saved Plan */}
          {baselineUpdated ? (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/12 px-3.5 py-2.5 text-[11px] font-bold text-emerald-300">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              Saved Plan updated with today&apos;s workout changes!
            </div>
          ) : planChanges.length > 0 && onApplyChangesToPlan && !dismissedPlanPrompt ? (
            <div className="rounded-2xl border border-accent/55 bg-accent/10 p-3.5 space-y-2.5">
              <div className="space-y-1">
                <p className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-[0.18em] text-accent">
                  <Save className="w-3.5 h-3.5" />
                  OVERWRITE YOUR PLAN WITH TODAY&apos;S CHANGES?
                </p>
                <p className="text-xs text-white/85 leading-snug">
                  You adjusted{' '}
                  <strong className="text-white">
                    {session.routineName.replace(/^DAY\s+\d+\s*(?:\/\/|—|-|:)\s*/i, '').replace(/\s*\/\/\s*/g, ' — ')}
                  </strong>
                  :{' '}
                  <span className="text-accent font-bold">{planChanges.join(' • ')}</span>.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setDismissedPlanPrompt(true)}
                  className="rounded-xl border border-white/12 bg-white/6 py-2.5 text-[11px] font-extrabold uppercase tracking-wider text-white/80 hover:text-white active:scale-95"
                >
                  Keep Original
                </button>
                <button
                  type="button"
                  onClick={onApplyChangesToPlan}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-accent py-2.5 text-[11px] font-black uppercase tracking-wider text-accent-ink shadow-accent-soft active:scale-95"
                >
                  <Save className="w-3.5 h-3.5" />
                  Overwrite Plan
                </button>
              </div>
            </div>
          ) : null}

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
