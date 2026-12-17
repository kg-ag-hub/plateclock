import {
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Dumbbell,
  Flame,
  Play,
  Plus,
  Sparkles,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { getSessionActiveCalories } from '../data/catalog';
import { getCurrentWeekKey } from '../lib/week';
import { resolveWeekSchedule, resolveWeeklySchedule } from '../lib/weeklySchedule';
import {
  getEffortLabel,
  getGroupClassById,
  GROUP_CLASS_CATALOG,
  GROUP_CLASS_CATEGORIES,
} from '../data/groupClasses';
import type {
  AppSettings,
  ScheduledCalendarItem,
  WorkoutRoutine,
  WorkoutSession,
} from '../types';
import { GroupClassLogModal, toLocalDateKey } from './GroupClassLogModal';
import { formatClock } from './RestTimerDock';

interface CalendarViewProps {
  routines: WorkoutRoutine[];
  sessions: WorkoutSession[];
  settings: AppSettings;
  embedded?: boolean;
  onStartRoutine: (routine: WorkoutRoutine) => void;
  onLogGroupClassSession: (session: WorkoutSession, completedScheduledId?: string) => void;
  onDeleteSession: (sessionId: string) => void;
  onUpdateCalendarPlan: (nextPlan: Record<string, ScheduledCalendarItem[]>) => void;
  onOpenSettings: () => void;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

function formatSelectedHeading(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  return dt.toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });
}

function MiniBarbellIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="2" y="9" width="2.4" height="6" rx="0.8" fill="currentColor" />
      <rect x="5" y="6.5" width="2.6" height="11" rx="0.9" fill="currentColor" />
      <rect x="7.6" y="10.8" width="8.8" height="2.4" rx="0.6" fill="currentColor" />
      <rect x="16.4" y="6.5" width="2.6" height="11" rx="0.9" fill="currentColor" />
      <rect x="19.6" y="9" width="2.4" height="6" rx="0.8" fill="currentColor" />
    </svg>
  );
}

