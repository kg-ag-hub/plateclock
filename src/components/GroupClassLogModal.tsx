import { Calendar, Check, Clock, Flame, Sparkles, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  calcGroupClassMetrics,
  getGroupClassById,
  GROUP_CLASS_CATALOG,
  GROUP_CLASS_CATEGORIES,
} from '../data/groupClasses';
import type { AppSettings, EffortRating, WorkoutSession } from '../types';

const DURATION_PRESETS = [30, 45, 50, 60];

interface GroupClassLogModalProps {
  settings: AppSettings;
  initialDateKey: string; // YYYY-MM-DD
  initialRoutineId?: string;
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
  initialRoutineId,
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
  const [effortRating, setEffortRating] = useState<EffortRating>('medium');
  const [customCaloriesInput, setCustomCaloriesInput] = useState<string>('');
  const [dateKey, setDateKey] = useState<string>(initialDateKey || toLocalDateKey(new Date()));
  const [notes, setNotes] = useState<string>(() => {
    const init = (initialCustomLabel ?? '').trim();
    return init && init.toLowerCase() !== defaultClass.name.toLowerCase() ? init : '';
  });

  // Map clean Easy / Medium / Challenging straight to internal 1–10 effort score for XP & calorie calibration
  const effortScore = effortRating === 'easy' ? 4 : effortRating === 'medium' ? 7 : 9;

  const parsedCustomCalories = (() => {
    const trimmed = customCaloriesInput.trim();
    if (!trimmed) return undefined;
    const n = Math.round(Number(trimmed));
    return Number.isFinite(n) && n > 0 && n <= 3500 ? n : undefined;
  })();

  const classDef = useMemo(() => getGroupClassById(classTypeId), [classTypeId]);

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

