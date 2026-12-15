import {
  Activity,
  Award,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Download,
  Dumbbell,
  Flame,
  LogIn,
  Play,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  TrendingUp,
  Trophy,
  UserPlus,
} from 'lucide-react';
import { useState } from 'react';
import { getSessionActiveCalories } from '../data/catalog';
import {
  STARTER_PLAN_TEMPLATES,
  type StarterPlanTemplate,
} from '../data/starterTemplates';
import type { CloudUser } from '../lib/cloudSync';
import type { AthleteProfile } from '../lib/progression';
import { getStartOfCurrentWeekMs, isSameLocalDay } from '../lib/week';
import {
  cleanWorkoutTitle,
  resolveWeeklySchedule,
  WEEKDAY_LABELS,
  WEEKDAY_ORDER,
} from '../lib/weeklySchedule';
import type { AppSettings, WorkoutPlanProfile, WorkoutRoutine, WorkoutSession } from '../types';
import type { AuthMode } from './AuthModal';
import { formatClock } from './RestTimerDock';

interface HomeViewProps {
  settings: AppSettings;
  routines: WorkoutRoutine[];
  savedPlans: WorkoutPlanProfile[];
  activePlanId: string;
  sessions: WorkoutSession[];
  profile: AthleteProfile;
  cloudUser: CloudUser | null;
  cloudSyncStatus: 'idle' | 'syncing' | 'synced' | 'error';
  canInstallNative: boolean;
  isInstalledApp: boolean;
  onInstallApp: () => Promise<boolean>;
  onSelectPlan: (planId: string) => void;
  onAssignWeekday: (weekday: number, routineId: string | null) => void;
  onOpenAuth: (mode: AuthMode) => void;
  onOpenDisclosure: () => void;
  onOpenProfile: () => void;
  onOpenSettings: () => void;
  onCreateNewPlan: () => void;
  onSkipPlan: () => void;
  onStartQuickWorkout: () => void;
  onApplyStarterTemplate: (template: StarterPlanTemplate) => void;
  onStartRoutine: (routine: WorkoutRoutine) => void;
  onOpenQuickLogClass: () => void;
  onOpenCalendar: () => void;
  onOpenHistory: () => void;
  onOpenClock: () => void;
  onOpenCoachAssess: () => void;
  onOpenBadges: () => void;
  onOpenLeaderboard: () => void;
  onOpenSponsors: () => void;
}

