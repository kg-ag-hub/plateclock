import { Calendar, Check, Clock, Flame, Sparkles, X, Zap } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  calcGroupClassMetrics,
  getEffortLabel,
  getGroupClassById,
  GROUP_CLASS_CATALOG,
  GROUP_CLASS_CATEGORIES,
} from '../data/groupClasses';
import type { AppSettings, EffortRating, WorkoutSession } from '../types';

function scoreToEffortRating(score: number): EffortRating {
  if (score <= 5) return 'easy';
  if (score <= 7) return 'medium';
  return 'challenging';
}

const DURATION_PRESETS = [30, 45, 50, 60, 75];

interface GroupClassLogModalProps {
  settings: AppSettings;
  initialDateKey: string; // YYYY-MM-DD
  initialClassTypeId?: string;
  initialDurationMinutes?: number;
  initialCustomLabel?: string;
  scheduledItemId?: string;
  onLogSession: (session: WorkoutSession, completedScheduledId?: string) => void;
  onClose: () => void;
}

export function toLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function GroupClassLogModal({
  settings,
  initialDateKey,
  initialClassTypeId,
  initialDurationMinutes,
  initialCustomLabel,
  scheduledItemId,
  onLogSession,
  onClose,
}: GroupClassLogModalProps) {
  const defaultClass = getGroupClassById(initialClassTypeId ?? GROUP_CLASS_CATALOG[0].id);

  const [classTypeId, setClassTypeId] = useState<string>(defaultClass.id);
  const [durationMinutes, setDurationMinutes] = useState<number>(
    initialDurationMinutes ?? defaultClass.defaultMinutes
  );
  const [effortScore, setEffortScore] = useState<number>(7);
  const [effortRating, setEffortRating] = useState<EffortRating>('medium');
  const [customCaloriesInput, setCustomCaloriesInput] = useState<string>('');
  const [dateKey, setDateKey] = useState<string>(initialDateKey || toLocalDateKey(new Date()));
  const [customLabel, setCustomLabel] = useState<string>(initialCustomLabel ?? '');
  const [notes, setNotes] = useState<string>('');

  const parsedCustomCalories = (() => {
    const trimmed = customCaloriesInput.trim();
    if (!trimmed) return undefined;
    const n = Math.round(Number(trimmed));
    return Number.isFinite(n) && n > 0 && n <= 3500 ? n : undefined;
  })();

  const classDef = useMemo(() => getGroupClassById(classTypeId), [classTypeId]);
  const effortMeta = useMemo(() => getEffortLabel(effortScore), [effortScore]);

  const metrics = useMemo(
    () =>
      calcGroupClassMetrics({
        classDef,
        durationMinutes,
        effortScore,
        bodyWeight: settings.bodyWeight,
        unit: settings.unit,
      }),
    [classDef, durationMinutes, effortScore, settings.bodyWeight, settings.unit]
  );

  const finalCalories = parsedCustomCalories ?? metrics.estimatedCalories;

  const handlePickEffortTier = (tier: EffortRating) => {
    setEffortRating(tier);
    setEffortScore(tier === 'easy' ? 4 : tier === 'medium' ? 7 : 9);
  };

  const handlePickEffortNumber = (num: number) => {
    setEffortScore(num);
    setEffortRating(scoreToEffortRating(num));
  };

  const handleChangeClass = (nextId: string) => {
    setClassTypeId(nextId);
    const nextDef = getGroupClassById(nextId);
    setDurationMinutes(nextDef.defaultMinutes);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const mins = Math.max(5, Math.min(240, Math.round(durationMinutes || classDef.defaultMinutes)));
    const durationSeconds = mins * 60;

    // Anchor timestamp on selected local date (noon for past/future dates, current time for today)
    const todayKey = toLocalDateKey(new Date());
    let completedDate: Date;
    if (dateKey === todayKey) {
      completedDate = new Date();
    } else {
      const [y, m, d] = dateKey.split('-').map(Number);
      completedDate = new Date(y, (m || 1) - 1, d || 1, 12, 0, 0);
    }
    const startedDate = new Date(completedDate.getTime() - durationSeconds * 1000);

    const trimmedCustom = customLabel.trim();
    const displayName = trimmedCustom
      ? `${trimmedCustom} (${classDef.name})`
      : classDef.name;

    const session: WorkoutSession = {
      id: `cls_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      routineId: `class:${classDef.id}`,
      routineName: displayName,
      tag: 'GROUP CLASS',
      startedAt: startedDate.toISOString(),
      completedAt: completedDate.toISOString(),
      durationSeconds,
      totalVolume: 0,
      totalReps: 0,
      totalSets: 1,
      estimatedCalories: finalCalories,
      caloriesModel: 'net_v2',
      exercises: [],
      prs: [],
      groupClass: {
        classTypeId: classDef.id,
        className: classDef.name,
        category: classDef.category,
        customLabel: trimmedCustom || undefined,
        durationMinutes: mins,
        effortScore,
        effortRating,
        customCalories: parsedCustomCalories,
        trainingLoad: metrics.trainingLoad,
        musclesWorked: metrics.musclesWorked,
        notes: notes.trim() || undefined,
      },
    };

    onLogSession(session, scheduledItemId);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[85] flex items-end sm:items-center justify-center bg-black/85 backdrop-blur-sm">
      <div className="flex max-h-[93dvh] w-full max-w-[520px] flex-col rounded-t-3xl sm:rounded-3xl border border-accent/40 bg-[#101015] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 bg-[#14141B] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent text-accent-ink shadow-accent-soft">
              <Sparkles className="w-4 h-4 stroke-[2.5]" />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.22em] text-accent">
                GROUP CLASS &amp; STUDIO CHECK-IN
              </p>
              <h2 className="font-display italic text-2xl font-black uppercase leading-none text-white">
                LOG GROUP CLASS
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

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {/* 1. Class Dropdown */}
          <div>
            <label className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#8E8E98]">
              1. PICK CLASS TYPE
            </label>
            <select
              value={classTypeId}
              onChange={(e) => handleChangeClass(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#16161E] px-3.5 py-3 text-sm font-bold text-white focus:border-accent focus:outline-none"
            >
              {GROUP_CLASS_CATEGORIES.map((cat) => (
                <optgroup key={cat} label={cat}>
                  {GROUP_CLASS_CATALOG.filter((c) => c.category === cat).map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.defaultMinutes}m typical)
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
            <p className="mt-1.5 text-[11px] text-[#9A9AA6]">{classDef.shortDesc}</p>
          </div>

          {/* 2. Duration (Presets + Custom Minutes) & Date */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-7">
              <label className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#8E8E98]">
                <Clock className="w-3 h-3 text-accent" />
                2. CLASS DURATION (MIN)
              </label>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {DURATION_PRESETS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setDurationMinutes(m)}
                    className={`rounded-lg px-2.5 py-1.5 font-mono-num text-xs font-extrabold transition ${
                      durationMinutes === m
                        ? 'bg-accent text-accent-ink'
                        : 'border border-white/10 bg-[#16161E] text-[#A1A1AA] hover:text-white'
                    }`}
                  >
                    {m}m
                  </button>
                ))}
              </div>
              <div className="mt-2 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setDurationMinutes((d) => Math.max(5, d - 5))}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/12 bg-[#16161E] font-mono-num text-sm font-black text-white hover:border-accent/50"
                >
                  -5
                </button>
                <input
                  type="number"
                  min={5}
                  max={240}
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Math.max(5, Math.min(240, Number(e.target.value) || 0)))}
                  className="w-full rounded-xl border border-white/12 bg-[#16161E] py-2 text-center font-mono-num text-sm font-black text-white focus:border-accent focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setDurationMinutes((d) => Math.min(240, d + 5))}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/12 bg-[#16161E] font-mono-num text-sm font-black text-white hover:border-accent/50"
                >
                  +5
                </button>
              </div>
            </div>

            <div className="sm:col-span-5">
              <label className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#8E8E98]">
                <Calendar className="w-3 h-3 text-accent" />
                DATE
              </label>
              <input
                type="date"
                value={dateKey}
                onChange={(e) => setDateKey(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-white/12 bg-[#16161E] px-3 py-2.5 font-mono-num text-xs font-bold text-white focus:border-accent focus:outline-none"
              />
            </div>
          </div>

          {/* 3. How Hard Was It? (Easy / Medium / Challenging + optional 1–10 fine-tune) */}
          <div className="rounded-2xl border border-white/10 bg-[#14141B] p-3.5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <label className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#8E8E98]">
                3. HOW HARD WAS IT?
              </label>
              <span className={`text-[10px] font-black uppercase tracking-wider ${effortMeta.colorClass}`}>
                {effortScore}/10 • {effortMeta.label}
              </span>
            </div>

            {/* Big Mobile-First Easy / Medium / Challenging Buttons */}
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  {
                    id: 'easy' as const,
                    label: 'EASY',
                    sub: 'Light / cruising',
                    activeCls: 'border-emerald-400 bg-emerald-500/20 text-emerald-300',
                  },
                  {
                    id: 'medium' as const,
                    label: 'MEDIUM',
                    sub: 'Solid sweat',
                    activeCls: 'border-accent bg-accent/20 text-accent',
                  },
                  {
                    id: 'challenging' as const,
                    label: 'CHALLENGING',
                    sub: 'Pushed hard',
                    activeCls: 'border-[#FF4D5E] bg-[#FF4D5E]/20 text-[#FF7582]',
                  },
                ]
              ).map((tier) => {
                const active = effortRating === tier.id;
                return (
                  <button
                    key={tier.id}
                    type="button"
                    onClick={() => handlePickEffortTier(tier.id)}
                    className={`rounded-xl border py-2.5 px-2 text-center transition-all active:scale-95 ${
                      active
                        ? `${tier.activeCls} shadow-sm`
                        : 'border-white/10 bg-[#0D0D12] text-[#9A9AA6] hover:text-white'
                    }`}
                  >
                    <p className="text-xs font-black uppercase tracking-wider leading-tight">
                      {tier.label}
                    </p>
                    <p className="mt-0.5 text-[9px] font-bold opacity-80">{tier.sub}</p>
                  </button>
                );
              })}
            </div>

            {/* Optional 1-10 fine-tune row */}
            <div className="space-y-1">
              <p className="text-[9px] font-bold uppercase tracking-wider text-[#6E6E78]">
                Fine-tune 1–10 (optional)
              </p>
              <div className="grid grid-cols-10 gap-1">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => {
                  const active = effortScore === num;
                  const activeBg =
                    num <= 5
                      ? 'bg-emerald-400 text-[#09090B]'
                      : num <= 7
                      ? 'bg-accent text-accent-ink'
                      : 'bg-[#FF3B4E] text-white';
                  return (
                    <button
                      key={num}
                      type="button"
                      onClick={() => handlePickEffortNumber(num)}
                      className={`rounded-lg py-1.5 font-mono-num text-[11px] font-black transition ${
                        active
                          ? `${activeBg} scale-105 shadow`
                          : 'border border-white/10 bg-[#0D0D12] text-[#8E8E98] hover:text-white'
                      }`}
                    >
                      {num}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 4. Calories Burned (Enter from Watch/Monitor or use Auto Estimate) */}
          <div className="rounded-2xl border border-accent/30 bg-[#15140E] p-3.5 space-y-3">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.2em] text-accent">
                  <Flame className="w-3.5 h-3.5" />
                  4. ACTIVE CALORIES BURNED (OPTIONAL)
                </label>
                {parsedCustomCalories && (
                  <button
                    type="button"
                    onClick={() => setCustomCaloriesInput('')}
                    className="text-[10px] font-black uppercase text-[#9A9AA6] hover:text-white"
                  >
                    Use Estimate (~{metrics.estimatedCalories})
                  </button>
                )}
              </div>
              <div className="relative">
                <input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={3500}
                  value={customCaloriesInput}
                  onChange={(e) => setCustomCaloriesInput(e.target.value)}
                  placeholder={`Auto est. ~${metrics.estimatedCalories} active kcal — or enter watch Active kcal`}
                  className="w-full rounded-xl border border-white/15 bg-[#0B0B0F] px-3.5 py-2.5 pr-20 font-mono-num text-sm font-black text-white placeholder:font-sans placeholder:text-xs placeholder:font-semibold placeholder:text-[#6E6E78] focus:border-accent focus:outline-none"
                />
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 font-mono-num text-[10px] font-black uppercase text-[#8E8E98]">
                  active kcal
                </span>
              </div>
              <p className="text-[10px] text-[#8E8E98] leading-snug">
                Enter <strong className="text-white/90">Active Calories</strong> from your watch (extra burn from the class, not Total) — or leave blank for our estimate.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-xl bg-[#0B0B0F] border border-white/8 px-3 py-2">
                <p className="flex items-center gap-1 text-[9px] font-black uppercase tracking-[0.18em] text-[#8E8E98]">
                  <Flame className="w-3 h-3 text-accent" />
                  {parsedCustomCalories ? 'ACTIVE BURN (LOGGED)' : 'EST. ACTIVE BURN'}
                </p>
                <p className="mt-0.5 font-mono-num text-lg font-black text-white">
                  {parsedCustomCalories ? '' : '~'}
                  {finalCalories}{' '}
                  <span className="text-xs font-bold text-accent">active kcal</span>
                </p>
              </div>
              <div className="rounded-xl bg-[#0B0B0F] border border-white/8 px-3 py-2">
                <p className="flex items-center gap-1 text-[9px] font-black uppercase tracking-[0.18em] text-[#8E8E98]">
                  <Zap className="w-3 h-3 text-emerald-400" />
                  TRAINING LOAD
                </p>
                <p className="mt-0.5 font-mono-num text-lg font-black text-white">
                  {metrics.trainingLoad} <span className="text-xs font-bold text-emerald-400">sRPE</span>
                </p>
              </div>
            </div>

            {/* Muscle & Engine Credit Bars */}
            <div className="space-y-1.5">
              <p className="text-[9px] font-black uppercase tracking-[0.18em] text-[#8E8E98]">
                MUSCLE &amp; ENGINE WORK CREDIT
              </p>
              <div className="grid grid-cols-2 gap-x-3 gap-y-1.5">
                {metrics.musclesWorked.map((m) => (
                  <div key={m.label} className="space-y-0.5">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="font-bold text-white/90">{m.label}</span>
                      <span className="font-mono-num font-bold text-accent">{m.pct}%</span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-accent transition-all"
                        style={{ width: `${m.pct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Optional Personal Nickname & Notes */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#8E8E98]">
                PERSONAL LABEL (OPTIONAL)
              </label>
              <input
                type="text"
                maxLength={50}
                value={customLabel}
                onChange={(e) => setCustomLabel(e.target.value)}
                placeholder="e.g. 9am Tue Class"
                className="mt-1.5 w-full rounded-xl border border-white/12 bg-[#16161E] px-3 py-2.5 text-xs font-bold text-white placeholder:text-[#5C5C68] focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#8E8E98]">
                NOTES (OPTIONAL)
              </label>
              <input
                type="text"
                maxLength={140}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. 15 lb DBs, strong sprints"
                className="mt-1.5 w-full rounded-xl border border-white/12 bg-[#16161E] px-3 py-2.5 text-xs font-bold text-white placeholder:text-[#5C5C68] focus:border-accent focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-accent py-3.5 font-display text-xl font-black uppercase tracking-wider text-accent-ink shadow-accent-soft active:scale-95"
          >
            <Check className="w-5 h-5 stroke-[3]" />
            Log Class ({durationMinutes}m • {effortRating.toUpperCase()} • {parsedCustomCalories ? '' : '~'}
            {finalCalories} kcal)
          </button>
        </form>
      </div>
    </div>
  );
}
