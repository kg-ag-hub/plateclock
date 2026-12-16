import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Calculator,
  ChevronDown,
  ChevronUp,
  Copy,
  GripVertical,
  Plus,
  Repeat,
  Save,
  Timer,
  Trash2,
  X,
} from 'lucide-react';
import { useRef, useState } from 'react';
import {
  getGroupClassById,
  GROUP_CLASS_CATALOG,
  GROUP_CLASS_CATEGORIES,
} from '../data/groupClasses';
import { calcBodyweightPortion, calcEffectiveWeight } from '../lib/bodyweight';
import { WEEKDAY_FULL, WEEKDAY_LABELS, WEEKDAY_ORDER } from '../lib/weeklySchedule';
import type { ExerciseDef, RoutineExercise, RoutineTag, WeightUnit, WorkoutRoutine } from '../types';
import { ExercisePickerModal } from './ExercisePickerModal';
import { ExerciseStickFigure } from './ExerciseStickFigure';

interface RoutineEditorModalProps {
  initialRoutine?: WorkoutRoutine | null;
  initialWeekdays?: number[];
  allRoutines?: WorkoutRoutine[];
  linkedDayNames?: string[];
  exercises: ExerciseDef[];
  unit: WeightUnit;
  bodyWeight: number;
  defaultRestSeconds: number;
  onOpenPlateCalc?: (
    initialWeight?: number,
    onApply?: (weight: number) => void,
    initialBarId?: string
  ) => void;
  onCreateCustomExercise: (ex: ExerciseDef) => void;
  onSave: (routine: WorkoutRoutine, linkWithRoutineId?: string, assignedWeekdays?: number[]) => void;
  onClose: () => void;
}

const TAGS: RoutineTag[] = ['STRENGTH', 'HYPERTROPHY', 'POWER', 'METCON', 'RUN / CARDIO', 'GROUP CLASS'];
const REST_OPTIONS = [45, 60, 75, 90, 120, 180];

function stripDayPrefix(raw: string): string {
  return raw.replace(/^DAY\s+\d+\s*(?:\/\/|—|-|:)\s*/i, '').trim();
}

function parseDayNumber(
  initialRoutine: WorkoutRoutine | null | undefined,
  allRoutines: WorkoutRoutine[]
): number {
  const m = initialRoutine?.name?.match(/^DAY\s+(\d+)/i);
  if (m) return Math.max(1, parseInt(m[1], 10));
  if (initialRoutine?.id) {
    const idx = allRoutines.findIndex((r) => r.id === initialRoutine.id);
    if (idx >= 0) return idx + 1;
  }
  return allRoutines.length + 1;
}