export function HomeView({
  settings,
  routines,
  savedPlans,
  activePlanId,
  sessions,
  profile,
  cloudUser,
  cloudSyncStatus,
  canInstallNative,
  isInstalledApp,
  onInstallApp,
  onSelectPlan,
  onAssignWeekday,
  onOpenAuth,
  onOpenDisclosure,
  onOpenProfile,
  onOpenSettings: _onOpenSettings,
  onCreateNewPlan,
  onSkipPlan,
  onStartQuickWorkout,
  onApplyStarterTemplate,
  onStartRoutine,
  onOpenQuickLogClass,
  onOpenCalendar,
  onOpenHistory,
  onOpenClock: _onOpenClock,
  onOpenCoachAssess,
  onOpenBadges,
  onOpenLeaderboard,
  onOpenSponsors,
}: HomeViewProps) {
  const handle = settings.userId ? `@${settings.userId}` : '';
  const displayTitle = settings.displayName?.trim() || handle;
  const isFirstTimeGuest =
    !settings.setupCompleted && !cloudUser && sessions.length === 0 && routines.length === 0;

  const [showInstallHelp, setShowInstallHelp] = useState(false);
  const [showStartersForActive, setShowStartersForActive] = useState(false);

  const isMobileDevice =
    typeof navigator !== 'undefined' &&
    /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
  const showInstallButton = !isInstalledApp;

  // Weekly stats (resets every Sunday 12:00 AM local time)
  const nowDate = new Date();
  const weekStartMs = getStartOfCurrentWeekMs(nowDate);
  const realSessions = sessions.filter((s) => !s.id.startsWith('demo-'));
  const weekSessions = realSessions.filter(
    (s) => new Date(s.completedAt).getTime() >= weekStartMs
  );
  const weeklySchedule = resolveWeeklySchedule(routines, settings.weeklySchedule);
  const routinesById = new Map(routines.map((rt) => [rt.id, rt]));
  const assignedDaysCount = WEEKDAY_ORDER.filter((d) => Boolean(weeklySchedule[d])).length;
  const goalDays = Math.max(1, assignedDaysCount || settings.weeklyGoalDays || routines.length || 4);
  const weekCalories = weekSessions.reduce(
    (sum, s) => sum + getSessionActiveCalories(s, settings),
    0
  );

  // Match this week's logged sessions 1-to-1 against the SUN–SAT weekday schedule:
  // 1) Same-weekday matches claim their exact day first (so repeating the same workout on Sun & Tue works cleanly!).
  // 2) Remaining logged sessions claim the first still-uncompleted weekday assigned to that routine or class type.
  const matchedSessionByWeekday = new Map<number, WorkoutSession>();
  const usedWeekSessionIds = new Set<string>();

  const weekSessionsOldestFirst = [...weekSessions].sort(
    (a, b) => new Date(a.completedAt).getTime() - new Date(b.completedAt).getTime()
  );

  // Pass 1: exact weekday match
  for (const s of weekSessionsOldestFirst) {
    const dow = new Date(s.completedAt).getDay();
    if (matchedSessionByWeekday.has(dow)) continue;
    const assignedId = weeklySchedule[dow];
    const assignedRt = assignedId ? routinesById.get(assignedId) : undefined;
    if (!assignedRt) continue;
    const matchesRoutine = s.routineId === assignedRt.id;
    const matchesClass =
      assignedRt.tag === 'GROUP CLASS' &&
      Boolean(assignedRt.classMeta?.classTypeId) &&
      s.groupClass?.classTypeId === assignedRt.classMeta?.classTypeId;
    if (matchesRoutine || matchesClass) {
      matchedSessionByWeekday.set(dow, s);
      usedWeekSessionIds.add(s.id);
    }
  }

  // Pass 2: flexible day-swap match (did Monday's workout on Tuesday, or quick-logged a planned class)
  for (const s of weekSessionsOldestFirst) {
    if (usedWeekSessionIds.has(s.id)) continue;
    const matchDay = WEEKDAY_ORDER.find((d) => {
      if (matchedSessionByWeekday.has(d)) return false;
      const assignedId = weeklySchedule[d];
      const assignedRt = assignedId ? routinesById.get(assignedId) : undefined;
      if (!assignedRt) return false;
      if (s.routineId === assignedRt.id) return true;
      return (
        assignedRt.tag === 'GROUP CLASS' &&
        Boolean(assignedRt.classMeta?.classTypeId) &&
        s.groupClass?.classTypeId === assignedRt.classMeta?.classTypeId
      );
    });
    if (matchDay !== undefined) {
      matchedSessionByWeekday.set(matchDay, s);
      usedWeekSessionIds.add(s.id);
    }
  }

  // Highlighted "UP NEXT" weekday: Today if assigned & unfinished, else first unfinished assigned day from Today forward
  const todayDow = nowDate.getDay();
  const upNextWeekday = (() => {
    for (let offset = 0; offset < 7; offset++) {
      const d = (todayDow + offset) % 7;
      if (weeklySchedule[d] && !matchedSessionByWeekday.has(d)) {
        return d;
      }
    }
    return undefined;
  })();

  const xpPct = Math.min(100, Math.round(profile.levelProgress * 100));

  const handleInstallClick = async () => {
    if (canInstallNative) {
      await onInstallApp();
      return;
    }
    setShowInstallHelp((prev) => !prev);
  };

  return (
    <div className="px-4 md:px-6 pt-5 md:pt-7 pb-28 md:pb-12 max-w-[1040px] mx-auto space-y-5">
      {/* Clean Athlete Hero Banner (Avatar lives once in the top bar / sidebar to keep HOME crisp & pro) */}
      <div className="rounded-3xl border border-accent/30 bg-[#121216] p-5 studio-stripes">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10px] font-black tracking-[0.22em] text-accent">
                  PlateClock • {profile.rankTitle}
                </span>
                {cloudUser ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/35 bg-emerald-500/12 px-2 py-0.5 text-[10px] font-black uppercase text-emerald-300">
                    <CheckCircle2 className="w-3 h-3" />
                    {cloudSyncStatus === 'syncing' ? 'Syncing…' : 'Synced'}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full border border-white/12 bg-white/6 px-2 py-0.5 text-[10px] font-bold uppercase text-[#A1A1AA]">
                    Guest Mode • Explore Free
                  </span>
                )}
              </div>

              <h1 className="truncate font-display italic text-3xl md:text-4xl font-black uppercase leading-none text-white">
                {displayTitle ? `WELCOME, ${displayTitle}` : 'WELCOME TO PlateClock'}
              </h1>

              {/* Level & XP Progress Strip (tap to open Fighter Card) */}
              <div className="flex flex-wrap items-center gap-3 pt-0.5">
                <button
                  type="button"
                  onClick={onOpenProfile}
                  className="flex items-center gap-2 flex-1 min-w-[160px] max-w-[260px] text-left group"
                  title="Open Fighter Card & Avatar Roster"
                >
                  <span className="font-mono-num text-[10px] font-black text-accent shrink-0 group-hover:underline">
                    LVL {profile.level}
                  </span>
                  <div className="h-2 flex-1 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-accent transition-all"
                      style={{ width: `${Math.max(6, xpPct)}%` }}
                    />
                  </div>
                  <span className="font-mono-num text-[10px] font-bold text-[#8E8E98] shrink-0">
                    {profile.totalXP} XP
                  </span>
                </button>
                <button
                  type="button"
                  onClick={onOpenBadges}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] font-extrabold text-white/85 hover:border-accent/45 hover:text-accent"
                >
                  <Award className="w-3 h-3 text-accent" />
                  {profile.unlockedCount}/{profile.badges.length} Badges
                </button>
                <button
                  type="button"
                  onClick={onOpenLeaderboard}
                  className="inline-flex items-center gap-1 rounded-lg border border-accent/35 bg-accent/10 px-2 py-0.5 text-[10px] font-extrabold text-accent hover:bg-accent hover:text-accent-ink transition-colors"
                >
                  <Trophy className="w-3 h-3" />
                  Leaderboard
                </button>
              </div>
          </div>

          {/* Right Side: Account / Sync or Install Actions */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {!cloudUser && (
              <>
                <button
                  type="button"
                  onClick={() => onOpenAuth('signin')}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-accent/45 bg-accent/12 px-3.5 py-2 text-xs font-black uppercase tracking-wider text-accent hover:bg-accent hover:text-accent-ink active:scale-95 transition-colors"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAuth('signup')}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-3.5 py-2 text-xs font-black uppercase tracking-wider text-accent-ink shadow-accent-soft active:scale-95"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  Save to Cloud
                </button>
              </>
            )}
            {showInstallButton && (
              <button
                type="button"
                onClick={handleInstallClick}
                className="inline-flex items-center gap-1.5 rounded-xl border border-accent/45 bg-accent/15 px-3.5 py-2 text-xs font-black uppercase tracking-wider text-accent hover:bg-accent hover:text-accent-ink active:scale-95 transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                {isMobileDevice ? 'Install App' : 'Install App'}
              </button>
            )}
          </div>
        </div>

        {showInstallButton && showInstallHelp && (
          <div className="mt-4 rounded-2xl border border-white/12 bg-[#0D0D12] p-3.5 text-xs text-[#C4C4CC] space-y-1.5">
            <div className="flex items-center gap-2 font-black uppercase tracking-wider text-accent">
              <Smartphone className="w-4 h-4 shrink-0" />
              Install PlateClock App (Full-Screen, No Browser Bar)
            </div>
            <p>
              <strong className="text-white">Android Chrome:</strong> Tap{' '}
              <strong className="text-white">⋮</strong> (top right) →{' '}
              <strong className="text-white">Add to Home screen / Install app</strong>.
            </p>
            <p>
              <strong className="text-white">iPhone Safari:</strong> Tap{' '}
              <strong className="text-white">Share ↑</strong> →{' '}
              <strong className="text-white">Add to Home Screen</strong>.
            </p>
            <p>
              <strong className="text-white">PC / Mac Chrome or Edge:</strong> Click the{' '}
              <strong className="text-white">Install icon (⊕ / monitor)</strong> in the right side of the address bar, or <strong className="text-white">⋮ → Cast, save, and share → Install PlateClock</strong>.
            </p>
          </div>
        )}
      </div>

      {/* FIRST-TIME CLEAN WELCOME SCREEN: Zero junk loaded — ask first if they want a plan! */}
      {isFirstTimeGuest && (
        <div className="rounded-3xl border border-accent/40 bg-[#121218] p-5 sm:p-6 space-y-5 shadow-2xl">
          <div className="space-y-1.5 text-center">
            <p className="text-[10px] font-black uppercase tracking-[0.22em] text-accent">
              NO ACCOUNT NEEDED TO START
            </p>
            <h2 className="font-display italic text-3xl sm:text-4xl font-black uppercase leading-tight text-white">
              DO YOU WANT TO SET UP A WEEKLY PLAN?
            </h2>
            <p className="text-xs text-[#9A9AA6] max-w-md mx-auto">
              Zero junk workouts pre-loaded. Set up your days in 15 seconds, or skip straight to logging classes &amp; workouts.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={onCreateNewPlan}
              className="flex flex-col justify-between rounded-2xl bg-accent p-5 text-left text-accent-ink shadow-accent-soft active:scale-[0.98] transition-all space-y-2"
            >
              <SlidersHorizontal className="w-6 h-6 stroke-[2.5]" />
              <div>
                <h3 className="font-display italic text-2xl font-black uppercase leading-none">
                  CREATE A PLAN →
                </h3>
                <p className="mt-1 text-xs font-bold opacity-85">
                  Name your plan, pick your days &amp; add your own exercises
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={onSkipPlan}
              className="flex flex-col justify-between rounded-2xl border border-white/15 bg-[#171720] p-5 text-left text-white hover:border-accent/50 active:scale-[0.98] transition-all space-y-2"
            >
              <Activity className="w-6 h-6 text-accent" />
              <div>
                <h3 className="font-display italic text-2xl font-black uppercase leading-none">
                  NO — JUST LOG WORKOUTS
                </h3>
                <p className="mt-1 text-xs text-[#9A9AA6]">
                  Skip planning — log a class or quick lift anytime
                </p>
              </div>
            </button>
          </div>

          <p className="text-center text-[11px] text-[#8E8E98]">
            Sign in anytime to save &amp; sync your workouts across your phone and computer.
          </p>
        </div>
      )}

      {/* Optional Starter Templates drawer (only if user clicks "Browse starter templates" in footer) */}
      {!isFirstTimeGuest && showStartersForActive && (
        <div className="rounded-3xl border border-white/10 bg-[#121216] p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-accent">
                OPTIONAL 1-TAP STARTER PLANS
              </p>
              <h3 className="font-display italic text-xl font-black uppercase text-white">
                LOAD A READY-MADE PLAN
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setShowStartersForActive(false)}
              className="text-xs font-bold text-[#8E8E98] hover:text-white"
            >
              Hide
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            {STARTER_PLAN_TEMPLATES.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => onApplyStarterTemplate(tpl)}
                className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#0D0D12] p-3.5 text-left hover:border-accent/60 hover:bg-[#15151E] active:scale-[0.99] transition-all space-y-2.5"
              >
                <div className="space-y-1">
                  <span className="inline-block rounded bg-accent/15 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider text-accent">
                    {tpl.badge}
                  </span>
                  <p className="font-display italic text-lg font-black uppercase leading-tight text-white">
                    {tpl.name}
                  </p>
                  <p className="text-[11px] text-[#8E8E98] leading-snug">{tpl.tagline}</p>
                </div>
                <span className="text-[10px] font-black uppercase tracking-wider text-accent">
                  Load Starter Plan →
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ACTIVE ATHLETE DASHBOARD: Stacked Weekly Lineup OR Clean No-Plan Quick Log */}
      {!isFirstTimeGuest && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
          {/* Clean No-Plan Quick Log Card when user chose "No — Just Log Workouts" */}
          {routines.length === 0 && (
            <div className="md:col-span-7 rounded-3xl border border-white/10 bg-[#121216] p-5 space-y-4">
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-accent">
                  FREE-FORM TRAINING
                </p>
                <h2 className="font-display italic text-2xl font-black uppercase leading-none text-white">
                  LOG TODAY&apos;S WORKOUT
                </h2>
                <p className="mt-1 text-xs text-[#8E8E98]">
                  No weekly plan needed — log a group class or start an open lifting session right now.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={onOpenQuickLogClass}
                  className="flex items-center justify-center gap-2 rounded-2xl bg-accent py-4 px-4 font-display text-xl font-black uppercase tracking-wider text-accent-ink shadow-accent-soft active:scale-95"
                >
                  <Sparkles className="w-5 h-5" />
                  Log Group Class
                </button>
                <button
                  type="button"
                  onClick={onStartQuickWorkout}
                  className="flex items-center justify-center gap-2 rounded-2xl border border-accent/40 bg-accent/12 py-4 px-4 font-display text-xl font-black uppercase tracking-wider text-accent hover:bg-accent hover:text-accent-ink active:scale-95 transition-colors"
                >
                  <Dumbbell className="w-5 h-5" />
                  Quick Lift
                </button>
              </div>
              <div className="pt-1 flex items-center justify-between border-t border-white/8 text-xs">
                <span className="text-[#8E8E98]">Want a repeatable weekly schedule?</span>
                <button
                  type="button"
                  onClick={onCreateNewPlan}
                  className="font-black uppercase text-accent hover:underline"
                >
                  Create a Plan →
                </button>
              </div>
            </div>
          )}

          {/* Vertical Weekly Plan Checklist (Day 1 Green Done -> Day 2 Up Next -> Day 3 -> Day 4 -> Day 5) */}
          {routines.length > 0 && (
            <div className="md:col-span-7 rounded-3xl border border-white/10 bg-[#121216] p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] text-accent">
                    {settings.planName || 'MY WORKOUT PLAN'}
                  </p>
                  <h2 className="font-display italic text-2xl font-black uppercase leading-none text-white">
                    THIS WEEK&apos;S LINEUP
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={onOpenQuickLogClass}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-white/6 px-3 py-2 text-[11px] font-black uppercase tracking-wider text-white hover:border-accent/50 hover:text-accent active:scale-95"
                >
                  <Sparkles className="w-3.5 h-3.5 text-accent" />
                  Log Class
                </button>
              </div>

              {/* Multi-Plan Switcher (appears automatically whenever 2+ plans are saved!) */}
              {savedPlans.length > 1 && (
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                  {savedPlans.map((plan) => {
                    const isActive = plan.id === activePlanId;
                    return (
                      <button
                        key={plan.id}
                        type="button"
                        onClick={() => {
                          if (!isActive) onSelectPlan(plan.id);
                        }}
                        className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-1.5 text-[11px] font-black uppercase tracking-wider transition-all active:scale-95 ${
                          isActive
                            ? 'border-accent bg-accent text-accent-ink shadow-accent-soft'
                            : 'border-white/10 bg-[#0D0D12] text-[#A1A1AA] hover:border-white/25 hover:text-white'
                        }`}
                      >
                        <span className="truncate max-w-[160px]">{plan.name}</span>
                        <span
                          className={`rounded px-1.5 py-0.5 font-mono-num text-[9px] font-extrabold ${
                            isActive ? 'bg-black/20 text-accent-ink' : 'bg-white/8 text-[#8E8E98]'
                          }`}
                        >
                          {plan.routines.length}d
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="space-y-2">
                {WEEKDAY_ORDER.map((dow) => {
                  const assignedId = weeklySchedule[dow];
                  const rt = assignedId ? routinesById.get(assignedId) : undefined;
                  const weekSession = matchedSessionByWeekday.get(dow);
                  const doneToday = Boolean(
                    weekSession && isSameLocalDay(weekSession.completedAt, nowDate)
                  );
                  const doneThisWeek = Boolean(weekSession);
                  const isToday = dow === todayDow;
                  const isUpNext = Boolean(rt && !doneThisWeek && upNextWeekday === dow);
                  const doneDayShort = weekSession
                    ? new Date(weekSession.completedAt).toLocaleDateString(undefined, {
                        weekday: 'short',
                      })
                    : '';

                  // Compact Rest Day Row (easy 1-tap dropdown to assign any workout!)
                  if (!rt) {
                    return (
                      <div
                        key={dow}
                        className={`flex items-center justify-between gap-2.5 rounded-2xl border px-3 py-2 transition-all ${
                          isToday
                            ? 'border-accent/35 bg-[#14130E]'
                            : 'border-white/6 bg-[#0B0B10]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`flex h-8 w-11 shrink-0 items-center justify-center rounded-xl font-mono-num text-[11px] font-black tracking-wider ${
                              isToday
                                ? 'bg-accent/20 text-accent border border-accent/35'
                                : 'bg-white/5 text-[#6E6E78]'
                            }`}
                          >
                            {WEEKDAY_LABELS[dow]}
                          </span>
                          <span className="text-xs font-bold text-[#6E6E78]">
                            Rest Day{isToday ? ' • Today' : ''}
                          </span>
                        </div>
                        <select
                          value=""
                          onChange={(e) => onAssignWeekday(dow, e.target.value || null)}
                          aria-label={`Assign workout to ${WEEKDAY_LABELS[dow]}`}
                          className="max-w-[175px] rounded-xl border border-white/10 bg-[#14141B] px-2.5 py-1.5 text-[11px] font-bold text-[#A1A1AA] hover:border-accent/45 hover:text-white focus:border-accent focus:outline-none cursor-pointer"
                        >
                          <option value="">+ Assign workout…</option>
                          {routines.map((opt) => (
                            <option key={opt.id} value={opt.id}>
                              {cleanWorkoutTitle(opt.name)}
                            </option>
                          ))}
                        </select>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={dow}
                      className={`flex items-center justify-between gap-2.5 rounded-2xl border px-3 py-3 transition-all ${
                        doneThisWeek
                          ? 'border-emerald-500/45 bg-emerald-500/[0.08]'
                          : isUpNext
                          ? 'border-accent/65 bg-accent/10 shadow-accent-soft'
                          : isToday
                          ? 'border-accent/40 bg-[#14130F]'
                          : 'border-white/8 bg-[#0D0D12] hover:border-white/20'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        {/* Hard-Coded SUN–SAT Day Pill (turns emerald check when done!) */}
                        <span
                          className={`flex h-10 w-11 shrink-0 flex-col items-center justify-center rounded-xl font-mono-num text-[10px] font-black tracking-wider leading-none ${
                            doneThisWeek
                              ? 'bg-emerald-500 text-[#09090B] shadow-[0_0_14px_rgba(16,185,129,0.45)]'
                              : isUpNext || isToday
                              ? 'bg-accent text-accent-ink'
                              : 'bg-white/8 text-white/80'
                          }`}
                        >
                          {doneThisWeek ? (
                            <>
                              <Check className="w-3.5 h-3.5 stroke-[3.2]" />
                              <span className="text-[8px] mt-0.5">{WEEKDAY_LABELS[dow]}</span>
                            </>
                          ) : (
                            WEEKDAY_LABELS[dow]
                          )}
                        </span>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {doneToday && (
                              <span className="rounded bg-emerald-500 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-widest text-[#09090B]">
                                DONE TODAY
                              </span>
                            )}
                            {doneThisWeek && !doneToday && (
                              <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-widest text-emerald-300">
                                DONE {doneDayShort}
                              </span>
                            )}
                            {isToday && !doneThisWeek && (
                              <span className="rounded bg-accent px-1.5 py-0.5 text-[9px] font-black uppercase tracking-widest text-accent-ink">
                                TODAY
                              </span>
                            )}
                            {isUpNext && !isToday && (
                              <span className="rounded bg-accent/25 border border-accent/45 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-widest text-accent">
                                UP NEXT
                              </span>
                            )}
                            {/* Inline 1-tap swap / Rest Day dropdown (auto-repeats weekly!) */}
                            <select
                              value={rt.id}
                              onChange={(e) => onAssignWeekday(dow, e.target.value || null)}
                              aria-label={`Change workout for ${WEEKDAY_LABELS[dow]}`}
                              className="rounded-md border border-white/10 bg-black/35 px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-[#9A9AA6] hover:border-accent/45 hover:text-white focus:border-accent focus:outline-none cursor-pointer"
                              title="Change or repeat workout on this weekday"
                            >
                              {routines.map((opt) => (
                                <option key={opt.id} value={opt.id}>
                                  {cleanWorkoutTitle(opt.name)}
                                </option>
                              ))}
                              <option value="">Rest Day</option>
                            </select>
                          </div>

                          <p
                            className={`mt-0.5 truncate font-display italic text-lg sm:text-xl font-black uppercase leading-tight ${
                              doneThisWeek ? 'text-emerald-300' : 'text-white'
                            }`}
                          >
                            {cleanWorkoutTitle(rt.name)}
                          </p>

                          {doneThisWeek && weekSession ? (
                            weekSession.groupClass ? (
                              <p className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 font-mono-num text-[11px] font-bold text-emerald-300/90">
                                <span className="inline-flex items-center gap-1 text-white/90">
                                  <Clock className="w-3 h-3 text-emerald-400" />
                                  {weekSession.groupClass.durationMinutes}m
                                </span>
                                <span className="inline-flex items-center gap-1 text-accent">
                                  <Flame className="w-3 h-3" />
                                  {weekSession.groupClass.customCalories ? '' : '~'}
                                  {getSessionActiveCalories(weekSession, settings)} kcal
                                </span>
                                {weekSession.groupClass.effortRating && (
                                  <span className="uppercase">
                                    {weekSession.groupClass.effortRating}
                                  </span>
                                )}
                              </p>
                            ) : (
                              <p className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 font-mono-num text-[11px] font-bold text-emerald-300/90">
                                <span className="inline-flex items-center gap-1 text-white/90">
                                  <Clock className="w-3 h-3 text-emerald-400" />
                                  {formatClock(weekSession.durationSeconds)}
                                </span>
                                {weekSession.totalVolume > 0 && (
                                  <span className="text-accent">
                                    {weekSession.totalVolume.toLocaleString()} {settings.unit}
                                  </span>
                                )}
                                <span>{weekSession.totalSets} sets</span>
                              </p>
                            )
                          ) : (
                            <p className="mt-0.5 truncate text-[11px] text-[#8E8E98]">
                              {rt.subtitle}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Right Action: Prominent START on Today/Up Next, compact Play/Replay on other rows */}
                      <button
                        type="button"
                        onClick={() => onStartRoutine(rt)}
                        className={`shrink-0 inline-flex items-center justify-center gap-1.5 rounded-xl font-display font-black uppercase tracking-wider active:scale-95 transition-colors ${
                          isUpNext
                            ? 'bg-accent px-4 py-2.5 text-base text-accent-ink shadow-accent-soft'
                            : doneThisWeek
                            ? 'border border-emerald-500/35 bg-emerald-500/12 px-2.5 py-2 text-[10px] font-sans font-extrabold text-emerald-300 hover:bg-emerald-500/20'
                            : 'border border-white/12 bg-white/6 px-3 py-2 text-xs text-white/85 hover:border-accent/50 hover:text-accent'
                        }`}
                        title={
                          doneThisWeek
                            ? 'Completed this week — tap to run again'
                            : `Start ${cleanWorkoutTitle(rt.name)}`
                        }
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        {isUpNext
                          ? rt.tag === 'GROUP CLASS'
                            ? 'Check In'
                            : 'Start'
                          : doneThisWeek
                          ? 'Again'
                          : 'Start'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* This Week Streak & Quick Actions */}
          <div className="md:col-span-5 rounded-3xl border border-white/10 bg-[#121216] p-5 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] text-accent">
                    THIS WEEK
                  </p>
                  <p className="text-[9px] font-bold uppercase tracking-wider text-[#6E6E78]">
                    Resets Sun 12:00 AM
                  </p>
                </div>
                <span className="font-mono-num text-xs font-black text-white">
                  {weekSessions.length} / {goalDays} days
                </span>
              </div>
              <div className="grid grid-cols-7 gap-1.5">
                {Array.from({ length: Math.min(7, goalDays) }).map((_, i) => (
                  <span
                    key={i}
                    className={`h-2.5 rounded-full ${
                      i < weekSessions.length ? 'bg-accent shadow-accent-soft' : 'bg-white/10'
                    }`}
                  />
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <div
                  className="rounded-xl border border-white/8 bg-[#0C0C10] px-3 py-2"
                  title="Net active calories burned above resting metabolism"
                >
                  <p className="text-[9px] font-black uppercase text-[#7A7A86]">ACTIVE BURN</p>
                  <p className="font-mono-num text-sm font-black text-white inline-flex items-center gap-1">
                    <Flame className="w-3.5 h-3.5 text-accent" />~{weekCalories.toLocaleString()}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onOpenHistory}
                  className="rounded-xl border border-white/8 bg-[#0C0C10] px-3 py-2 text-left hover:border-accent/50 transition-colors"
                  title="Open Workout History"
                >
                  <p className="text-[9px] font-black uppercase text-[#7A7A86]">ALL-TIME →</p>
                  <p className="font-mono-num text-sm font-black text-white inline-flex items-center gap-1">
                    <Dumbbell className="w-3.5 h-3.5 text-accent" />
                    {realSessions.length} logged
                  </p>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onOpenCalendar}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/5 py-2 text-[11px] font-black uppercase tracking-wider text-white/85 hover:border-accent/45 hover:text-accent"
              >
                <Calendar className="w-3.5 h-3.5 text-accent" />
                Calendar
              </button>
              <button
                type="button"
                onClick={onOpenCoachAssess}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/5 py-2 text-[11px] font-black uppercase tracking-wider text-white/85 hover:border-accent/45 hover:text-accent"
              >
                <TrendingUp className="w-3.5 h-3.5 text-accent" />
                AI Assess
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Subtle Footer Links: Starter Plans toggle + Data Disclosure */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/8 text-[11px]">
        {!isFirstTimeGuest ? (
          <button
            type="button"
            onClick={() => setShowStartersForActive((p) => !p)}
            className="font-bold text-[#8E8E98] hover:text-accent transition-colors"
          >
            {showStartersForActive
              ? 'Hide starter templates'
              : 'Need a fresh plan? Browse 1-tap starter templates →'}
          </button>
        ) : (
          <span className="text-[#7A7A86]">
            Explore any tab above — sign in only when you want cross-device cloud sync.
          </span>
        )}
        <div className="flex flex-wrap items-center gap-4">
          <button
            type="button"
            onClick={onOpenSponsors}
            className="font-bold text-[#7A7A86] hover:text-accent transition-colors"
          >
            Partners &amp; Sponsors
          </button>
          <button
            type="button"
            onClick={onOpenDisclosure}
            className="inline-flex items-center gap-1.5 font-bold text-[#7A7A86] hover:text-accent transition-colors"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            Data Disclosure &amp; Privacy Policy
          </button>
        </div>
      </div>
    </div>
  );
}
