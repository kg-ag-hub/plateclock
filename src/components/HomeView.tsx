import {
  Activity,
  Award,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Dumbbell,
  Flame,
  Lock,
  LogIn,
  Play,
  Plus,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  TrendingUp,
  Trophy,
  UserPlus,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { getSessionActiveCalories } from '../data/catalog';
import {
  STARTER_PLAN_TEMPLATES,
  type StarterPlanTemplate,
} from '../data/starterTemplates';
import type { CloudUser } from '../lib/cloudSync';
import type { AthleteProfile } from '../lib/progression';
import { getCurrentWeekKey, getStartOfCurrentWeekMs, isSameLocalDay } from '../lib/week';
import {
  buildPlanCategories,
  cleanWorkoutTitle,
  resolveWeekSchedule,
  resolveWeeklySchedule,
  WEEKDAY_FULL,
  WEEKDAY_LABELS,
  WEEKDAY_ORDER,
  weekHasCustomOverrides,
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
  onUpdateWeekdaySlot: (
    weekKey: string,
    weekday: number,
    slotIdx: number,
    routineId: string | null
  ) => void;
  onAddWeekdayRoutine: (weekKey: string, weekday: number, routineId: string) => void;
  onResetWeekOverrides: (weekKey: string) => void;
  onToggleSkipWeekday: (weekday: number) => void;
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
  cloudSyncStatus: _cloudSyncStatus,
  canInstallNative,
  isInstalledApp,
  onInstallApp,
  onUpdateWeekdaySlot,
  onAddWeekdayRoutine,
  onResetWeekOverrides,
  onToggleSkipWeekday,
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
  const [addingSlotForDay, setAddingSlotForDay] = useState<number | null>(null);
  const [weekOffset, setWeekOffset] = useState(0); // 0 = This Week, -1 = Last Week, +1 = Next Week

  const isMobileDevice =
    typeof navigator !== 'undefined' &&
    /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
  const showInstallButton = !isInstalledApp;

  // Build unified Plan Categories across ALL saved plans (Plans = Categories for the single Weekly Schedule!)
  const planCategories = buildPlanCategories(
    savedPlans,
    activePlanId,
    routines,
    settings.planName
  );
  const allRoutines = planCategories.flatMap((cat) => cat.routines);
  const routinesById = new Map(allRoutines.map((rt) => [rt.id, rt]));

  // Build short, clean labels per category (only append "(2)" if the same category has duplicate titles)
  const optionLabelById = new Map<string, string>();
  for (const cat of planCategories) {
    const seen = new Map<string, number>();
    for (const opt of cat.routines) {
      const base = cleanWorkoutTitle(opt.name);
      const key = base.toUpperCase();
      const count = (seen.get(key) ?? 0) + 1;
      seen.set(key, count);
      optionLabelById.set(opt.id, count === 1 ? base : `${base} (${count})`);
    }
  }

  // Weekly stats & multi-week navigation (weeks run Sunday 12:00 AM -> Saturday 11:59 PM local time)
  const nowDate = new Date();
  const startOfTodayMs = new Date(
    nowDate.getFullYear(),
    nowDate.getMonth(),
    nowDate.getDate(),
    0,
    0,
    0,
    0
  ).getTime();
  const currentWeekStartMs = getStartOfCurrentWeekMs(nowDate);
  const currentWeekStartDate = new Date(currentWeekStartMs);
  // DST-safe local calendar arithmetic for viewed Sunday..Saturday week
  const viewedStartDate = new Date(
    currentWeekStartDate.getFullYear(),
    currentWeekStartDate.getMonth(),
    currentWeekStartDate.getDate() + weekOffset * 7,
    0,
    0,
    0,
    0
  );
  const viewedWeekStartMs = viewedStartDate.getTime();
  const viewedEndDate = new Date(
    viewedStartDate.getFullYear(),
    viewedStartDate.getMonth(),
    viewedStartDate.getDate() + 6,
    0,
    0,
    0,
    0
  );
  const viewedWeekEndMs = new Date(
    viewedStartDate.getFullYear(),
    viewedStartDate.getMonth(),
    viewedStartDate.getDate() + 7,
    0,
    0,
    0,
    0
  ).getTime();
  const viewedWeekKey = getCurrentWeekKey(viewedStartDate);
  const isViewingCurrentWeek = weekOffset === 0;
  const isViewingFutureWeek = weekOffset > 0;
  const viewedWeekRangeLabel = `${viewedStartDate.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  })} – ${viewedEndDate.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  })}`;
  const viewedWeekHeading =
    weekOffset === 0
      ? 'THIS WEEK'
      : weekOffset === -1
      ? 'LAST WEEK'
      : weekOffset === 1
      ? 'NEXT WEEK'
      : weekOffset < 0
      ? `${Math.abs(weekOffset)} WEEKS AGO`
      : `IN ${weekOffset} WEEKS`;

  const realSessions = sessions.filter((s) => !s.id.startsWith('demo-'));
  const weekSessions = realSessions.filter((s) => {
    const ms = new Date(s.completedAt).getTime();
    return ms >= viewedWeekStartMs && ms < viewedWeekEndMs;
  });
  // Recurring Plan template (`settings.weeklySchedule`) + any one-week overrides for `viewedWeekKey`
  const basePlanSchedule = resolveWeeklySchedule(allRoutines, settings.weeklySchedule, routines);
  const weeklySchedule = resolveWeekSchedule(
    basePlanSchedule,
    allRoutines,
    settings.weeklyScheduleOverrides,
    viewedWeekKey
  );
  const hasWeekOverrides = weekHasCustomOverrides(
    basePlanSchedule,
    allRoutines,
    settings.weeklyScheduleOverrides,
    viewedWeekKey
  );
  const totalScheduledWorkouts = WEEKDAY_ORDER.reduce<number>((sum, d) => sum + (weeklySchedule[d]?.length ?? 0), 0);
  const goalDays = Math.max(1, totalScheduledWorkouts || settings.weeklyGoalDays || allRoutines.length || 4);
  const weekCalories = weekSessions.reduce(
    (sum, s) => sum + getSessionActiveCalories(s, settings),
    0
  );

  // Group every real session logged during the viewed week by exact weekday (0..6) for locked historical days
  const sessionsByExactWeekday = new Map<number, WorkoutSession[]>();
  const weekSessionsOldestFirst = [...weekSessions].sort(
    (a, b) => new Date(a.completedAt).getTime() - new Date(b.completedAt).getTime()
  );
  for (const s of weekSessionsOldestFirst) {
    const dow = new Date(s.completedAt).getDay();
    const arr = sessionsByExactWeekday.get(dow) ?? [];
    arr.push(s);
    sessionsByExactWeekday.set(dow, arr);
  }

  // Match this week's logged sessions 1-to-1 against scheduled slots (only for current week; past weeks render pure locked history!)
  const matchedBySlotKey = new Map<string, WorkoutSession>();
  const extraSessionsByWeekday = new Map<number, WorkoutSession[]>();
  const usedWeekSessionIds = new Set<string>();

  const sessionMatchesRoutine = (s: WorkoutSession, rt: WorkoutRoutine): boolean => {
    if (s.routineId === rt.id) return true;
    // Also match by cleaned workout title so consolidating legacy duplicate days (e.g. Day 1 & Day 3) keeps completed days green!
    const sessTitle = cleanWorkoutTitle(s.routineName).toUpperCase();
    const rtTitle = cleanWorkoutTitle(rt.name).toUpperCase();
    if (sessTitle && rtTitle && sessTitle === rtTitle) return true;
    return (
      rt.tag === 'GROUP CLASS' &&
      Boolean(rt.classMeta?.classTypeId) &&
      s.groupClass?.classTypeId === rt.classMeta?.classTypeId
    );
  };

  if (isViewingCurrentWeek) {
    // Pass 1: exact weekday slot match
    for (const s of weekSessionsOldestFirst) {
      const dow = new Date(s.completedAt).getDay();
      const daySlots = weeklySchedule[dow] ?? [];
      for (let slotIdx = 0; slotIdx < daySlots.length; slotIdx++) {
        const slotKey = `${dow}:${slotIdx}`;
        if (matchedBySlotKey.has(slotKey)) continue;
        const rt = routinesById.get(daySlots[slotIdx]);
        if (rt && sessionMatchesRoutine(s, rt)) {
          matchedBySlotKey.set(slotKey, s);
          usedWeekSessionIds.add(s.id);
          break;
        }
      }
    }

    // Pass 2: flexible day-swap match across remaining unmatched slots
    for (const s of weekSessionsOldestFirst) {
      if (usedWeekSessionIds.has(s.id)) continue;
      let matched = false;
      for (const d of WEEKDAY_ORDER) {
        const daySlots = weeklySchedule[d] ?? [];
        for (let slotIdx = 0; slotIdx < daySlots.length; slotIdx++) {
          const slotKey = `${d}:${slotIdx}`;
          if (matchedBySlotKey.has(slotKey)) continue;
          const rt = routinesById.get(daySlots[slotIdx]);
          if (rt && sessionMatchesRoutine(s, rt)) {
            matchedBySlotKey.set(slotKey, s);
            usedWeekSessionIds.add(s.id);
            matched = true;
            break;
          }
        }
        if (matched) break;
      }
    }

    // Pass 3: any extra unscheduled workouts / classes completed this week
    for (const s of weekSessionsOldestFirst) {
      if (usedWeekSessionIds.has(s.id)) continue;
      const dow = new Date(s.completedAt).getDay();
      const list = extraSessionsByWeekday.get(dow) ?? [];
      list.push(s);
      extraSessionsByWeekday.set(dow, list);
    }
  }

  // Skipped weekdays scoped strictly to the viewed week key (so skipping a day this week never bleeds into next week!)
  const skippedDaysSet = new Set<number>(
    settings.skippedWeek?.weekKey === viewedWeekKey ? settings.skippedWeek.days : []
  );

  // Highlighted "UP NEXT" slot (only on Current Week, from Today forward)
  const todayDow = nowDate.getDay();
  const upNextTarget: { dow: number; slotIdx: number } | undefined = (() => {
    if (!isViewingCurrentWeek) return undefined;
    for (let d = todayDow; d <= 6; d++) {
      if (skippedDaysSet.has(d)) continue;
      const daySlots = weeklySchedule[d] ?? [];
      for (let slotIdx = 0; slotIdx < daySlots.length; slotIdx++) {
        if (!matchedBySlotKey.has(`${d}:${slotIdx}`)) {
          return { dow: d, slotIdx };
        }
      }
    }
    return undefined;
  })();

  const renderCategorizedOptions = (emptyLabel: string) => (
    <>
      <option value="">{emptyLabel}</option>
      {planCategories.length > 1
        ? planCategories.map((cat) => (
            <optgroup key={cat.planId} label={cat.planName.toUpperCase()}>
              {cat.routines.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {optionLabelById.get(opt.id) ?? cleanWorkoutTitle(opt.name)}
                </option>
              ))}
            </optgroup>
          ))
        : allRoutines.map((opt) => (
            <option key={opt.id} value={opt.id}>
              {optionLabelById.get(opt.id) ?? cleanWorkoutTitle(opt.name)}
            </option>
          ))}
    </>
  );

  const xpPct = Math.min(100, Math.round(profile.levelProgress * 100));

  const handleInstallClick = async () => {
    if (canInstallNative) {
      await onInstallApp();
      return;
    }
    setShowInstallHelp((prev) => !prev);
  };

  return (
    <div className="px-3 sm:px-4 md:px-6 pt-3 sm:pt-5 md:pt-7 pb-24 md:pb-12 max-w-[1040px] mx-auto space-y-3 sm:space-y-5">
      {/* Clean Athlete Hero Banner (Compact mobile-first; avatar lives once in the top bar / sidebar) */}
      <div className="rounded-2xl sm:rounded-3xl border border-accent/30 bg-[#121216] px-3.5 py-3 sm:p-5 studio-stripes">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-4">
          <div className="min-w-0 flex-1 space-y-1 sm:space-y-1.5">
              <h1 className="truncate font-display italic text-2xl sm:text-3xl md:text-4xl font-black uppercase leading-none text-white">
                {displayTitle ? `WELCOME, ${displayTitle}` : 'WELCOME TO PlateClock'}
              </h1>

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10px] font-black tracking-[0.2em] text-accent">
                  {profile.rankTitle}
                </span>
                {!cloudUser && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-white/12 bg-white/6 px-2 py-0.5 text-[10px] font-bold uppercase text-[#A1A1AA]">
                    Guest Mode • Explore Free
                  </span>
                )}
              </div>

              {/* Level & XP Progress Strip (fits on 1 single line on mobile!) */}
              <div className="flex items-center gap-1.5 sm:gap-3 pt-0.5">
                <button
                  type="button"
                  onClick={onOpenProfile}
                  className="flex items-center gap-1.5 sm:gap-2 flex-1 min-w-0 max-w-[260px] text-left group"
                  title="Open Fighter Card & Avatar Roster"
                >
                  <span className="font-mono-num text-[10px] font-black text-accent shrink-0 group-hover:underline">
                    LVL {profile.level}
                  </span>
                  <div className="h-1.5 sm:h-2 flex-1 min-w-[36px] rounded-full bg-white/10 overflow-hidden">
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
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-1.5 sm:px-2 py-0.5 text-[10px] font-extrabold text-white/85 hover:border-accent/45 hover:text-accent"
                  title="Badges"
                >
                  <Award className="w-3 h-3 text-accent" />
                  <span>
                    {profile.unlockedCount}/{profile.badges.length}
                    <span className="hidden sm:inline"> Badges</span>
                  </span>
                </button>
                <button
                  type="button"
                  onClick={onOpenLeaderboard}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-accent/35 bg-accent/10 px-1.5 sm:px-2 py-0.5 text-[10px] font-extrabold text-accent hover:bg-accent hover:text-accent-ink transition-colors"
                  title="Circuit Leaderboard"
                >
                  <Trophy className="w-3 h-3" />
                  <span className="sm:hidden">Ranks</span>
                  <span className="hidden sm:inline">Leaderboard</span>
                </button>
              </div>
          </div>

          {/* Right Side: Account / Sync or Install Actions (only rendered when visible so zero dead space on installed mobile PWA) */}
          {(!cloudUser || showInstallButton) && (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {!cloudUser && (
                <>
                  <button
                    type="button"
                    onClick={() => onOpenAuth('signin')}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-accent/45 bg-accent/12 px-3 py-1.5 sm:px-3.5 sm:py-2 text-xs font-black uppercase tracking-wider text-accent hover:bg-accent hover:text-accent-ink active:scale-95 transition-colors"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenAuth('signup')}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-3 py-1.5 sm:px-3.5 sm:py-2 text-xs font-black uppercase tracking-wider text-accent-ink shadow-accent-soft active:scale-95"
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
                  className="inline-flex items-center gap-1.5 rounded-xl border border-accent/45 bg-accent/15 px-3 py-1.5 sm:px-3.5 sm:py-2 text-xs font-black uppercase tracking-wider text-accent hover:bg-accent hover:text-accent-ink active:scale-95 transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  {isMobileDevice ? 'Install App' : 'Install App'}
                </button>
              )}
            </div>
          )}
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

      {/* ACTIVE ATHLETE DASHBOARD: Full-Width Day-Centric Weekly Calendar -> THIS WEEK Stats Below */}
      {!isFirstTimeGuest && (
        <div className="space-y-4">
          {/* Clean No-Plan Quick Log Card when user chose "No — Just Log Workouts" */}
          {allRoutines.length === 0 && (
            <div className="rounded-3xl border border-white/10 bg-[#121216] p-5 space-y-4">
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

          {/* ONE Unified Full-Width Weekly Calendar (Scroll Past/Future Weeks, Completed/Past Days Locked to History!) */}
          {allRoutines.length > 0 && (
              <div className="rounded-2xl sm:rounded-3xl border border-white/10 bg-[#121216] p-3 sm:p-5 space-y-2.5 sm:space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="font-display italic text-xl sm:text-3xl font-black uppercase leading-none text-white">
                      WEEKLY SCHEDULE
                    </h2>
                    <p className="mt-0.5 text-[10px] font-bold text-[#7A7A86]">
                      {weekOffset < 0
                        ? 'Past week locked to history'
                        : weekOffset > 0
                        ? hasWeekOverrides
                          ? 'Custom tweaks for this week • Recurring Plan unchanged'
                          : 'Recurring Plan • Edits here only change this week'
                        : hasWeekOverrides
                        ? 'Custom tweaks for this week • Recurring Plan unchanged'
                        : 'Edits apply to this week only • Plan recurs weekly'}
                    </p>
                  </div>

                  {/* Week Navigator (< Dec 13 – Dec 19 >) + Reset Week + Log Class */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <div className="inline-flex items-center gap-0.5 rounded-lg sm:rounded-xl border border-white/10 bg-[#0B0B10] p-0.5">
                      <button
                        type="button"
                        onClick={() => {
                          setAddingSlotForDay(null);
                          setWeekOffset((w) => Math.max(-52, w - 1));
                        }}
                        className="flex h-7 w-7 items-center justify-center rounded-md text-[#A1A1AA] hover:bg-white/8 hover:text-white active:scale-95"
                        title="Previous week"
                        aria-label="Previous week"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAddingSlotForDay(null);
                          setWeekOffset(0);
                        }}
                        className="px-1.5 sm:px-2 font-mono-num text-[10px] sm:text-[11px] font-black uppercase tracking-wider text-white hover:text-accent whitespace-nowrap"
                        title={weekOffset !== 0 ? 'Jump back to this week' : viewedWeekHeading}
                      >
                        {viewedWeekRangeLabel}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAddingSlotForDay(null);
                          setWeekOffset((w) => Math.min(52, w + 1));
                        }}
                        className="flex h-7 w-7 items-center justify-center rounded-md text-[#A1A1AA] hover:bg-white/8 hover:text-white active:scale-95"
                        title="Next week"
                        aria-label="Next week"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>

                    {weekOffset >= 0 && hasWeekOverrides && (
                      <button
                        type="button"
                        onClick={() => {
                          setAddingSlotForDay(null);
                          onResetWeekOverrides(viewedWeekKey);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg sm:rounded-xl border border-white/15 bg-white/5 px-2 py-1.5 text-[10px] font-black uppercase tracking-wider text-[#A1A1AA] hover:border-accent/50 hover:text-accent active:scale-95 transition-colors"
                        title="Reset this week back to your recurring Plan"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Reset</span>
                      </button>
                    )}

                    {weekOffset !== 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setAddingSlotForDay(null);
                          setWeekOffset(0);
                        }}
                        className="rounded-lg sm:rounded-xl border border-accent/40 bg-accent/15 px-2 py-1.5 text-[10px] font-black uppercase tracking-wider text-accent hover:bg-accent hover:text-accent-ink active:scale-95 transition-colors"
                      >
                        Today
                      </button>
                    )}

                    {isViewingCurrentWeek && (
                      <button
                        type="button"
                        onClick={onOpenQuickLogClass}
                        className="inline-flex shrink-0 items-center gap-1 rounded-lg sm:rounded-xl border border-white/12 bg-white/6 px-2.5 py-1.5 sm:px-3 sm:py-2 text-[10px] sm:text-[11px] font-black uppercase tracking-wider text-white hover:border-accent/50 hover:text-accent active:scale-95"
                      >
                        <Sparkles className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-accent" />
                        <span className="hidden xs:inline sm:inline">Log Class</span>
                        <span className="xs:hidden sm:hidden">Class</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* 7 Hard-Coded Calendar Days: Sunday -> Saturday (Past/Completed days locked to history!) */}
                <div className="divide-y divide-white/6 rounded-xl sm:rounded-2xl border border-white/8 bg-[#0B0B10] overflow-hidden">
                  {WEEKDAY_ORDER.map((dow) => {
                    // Actual calendar date for this weekday in the viewed Sun..Sat week (DST-safe)
                    const dayDate = new Date(
                      viewedStartDate.getFullYear(),
                      viewedStartDate.getMonth(),
                      viewedStartDate.getDate() + dow,
                      0,
                      0,
                      0,
                      0
                    );
                    const dayStartMs = dayDate.getTime();
                    const isToday = dayStartMs === startOfTodayMs;
                    const isPastDay = dayStartMs < startOfTodayMs;

                    const dateNumeric = `${dayDate.getMonth() + 1}/${dayDate.getDate()}`;
                    const monthShort = dayDate.toLocaleDateString(undefined, { month: 'short' });
                    const dateShort = dayDate.toLocaleDateString(undefined, {
                      month: 'short',
                      day: 'numeric',
                    });

                    // Sessions logged on this exact past calendar day
                    const exactDaySessions = sessionsByExactWeekday.get(dow) ?? [];

                    const daySlotIds = weeklySchedule[dow] ?? [];
                    const daySlots = daySlotIds
                      .map((rid, slotIdx) => {
                        const rt = routinesById.get(rid);
                        const sess = isViewingCurrentWeek
                          ? matchedBySlotKey.get(`${dow}:${slotIdx}`)
                          : undefined;
                        return rt ? { slotIdx, rt, sess } : null;
                      })
                      .filter((x): x is { slotIdx: number; rt: WorkoutRoutine; sess: WorkoutSession | undefined } =>
                        Boolean(x)
                      );
                    const extraSessions = isViewingCurrentWeek
                      ? extraSessionsByWeekday.get(dow) ?? []
                      : [];
                    const hasScheduled = daySlots.length > 0;
                    const doneSlotCount = daySlots.filter((sl) => Boolean(sl.sess)).length;

                    const doneThisWeek = isPastDay
                      ? exactDaySessions.length > 0
                      : (hasScheduled && doneSlotCount === daySlots.length) ||
                        (!hasScheduled && extraSessions.length > 0);
                    const doneToday = Boolean(
                      isToday &&
                        (daySlots.some((sl) => sl.sess && isSameLocalDay(sl.sess.completedAt, nowDate)) ||
                          extraSessions.some((es) => isSameLocalDay(es.completedAt, nowDate)))
                    );
                    const isRestDay = isPastDay
                      ? exactDaySessions.length === 0 && !skippedDaysSet.has(dow)
                      : !hasScheduled && extraSessions.length === 0;
                    const isSkipped = isPastDay
                      ? exactDaySessions.length === 0 && skippedDaysSet.has(dow)
                      : Boolean(isViewingCurrentWeek && hasScheduled && !doneThisWeek && skippedDaysSet.has(dow));
                    const isUpNextDay = Boolean(upNextTarget && upNextTarget.dow === dow);
                    // Only allow tap-to-skip on today or future days in the current week that aren't done yet
                    const canToggleSkip = Boolean(
                      isViewingCurrentWeek && !isPastDay && hasScheduled && !doneThisWeek
                    );
                    const isAddingSlot = addingSlotForDay === dow && !isPastDay;

                    const renderSessionStats = (sess: WorkoutSession) =>
                      sess.groupClass ? (
                        <p className="flex items-center gap-2 pl-0.5 font-mono-num text-[10px] sm:text-[11px] font-bold text-emerald-300/90 truncate">
                          <span className="inline-flex items-center gap-0.5 text-white/90">
                            <Clock className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-emerald-400" />
                            {sess.groupClass.durationMinutes}m
                          </span>
                          <span className="inline-flex items-center gap-0.5 text-accent">
                            <Flame className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                            {sess.groupClass.customCalories ? '' : '~'}
                            {getSessionActiveCalories(sess, settings)} kcal
                          </span>
                          {sess.groupClass.effortRating && (
                            <span className="uppercase">{sess.groupClass.effortRating}</span>
                          )}
                        </p>
                      ) : (
                        <p className="flex items-center gap-2 pl-0.5 font-mono-num text-[10px] sm:text-[11px] font-bold text-emerald-300/90 truncate">
                          <span className="inline-flex items-center gap-0.5 text-white/90">
                            <Clock className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-emerald-400" />
                            {formatClock(sess.durationSeconds)}
                          </span>
                          {sess.totalVolume > 0 && (
                            <span className="text-accent">
                              {sess.totalVolume.toLocaleString()} {settings.unit}
                            </span>
                          )}
                          <span>{sess.totalSets} sets</span>
                        </p>
                      );

                    const renderLockedHistoryCard = (
                      sess: WorkoutSession,
                      trailingSlot?: React.ReactNode
                    ) => (
                      <div key={sess.id} className="space-y-0.5 sm:space-y-1">
                        <div className="flex items-center gap-1.5 sm:gap-2">
                          <button
                            type="button"
                            onClick={onOpenHistory}
                            title="Locked to history — tap to inspect set-by-set details"
                            className="flex flex-1 min-w-0 items-center justify-between gap-2 rounded-lg sm:rounded-xl border border-emerald-500/35 bg-[#0D2118] px-2.5 py-1.5 sm:px-3 sm:py-2 text-left hover:border-emerald-400/60 transition-colors"
                          >
                            <span className="truncate text-xs sm:text-sm font-extrabold uppercase text-emerald-200">
                              {cleanWorkoutTitle(sess.routineName)}
                            </span>
                            <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-emerald-500/18 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider text-emerald-300">
                              <Lock className="w-2.5 h-2.5" />
                              <span className="hidden sm:inline">Logged</span>
                            </span>
                          </button>
                          {trailingSlot}
                        </div>
                        {renderSessionStats(sess)}
                      </div>
                    );

                    return (
                      <div
                        key={dow}
                        className={`flex items-start gap-2 sm:gap-3 px-2.5 py-2 sm:px-3.5 sm:py-2.5 transition-colors ${
                          doneThisWeek
                            ? 'bg-emerald-500/[0.13]'
                            : isSkipped
                            ? 'bg-rose-500/[0.08]'
                            : isUpNextDay
                            ? 'bg-accent/[0.09]'
                            : isRestDay
                            ? 'bg-[#141917]'
                            : 'bg-transparent hover:bg-white/[0.02]'
                        }`}
                      >
                        {/* LEFT: Hard-Coded Day of Week (past/done days locked; tap today/future badge to skip) */}
                        <button
                          type="button"
                          disabled={!canToggleSkip}
                          onClick={() => {
                            if (canToggleSkip) onToggleSkipWeekday(dow);
                          }}
                          title={
                            !canToggleSkip
                              ? undefined
                              : isSkipped
                              ? `Un-skip ${WEEKDAY_FULL[dow]}`
                              : `Tap to skip ${WEEKDAY_FULL[dow]} & move Up Next forward`
                          }
                          className={`flex items-center gap-2 sm:gap-2.5 w-[44px] sm:w-[172px] shrink-0 text-left pt-0.5 ${
                            canToggleSkip
                              ? 'cursor-pointer active:scale-95 transition-transform group'
                              : 'cursor-default'
                          }`}
                        >
                          <div
                            className={`flex flex-col items-center justify-center w-[44px] sm:w-9 h-[38px] sm:h-9 rounded-lg sm:rounded-xl shrink-0 leading-none transition-colors ${
                              doneThisWeek
                                ? 'bg-emerald-500 text-[#09090B] shadow-[0_0_10px_rgba(16,185,129,0.45)]'
                                : isSkipped
                                ? 'bg-rose-500 text-white shadow-[0_0_10px_rgba(244,63,94,0.45)]'
                                : isUpNextDay
                                ? 'bg-accent text-accent-ink shadow-accent-soft'
                                : isRestDay
                                ? 'border border-[#4B5E56] bg-[#1E2723] text-[#9EB3A9]'
                                : isToday
                                ? 'border border-accent/45 bg-accent/15 text-accent'
                                : canToggleSkip
                                ? 'bg-white/7 text-[#A1A1AA] group-hover:bg-rose-500/20 group-hover:text-rose-300'
                                : 'bg-white/7 text-[#A1A1AA]'
                            }`}
                          >
                            {/* Mobile: SUN + check/skip/next/rest/date inside the compact left tile */}
                            <span className="sm:hidden inline-flex items-center gap-0.5 font-mono-num text-[10px] font-black tracking-wide">
                              {doneThisWeek && <Check className="w-2.5 h-2.5 stroke-[3.5]" />}
                              {isSkipped && <X className="w-2.5 h-2.5 stroke-[3.5]" />}
                              {WEEKDAY_LABELS[dow]}
                            </span>
                            <span
                              className={`sm:hidden mt-0.5 font-mono-num text-[8px] font-extrabold ${
                                doneThisWeek || isSkipped || isUpNextDay
                                  ? 'opacity-90'
                                  : isRestDay
                                  ? 'text-[#7F948B]'
                                  : 'text-[#7A7A86]'
                              }`}
                            >
                              {isSkipped
                                ? 'SKIP'
                                : isUpNextDay
                                ? isToday
                                  ? 'TODAY'
                                  : 'NEXT'
                                : isRestDay
                                ? isToday
                                  ? 'TODAY'
                                  : 'REST'
                                : dateNumeric}
                            </span>

                            {/* Desktop: calendar date always visible (with check for done, X for skipped, month for upcoming) */}
                            <span className="hidden sm:inline-flex flex-col items-center justify-center leading-none">
                              {doneThisWeek ? (
                                <>
                                  <Check className="w-3 h-3 stroke-[3.5]" />
                                  <span className="font-mono-num text-[12px] font-black leading-tight">
                                    {dayDate.getDate()}
                                  </span>
                                </>
                              ) : isSkipped ? (
                                <>
                                  <X className="w-3 h-3 stroke-[3.5]" />
                                  <span className="font-mono-num text-[12px] font-black leading-tight">
                                    {dayDate.getDate()}
                                  </span>
                                </>
                              ) : (
                                <>
                                  <span className="text-[7px] font-black uppercase tracking-wider opacity-75">
                                    {monthShort}
                                  </span>
                                  <span className="font-mono-num text-[13px] font-black leading-tight">
                                    {dayDate.getDate()}
                                  </span>
                                </>
                              )}
                            </span>
                          </div>

                          {/* Desktop full day name + date */}
                          <div className="hidden sm:block min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span
                                className={`font-display italic text-lg font-black uppercase leading-none ${
                                  doneThisWeek
                                    ? 'text-emerald-300'
                                    : isSkipped
                                    ? 'text-rose-400 line-through'
                                    : isUpNextDay
                                    ? 'text-accent'
                                    : isRestDay
                                    ? 'text-[#96ABA1]'
                                    : 'text-white'
                                }`}
                              >
                                {WEEKDAY_FULL[dow]}
                              </span>
                              {isSkipped && (
                                <span className="rounded bg-rose-500 px-1.5 py-0.5 text-[8px] font-black uppercase tracking-widest text-white">
                                  SKIPPED
                                </span>
                              )}
                              {!isSkipped && isUpNextDay && (
                                <span className="rounded bg-accent px-1.5 py-0.5 text-[8px] font-black uppercase tracking-widest text-accent-ink">
                                  {isToday ? 'TODAY' : 'UP NEXT'}
                                </span>
                              )}
                              {isRestDay && (
                                <span className="rounded border border-[#465951] bg-[#1D2622] px-1.5 py-0.5 text-[8px] font-black uppercase tracking-widest text-[#8FA89D]">
                                  {isToday ? 'TODAY • REST' : 'REST'}
                                </span>
                              )}
                              {doneToday && (
                                <span className="rounded bg-emerald-500 px-1.5 py-0.5 text-[8px] font-black uppercase tracking-widest text-[#09090B]">
                                  DONE
                                </span>
                              )}
                            </div>
                            <p className="mt-0.5 font-mono-num text-[10px] font-bold text-[#7A7A86]">
                              {dateShort}
                              {doneThisWeek && !doneToday ? ' • Locked' : ''}
                              {isSkipped && !isPastDay ? ' • Tap to undo' : ''}
                              {isRestDay ? (isPastDay ? ' • Rested' : ' • Recovery') : ''}
                              {!isPastDay && daySlots.length > 1 ? ` • ${daySlots.length} workouts` : ''}
                            </p>
                          </div>
                        </button>

                        {/* RIGHT AREA: Past Days Locked to History | Today & Future Editable */}
                        <div className="flex-1 min-w-0 space-y-2">
                          {isPastDay ? (
                            /* STRICTLY PAST DAY: 100% Locked to History (zero dropdowns, zero Start/Again buttons!) */
                            exactDaySessions.length > 0 ? (
                              exactDaySessions.map((sess) => renderLockedHistoryCard(sess))
                            ) : (
                              <div className="flex items-center justify-between rounded-lg sm:rounded-xl border border-[#2C3732] bg-[#131816]/80 px-2.5 py-1.5 sm:px-3 sm:py-2 text-xs sm:text-sm font-bold text-[#7F948B]">
                                <span>{isSkipped ? 'Skipped' : 'Rest Day'}</span>
                                <Lock className="w-3 h-3 opacity-50" />
                              </div>
                            )
                          ) : daySlots.length === 0 ? (
                            /* Today or Future Rest Day: pick any workout from Plan Categories */
                            <div className="flex items-center gap-1.5 sm:gap-2">
                              <select
                                value=""
                                onChange={(e) => {
                                  if (e.target.value) {
                                    onUpdateWeekdaySlot(viewedWeekKey, dow, 0, e.target.value);
                                  }
                                }}
                                aria-label={`Assign workout to ${WEEKDAY_FULL[dow]}`}
                                className="flex-1 min-w-0 rounded-lg sm:rounded-xl border border-[#34423C] bg-[#151B18] px-2 py-1.5 sm:px-3 sm:py-2 text-xs sm:text-sm font-extrabold text-[#93A89E] hover:border-[#4D635A] hover:text-[#BDD1C7] focus:border-accent focus:outline-none cursor-pointer transition-colors"
                              >
                                {renderCategorizedOptions('Rest Day')}
                              </select>
                            </div>
                          ) : (
                            /* Today or Future Scheduled Workout Slots */
                            daySlots.map(({ slotIdx, rt, sess }) => {
                              const slotDone = Boolean(sess);
                              const isUpNextSlot = Boolean(
                                upNextTarget &&
                                  upNextTarget.dow === dow &&
                                  upNextTarget.slotIdx === slotIdx
                              );

                              // Completed slot on Today: LOCKED to History (no "Again" button!), still allow "+" to add a 2nd workout today!
                              if (slotDone && sess) {
                                return renderLockedHistoryCard(
                                  sess,
                                  slotIdx === 0 && !isAddingSlot ? (
                                    <button
                                      type="button"
                                      onClick={() => setAddingSlotForDay(dow)}
                                      className="flex h-8 w-8 sm:h-10 sm:w-9 shrink-0 items-center justify-center rounded-lg sm:rounded-xl border border-white/15 bg-white/5 text-[#9A9AA6] hover:border-accent/50 hover:text-accent active:scale-95 transition-colors"
                                      title={`Add a 2nd workout to ${WEEKDAY_FULL[dow]}`}
                                      aria-label={`Add a 2nd workout to ${WEEKDAY_FULL[dow]}`}
                                    >
                                      <Plus className="w-3.5 h-3.5" />
                                    </button>
                                  ) : undefined
                                );
                              }

                              return (
                                <div key={`${dow}-${slotIdx}-${rt.id}`} className="space-y-0.5 sm:space-y-1">
                                  <div className="flex items-center gap-1.5 sm:gap-2">
                                    <select
                                      value={rt.id}
                                      onChange={(e) =>
                                        onUpdateWeekdaySlot(
                                          viewedWeekKey,
                                          dow,
                                          slotIdx,
                                          e.target.value || null
                                        )
                                      }
                                      aria-label={`Workout ${slotIdx + 1} assigned to ${WEEKDAY_FULL[dow]}`}
                                      className={`flex-1 min-w-0 h-8 sm:h-10 rounded-lg sm:rounded-xl border px-2 sm:px-3 text-xs sm:text-sm font-extrabold focus:border-accent focus:outline-none cursor-pointer transition-colors ${
                                        isSkipped
                                          ? 'border-rose-500/35 bg-[#1B0F13] text-rose-200/75'
                                          : isUpNextSlot
                                          ? 'border-accent/55 bg-[#121218] text-white'
                                          : isUpNextDay
                                          ? 'border-accent/35 bg-[#121218] text-white hover:border-accent/60'
                                          : 'border-white/15 bg-[#14141B] text-white hover:border-accent/45'
                                      }`}
                                    >
                                      {renderCategorizedOptions(
                                        daySlots.length > 1 ? '× Remove this workout' : 'Rest Day'
                                      )}
                                    </select>

                                    {/* Uniform middle action column: "+" on Slot 1, "×" quick-remove on Slot 2+ so every dropdown aligns identically */}
                                    {slotIdx === 0 ? (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setAddingSlotForDay(isAddingSlot ? null : dow)
                                        }
                                        className={`flex h-8 w-8 sm:h-10 sm:w-9 shrink-0 items-center justify-center rounded-lg sm:rounded-xl border active:scale-95 transition-colors ${
                                          isAddingSlot
                                            ? 'border-accent/60 bg-accent/15 text-accent'
                                            : 'border-white/15 bg-white/5 text-[#9A9AA6] hover:border-accent/50 hover:text-accent'
                                        }`}
                                        title={
                                          isAddingSlot
                                            ? 'Close add workout picker'
                                            : `Add another workout to ${WEEKDAY_FULL[dow]}`
                                        }
                                        aria-label={
                                          isAddingSlot
                                            ? 'Close add workout picker'
                                            : `Add another workout to ${WEEKDAY_FULL[dow]}`
                                        }
                                      >
                                        <Plus
                                          className={`w-3.5 h-3.5 transition-transform ${
                                            isAddingSlot ? 'rotate-45' : ''
                                          }`}
                                        />
                                      </button>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          onUpdateWeekdaySlot(viewedWeekKey, dow, slotIdx, null)
                                        }
                                        className="flex h-8 w-8 sm:h-10 sm:w-9 shrink-0 items-center justify-center rounded-lg sm:rounded-xl border border-white/15 bg-white/5 text-[#9A9AA6] hover:border-rose-500/50 hover:bg-rose-500/15 hover:text-rose-300 active:scale-95 transition-colors"
                                        title={`Remove ${cleanWorkoutTitle(rt.name)} from ${WEEKDAY_FULL[dow]}`}
                                        aria-label={`Remove ${cleanWorkoutTitle(rt.name)} from ${WEEKDAY_FULL[dow]}`}
                                      >
                                        <X className="w-3.5 h-3.5" />
                                      </button>
                                    )}

                                    {/* Per-slot Action Button (uniform width & height across all slots on a day!) */}
                                    {!isViewingFutureWeek && (
                                      <div
                                        className={`flex shrink-0 ${
                                          isUpNextDay
                                            ? 'w-[70px] sm:w-[100px]'
                                            : 'w-8 sm:w-[100px]'
                                        }`}
                                      >
                                        <button
                                          type="button"
                                          onClick={() => onStartRoutine(rt)}
                                          className={`inline-flex h-8 sm:h-10 w-full items-center justify-center gap-1 sm:gap-1.5 rounded-lg sm:rounded-xl font-display font-black uppercase tracking-wider active:scale-95 transition-colors ${
                                            isUpNextSlot
                                              ? 'bg-accent text-xs sm:text-sm text-accent-ink shadow-accent-soft'
                                              : isUpNextDay
                                              ? 'border border-accent/45 bg-accent/14 text-xs sm:text-sm text-white hover:bg-accent/25 hover:border-accent'
                                              : 'border border-white/15 bg-white/6 text-xs sm:text-sm text-white/85 hover:border-accent/50 hover:text-accent'
                                          }`}
                                          title={`Start ${cleanWorkoutTitle(rt.name)}`}
                                        >
                                          <Play className="w-3 h-3 sm:w-3.5 sm:h-3.5 fill-current shrink-0" />
                                          {isUpNextDay ? (
                                            <span>{rt.tag === 'GROUP CLASS' ? 'Log' : 'Start'}</span>
                                          ) : (
                                            <span className="hidden sm:inline">
                                              {rt.tag === 'GROUP CLASS' ? 'Log' : 'Start'}
                                            </span>
                                          )}
                                        </button>
                                      </div>
                                    )}
                                  </div>

                                  {rt.subtitle ? (
                                    <p className="hidden sm:block truncate pl-1 text-[11px] text-[#7A7A86]">
                                      {rt.subtitle}
                                    </p>
                                  ) : null}
                                </div>
                              );
                            })
                          )}

                          {/* Inline "+ Add another workout" picker when user tapped "+" on today/future day */}
                          {isAddingSlot && (
                            <div className="flex items-center gap-1.5 sm:gap-2 pt-0.5">
                              <select
                                autoFocus
                                value=""
                                onChange={(e) => {
                                  if (e.target.value) {
                                    onAddWeekdayRoutine(viewedWeekKey, dow, e.target.value);
                                  }
                                  setAddingSlotForDay(null);
                                }}
                                aria-label={`Add second workout to ${WEEKDAY_FULL[dow]}`}
                                className="flex-1 min-w-0 h-8 sm:h-10 rounded-lg sm:rounded-xl border border-accent/55 bg-[#121218] px-2 sm:px-3 text-xs sm:text-sm font-extrabold text-accent focus:outline-none cursor-pointer"
                              >
                                {renderCategorizedOptions(`+ Pick workout to add to ${WEEKDAY_FULL[dow]}...`)}
                              </select>
                              <button
                                type="button"
                                onClick={() => setAddingSlotForDay(null)}
                                className="flex h-8 w-8 sm:h-10 sm:w-9 shrink-0 items-center justify-center rounded-lg sm:rounded-xl border border-white/15 bg-white/5 text-[#9A9AA6] hover:text-white"
                                aria-label="Cancel adding workout"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                              {!isViewingFutureWeek && daySlots.some((s) => !s.sess) && (
                                <div
                                  className={`shrink-0 ${
                                    isUpNextDay ? 'w-[70px] sm:w-[100px]' : 'w-8 sm:w-[100px]'
                                  }`}
                                  aria-hidden="true"
                                />
                              )}
                            </div>
                          )}

                          {/* Any extra unscheduled workouts or classes completed on Today */}
                          {!isPastDay && extraSessions.map((es) => renderLockedHistoryCard(es))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
          )}

          {/* THIS WEEK Summary Card — reflects whichever week you're viewing! */}
          <div className="rounded-3xl border border-white/10 bg-[#121216] p-4 sm:p-5 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-baseline gap-2.5">
                <p className="text-[11px] font-black uppercase tracking-[0.2em] text-accent">
                  {viewedWeekHeading}
                </p>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#6E6E78]">
                  {isViewingCurrentWeek ? 'Resets Sun 12:00 AM' : viewedWeekRangeLabel}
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

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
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
              <button
                type="button"
                onClick={onOpenCalendar}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/5 py-2.5 text-[11px] font-black uppercase tracking-wider text-white/85 hover:border-accent/45 hover:text-accent"
              >
                <Calendar className="w-3.5 h-3.5 text-accent" />
                Calendar
              </button>
              <button
                type="button"
                onClick={onOpenCoachAssess}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/5 py-2.5 text-[11px] font-black uppercase tracking-wider text-white/85 hover:border-accent/45 hover:text-accent"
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