  const handleChangeClass = (nextId: string) => {
    setClassTypeId(nextId);
    const nextDef = getGroupClassById(nextId);
    setDurationMinutes(nextDef.defaultMinutes);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const mins = Math.max(5, Math.min(240, Math.round(durationMinutes || classDef.defaultMinutes)));
    const durationSeconds = mins * 60;

    const todayKey = toLocalDateKey(new Date());
    let completedDate: Date;
    if (dateKey === todayKey) {
      completedDate = new Date();
    } else {
      const [y, m, d] = dateKey.split('-').map(Number);
      completedDate = new Date(y, (m || 1) - 1, d || 1, 12, 0, 0);
    }
    const startedDate = new Date(completedDate.getTime() - durationSeconds * 1000);

    const session: WorkoutSession = {
      id: `cls_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      routineId: initialRoutineId || `class:${classDef.id}`,
      routineName: classDef.name,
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
    <div
      className="fixed inset-0 z-[85] flex items-end sm:items-center justify-center bg-black/85 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92dvh] w-full max-w-[460px] flex-col rounded-t-3xl sm:rounded-3xl border border-accent/40 bg-[#101015] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Clean Header */}
        <div className="flex items-center justify-between border-b border-white/10 bg-[#14141B] px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-accent text-accent-ink">
              <Sparkles className="w-4 h-4 stroke-[2.5]" />
            </div>
            <h2 className="font-display italic text-2xl font-black uppercase leading-none text-white">
              LOG CLASS
            </h2>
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
              CLASS TYPE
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
                      {c.name}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>

          {/* 2. Duration (Compact 1-Row Pills + Custom Min) & Date */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#8E8E98]">
                <Clock className="w-3 h-3 text-accent" />
                MINUTES
              </label>
              <label className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#8E8E98]">
                <Calendar className="w-3 h-3 text-accent" />
                <input
                  type="date"
                  value={dateKey}
                  onChange={(e) => setDateKey(e.target.value)}
                  className="rounded-lg border border-white/10 bg-[#16161E] px-2 py-1 font-mono-num text-[11px] font-bold text-white focus:border-accent focus:outline-none"
                />
              </label>
            </div>

            <div className="grid grid-cols-5 gap-1.5">
              {DURATION_PRESETS.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setDurationMinutes(m)}
                  className={`rounded-xl py-2.5 font-mono-num text-xs font-black transition active:scale-95 ${
                    durationMinutes === m
                      ? 'bg-accent text-accent-ink'
                      : 'border border-white/10 bg-[#16161E] text-[#A1A1AA] hover:text-white'
                  }`}
                >
                  {m}m
                </button>
              ))}
              <input
                type="number"
                inputMode="numeric"
                min={5}
                max={240}
                value={durationMinutes}
                onChange={(e) =>
                  setDurationMinutes(Math.max(5, Math.min(240, Number(e.target.value) || 0)))
                }
                aria-label="Custom minutes"
                className="rounded-xl border border-white/15 bg-[#0B0B10] py-2.5 text-center font-mono-num text-xs font-black text-white focus:border-accent focus:outline-none"
              />
            </div>
          </div>

          {/* 3. How Hard Was It? (Clean 3-Button Row Only) */}
          <div className="space-y-1.5">
            <label className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#8E8E98]">
              HOW HARD WAS IT?
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  {
                    id: 'easy' as const,
                    label: 'EASY',
                    activeCls: 'border-emerald-400 bg-emerald-500/20 text-emerald-300',
                  },
                  {
                    id: 'medium' as const,
                    label: 'MEDIUM',
                    activeCls: 'border-accent bg-accent/20 text-accent',
                  },
                  {
                    id: 'challenging' as const,
                    label: 'CHALLENGING',
                    activeCls: 'border-[#FF4D5E] bg-[#FF4D5E]/20 text-[#FF7582]',
                  },
                ]
              ).map((tier) => {
                const active = effortRating === tier.id;
                return (
                  <button
                    key={tier.id}
                    type="button"
                    onClick={() => setEffortRating(tier.id)}
                    className={`rounded-xl border py-3 px-2 text-center text-xs font-black uppercase tracking-wider transition-all active:scale-95 ${
                      active
                        ? `${tier.activeCls} shadow-sm`
                        : 'border-white/10 bg-[#16161E] text-[#9A9AA6] hover:text-white'
                    }`}
                  >
                    {tier.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4. Active Calories Burned (Single Clean Input) */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#8E8E98]">
                <Flame className="w-3.5 h-3.5 text-accent" />
                ACTIVE CALORIES (OPTIONAL)
              </label>
              {parsedCustomCalories && (
                <button
                  type="button"
                  onClick={() => setCustomCaloriesInput('')}
                  className="text-[10px] font-black uppercase text-accent"
                >
                  Reset Est.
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
                placeholder={`Est. ~${metrics.estimatedCalories} (or type watch Active kcal)`}
                className="w-full rounded-xl border border-white/15 bg-[#16161E] px-3.5 py-3 pr-20 font-mono-num text-sm font-black text-white placeholder:font-sans placeholder:text-xs placeholder:font-semibold placeholder:text-[#6E6E78] focus:border-accent focus:outline-none"
              />
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 font-mono-num text-[10px] font-black uppercase text-[#8E8E98]">
                active kcal
              </span>
            </div>
            <p className="text-[10px] text-[#7A7A86]">
              Use <strong className="text-white/85">Active</strong> calories from your watch (not Total), or leave blank for our estimate.
            </p>
          </div>

          {/* 5. Notes / Instructor */}
          <div>
            <label className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#8E8E98]">
              NOTES / INSTRUCTOR (OPTIONAL)
            </label>
            <input
              type="text"
              maxLength={140}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Coach Amanda, 15 lb DBs"
              className="mt-1.5 w-full rounded-xl border border-white/12 bg-[#16161E] px-3.5 py-2.5 text-xs font-bold text-white placeholder:text-[#5C5C68] focus:border-accent focus:outline-none"
            />
          </div>

          {/* Primary Submit */}
          <button
            type="submit"
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-accent py-3.5 font-display text-xl font-black uppercase tracking-wider text-accent-ink shadow-accent-soft active:scale-95"
          >
            <Check className="w-5 h-5 stroke-[3]" />
            Log Class ({durationMinutes}m • {parsedCustomCalories ? '' : '~'}
            {finalCalories} kcal)
          </button>
        </form>
      </div>
    </div>
  );
}