export function CalendarView({
  routines,
  sessions,
  settings,
  embedded = false,
  onStartRoutine,
  onLogGroupClassSession,
  onDeleteSession,
  onUpdateCalendarPlan,
  onOpenSettings: _onOpenSettings,
}: CalendarViewProps) {
  const today = new Date();
  const todayKey = toLocalDateKey(today);

  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth()); // 0..11
  const [selectedDateKey, setSelectedDateKey] = useState(todayKey);

  // Quick scheduler state inside Selected Day panel
  const [schedulerOpen, setSchedulerOpen] = useState(false);
  const [scheduleKind, setScheduleKind] = useState<'class' | 'routine'>('class');
  const [schedClassId, setSchedClassId] = useState(GROUP_CLASS_CATALOG[0].id);
  const [schedClassMinutes, setSchedClassMinutes] = useState(GROUP_CLASS_CATALOG[0].defaultMinutes);
  const [schedTimeOfDay, setSchedTimeOfDay] = useState('');
  const [schedRoutineId, setSchedRoutineId] = useState(routines[0]?.id ?? '');

  // Group Class Check-In Modal state
  const [classModal, setClassModal] = useState<{
    open: boolean;
    dateKey: string;
    routineId?: string;
    classTypeId?: string;
    durationMinutes?: number;
    customLabel?: string;
    scheduledItemId?: string;
  }>({ open: false, dateKey: todayKey });

  const calendarPlan = settings.calendarPlan ?? {};

  const routinesById = useMemo(() => new Map(routines.map((r) => [r.id, r])), [routines]);
  const basePlanSchedule = useMemo(
    () => resolveWeeklySchedule(routines, settings.weeklySchedule),
    [routines, settings.weeklySchedule]
  );

  // Resolves the scheduled routines for a specific calendar date:
  // recurring Plan by default + any one-week overrides on that date's week!
  const getWeeklyRoutinesForDate = (dateObj: Date): WorkoutRoutine[] => {
    const wk = getCurrentWeekKey(dateObj);
    const eff = resolveWeekSchedule(
      basePlanSchedule,
      routines,
      settings.weeklyScheduleOverrides,
      wk
    );
    return (eff[dateObj.getDay()] ?? [])
      .map((id) => routinesById.get(id))
      .filter((r): r is WorkoutRoutine => Boolean(r));
  };

  const hasAnyWeeklySchedule = useMemo(
    () => Object.values(basePlanSchedule).some((ids) => ids.length > 0),
    [basePlanSchedule]
  );

  // Index completed sessions by local YYYY-MM-DD
  const sessionsByDate = useMemo(() => {
    const map = new Map<string, WorkoutSession[]>();
    for (const s of sessions) {
      const k = toLocalDateKey(new Date(s.completedAt));
      const arr = map.get(k) ?? [];
      arr.push(s);
      map.set(k, arr);
    }
    return map;
  }, [sessions]);

  // Month stats
  const monthStats = useMemo(() => {
    const prefix = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-`;
    let totalSessions = 0;
    let classCount = 0;
    let totalSeconds = 0;
    let totalCalories = 0;
    const activeDays = new Set<string>();

    for (const [k, list] of sessionsByDate.entries()) {
      if (!k.startsWith(prefix)) continue;
      activeDays.add(k);
      for (const s of list) {
        totalSessions += 1;
        if (s.tag === 'GROUP CLASS' || s.groupClass) classCount += 1;
        totalSeconds += s.durationSeconds || 0;
        totalCalories += getSessionActiveCalories(s, settings);
      }
    }

    return {
      totalSessions,
      classCount,
      activeDays: activeDays.size,
      totalMinutes: Math.round(totalSeconds / 60),
      totalCalories,
    };
  }, [sessionsByDate, viewYear, viewMonth]);

  // Build calendar cells for current viewMonth
  const calendarCells = useMemo(() => {
    const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: Array<{ dateKey: string; dayNum: number } | null> = [];
    for (let i = 0; i < firstDayOfWeek; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      const key = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({ dateKey: key, dayNum: d });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const goToday = () => {
    const now = new Date();
    setViewYear(now.getFullYear());
    setViewMonth(now.getMonth());
    setSelectedDateKey(toLocalDateKey(now));
  };

  const selectedSessions = sessionsByDate.get(selectedDateKey) ?? [];
  const selectedScheduled = calendarPlan[selectedDateKey] ?? [];
  const selectedDateObj = (() => {
    const [y, m, d] = selectedDateKey.split('-').map(Number);
    return new Date(y, (m || 1) - 1, d || 1);
  })();
  const selectedWeekday = selectedDateObj.getDay();
  const selectedWeekdayName = [
    'Sunday',
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
  ][selectedWeekday];
  const selectedWeeklyRoutines = getWeeklyRoutinesForDate(selectedDateObj);

  const handleAddScheduled = (e: React.FormEvent) => {
    e.preventDefault();
    const id = `sch_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
    let item: ScheduledCalendarItem;

    if (scheduleKind === 'class') {
      const def = getGroupClassById(schedClassId);
      item = {
        id,
        kind: 'class',
        classTypeId: def.id,
        label: def.name,
        durationMinutes: Math.max(5, Math.min(240, schedClassMinutes || def.defaultMinutes)),
        timeOfDay: schedTimeOfDay.trim() || undefined,
      };
    } else {
      const rt = routines.find((r) => r.id === schedRoutineId) ?? routines[0];
      if (!rt) return;
      item = {
        id,
        kind: 'routine',
        routineId: rt.id,
        label: rt.name,
        timeOfDay: schedTimeOfDay.trim() || undefined,
      };
    }

    const nextList = [...selectedScheduled, item];
    onUpdateCalendarPlan({
      ...calendarPlan,
      [selectedDateKey]: nextList,
    });
    setSchedTimeOfDay('');
    setSchedulerOpen(false);
  };

  const handleRemoveScheduled = (itemId: string) => {
    const nextList = selectedScheduled.filter((it) => it.id !== itemId);
    const nextPlan = { ...calendarPlan };
    if (nextList.length === 0) {
      delete nextPlan[selectedDateKey];
    } else {
      nextPlan[selectedDateKey] = nextList;
    }
    onUpdateCalendarPlan(nextPlan);
  };

  const formatMinutesShort = (mins: number) => {
    if (mins >= 60) {
      const h = Math.floor(mins / 60);
      const m = mins % 60;
      return m > 0 ? `${h}h ${m}m` : `${h}h`;
    }
    return `${mins}m`;
  };

  return (
    <div
      className={`px-3 sm:px-4 md:px-6 ${
        embedded ? 'pt-1 sm:pt-2' : 'pt-3 sm:pt-5 md:pt-7'
      } pb-24 md:pb-12 max-w-[1080px] mx-auto space-y-3 sm:space-y-5`}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className={`${embedded ? 'hidden sm:block' : ''} text-[10px] font-black uppercase tracking-[0.22em] text-accent`}>
            WORKOUTS &amp; GROUP CLASSES
          </p>
          <h1 className="font-display italic text-2xl sm:text-3xl md:text-4xl font-black uppercase leading-none text-white">
            TRAINING CALENDAR
          </h1>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() =>
              setClassModal({
                open: true,
                dateKey: selectedDateKey,
              })
            }
            className="inline-flex items-center gap-1 rounded-lg sm:rounded-xl bg-accent px-2.5 py-1.5 sm:px-3.5 sm:py-2 text-[10px] sm:text-xs font-black uppercase tracking-wider text-accent-ink shadow-accent-soft active:scale-95"
          >
            <Sparkles className="w-3 h-3 sm:w-3.5 sm:h-3.5 stroke-[2.6]" />
            Log Class
          </button>
        </div>
      </div>

      {/* Compact Monthly Summary Strip (4-up slim bar on mobile so full Calendar Grid fits immediately!) */}
      <div className="grid grid-cols-4 gap-1.5 sm:gap-2.5">
        <div className="rounded-xl sm:rounded-2xl border border-white/8 bg-[#121216] px-2 py-2 sm:px-3.5 sm:py-3">
          <p className="text-[8px] sm:text-[9px] font-black uppercase tracking-wider text-[#7A7A86] truncate">
            {MONTH_NAMES[viewMonth].slice(0, 3)} DONE
          </p>
          <p className="mt-0.5 sm:mt-1 font-mono-num text-base sm:text-xl font-black text-white leading-tight">
            {monthStats.totalSessions}
            <span className="hidden sm:inline text-[11px] font-bold text-[#8E8E98]">
              {' '}({monthStats.activeDays}d)
            </span>
          </p>
        </div>
        <div className="rounded-xl sm:rounded-2xl border border-white/8 bg-[#121216] px-2 py-2 sm:px-3.5 sm:py-3">
          <p className="text-[8px] sm:text-[9px] font-black uppercase tracking-wider text-[#7A7A86] truncate">
            CLASSES
          </p>
          <p className="mt-0.5 sm:mt-1 font-mono-num text-base sm:text-xl font-black text-accent leading-tight">
            {monthStats.classCount}
          </p>
        </div>
        <div className="rounded-xl sm:rounded-2xl border border-white/8 bg-[#121216] px-2 py-2 sm:px-3.5 sm:py-3">
          <p className="text-[8px] sm:text-[9px] font-black uppercase tracking-wider text-[#7A7A86] truncate">
            TIME
          </p>
          <p className="mt-0.5 sm:mt-1 font-mono-num text-base sm:text-xl font-black text-white leading-tight">
            {formatMinutesShort(monthStats.totalMinutes)}
          </p>
        </div>
        <div className="rounded-xl sm:rounded-2xl border border-white/8 bg-[#121216] px-2 py-2 sm:px-3.5 sm:py-3">
          <p className="text-[8px] sm:text-[9px] font-black uppercase tracking-wider text-[#7A7A86] truncate">
            BURN
          </p>
          <p className="mt-0.5 sm:mt-1 font-mono-num text-base sm:text-xl font-black text-emerald-400 leading-tight truncate">
            ~{monthStats.totalCalories.toLocaleString()}
          </p>
        </div>
      </div>

      {/* Main Responsive 2-Column Split: Month Grid + Selected Day Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 sm:gap-5 items-start">
        {/* Left: Month Calendar Grid */}
        <div className="lg:col-span-7 rounded-2xl sm:rounded-3xl border border-white/10 bg-[#121216] p-3 sm:p-5 space-y-2.5 sm:space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display italic text-2xl font-black uppercase text-white">
              {MONTH_NAMES[viewMonth]} <span className="text-accent">{viewYear}</span>
            </h2>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={goToday}
                className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-[10px] font-black uppercase tracking-wider text-white/80 hover:border-accent/50 hover:text-accent"
              >
                Today
              </button>
              <button
                type="button"
                onClick={goPrevMonth}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-white/80 hover:text-white"
                aria-label="Previous month"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={goNextMonth}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-white/80 hover:text-white"
                aria-label="Next month"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Weekday Labels */}
          <div className="grid grid-cols-7 gap-1 text-center">
            {WEEKDAYS.map((day) => (
              <div
                key={day}
                className="py-1 text-[10px] font-black uppercase tracking-wider text-[#7A7A86]"
              >
                {day}
              </div>
            ))}
          </div>

          {/* Day Cells */}
          <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
            {calendarCells.map((cell, idx) => {
              if (!cell) {
                return <div key={`empty-${idx}`} className="aspect-square" />;
              }

              const daySessions = sessionsByDate.get(cell.dateKey) ?? [];
              const dayPlanned = calendarPlan[cell.dateKey] ?? [];
              const cellDateObj = new Date(viewYear, viewMonth, cell.dayNum);
              const weeklyPlanned = getWeeklyRoutinesForDate(cellDateObj);
              const hasLift = daySessions.some((s) => s.tag !== 'GROUP CLASS' && !s.groupClass);
              const hasClass = daySessions.some((s) => s.tag === 'GROUP CLASS' || Boolean(s.groupClass));
              const isUpcomingOrToday = cell.dateKey >= todayKey;
              const hasScheduled =
                isUpcomingOrToday &&
                (dayPlanned.length > 0 ||
                  (weeklyPlanned.length > 0 && daySessions.length === 0));
              const isToday = cell.dateKey === todayKey;
              const isSelected = cell.dateKey === selectedDateKey;

              return (
                <button
                  key={cell.dateKey}
                  type="button"
                  onClick={() => {
                    setSelectedDateKey(cell.dateKey);
                    setSchedulerOpen(false);
                  }}
                  className={`relative flex aspect-square flex-col items-center justify-between rounded-xl sm:rounded-2xl border p-1 sm:p-2 transition-all ${
                    isSelected
                      ? 'border-accent bg-accent/18 shadow-accent-soft'
                      : isToday
                      ? 'border-accent/55 bg-[#191812]'
                      : daySessions.length > 0
                      ? 'border-white/12 bg-[#16161D] hover:border-white/25'
                      : 'border-white/6 bg-[#0D0D11] hover:border-white/15'
                  }`}
                >
                  <span
                    className={`font-mono-num text-xs sm:text-sm font-black leading-none ${
                      isSelected || isToday ? 'text-accent' : 'text-white/90'
                    }`}
                  >
                    {cell.dayNum}
                  </span>

                  {/* Status Indicators (Completed dots + Barbell for Upcoming Planned Workouts!) */}
                  <div className="flex items-center justify-center gap-1 min-h-[14px]">
                    {hasLift && (
                      <span
                        className="h-2 w-2 rounded-full bg-emerald-400"
                        title="Completed Lifting / Cardio"
                      />
                    )}
                    {hasClass && (
                      <span
                        className="h-2 w-2 rounded-full bg-accent"
                        title="Completed Group Class"
                      />
                    )}
                    {hasScheduled && (
                      <span
                        className="text-sky-400/90"
                        title="Upcoming Scheduled Workout"
                      >
                        <MiniBarbellIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Legend */}
          <div className="flex flex-wrap items-center justify-center gap-4 pt-1 border-t border-white/8 text-[10px] font-bold text-[#8E8E98]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              Lift / Cardio Done
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-accent" />
              Group Class Done
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MiniBarbellIcon className="w-3.5 h-3.5 text-sky-400" />
              Upcoming Planned Workout
            </span>
          </div>

          {!hasAnyWeeklySchedule && (
            <p className="text-center text-[11px] text-[#7A7A86]">
              Tip: Assign weekdays (e.g. <strong className="text-white">Every Sunday</strong>) on your{' '}
              <strong className="text-accent">PLAN</strong> cards to auto-fill your recurring weekly calendar.
            </p>
          )}
        </div>

        {/* Right: Selected Day Inspector */}
        <div className="lg:col-span-5 rounded-3xl border border-white/10 bg-[#121216] p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between gap-2 border-b border-white/8 pb-3">
            <div>
              <div className="flex items-center gap-2">
                <CalendarIcon className="w-3.5 h-3.5 text-accent" />
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-accent">
                  {selectedDateKey === todayKey ? 'TODAY' : selectedDateKey}
                </p>
              </div>
              <h3 className="mt-0.5 font-display italic text-2xl font-black uppercase text-white">
                {formatSelectedHeading(selectedDateKey)}
              </h3>
            </div>
          </div>

          {/* Quick Day Actions */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() =>
                setClassModal({
                  open: true,
                  dateKey: selectedDateKey,
                })
              }
              className="flex items-center justify-center gap-1.5 rounded-xl bg-accent py-2.5 text-[11px] font-black uppercase tracking-wider text-accent-ink active:scale-95"
            >
              <Sparkles className="w-3.5 h-3.5 stroke-[2.5]" />
              Log Class
            </button>
            <button
              type="button"
              onClick={() => setSchedulerOpen((prev) => !prev)}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/6 py-2.5 text-[11px] font-black uppercase tracking-wider text-white hover:border-accent/50 hover:text-accent active:scale-95"
            >
              <Plus className="w-3.5 h-3.5" />
              Schedule Day
            </button>
          </div>

          {/* Inline Scheduler Drawer */}
          {schedulerOpen && (
            <form
              onSubmit={handleAddScheduled}
              className="rounded-2xl border border-accent/35 bg-[#161510] p-3.5 space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase tracking-wider text-accent">
                  SCHEDULE ON THIS DATE
                </span>
                <button
                  type="button"
                  onClick={() => setSchedulerOpen(false)}
                  className="text-white/50 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-1 rounded-xl bg-[#0B0B0F] p-1">
                <button
                  type="button"
                  onClick={() => setScheduleKind('class')}
                  className={`rounded-lg py-1.5 text-[11px] font-black uppercase ${
                    scheduleKind === 'class'
                      ? 'bg-accent text-accent-ink'
                      : 'text-[#8E8E98] hover:text-white'
                  }`}
                >
                  Group Class
                </button>
                <button
                  type="button"
                  onClick={() => setScheduleKind('routine')}
                  className={`rounded-lg py-1.5 text-[11px] font-black uppercase ${
                    scheduleKind === 'routine'
                      ? 'bg-accent text-accent-ink'
                      : 'text-[#8E8E98] hover:text-white'
                  }`}
                >
                  Plan Day
                </button>
              </div>

              {scheduleKind === 'class' ? (
                <div className="space-y-2">
                  <select
                    value={schedClassId}
                    onChange={(e) => {
                      setSchedClassId(e.target.value);
                      setSchedClassMinutes(getGroupClassById(e.target.value).defaultMinutes);
                    }}
                    className="w-full rounded-xl border border-white/12 bg-[#0E0E13] px-3 py-2.5 text-xs font-bold text-white focus:border-accent focus:outline-none"
                  >
                    {GROUP_CLASS_CATEGORIES.map((cat) => (
                      <optgroup key={cat} label={cat}>
                        {GROUP_CLASS_CATALOG.filter((c) => c.category === cat).map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      min={5}
                      max={240}
                      value={schedClassMinutes}
                      onChange={(e) => setSchedClassMinutes(Number(e.target.value) || 45)}
                      placeholder="Minutes"
                      className="rounded-xl border border-white/12 bg-[#0E0E13] px-3 py-2 font-mono-num text-xs font-bold text-white focus:border-accent focus:outline-none"
                    />
                    <input
                      type="text"
                      maxLength={20}
                      value={schedTimeOfDay}
                      onChange={(e) => setSchedTimeOfDay(e.target.value)}
                      placeholder="Time (e.g. 9:00 AM)"
                      className="rounded-xl border border-white/12 bg-[#0E0E13] px-3 py-2 text-xs font-bold text-white placeholder:text-[#5C5C68] focus:border-accent focus:outline-none"
                    />
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <select
                    value={schedRoutineId}
                    onChange={(e) => setSchedRoutineId(e.target.value)}
                    className="w-full rounded-xl border border-white/12 bg-[#0E0E13] px-3 py-2.5 text-xs font-bold text-white focus:border-accent focus:outline-none"
                  >
                    {routines.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    maxLength={20}
                    value={schedTimeOfDay}
                    onChange={(e) => setSchedTimeOfDay(e.target.value)}
                    placeholder="Optional time (e.g. 6:30 AM)"
                    className="w-full rounded-xl border border-white/12 bg-[#0E0E13] px-3 py-2 text-xs font-bold text-white placeholder:text-[#5C5C68] focus:border-accent focus:outline-none"
                  />
                </div>
              )}

              <button
                type="submit"
                className="w-full rounded-xl bg-accent py-2 text-xs font-black uppercase tracking-wider text-accent-ink active:scale-95"
              >
                Save to Calendar
              </button>
            </form>
          )}

          {/* Recurring Weekly Plan Routines Scheduled for this Weekday */}
          {selectedWeeklyRoutines.length > 0 && (
            <div className="space-y-2">
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-accent">
                EVERY {selectedWeekdayName.toUpperCase()} PLAN
              </p>
              {selectedWeeklyRoutines.map((rt) => {
                const doneToday = selectedSessions.some(
                  (s) =>
                    s.routineId === rt.id ||
                    (rt.tag === 'GROUP CLASS' &&
                      rt.classMeta &&
                      s.groupClass?.classTypeId === rt.classMeta.classTypeId)
                );
                return (
                  <div
                    key={rt.id}
                    className={`rounded-2xl border p-3 space-y-2 ${
                      doneToday
                        ? 'border-emerald-500/35 bg-emerald-500/8'
                        : 'border-accent/35 bg-[#15140E]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="rounded bg-accent/18 px-1.5 py-0.5 text-[9px] font-black uppercase text-accent">
                            {rt.tag}
                          </span>
                          {doneToday && (
                            <span className="inline-flex items-center gap-1 rounded bg-emerald-500/20 px-1.5 py-0.5 text-[9px] font-black uppercase text-emerald-300">
                              <CheckCircle2 className="w-2.5 h-2.5" />
                              DONE
                            </span>
                          )}
                        </div>
                        <p className="mt-1 truncate text-sm font-extrabold text-white">
                          {rt.name.replace(/\s*\/\/\s*/g, ' — ')}
                        </p>
                        <p className="truncate text-[11px] text-[#8E8E98]">{rt.subtitle}</p>
                      </div>
                    </div>

                    {!doneToday &&
                      (rt.tag === 'GROUP CLASS' && rt.classMeta ? (
                        <button
                          type="button"
                          onClick={() =>
                            setClassModal({
                              open: true,
                              dateKey: selectedDateKey,
                              routineId: rt.id,
                              classTypeId: rt.classMeta?.classTypeId,
                              durationMinutes: rt.classMeta?.durationMinutes,
                            })
                          }
                          className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-accent py-2 text-[11px] font-black uppercase tracking-wider text-accent-ink active:scale-95"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Check In &amp; Log Class
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onStartRoutine(rt)}
                          className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-accent py-2 text-[11px] font-black uppercase tracking-wider text-accent-ink active:scale-95"
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                          Start Session
                        </button>
                      ))}
                  </div>
                );
              })}
            </div>
          )}

          {/* Scheduled Items on Selected Date */}
          {selectedScheduled.length > 0 && (
            <div className="space-y-2">
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-sky-400">
                SCHEDULED ({selectedScheduled.length})
              </p>
              {selectedScheduled.map((item) => {
                const matchedRoutine =
                  item.kind === 'routine'
                    ? routines.find((r) => r.id === item.routineId)
                    : undefined;

                return (
                  <div
                    key={item.id}
                    className="rounded-2xl border border-sky-400/25 bg-[#0D1117] p-3 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="rounded bg-sky-400/15 px-1.5 py-0.5 text-[9px] font-black uppercase text-sky-300">
                            {item.kind === 'class' ? 'GROUP CLASS' : 'PLAN DAY'}
                          </span>
                          {item.timeOfDay && (
                            <span className="font-mono-num text-[10px] font-bold text-[#8E8E98]">
                              {item.timeOfDay}
                            </span>
                          )}
                          {item.durationMinutes && (
                            <span className="font-mono-num text-[10px] font-bold text-[#8E8E98]">
                              • {item.durationMinutes}m
                            </span>
                          )}
                        </div>
                        <p className="mt-1 truncate text-sm font-extrabold text-white">
                          {item.label}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveScheduled(item.id)}
                        className="text-white/40 hover:text-[#FF4D5E]"
                        title="Remove from calendar"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    {item.kind === 'class' ? (
                      <button
                        type="button"
                        onClick={() =>
                          setClassModal({
                            open: true,
                            dateKey: selectedDateKey,
                            classTypeId: item.classTypeId,
                            durationMinutes: item.durationMinutes,
                            scheduledItemId: item.id,
                          })
                        }
                        className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-accent/18 border border-accent/40 py-2 text-[11px] font-black uppercase tracking-wider text-accent hover:bg-accent hover:text-accent-ink transition"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Check In &amp; Rate Effort (1–10)
                      </button>
                    ) : matchedRoutine ? (
                      <button
                        type="button"
                        onClick={() => onStartRoutine(matchedRoutine)}
                        className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/40 py-2 text-[11px] font-black uppercase tracking-wider text-emerald-300 hover:bg-emerald-500 hover:text-[#09090B] transition"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        Start Session
                      </button>
                    ) : null}
                  </div>
                );
              })}
            </div>
          )}

          {/* Completed Workouts on Selected Date */}
          <div className="space-y-2">
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#8E8E98]">
              COMPLETED ({selectedSessions.length})
            </p>

            {selectedSessions.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-white/10 bg-[#0D0D11] p-5 text-center space-y-1">
                <p className="text-xs font-bold text-white/75">No workouts logged on this day</p>
                <p className="text-[11px] text-[#7A7A86]">
                  Tap <strong className="text-accent">Log Class</strong> or{' '}
                  <strong className="text-white">Schedule Day</strong> above.
                </p>
              </div>
            ) : (
              selectedSessions.map((s) => {
                const isClass = s.tag === 'GROUP CLASS' || Boolean(s.groupClass);
                const mins = Math.max(1, Math.round(s.durationSeconds / 60));
                const cals = getSessionActiveCalories(s, settings);
                const effortMeta = s.groupClass
                  ? getEffortLabel(s.groupClass.effortScore)
                  : null;

                return (
                  <div
                    key={s.id}
                    className={`rounded-2xl border p-3.5 space-y-2 ${
                      isClass
                        ? 'border-accent/35 bg-[#15140E]'
                        : 'border-emerald-500/30 bg-[#0F1512]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[9px] font-black uppercase ${
                              isClass
                                ? 'bg-accent/20 text-accent'
                                : 'bg-emerald-500/20 text-emerald-300'
                            }`}
                          >
                            {isClass ? (
                              <Sparkles className="w-2.5 h-2.5" />
                            ) : (
                              <Dumbbell className="w-2.5 h-2.5" />
                            )}
                            {s.tag}
                          </span>
                          {s.groupClass && effortMeta && (
                            <span
                              className={`font-mono-num text-[10px] font-black ${effortMeta.colorClass}`}
                            >
                              Effort {s.groupClass.effortScore}/10
                            </span>
                          )}
                        </div>
                        <p className="mt-1 font-display italic text-xl font-black uppercase leading-tight text-white">
                          {s.routineName.replace(/\s*\/\/\s*/g, ' — ')}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteSession(s.id)}
                        className="text-white/35 hover:text-[#FF4D5E]"
                        title="Delete logged session"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono-num text-[11px] text-[#C4C4CC]">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3 text-accent" />
                        {isClass ? `${mins} min` : formatClock(s.durationSeconds)}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Flame className="w-3 h-3 text-accent" />~{cals} kcal
                      </span>
                      {s.groupClass ? (
                        <span className="inline-flex items-center gap-1 text-emerald-400">
                          <Zap className="w-3 h-3" />
                          {s.groupClass.trainingLoad} sRPE
                        </span>
                      ) : s.totalVolume > 0 ? (
                        <span>
                          {s.totalVolume.toLocaleString()} {settings.unit} • {s.totalSets} sets
                        </span>
                      ) : (
                        <span>{s.totalSets} blocks</span>
                      )}
                    </div>

                    {s.groupClass?.musclesWorked && s.groupClass.musclesWorked.length > 0 && (
                      <div className="flex flex-wrap gap-1 pt-0.5">
                        {s.groupClass.musclesWorked.map((m) => (
                          <span
                            key={m.label}
                            className="rounded-md border border-white/8 bg-black/30 px-2 py-0.5 text-[10px] font-bold text-white/85"
                          >
                            {m.label} <span className="font-mono-num text-accent">{m.pct}%</span>
                          </span>
                        ))}
                      </div>
                    )}

                    {s.groupClass?.notes && (
                      <p className="text-[11px] italic text-[#9A9AA6]">
                        &ldquo;{s.groupClass.notes}&rdquo;
                      </p>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Group Class Check-In Modal */}
      {classModal.open && (
        <GroupClassLogModal
          settings={settings}
          initialDateKey={classModal.dateKey}
          initialRoutineId={classModal.routineId}
          initialClassTypeId={classModal.classTypeId}
          initialDurationMinutes={classModal.durationMinutes}
          initialCustomLabel={classModal.customLabel}
          scheduledItemId={classModal.scheduledItemId}
          onLogSession={onLogGroupClassSession}
          onClose={() => setClassModal((prev) => ({ ...prev, open: false }))}
        />
      )}
    </div>
  );
}