export function RoutineEditorModal({
  initialRoutine,
  initialWeekdays = [],
  allRoutines = [],
  linkedDayNames = [],
  exercises,
  unit,
  bodyWeight,
  defaultRestSeconds,
  onOpenPlateCalc,
  onCreateCustomExercise,
  onSave,
  onClose,
}: RoutineEditorModalProps) {
  const dayNumber = parseDayNumber(initialRoutine, allRoutines);
  const [name, setName] = useState(() => stripDayPrefix(initialRoutine?.name ?? ''));
  const rawInitSub = initialRoutine?.subtitle ?? '';
  const [subtitle, setSubtitle] = useState(
    /tap add exercises/i.test(rawInitSub) ? '' : rawInitSub
  );
  const [tag, setTag] = useState<RoutineTag>(initialRoutine?.tag ?? 'STRENGTH');
  const [assignedWeekdays, setAssignedWeekdays] = useState<number[]>(() => {
    if (initialWeekdays.length > 0) return [...initialWeekdays].sort((a, b) => a - b);
    if (typeof initialRoutine?.scheduledWeekday === 'number') {
      return [initialRoutine.scheduledWeekday];
    }
    return [];
  });
  const toggleEditorWeekday = (dow: number) => {
    setAssignedWeekdays((prev) =>
      prev.includes(dow) ? prev.filter((d) => d !== dow) : [...prev, dow].sort((a, b) => a - b)
    );
  };
  const [classTypeId, setClassTypeId] = useState<string>(
    initialRoutine?.classMeta?.classTypeId ?? GROUP_CLASS_CATALOG[0].id
  );
  const [classDurationMinutes, setClassDurationMinutes] = useState<number>(
    initialRoutine?.classMeta?.durationMinutes ?? GROUP_CLASS_CATALOG[0].defaultMinutes
  );
  const isGroupClass = tag === 'GROUP CLASS';
  const exerciseMap = new Map(exercises.map((e) => [e.id, e]));
  const effBw = bodyWeight > 0 ? bodyWeight : 185;
  const distUnit = unit === 'kg' ? 'km' : 'mi';

  const [items, setItems] = useState<RoutineExercise[]>(
    initialRoutine?.exercises.map((e) => {
      const def = exerciseMap.get(e.exerciseId);
      const bwPercent =
        e.bwPercent !== undefined
          ? e.bwPercent
          : def?.isBodyweight
          ? def.defaultBwPercent ?? 100
          : undefined;
      return {
        ...e,
        bwPercent,
        sets: e.sets.map((s) => ({ ...s })),
      };
    }) ?? []
  );
  // Go STRAIGHT to picking exercises when opening a blank lifting day!
  const [pickerOpen, setPickerOpen] = useState<boolean>(
    () => !isGroupClass && (initialRoutine?.exercises.length ?? 0) === 0
  );
  const [showMoreOptions, setShowMoreOptions] = useState<boolean>(false);
  const [repeatSavePrompt, setRepeatSavePrompt] = useState(false);
  const [linkWithId, setLinkWithId] = useState<string>('');
  const [editorStep, setEditorStep] = useState<1 | 2>(1);
  const [draggingIdx, setDraggingIdx] = useState<number | null>(null);
  const [dragOverIdx, setDragOverIdx] = useState<number | null>(null);
  const pointerDragIdxRef = useRef<number | null>(null);

  const handleGripPointerDown = (idx: number, e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    pointerDragIdxRef.current = idx;
    setDraggingIdx(idx);
    setDragOverIdx(idx);
  };

  const handleGripPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const currentFrom = pointerDragIdxRef.current;
    if (currentFrom === null) return;
    const el = document.elementFromPoint(e.clientX, e.clientY);
    const row = el?.closest('[data-ex-order-idx]') as HTMLElement | null;
    if (!row) return;
    const targetIdx = parseInt(row.dataset.exOrderIdx ?? '-1', 10);
    if (targetIdx >= 0 && targetIdx < items.length && targetIdx !== currentFrom) {
      moveExercise(currentFrom, targetIdx);
      pointerDragIdxRef.current = targetIdx;
      setDraggingIdx(targetIdx);
      setDragOverIdx(targetIdx);
    }
  };

  const handleGripPointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (pointerDragIdxRef.current !== null) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    }
    pointerDragIdxRef.current = null;
    setDraggingIdx(null);
    setDragOverIdx(null);
  };

  const otherRoutines = allRoutines.filter((r) => r.id !== initialRoutine?.id);

  const handleCopyAndLinkFrom = (sourceId: string) => {
    setLinkWithId(sourceId);
    if (!sourceId) return;
    const src = allRoutines.find((r) => r.id === sourceId);
    if (!src) return;
    setItems(
      src.exercises.map((e, i) => {
        const def = exerciseMap.get(e.exerciseId);
        const bwPercent =
          e.bwPercent !== undefined
            ? e.bwPercent
            : def?.isBodyweight
            ? def.defaultBwPercent ?? 100
            : undefined;
        return {
          ...e,
          id: `re-link-${Date.now().toString(36)}-${i}`,
          bwPercent,
          sets: e.sets.map((s) => ({ ...s })),
        };
      })
    );
  };

  const buildRoutineExercise = (ex: ExerciseDef, idxOffset = 0): RoutineExercise => {
    const isCardio = ex.trackingMode === 'distance_time';
    const w = ex.defaultWeight ?? (unit === 'kg' ? 40 : 95);
    const r = ex.defaultReps ?? 10;
    return {
      id: `re-${Date.now().toString(36)}-${idxOffset}-${Math.random().toString(36).slice(2, 6)}`,
      exerciseId: ex.id,
      restSeconds: ex.defaultRest ?? defaultRestSeconds,
      bwPercent: ex.isBodyweight ? ex.defaultBwPercent ?? 100 : undefined,
      sets: isCardio
        ? [{ weight: w, reps: r }]
        : [
            { weight: w, reps: r },
            { weight: w, reps: r },
            { weight: w, reps: r },
          ],
    };
  };

  const addExercise = (ex: ExerciseDef) => {
    setItems((prev) => [...prev, buildRoutineExercise(ex)]);
    setPickerOpen(false);
  };

  const addMultipleExercises = (picked: ExerciseDef[]) => {
    if (picked.length === 0) return;
    setItems((prev) => [
      ...prev,
      ...picked.map((ex, i) => buildRoutineExercise(ex, i)),
    ]);
    setPickerOpen(false);
  };

  const updateBwPercent = (exIdx: number, nextPct: number) => {
    const clamped = Math.max(0, Math.min(100, nextPct));
    setItems((prev) =>
      prev.map((item, i) => (i === exIdx ? { ...item, bwPercent: clamped } : item))
    );
  };

  const applyWeightToAllSets = (exIdx: number, weight: number) => {
    const clean = Math.max(0, weight);
    setItems((prev) =>
      prev.map((item, i) =>
        i !== exIdx
          ? item
          : {
              ...item,
              sets: item.sets.map((s) => ({ ...s, weight: clean })),
            }
      )
    );
  };

  const suggestBarId = (exId: string): string => {
    if (
      exId.includes('curl') ||
      exId.includes('skull') ||
      exId.includes('forearm')
    ) {
      return 'curl';
    }
    return 'olympic';
  };

  const updateSet = (
    exIdx: number,
    setIdx: number,
    field: 'weight' | 'reps',
    value: number
  ) => {
    setItems((prev) =>
      prev.map((item, i) =>
        i !== exIdx
          ? item
          : {
              ...item,
              sets: item.sets.map((s, si) =>
                si !== setIdx ? s : { ...s, [field]: Math.max(0, value) }
              ),
            }
      )
    );
  };

  const copySetOneToAll = (exIdx: number) => {
    setItems((prev) =>
      prev.map((item, i) => {
        if (i !== exIdx || item.sets.length === 0) return item;
        const first = item.sets[0];
        return {
          ...item,
          sets: item.sets.map(() => ({ weight: first.weight, reps: first.reps })),
        };
      })
    );
  };

  const addSet = (exIdx: number) => {
    setItems((prev) =>
      prev.map((item, i) => {
        if (i !== exIdx) return item;
        const last = item.sets[item.sets.length - 1] ?? { weight: 100, reps: 10 };
        return { ...item, sets: [...item.sets, { ...last }] };
      })
    );
  };

  const removeSet = (exIdx: number, setIdx: number) => {
    setItems((prev) =>
      prev.map((item, i) => {
        if (i !== exIdx || item.sets.length <= 1) return item;
        return { ...item, sets: item.sets.filter((_, si) => si !== setIdx) };
      })
    );
  };

  const updateRest = (exIdx: number, restSeconds: number) => {
    setItems((prev) =>
      prev.map((item, i) => (i === exIdx ? { ...item, restSeconds } : item))
    );
  };

  const removeExercise = (exIdx: number) => {
    setItems((prev) => prev.filter((_, i) => i !== exIdx));
  };

  const moveExercise = (fromIdx: number, toIdx: number) => {
    if (
      fromIdx === toIdx ||
      fromIdx < 0 ||
      toIdx < 0 ||
      fromIdx >= items.length ||
      toIdx >= items.length
    ) {
      return;
    }
    setItems((prev) => {
      const next = [...prev];
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      return next;
    });
  };

  const commitSave = (disconnectRepeat: boolean) => {
    const cleanName = name.trim();
    if (!cleanName || (!isGroupClass && items.length === 0)) return;

    const derivedAccent: 'volt' | 'crimson' | 'chalk' =
      tag === 'RUN / CARDIO'
        ? 'crimson'
        : tag === 'POWER' || tag === 'METCON'
        ? 'chalk'
        : 'volt';

    const pickedClass = isGroupClass ? getGroupClassById(classTypeId) : null;
    const safeClassMins = Math.max(5, Math.min(240, classDurationMinutes || 50));

    const cleanFocus = stripDayPrefix(name);
    const formattedName = cleanFocus ? cleanFocus.toUpperCase() : `WORKOUT ${dayNumber}`;

    const autoSubtitle = items
      .slice(0, 4)
      .map((it) => exerciseMap.get(it.exerciseId)?.name ?? it.exerciseId)
      .join(', ');

    const routine: WorkoutRoutine = {
      id: initialRoutine?.id ?? `routine-${Date.now().toString(36)}`,
      name: formattedName,
      subtitle: isGroupClass && pickedClass
        ? `${pickedClass.name} • ${safeClassMins} min`
        : subtitle.trim() || autoSubtitle || `${items.length} exercises`,
      tag,
      accent: derivedAccent,
      repeatGroupId: disconnectRepeat ? undefined : initialRoutine?.repeatGroupId,
      scheduledWeekday: assignedWeekdays[0],
      classMeta:
        isGroupClass && pickedClass
          ? { classTypeId: pickedClass.id, durationMinutes: safeClassMins }
          : undefined,
      exercises: isGroupClass ? [] : items,
      createdAt: initialRoutine?.createdAt ?? new Date().toISOString(),
      lastPerformedAt: initialRoutine?.lastPerformedAt,
    };
    setRepeatSavePrompt(false);
    onSave(routine, disconnectRepeat ? undefined : linkWithId || undefined, assignedWeekdays);
  };

  const hasWorkoutContentChanged = (): boolean => {
    if (!initialRoutine) return true;
    if (tag !== initialRoutine.tag) return true;
    if (isGroupClass) {
      return (
        classTypeId !== (initialRoutine.classMeta?.classTypeId ?? '') ||
        classDurationMinutes !== (initialRoutine.classMeta?.durationMinutes ?? 50)
      );
    }
    const orig = initialRoutine.exercises ?? [];
    if (items.length !== orig.length) return true;
    for (let i = 0; i < items.length; i++) {
      const a = items[i];
      const b = orig[i];
      if (
        a.exerciseId !== b.exerciseId ||
        a.restSeconds !== b.restSeconds ||
        a.bwPercent !== b.bwPercent ||
        a.sets.length !== b.sets.length
      ) {
        return true;
      }
      for (let s = 0; s < a.sets.length; s++) {
        if (a.sets[s].weight !== b.sets[s].weight || a.sets[s].reps !== b.sets[s].reps) {
          return true;
        }
      }
    }
    return false;
  };

  const handleSave = () => {
    const cleanName = name.trim();
    if (!cleanName || (!isGroupClass && items.length === 0)) return;
    // Calendar weekday & title edits stay strictly per-day — only prompt if exercises/weights/sets actually changed!
    if (
      !linkWithId &&
      linkedDayNames.length > 0 &&
      initialRoutine?.repeatGroupId &&
      hasWorkoutContentChanged()
    ) {
      setRepeatSavePrompt(true);
      return;
    }
    commitSave(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#09090B]">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/10 bg-[#101014] px-4 py-3.5">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white"
          >
            <X className="w-5 h-5" />
          </button>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-accent">
              STEP {editorStep} OF 2 •{' '}
              {editorStep === 1
                ? items.length === 0
                  ? 'PICK EXERCISES FIRST'
                  : 'ORDER EXERCISES'
                : 'WEIGHTS, SETS & REST'}
            </p>
            <h2 className="font-display italic text-2xl font-black uppercase leading-none text-white">
              {initialRoutine ? 'UPDATE DAY' : 'NEW WORKOUT DAY'}
            </h2>
          </div>
        </div>
        <button
          type="button"
          onClick={handleSave}
          disabled={!name.trim() || (!isGroupClass && items.length === 0)}
          className="flex items-center gap-1.5 rounded-xl bg-accent px-4 py-2.5 text-xs font-black uppercase tracking-wider text-accent-ink disabled:opacity-35 active:scale-95"
        >
          <Save className="w-4 h-4" />
          Save
        </button>
      </div>

      {/* 2-Step Bar: 1) Order Exercises -> 2) Weights & Sets */}
      <div className="border-b border-white/8 bg-[#0D0D11] px-4 py-2.5">
        <div className="mx-auto grid max-w-[480px] md:max-w-[780px] grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setEditorStep(1)}
            className={`rounded-xl py-2 text-[11px] font-black uppercase tracking-wider transition-all ${
              editorStep === 1
                ? 'bg-accent text-accent-ink shadow-accent-soft'
                : 'bg-white/6 text-[#8E8E98] hover:text-white'
            }`}
          >
            1. Pick &amp; Order ({items.length})
          </button>
          <button
            type="button"
            onClick={() => setEditorStep(2)}
            disabled={items.length === 0}
            className={`rounded-xl py-2 text-[11px] font-black uppercase tracking-wider transition-all disabled:opacity-35 ${
              editorStep === 2
                ? 'bg-accent text-accent-ink shadow-accent-soft'
                : 'bg-white/6 text-[#8E8E98] hover:text-white'
            }`}
          >
            2. Weights, Sets &amp; Rest
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="mx-auto w-full max-w-[480px] md:max-w-[780px] flex-1 overflow-y-auto px-4 md:px-6 py-4 space-y-5 pb-28">
        {linkedDayNames.length > 0 && initialRoutine?.repeatGroupId && (
          <div className="flex items-start gap-2.5 rounded-2xl border border-accent/35 bg-accent/10 px-4 py-3 text-xs text-white/90">
            <Repeat className="w-4 h-4 shrink-0 text-accent mt-0.5" />
            <div>
              <p className="font-black uppercase tracking-wider text-accent text-[11px]">
                SYNCED REPEAT DAY ({linkedDayNames.join(' & ').toUpperCase()})
              </p>
              <p className="mt-0.5 text-[#C4C4CC]">
                When you tap <strong className="text-white">Save</strong>, you&apos;ll confirm whether to disconnect this day into its own separate day or update both linked days together.
              </p>
            </div>
          </div>
        )}

        {isGroupClass ? (
          <div className="rounded-3xl border border-accent/35 bg-[#121216] p-5 space-y-4">
            <div>
              <label className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-accent">
                GROUP CLASS TYPE
              </label>
              <select
                value={classTypeId}
                onChange={(e) => {
                  const cls = getGroupClassById(e.target.value);
                  setClassTypeId(cls.id);
                  setClassDurationMinutes(cls.defaultMinutes);
                }}
                className="mt-2 w-full rounded-xl border border-white/15 bg-[#0B0B0F] px-3.5 py-3 text-sm font-bold text-white focus:border-accent focus:outline-none"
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
              <p className="mt-1.5 text-xs text-[#9A9AA6]">
                {getGroupClassById(classTypeId).shortDesc}
              </p>
            </div>

            <div>
              <label className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#8E8E98]">
                DEFAULT CLASS DURATION (MINUTES)
              </label>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                {[30, 45, 50, 60, 75].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setClassDurationMinutes(m)}
                    className={`rounded-xl px-3 py-2 font-mono-num text-xs font-black ${
                      classDurationMinutes === m
                        ? 'bg-accent text-accent-ink'
                        : 'border border-white/10 bg-[#0B0B0F] text-white/80 hover:text-white'
                    }`}
                  >
                    {m}m
                  </button>
                ))}
                <input
                  type="number"
                  min={5}
                  max={240}
                  value={classDurationMinutes}
                  onChange={(e) =>
                    setClassDurationMinutes(Math.max(5, Math.min(240, Number(e.target.value) || 45)))
                  }
                  className="w-16 rounded-xl border border-white/12 bg-[#0B0B0F] py-2 text-center font-mono-num text-xs font-black text-accent focus:border-accent focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#8E8E98]">
                DAY FOCUS NAME
              </label>
              <div className="mt-1.5 flex items-center gap-2">
                <span className="flex h-11 shrink-0 items-center justify-center rounded-xl border border-accent/35 bg-accent/12 px-3 font-display text-base font-black uppercase tracking-wider text-accent">
                  DAY {dayNumber}
                </span>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. FULL-BODY HIIT, PILATES"
                  className="min-w-0 flex-1 rounded-xl border border-white/12 bg-[#0B0B0F] px-3.5 py-2.5 font-display text-xl font-black uppercase text-white placeholder:text-[#555562] focus:border-accent focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#8E8E98]">
                ASSIGN DAYS OF WEEK (TAP ONE OR MORE)
              </label>
              <div className="mt-1.5 grid grid-cols-7 gap-1.5">
                {WEEKDAY_ORDER.map((dow) => {
                  const active = assignedWeekdays.includes(dow);
                  return (
                    <button
                      key={dow}
                      type="button"
                      onClick={() => toggleEditorWeekday(dow)}
                      title={WEEKDAY_FULL[dow]}
                      className={`rounded-xl py-2 font-mono-num text-[11px] font-black uppercase transition-all active:scale-95 ${
                        active
                          ? 'bg-accent text-accent-ink shadow-accent-soft'
                          : 'border border-white/10 bg-[#0B0B0F] text-[#8E8E98] hover:text-white'
                      }`}
                    >
                      {WEEKDAY_LABELS[dow]}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#8E8E98]">
                DAY TYPE
              </label>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {TAGS.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTag(t)}
                    className={`rounded-lg px-2.5 py-1.5 text-[10px] font-black uppercase ${
                      tag === t
                        ? 'bg-accent text-accent-ink'
                        : 'border border-white/10 bg-[#0B0B0F] text-[#8E8E98] hover:text-white'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : editorStep === 1 ? (
          <>
            {/* Compact Workout Name + Multi-Day Assignment Strip */}
            <div className="rounded-2xl border border-white/10 bg-[#121216] p-3.5 space-y-2.5">
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Workout Name (e.g. LEG DAY, CHEST & ARMS)"
                  className="min-w-0 flex-1 rounded-xl border border-white/10 bg-[#1A1A22] px-3 py-2.5 font-display text-lg font-black uppercase tracking-wide text-white placeholder:text-[#555562] focus:border-accent focus:outline-none"
                />
              </div>
              <div className="space-y-1">
                <span className="text-[9px] font-black uppercase tracking-[0.18em] text-[#8E8E98]">
                  ASSIGN DAYS (TAP ONE OR MORE)
                </span>
                <div className="grid grid-cols-7 gap-1">
                  {WEEKDAY_ORDER.map((dow) => {
                    const active = assignedWeekdays.includes(dow);
                    return (
                      <button
                        key={dow}
                        type="button"
                        onClick={() => toggleEditorWeekday(dow)}
                        title={WEEKDAY_FULL[dow]}
                        className={`rounded-lg py-1.5 font-mono-num text-[10px] font-black uppercase transition-all active:scale-95 ${
                          active
                            ? 'bg-accent text-accent-ink shadow-accent-soft'
                            : 'border border-white/10 bg-[#0B0B0F] text-[#8E8E98] hover:text-white'
                        }`}
                      >
                        {WEEKDAY_LABELS[dow]}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* EXERCISES LIST */}
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-xl font-black uppercase tracking-wider text-white">
                    EXERCISES ({items.length})
                  </h3>
                  <p className="text-[11px] text-[#8E8E98]">
                    {items.length === 0
                      ? 'Pick the exercises you want on this day.'
                      : 'Drag or tap ▲ / ▼ to set order, then tap Next for weights.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPickerOpen(true)}
                  className="flex shrink-0 items-center gap-1.5 rounded-xl bg-accent px-3.5 py-2 text-xs font-black uppercase tracking-wider text-accent-ink active:scale-95"
                >
                  <Plus className="w-4 h-4" />
                  Add Exercises
                </button>
              </div>

              {items.length === 0 ? (
                <button
                  type="button"
                  onClick={() => setPickerOpen(true)}
                  className="flex w-full flex-col items-center justify-center rounded-2xl border border-dashed border-accent/40 bg-accent/[0.06] py-10 text-center hover:border-accent"
                >
                  <Plus className="w-8 h-8 text-accent mb-2" />
                  <p className="font-display text-xl font-extrabold uppercase text-white">
                    Pick Your Exercises
                  </p>
                  <p className="text-xs text-[#9A9AA6] mt-0.5">
                    Tap all the moves you want — or create a custom exercise
                  </p>
                </button>
              ) : (
                <div className="space-y-2">
                  {items.map((item, exIdx) => {
                    const def = exerciseMap.get(item.exerciseId);
                    const isCardio = def?.trackingMode === 'distance_time';
                    const isBw = Boolean(def?.isBodyweight || item.bwPercent !== undefined);
                    const first = item.sets[0];
                    const firstEff = isBw
                      ? calcEffectiveWeight(first?.weight ?? 0, effBw, item.bwPercent)
                      : first?.weight ?? 0;
                    const isDragging = draggingIdx === exIdx;
                    const isDragOver = dragOverIdx === exIdx && draggingIdx !== exIdx;
                    return (
                      <div
                        key={item.id}
                        data-ex-order-idx={exIdx}
                        draggable
                        onDragStart={(e) => {
                          setDraggingIdx(exIdx);
                          e.dataTransfer.effectAllowed = 'move';
                          e.dataTransfer.setData('text/plain', String(exIdx));
                        }}
                        onDragOver={(e) => {
                          e.preventDefault();
                          if (dragOverIdx !== exIdx) setDragOverIdx(exIdx);
                        }}
                        onDrop={(e) => {
                          e.preventDefault();
                          const from = parseInt(e.dataTransfer.getData('text/plain'), 10);
                          if (!Number.isNaN(from)) moveExercise(from, exIdx);
                          setDraggingIdx(null);
                          setDragOverIdx(null);
                        }}
                        onDragEnd={() => {
                          setDraggingIdx(null);
                          setDragOverIdx(null);
                        }}
                        className={`flex items-center justify-between gap-2.5 rounded-2xl border p-3 transition-all ${
                          isDragging
                            ? 'border-accent bg-accent/15 scale-[1.01]'
                            : isDragOver
                            ? 'border-accent/60 bg-[#181822]'
                            : 'border-white/10 bg-[#121216]'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <button
                            type="button"
                            onPointerDown={(e) => handleGripPointerDown(exIdx, e)}
                            onPointerMove={handleGripPointerMove}
                            onPointerUp={handleGripPointerUp}
                            onPointerCancel={handleGripPointerUp}
                            style={{ touchAction: 'none' }}
                            className="flex h-9 w-7 shrink-0 cursor-grab active:cursor-grabbing items-center justify-center rounded-lg text-[#7A7A86] hover:text-accent"
                            title="Drag to reorder"
                          >
                            <GripVertical className="w-4 h-4" />
                          </button>

                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-accent/15 font-display text-lg font-black text-accent">
                            {exIdx + 1}
                          </span>

                          {def?.figure && (
                            <div className="hidden sm:flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-[#0B0B0F]">
                              <ExerciseStickFigure kind={def.figure} className="w-7 h-7" />
                            </div>
                          )}

                          <div className="min-w-0">
                            <p className="truncate font-display text-lg font-black uppercase leading-tight text-white">
                              {def?.name ?? item.exerciseId}
                            </p>
                            <p className="truncate font-mono-num text-[11px] text-[#8E8E98]">
                              {isCardio
                                ? `${first?.weight ?? 0} ${distUnit} • ${first?.reps ?? 0}m`
                                : isBw
                                ? `${item.sets.length}×${first?.reps ?? 0} @ ${firstEff}${unit} (${item.bwPercent ?? 0}% BW)`
                                : `${item.sets.length}×${first?.reps ?? 0} @ ${first?.weight ?? 0}${unit}`}{' '}
                              • {item.restSeconds}s
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            disabled={exIdx === 0}
                            onClick={() => moveExercise(exIdx, exIdx - 1)}
                            className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/6 text-white/80 hover:text-accent disabled:opacity-20"
                            title="Move up"
                          >
                            <ChevronUp className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            disabled={exIdx === items.length - 1}
                            onClick={() => moveExercise(exIdx, exIdx + 1)}
                            className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/6 text-white/80 hover:text-accent disabled:opacity-20"
                            title="Move down"
                          >
                            <ChevronDown className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeExercise(exIdx)}
                            className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/5 text-[#FF2A3C] hover:bg-[#FF2A3C]/15"
                            title="Remove exercise"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Collapsed Optional Settings (keeps Step 1 clean & focused on picking exercises) */}
            <div className="rounded-2xl border border-white/8 bg-[#101015] overflow-hidden">
              <button
                type="button"
                onClick={() => setShowMoreOptions((prev) => !prev)}
                className="flex w-full items-center justify-between px-4 py-3 text-left text-[11px] font-black uppercase tracking-wider text-[#9A9AA6] hover:text-white"
              >
                <span>More Options (Subtitle, Sync Day, Tag)</span>
                {showMoreOptions ? (
                  <ChevronUp className="w-4 h-4 text-accent" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-[#7A7A86]" />
                )}
              </button>

              {showMoreOptions && (
                <div className="border-t border-white/8 p-4 space-y-3">
                  <div>
                    <label className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#8E8E98]">
                      SUBTITLE / FOCUS (OPTIONAL)
                    </label>
                    <input
                      type="text"
                      value={subtitle}
                      onChange={(e) => setSubtitle(e.target.value)}
                      placeholder="Auto-fills from your exercises if left blank"
                      className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#1A1A22] px-3.5 py-2.5 text-sm text-white placeholder:text-[#555562] focus:border-accent focus:outline-none"
                    />
                  </div>

                  {otherRoutines.length > 0 && (
                    <div>
                      <label className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.2em] text-accent">
                        <Repeat className="w-3 h-3" />
                        SYNC / REPEAT WITH ANOTHER DAY (OPTIONAL)
                      </label>
                      <select
                        value={linkWithId}
                        onChange={(e) => handleCopyAndLinkFrom(e.target.value)}
                        className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#1A1A22] px-3 py-2.5 text-xs font-bold text-white focus:border-accent focus:outline-none"
                      >
                        <option value="">
                          {linkedDayNames.length > 0
                            ? `Currently synced with ${linkedDayNames.join(' & ')} (keep or choose on Save)`
                            : 'Not linked — copy & sync with a day...'}
                        </option>
                        {otherRoutines.map((other) => {
                          const dayNum = allRoutines.findIndex((r) => r.id === other.id) + 1;
                          return (
                            <option key={other.id} value={other.id}>
                              Copy &amp; Sync with Day {dayNum} — {other.name}
                            </option>
                          );
                        })}
                      </select>
                    </div>
                  )}

                  <div className="pt-1">
                    <label className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#8E8E98]">
                      DAY TYPE / TAG
                    </label>
                    <div className="mt-1.5 grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                      {TAGS.map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => setTag(t)}
                          className={`rounded-lg py-2 text-[10px] font-extrabold uppercase tracking-wider transition-colors ${
                            tag === t
                              ? 'bg-accent text-accent-ink'
                              : 'bg-white/5 text-[#8E8E98] hover:text-white'
                          }`}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </>
        ) : (
          /* STEP 2: WEIGHTS, SETS & REST IN LOCKED ORDER */
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-xl font-black uppercase tracking-wider text-white">
                  2. WEIGHTS, SETS &amp; REST ({items.length})
                </h3>
                <p className="text-[11px] text-[#8E8E98]">
                  Dial in baseline weights, reps, and rest clock in your chosen order.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditorStep(1)}
                className="shrink-0 rounded-xl border border-white/12 bg-white/6 px-3 py-2 text-[11px] font-extrabold uppercase tracking-wider text-white/85 hover:text-accent"
              >
                Edit Order
              </button>
            </div>

            {items.map((item, exIdx) => {
              const def = exerciseMap.get(item.exerciseId);
              const isCardio = def?.trackingMode === 'distance_time';
              const isBw = Boolean(def?.isBodyweight || item.bwPercent !== undefined);
              const bwPortion = isBw ? calcBodyweightPortion(effBw, item.bwPercent) : 0;
              const firstEff = isBw
                ? calcEffectiveWeight(item.sets[0]?.weight ?? 0, effBw, item.bwPercent)
                : item.sets[0]?.weight ?? 0;
              return (
                <div
                  key={item.id}
                  className="rounded-2xl border border-white/10 bg-[#121216] p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-accent/15 font-display text-lg font-black text-accent">
                        {exIdx + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold uppercase tracking-widest text-accent">
                          {isBw
                            ? `${def?.muscle ?? 'BODYWEIGHT'} • TOTAL LOAD ~${firstEff} ${unit}`
                            : `${def?.muscle ?? 'STRENGTH'} • ${def?.equipment ?? 'WEIGHT'}`}
                        </p>
                        <h4 className="truncate font-display text-xl font-extrabold uppercase text-white">
                          {def?.name ?? item.exerciseId}
                        </h4>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {!isCardio && onOpenPlateCalc && (
                        <button
                          type="button"
                          onClick={() =>
                            onOpenPlateCalc(
                              item.sets[0]?.weight && item.sets[0].weight > 0
                                ? item.sets[0].weight
                                : undefined,
                              (w) => applyWeightToAllSets(exIdx, w),
                              suggestBarId(item.exerciseId)
                            )
                          }
                          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-accent/40 bg-accent/10 px-2.5 text-[10px] font-black uppercase tracking-wider text-accent hover:bg-accent hover:text-accent-ink active:scale-95 transition-colors"
                          title={`Calculate bar + plates for ${def?.name ?? item.exerciseId}`}
                        >
                          <Calculator className="w-3.5 h-3.5" />
                          Plate Calc
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => removeExercise(exIdx)}
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/5 text-[#FF2A3C] hover:bg-[#FF2A3C]/15"
                        title="Remove exercise"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Bodyweight % Adjuster (editable down to 0%) */}
                  {isBw && (
                    <div className="flex items-center justify-between gap-2 rounded-xl border border-accent/25 bg-accent/8 px-3 py-2">
                      <div className="text-[11px] font-bold text-white/90">
                        <span className="font-black uppercase text-accent">
                          BW {item.bwPercent ?? 0}%
                        </span>{' '}
                        <span className="font-mono-num text-[#A1A1AA]">
                          ({bwPortion} {unit} of {effBw} {unit})
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => updateBwPercent(exIdx, (item.bwPercent ?? 0) - 5)}
                          className="h-7 rounded-lg bg-white/10 px-2 text-[10px] font-black text-white active:scale-90"
                        >
                          -5%
                        </button>
                        <button
                          type="button"
                          onClick={() => updateBwPercent(exIdx, (item.bwPercent ?? 0) + 5)}
                          className="h-7 rounded-lg bg-white/10 px-2 text-[10px] font-black text-white active:scale-90"
                        >
                          +5%
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Rest clock selector */}
                  <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
                    <span className="flex shrink-0 items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#8E8E98]">
                      <Timer className="w-3.5 h-3.5 text-accent" />
                      Rest Clock:
                    </span>
                    {REST_OPTIONS.map((sec) => (
                      <button
                        key={sec}
                        type="button"
                        onClick={() => updateRest(exIdx, sec)}
                        className={`shrink-0 rounded-lg px-2 py-1 text-[11px] font-extrabold ${
                          item.restSeconds === sec
                            ? 'bg-accent text-accent-ink'
                            : 'bg-white/5 text-[#8E8E98]'
                        }`}
                      >
                        {sec}s
                      </button>
                    ))}
                  </div>

                  {/* Sets header */}
                  <div className="grid grid-cols-[44px_1fr_1fr_32px] gap-2 text-[10px] font-extrabold uppercase tracking-widest text-[#8E8E98] px-1">
                    <span>{isCardio ? 'RUN' : 'SET'}</span>
                    <span>
                      {isCardio
                        ? `DIST (${distUnit})`
                        : isBw
                        ? `BW + (${unit})`
                        : `WEIGHT (${unit})`}
                    </span>
                    <span>{isCardio ? 'TIME (MIN)' : 'REPS'}</span>
                    <span />
                  </div>

                  <div className="space-y-1.5">
                    {item.sets.map((s, sIdx) => (
                      <div
                        key={sIdx}
                        className="grid grid-cols-[44px_1fr_1fr_32px] items-center gap-2"
                      >
                        <span className="flex h-9 items-center justify-center rounded-lg bg-white/5 font-mono-num text-xs font-bold text-white/80">
                          {sIdx + 1}
                        </span>
                        <input
                          type="number"
                          inputMode="decimal"
                          value={s.weight}
                          onChange={(e) =>
                            updateSet(exIdx, sIdx, 'weight', parseFloat(e.target.value) || 0)
                          }
                          className="h-9 w-full rounded-lg border border-white/10 bg-[#1A1A22] px-2.5 text-center font-mono-num text-sm font-bold text-white focus:border-accent focus:outline-none"
                        />
                        <input
                          type="number"
                          inputMode="numeric"
                          value={s.reps}
                          onChange={(e) =>
                            updateSet(exIdx, sIdx, 'reps', parseInt(e.target.value, 10) || 0)
                          }
                          className="h-9 w-full rounded-lg border border-white/10 bg-[#1A1A22] px-2.5 text-center font-mono-num text-sm font-bold text-white focus:border-accent focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => removeSet(exIdx, sIdx)}
                          disabled={item.sets.length <= 1}
                          className="flex h-9 w-8 items-center justify-center rounded-lg text-white/40 hover:text-[#FF2A3C] disabled:opacity-20"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className="flex gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => addSet(exIdx)}
                      className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-white/8 py-2 text-[11px] font-extrabold uppercase tracking-wider text-white active:scale-95"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add Set
                    </button>
                    {item.sets.length > 1 && (
                      <button
                        type="button"
                        onClick={() => copySetOneToAll(exIdx)}
                        className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-accent/10 py-2 text-[11px] font-extrabold uppercase tracking-wider text-accent active:scale-95"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        Match Set 1
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Sticky Bottom Footer Navigation */}
      <div className="border-t border-white/10 bg-[#0D0D11]/95 px-4 py-3.5 backdrop-blur-md">
        <div className="mx-auto flex max-w-[480px] md:max-w-[780px] items-center justify-between gap-3">
          {isGroupClass ? (
            <>
              <button
                type="button"
                onClick={onClose}
                className="rounded-2xl border border-white/15 bg-white/6 px-4 py-3 text-xs font-extrabold uppercase tracking-wider text-white active:scale-95"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSave}
                disabled={!name.trim()}
                className="flex items-center gap-2 rounded-2xl bg-accent px-6 py-3 font-display text-xl font-black uppercase tracking-wider text-accent-ink shadow-accent-soft disabled:opacity-35 active:scale-95"
              >
                <Save className="w-4 h-4" />
                Save Class Day
              </button>
            </>
          ) : editorStep === 1 ? (
            <>
              <button
                type="button"
                onClick={onClose}
                className="rounded-2xl border border-white/15 bg-white/6 px-4 py-3 text-xs font-extrabold uppercase tracking-wider text-white active:scale-95"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={items.length === 0}
                onClick={() => setEditorStep(2)}
                className="flex items-center gap-2 rounded-2xl bg-accent px-5 py-3 font-display text-xl font-black uppercase tracking-wider text-accent-ink shadow-accent-soft disabled:opacity-35 active:scale-95"
              >
                Next: Update Weights
                <ArrowRight className="w-5 h-5" />
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setEditorStep(1)}
                className="flex items-center gap-1.5 rounded-2xl border border-white/15 bg-white/6 px-4 py-3 text-xs font-extrabold uppercase tracking-wider text-white active:scale-95"
              >
                <ArrowLeft className="w-4 h-4" />
                Back to Order
              </button>
              <button
                type="button"
                onClick={handleSave}
                disabled={!name.trim() || items.length === 0}
                className="flex items-center gap-2 rounded-2xl bg-accent px-6 py-3 font-display text-xl font-black uppercase tracking-wider text-accent-ink shadow-accent-soft disabled:opacity-35 active:scale-95"
              >
                <Save className="w-4 h-4" />
                Save Day
              </button>
            </>
          )}
        </div>
      </div>

      {pickerOpen && (
        <ExercisePickerModal
          exercises={exercises}
          onSelect={addExercise}
          onSelectMultiple={addMultipleExercises}
          existingExerciseIds={items.map((it) => it.exerciseId)}
          dayLabel={`DAY ${dayNumber}`}
          onCreateCustom={onCreateCustomExercise}
          onClose={() => setPickerOpen(false)}
        />
      )}

      {/* Repeat-Day Disconnect / Sync Confirmation Modal */}
      {repeatSavePrompt && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/85 px-4 backdrop-blur-sm">
          <div className="w-full max-w-[440px] rounded-3xl border border-accent/45 bg-[#121218] p-5 shadow-2xl space-y-4">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-accent/15 text-accent">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-accent">
                  REPEAT DAY WARNING
                </p>
                <h3 className="mt-0.5 font-display italic text-2xl font-black uppercase leading-tight text-white">
                  DISCONNECT FROM {linkedDayNames.join(' & ').toUpperCase()}?
                </h3>
              </div>
            </div>

            <p className="text-xs leading-relaxed text-[#C4C4CC]">
              This day currently repeats with{' '}
              <strong className="text-white">{linkedDayNames.join(' & ')}</strong>. Approve
              disconnecting to make this its own separate day, keep them synced to update both, or
              deny to cancel.
            </p>
            <p className="rounded-xl border border-white/8 bg-[#0B0B0F] px-3 py-2 text-[11px] text-[#8E8E98]">
              Calendar weekdays always stay separate for each day, and your past workout history is always preserved.
            </p>

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => commitSave(true)}
                className="w-full rounded-2xl bg-accent py-3 text-xs font-black uppercase tracking-wider text-accent-ink shadow-accent-soft active:scale-95"
              >
                Approve — Disconnect &amp; Save Only This Day
              </button>
              <button
                type="button"
                onClick={() => commitSave(false)}
                className="w-full rounded-2xl border border-accent/35 bg-accent/10 py-3 text-xs font-black uppercase tracking-wider text-accent hover:bg-accent/18 active:scale-95"
              >
                Keep Synced — Update Both Days Together
              </button>
              <button
                type="button"
                onClick={() => setRepeatSavePrompt(false)}
                className="w-full rounded-2xl border border-white/15 bg-white/8 py-2.5 text-xs font-extrabold uppercase tracking-wider text-white/85 active:scale-95"
              >
                Deny — Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
