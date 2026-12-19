import {
  ArrowDown,
  ArrowUp,
  Bell,
  BellRing,
  Calculator,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Flag,
  Pause,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Share2,
  SkipForward,
  Sparkles,
  Timer,
  TimerOff,
  Trash2,
  TrendingUp,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  getExerciseNudge,
} from '../lib/aiCoach';
import type { LockScreenPermission } from '../lib/lockScreenTimer';
import {
  playGoHorn,
  playSetLockSound,
} from '../lib/audio';
import {
  calcBodyweightPortion,
  calcEffectiveWeight,
  getEffectiveExerciseVolume,
} from '../lib/bodyweight';
import { computeActiveElapsedSeconds } from '../lib/workoutTimer';
import type {
  ActiveWorkout,
  AppSettings,
  EffortRating,
  ExerciseDef,
  RestTimerState,
  WorkoutSession,
} from '../types';
import { ExercisePickerModal } from './ExercisePickerModal';
import { ExerciseStickFigure } from './ExerciseStickFigure';
import { LiveStudioClockPane } from './LiveStudioClockPane';
import { formatClock } from './RestTimerDock';

interface ActiveWorkoutViewProps {
  active: ActiveWorkout;
  sessions: WorkoutSession[];
  exercisesCatalog: ExerciseDef[];
  settings: AppSettings;
  restTimer: RestTimerState;
  onUpdateActive: (updated: ActiveWorkout) => void;
  onTogglePauseWorkout: () => void;
  onConfirmSet: (exerciseIdx: number, setIdx: number) => void;
  onTriggerManualRest: (seconds: number, exerciseName: string, setNumber: number) => void;
  onAdjustRest: (delta: number) => void;
  onTogglePauseRest: () => void;
  onSkipRest: () => void;
  lockScreenPerm?: LockScreenPermission;
  onEnableLockScreen?: () => void;
  onToggleAutoTimer: () => void;
  onOpenPlateCalc: (
    initialWeight?: number,
    onApply?: (w: number) => void,
    initialBarId?: string
  ) => void;
  onCreateCustomExercise: (ex: ExerciseDef) => void;
  onFinishWorkout: () => void;
  onDiscardWorkout: () => void;
}

const REST_CYCLE = [45, 60, 75, 90, 120, 180];

export function ActiveWorkoutView({
  active,
  sessions,
  exercisesCatalog,
  settings,
  restTimer,
  onUpdateActive,
  onTogglePauseWorkout,
  onConfirmSet,
  onTriggerManualRest,
  onAdjustRest,
  onTogglePauseRest,
  onSkipRest,
  lockScreenPerm,
  onEnableLockScreen,
  onToggleAutoTimer,
  onOpenPlateCalc,
  onCreateCustomExercise,
  onFinishWorkout,
  onDiscardWorkout,
}: ActiveWorkoutViewProps) {
  const [elapsedSec, setElapsedSec] = useState(() => computeActiveElapsedSeconds(active));
  const [pickerOpen, setPickerOpen] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [confirmFinishEarly, setConfirmFinishEarly] = useState(false);
  const [editingSetKey, setEditingSetKey] = useState<string | null>(null);
  const [etaCopied, setEtaCopied] = useState(false);

  const isExDone = (ex: ActiveWorkout['exercises'][number]) =>
    !ex.skipped && (Boolean(ex.doneEarly) || (ex.sets.length > 0 && ex.sets.every((s) => s.completed)));

  const findNextPendingExId = (
    list: ActiveWorkout['exercises'],
    afterIdx: number
  ): string | null => {
    for (let i = afterIdx + 1; i < list.length; i++) {
      if (!list[i].skipped && !isExDone(list[i])) return list[i].id;
    }
    for (let i = 0; i < afterIdx; i++) {
      if (!list[i].skipped && !isExDone(list[i])) return list[i].id;
    }
    return null;
  };

  const [expandedExId, setExpandedExId] = useState<string | null>(() => {
    const firstPending = active.exercises.find((ex) => !ex.skipped && !isExDone(ex));
    return firstPending?.id ?? active.exercises[0]?.id ?? null;
  });

  const stickyHudRef = useRef<HTMLDivElement | null>(null);
  const pendingScrollRef = useRef<{ exId: string | null; active: boolean }>({
    exId: null,
    active: false,
  });

  const advanceAndScrollTo = (nextId: string | null) => {
    pendingScrollRef.current = { exId: nextId, active: true };
    setExpandedExId(nextId);
  };

  // Run scroll strictly AFTER React collapses the old exercise and expands the next one!
  useEffect(() => {
    if (!pendingScrollRef.current.active) return;
    const targetId = pendingScrollRef.current.exId;
    pendingScrollRef.current = { exId: null, active: false };

    let raf2 = 0;
    const raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        if (!targetId) {
          window.scrollTo({ top: 0, behavior: 'smooth' });
          return;
        }
        const el = document.getElementById(`exercise-card-${targetId}`);
        if (!el) return;
        const hudBottom = stickyHudRef.current?.getBoundingClientRect().bottom ?? 180;
        const targetTop = Math.max(
          0,
          window.scrollY + el.getBoundingClientRect().top - hudBottom - 10
        );
        window.scrollTo({ top: targetTop, behavior: 'smooth' });
      });
    });

    return () => {
      window.cancelAnimationFrame(raf1);
      if (raf2) window.cancelAnimationFrame(raf2);
    };
  }, [expandedExId]);

  const isWorkoutPaused = Boolean(active.pausedAt);

  useEffect(() => {
    const syncElapsed = () => {
      setElapsedSec(computeActiveElapsedSeconds(active));
    };
    syncElapsed();
    if (isWorkoutPaused) return;
    const id = window.setInterval(syncElapsed, 1000);
    const onWake = () => {
      if (document.visibilityState === 'visible') syncElapsed();
    };
    document.addEventListener('visibilitychange', onWake);
    window.addEventListener('focus', syncElapsed);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onWake);
      window.removeEventListener('focus', syncElapsed);
    };
  }, [active, isWorkoutPaused]);

  const weightStep = settings.unit === 'kg' ? 2.5 : 5;
  const effBw = settings.bodyWeight > 0 ? settings.bodyWeight : 185;

  // Live session totals (using effective BW % + added weight for bodyweight exercises)
  const totalVolume = active.exercises.reduce(
    (sum, ex) => sum + getEffectiveExerciseVolume(ex, effBw, true),
    0
  );
  const totalSetsCount = active.exercises.reduce((sum, ex) => sum + ex.sets.length, 0);
  const completedSetsCount = active.exercises.reduce(
    (sum, ex) => sum + ex.sets.filter((s) => s.completed).length,
    0
  );

  // Live dynamic remaining-time estimate from remaining unchecked sets + rests + transitions
  const estRemainingSec = (() => {
    let sec = restTimer.active ? restTimer.remainingSeconds : 0;
    let remainingExercises = 0;
    for (const ex of active.exercises) {
      if (ex.skipped || isExDone(ex)) continue;
      const remSets = ex.sets.filter((s) => !s.completed);
      if (remSets.length === 0) continue;
      remainingExercises += 1;
      if (ex.trackingMode === 'distance_time') {
        sec += remSets.reduce((sum, s) => sum + Math.max(1, s.reps) * 60, 0);
      } else {
        const setWorkSec = remSets.reduce(
          (sum, s) => sum + Math.max(25, Math.min(65, Math.round(Math.max(1, s.reps) * 3.2))),
          0
        );
        const restPerGap = settings.autoStartRestTimer ? ex.restSeconds : 30;
        const restGaps = Math.max(0, remSets.length - 1);
        sec += setWorkSec + restGaps * restPerGap;
      }
    }
    if (remainingExercises > 1) {
      sec += (remainingExercises - 1) * 45;
    }
    return Math.round(sec);
  })();

  const estRemainingLabel =
    estRemainingSec <= 0
      ? 'Done!'
      : estRemainingSec < 60
      ? '<1m'
      : estRemainingSec >= 3600
      ? `~${Math.floor(estRemainingSec / 3600)}h ${Math.round((estRemainingSec % 3600) / 60)}m`
      : `~${Math.round(estRemainingSec / 60)}m`;

  const estFinishClock = (() => {
    if (estRemainingSec <= 0) return 'Now';
    try {
      return new Date(Date.now() + estRemainingSec * 1000).toLocaleTimeString([], {
        hour: 'numeric',
        minute: '2-digit',
      });
    } catch {
      return '';
    }
  })();

  const handleShareEta = async () => {
    const cleanName = active.routineName.replace(/\s*\/\/\s*/g, ' — ');
    const nonSkipped = active.exercises.filter((e) => !e.skipped);
    const doneExercises = nonSkipped.filter((e) => isExDone(e));
    const remainingExercisesList = nonSkipped.filter((e) => !isExDone(e));
    const activeTotalSets = nonSkipped.reduce((sum, ex) => sum + ex.sets.length, 0);
    const activeDoneSets = nonSkipped.reduce(
      (sum, ex) => sum + ex.sets.filter((s) => s.completed).length,
      0
    );
    const remainingSets = Math.max(0, activeTotalSets - activeDoneSets);
    const remNames =
      remainingExercisesList.length > 0
        ? ` (${remainingExercisesList
            .slice(0, 3)
            .map((e) => e.exerciseName)
            .join(', ')}${remainingExercisesList.length > 3 ? '…' : ''})`
        : '';

    const timeLine =
      estRemainingSec <= 0
        ? `⏱ Total time: ${formatClock(elapsedSec)} • Wrapping up now!`
        : `⏱ Total time: ${formatClock(elapsedSec)} • Est. left: ${estRemainingLabel} (done ~${estFinishClock})`;

    const text = [
      `🏋️ Workout Update — ${cleanName}`,
      timeLine,
      `✅ Exercises: ${doneExercises.length}/${nonSkipped.length} done • ${remainingExercisesList.length} left${remNames}`,
      `🔥 Sets: ${activeDoneSets}/${activeTotalSets} done • ${remainingSets} left`,
    ].join('\n');

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: 'PlateClock Workout ETA', text });
        return;
      } catch (err) {
        if ((err as { name?: string })?.name === 'AbortError') return;
      }
    }

    try {
      await navigator.clipboard.writeText(text);
      setEtaCopied(true);
      window.setTimeout(() => setEtaCopied(false), 2600);
    } catch {
      // fallback to SMS composer on mobile if clipboard blocked
      window.location.href = `sms:?&body=${encodeURIComponent(text)}`;
    }
  };

  const activeExpandedIdx = (() => {
    const idx = active.exercises.findIndex((e) => e.id === expandedExId);
    if (idx >= 0) return idx;
    const firstPending = active.exercises.findIndex((e) => !e.skipped && !isExDone(e));
    return firstPending >= 0 ? firstPending : 0;
  })();
  const activeRestSeconds = active.exercises[activeExpandedIdx]?.restSeconds ?? settings.defaultRestSeconds;

  const setQuickRestSeconds = (seconds: number) => {
    if (!settings.autoStartRestTimer) {
      onToggleAutoTimer();
    }
    if (active.exercises[activeExpandedIdx]) {
      onUpdateActive({
        ...active,
        exercises: active.exercises.map((ex, i) =>
          i === activeExpandedIdx ? { ...ex, restSeconds: seconds } : ex
        ),
      });
    }
  };

  const suggestBarId = (exId: string): string => {
    const id = exId.toLowerCase();
    if (id.includes('curl') || id.includes('skull') || id.includes('forearm')) {
      return 'curl';
    }
    return 'olympic';
  };

  const applyWeightToRemainingSets = (exIdx: number, weight: number) => {
    const clean = Math.max(0, weight);
    const nextExercises = active.exercises.map((ex, ei) => {
      if (ei !== exIdx) return ex;
      const hasUnfinished = ex.sets.some((s) => !s.completed);
      return {
        ...ex,
        sets: ex.sets.map((s) =>
          !hasUnfinished || !s.completed ? { ...s, weight: clean } : s
        ),
      };
    });
    onUpdateActive({ ...active, exercises: nextExercises });
  };

  const updateSetField = (
    exIdx: number,
    setIdx: number,
    field: 'weight' | 'reps',
    value: number
  ) => {
    const clean = Math.max(0, value);
    onUpdateActive({
      ...active,
      exercises: active.exercises.map((ex, i) =>
        i !== exIdx
          ? ex
          : {
              ...ex,
              sets: ex.sets.map((s, si) =>
                si !== setIdx ? s : { ...s, [field]: clean }
              ),
            }
      ),
    });
  };

  const addSetToExercise = (exIdx: number) => {
    onUpdateActive({
      ...active,
      exercises: active.exercises.map((ex, i) => {
        if (i !== exIdx) return ex;
        const last = ex.sets[ex.sets.length - 1];
        return {
          ...ex,
          sets: [
            ...ex.sets,
            {
              id: `set-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
              weight: last?.weight ?? 100,
              reps: last?.reps ?? 10,
              completed: false,
            },
          ],
        };
      }),
    });
  };

  const removeSetFromExercise = (exIdx: number, setIdx: number) => {
    onUpdateActive({
      ...active,
      exercises: active.exercises.map((ex, i) => {
        if (i !== exIdx || ex.sets.length <= 1) return ex;
        return {
          ...ex,
          sets: ex.sets.filter((_, si) => si !== setIdx),
        };
      }),
    });
  };

  const copySetOneAcross = (exIdx: number) => {
    onUpdateActive({
      ...active,
      exercises: active.exercises.map((ex, i) => {
        if (i !== exIdx || ex.sets.length === 0) return ex;
        const first = ex.sets[0];
        return {
          ...ex,
          sets: ex.sets.map((s, si) =>
            si === 0 || s.completed
              ? s
              : { ...s, weight: first.weight, reps: first.reps }
          ),
        };
      }),
    });
  };

  const updateExerciseBwPercent = (exIdx: number, nextPct: number) => {
    const clamped = Math.max(0, Math.min(100, nextPct));
    onUpdateActive({
      ...active,
      exercises: active.exercises.map((ex, i) =>
        i === exIdx ? { ...ex, bwPercent: clamped } : ex
      ),
    });
  };

  const cycleRestSeconds = (exIdx: number) => {
    onUpdateActive({
      ...active,
      exercises: active.exercises.map((ex, i) => {
        if (i !== exIdx) return ex;
        const idx = REST_CYCLE.indexOf(ex.restSeconds);
        const nextRest = REST_CYCLE[(idx + 1) % REST_CYCLE.length];
        return { ...ex, restSeconds: nextRest };
      }),
    });
  };

  const applyAiTarget = (exIdx: number, recommendedSets: Array<{ weight: number; reps: number }>) => {
    onUpdateActive({
      ...active,
      exercises: active.exercises.map((ex, i) => {
        if (i !== exIdx) return ex;
        return {
          ...ex,
          sets: ex.sets.map((s, si) => {
            if (s.completed) return s;
            const rec = recommendedSets[si] ?? recommendedSets[recommendedSets.length - 1];
            return rec ? { ...s, weight: rec.weight, reps: rec.reps } : s;
          }),
        };
      }),
    });
  };

  const addExerciseToSession = (def: ExerciseDef) => {
    const isCardio = def.trackingMode === 'distance_time';
    const w = def.defaultWeight ?? (settings.unit === 'kg' ? 40 : 95);
    const r = def.defaultReps ?? 10;
    const newId = `lex-${Date.now().toString(36)}`;
    onUpdateActive({
      ...active,
      exercises: [
        ...active.exercises,
        {
          id: newId,
          exerciseId: def.id,
          exerciseName: def.name,
          muscle: def.muscle,
          figure: def.figure,
          trackingMode: def.trackingMode,
          bwPercent: def.isBodyweight ? def.defaultBwPercent ?? 100 : undefined,
          restSeconds: def.defaultRest ?? settings.defaultRestSeconds,
          sets: isCardio
            ? [{ id: `s-${Date.now()}-1`, weight: w, reps: r, completed: false }]
            : [
                { id: `s-${Date.now()}-1`, weight: w, reps: r, completed: false },
                { id: `s-${Date.now()}-2`, weight: w, reps: r, completed: false },
                { id: `s-${Date.now()}-3`, weight: w, reps: r, completed: false },
              ],
        },
      ],
    });
    advanceAndScrollTo(newId);
    setPickerOpen(false);
  };

  const handleRateExerciseEffort = (exIdx: number, effort: EffortRating) => {
    const target = active.exercises[exIdx];
    if (!target) return;
    const nextList = active.exercises.map((ex, i) =>
      i === exIdx ? { ...ex, effort, doneEarly: true, skipped: false } : ex
    );
    onUpdateActive({ ...active, exercises: nextList });
    playSetLockSound(settings.soundEnabled, settings.hapticsEnabled);
    // Collapse finished exercise, expand next pending exercise, and scroll cleanly below sticky HUD
    const nextId = findNextPendingExId(nextList, exIdx);
    window.setTimeout(() => {
      advanceAndScrollTo(nextId);
    }, 180);
  };

  const handleFinishExerciseEarly = (exIdx: number) => {
    const target = active.exercises[exIdx];
    if (!target) return;
    const nextList = active.exercises.map((ex, i) =>
      i === exIdx ? { ...ex, doneEarly: true, skipped: false } : ex
    );
    onUpdateActive({ ...active, exercises: nextList });
    playSetLockSound(settings.soundEnabled, settings.hapticsEnabled);
    // If they already rated effort, advance immediately; otherwise keep open 1 beat so they can tap Easy / Medium / Challenging!
    if (target.effort) {
      const nextId = findNextPendingExId(nextList, exIdx);
      advanceAndScrollTo(nextId);
    }
  };

  const handleSkipExerciseToday = (exIdx: number) => {
    const target = active.exercises[exIdx];
    if (!target) return;
    const nextList = active.exercises.map((ex, i) =>
      i === exIdx ? { ...ex, skipped: true, doneEarly: false } : ex
    );
    onUpdateActive({ ...active, exercises: nextList });
    const nextId = findNextPendingExId(nextList, exIdx);
    advanceAndScrollTo(nextId);
  };

  const handleRestoreExercise = (exIdx: number) => {
    const target = active.exercises[exIdx];
    if (!target) return;
    onUpdateActive({
      ...active,
      exercises: active.exercises.map((ex, i) =>
        i === exIdx ? { ...ex, skipped: false, doneEarly: false } : ex
      ),
    });
    advanceAndScrollTo(target.id);
  };

  const moveExerciseInSession = (fromIdx: number, toIdx: number) => {
    if (
      fromIdx === toIdx ||
      fromIdx < 0 ||
      toIdx < 0 ||
      fromIdx >= active.exercises.length ||
      toIdx >= active.exercises.length
    ) {
      return;
    }
    const next = [...active.exercises];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    onUpdateActive({ ...active, exercises: next });
  };

  const handleUndoExerciseDone = (exIdx: number) => {
    const target = active.exercises[exIdx];
    if (!target) return;
    const allSetsChecked =
      target.sets.length > 0 && target.sets.every((s) => s.completed);
    const nextList = active.exercises.map((ex, i) => {
      if (i !== exIdx) return ex;
      // If it was marked doneEarly (with incomplete sets), simply clear doneEarly & keep their logged sets;
      // if all sets were checked off, uncheck them so the exercise is truly undone!
      return {
        ...ex,
        doneEarly: false,
        skipped: false,
        effort: undefined,
        sets: allSetsChecked
          ? ex.sets.map((s) => ({ ...s, completed: false, completedAt: undefined }))
          : ex.sets,
      };
    });
    onUpdateActive({ ...active, exercises: nextList });
    advanceAndScrollTo(target.id);
  };

  const handleRemoveExerciseFromSession = (exIdx: number) => {
    const target = active.exercises[exIdx];
    if (!target) return;
    const nextList = active.exercises.filter((_, i) => i !== exIdx);
    onUpdateActive({ ...active, exercises: nextList });
    if (expandedExId === target.id) {
      const nextPending = nextList.find((e) => !e.skipped && !isExDone(e));
      advanceAndScrollTo(nextPending?.id ?? nextList[0]?.id ?? null);
    }
  };

  const handleConfirmSetWithFlow = (exIdx: number, setIdx: number) => {
    const targetEx = active.exercises[exIdx];
    const targetSet = targetEx?.sets[setIdx];
    if (!targetEx || !targetSet) return;

    const willComplete = !targetSet.completed;
    const otherSetsAllDone = targetEx.sets.every((s, si) =>
      si === setIdx ? willComplete : s.completed
    );

    onConfirmSet(exIdx, setIdx);

    // If all sets are now done AND they already rated effort, auto-advance!
    // Otherwise stay open so the 1-tap "HOW DID THIS FEEL? Easy / Medium / Challenging" strip appears right below!
    if (willComplete && otherSetsAllDone && targetEx.effort) {
      const simulated = active.exercises.map((ex, i) =>
        i !== exIdx
          ? ex
          : {
              ...ex,
              doneEarly: false,
              skipped: false,
              sets: ex.sets.map((s, si) =>
                si === setIdx ? { ...s, completed: true } : s
              ),
            }
      );
      const nextId = findNextPendingExId(simulated, exIdx);
      window.setTimeout(() => {
        advanceAndScrollTo(nextId);
      }, 280);
    }
  };

  const handleToggleExerciseComplete = (exIdx: number) => {
    const target = active.exercises[exIdx];
    if (!target) return;
    const currentlyDone = isExDone(target);
    const nextCompleted = !currentlyDone;

    const nextList = active.exercises.map((ex, i) =>
      i !== exIdx
        ? ex
        : {
            ...ex,
            skipped: false,
            doneEarly: false,
            sets: ex.sets.map((s) => ({
              ...s,
              completed: nextCompleted,
              completedAt: nextCompleted ? s.completedAt ?? new Date().toISOString() : undefined,
            })),
          }
    );

    onUpdateActive({ ...active, exercises: nextList });

    if (nextCompleted) {
      playSetLockSound(settings.soundEnabled, settings.hapticsEnabled);
      if (expandedExId === target.id) {
        advanceAndScrollTo(findNextPendingExId(nextList, exIdx));
      }
    }
  };

  const handleJumpToExercise = (exerciseInstanceId: string) => {
    advanceAndScrollTo(exerciseInstanceId);
  };

  return (
    <div className="pb-44 md:pb-12">
      {/* Sticky Studio Live HUD (Compact & 100% Legible on Cover Screen) */}
      <div ref={stickyHudRef} className="sticky top-0 z-30 border-b border-white/10 bg-[#09090B]/95 backdrop-blur-md">
        <div className="px-3 md:px-6 pt-2.5 pb-2 md:py-3">
          {/* Row 1: Live Badge + Compact Action Icons + FINISH */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <span
                className={`inline-block h-2 w-2 rounded-full shrink-0 ${
                  isWorkoutPaused ? 'bg-amber-400' : 'bg-accent animate-pulse'
                }`}
              />
              <span
                className={`text-[10px] font-black uppercase tracking-[0.18em] truncate ${
                  isWorkoutPaused ? 'text-amber-300' : 'text-accent'
                }`}
              >
                {isWorkoutPaused ? 'PAUSED' : 'LIVE'} • {active.tag}
              </span>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              {/* Desktop Total Time (tap to pause/resume) & Time Left pills */}
              <div
                className={`hidden md:flex items-center gap-3 rounded-xl border px-3 py-1.5 transition-colors ${
                  isWorkoutPaused
                    ? 'border-amber-500/45 bg-amber-500/10'
                    : 'border-white/10 bg-[#131318]'
                }`}
                title={
                  isWorkoutPaused
                    ? 'Timer paused — click to resume'
                    : 'Live active workout time (auto-pauses after 15m idle) — click to pause'
                }
              >
                <button
                  type="button"
                  onClick={onTogglePauseWorkout}
                  className="flex items-center gap-2 text-left hover:opacity-85 active:scale-95 transition-opacity"
                >
                  <span
                    className={`flex h-6 w-6 items-center justify-center rounded-lg ${
                      isWorkoutPaused
                        ? 'bg-amber-400 text-[#09090B]'
                        : 'bg-emerald-500/15 text-emerald-400'
                    }`}
                  >
                    {isWorkoutPaused ? (
                      <Play className="w-3 h-3 fill-current" />
                    ) : (
                      <Pause className="w-3 h-3 fill-current" />
                    )}
                  </span>
                  <div>
                    <p
                      className={`text-[8px] font-black uppercase tracking-[0.16em] leading-none ${
                        isWorkoutPaused ? 'text-amber-300' : 'text-[#8E8E98]'
                      }`}
                    >
                      {isWorkoutPaused ? 'PAUSED' : 'TOTAL TIME'}
                    </p>
                    <p
                      className={`font-mono-num text-sm font-black leading-tight ${
                        isWorkoutPaused ? 'text-amber-200' : 'text-white'
                      }`}
                    >
                      {formatClock(elapsedSec)}
                    </p>
                  </div>
                </button>
                <div className="h-6 w-px bg-white/10" />
                <div>
                  <p className="text-[8px] font-black uppercase tracking-[0.16em] text-[#8E8E98] leading-none">
                    TIME LEFT
                  </p>
                  <p className="font-mono-num text-sm font-black text-accent leading-tight">
                    {estRemainingLabel}
                    {estRemainingSec > 0 && estFinishClock ? (
                      <span className="ml-1 text-[10px] font-bold text-[#8E8E98]">
                        ({estFinishClock})
                      </span>
                    ) : null}
                  </p>
                </div>
              </div>

              {/* Lock Screen Bell Icon Button */}
              {lockScreenPerm && lockScreenPerm !== 'unsupported' && onEnableLockScreen && (
                <button
                  type="button"
                  onClick={() => {
                    if (lockScreenPerm === 'granted') {
                      playGoHorn(settings.soundEnabled, settings.hapticsEnabled);
                    } else {
                      onEnableLockScreen();
                    }
                  }}
                  className={`flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-xl border active:scale-95 transition-colors ${
                    lockScreenPerm === 'granted'
                      ? 'border-emerald-500/45 bg-emerald-500/15 text-emerald-300'
                      : lockScreenPerm === 'denied'
                      ? 'border-white/10 bg-white/5 text-[#7A7A86]'
                      : 'border-accent/45 bg-accent/15 text-accent'
                  }`}
                  title={
                    lockScreenPerm === 'granted'
                      ? 'Lock screen timer ON — tap to test horn sound'
                      : lockScreenPerm === 'denied'
                      ? 'Notifications blocked in browser settings'
                      : 'Enable Lock Screen timer alerts'
                  }
                  aria-label="Lock screen timer alerts"
                >
                  {lockScreenPerm === 'granted' ? (
                    <BellRing className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  ) : (
                    <Bell className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  )}
                </button>
              )}

              {/* Plate Calculator Icon Button */}
              <button
                type="button"
                onClick={() => {
                  const activeEx = active.exercises[activeExpandedIdx] ?? null;
                  const firstSetWeight = activeEx?.sets[0]?.weight;
                  onOpenPlateCalc(
                    firstSetWeight && firstSetWeight > 0 ? firstSetWeight : undefined,
                    activeEx
                      ? (calcWeight) => {
                          onUpdateActive({
                            ...active,
                            exercises: active.exercises.map((ex, i) =>
                              i !== activeExpandedIdx
                                ? ex
                                : {
                                    ...ex,
                                    sets: ex.sets.map((s) =>
                                      s.completed ? s : { ...s, weight: calcWeight }
                                    ),
                                  }
                            ),
                          });
                        }
                      : undefined
                  );
                }}
                className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-xl border border-white/12 bg-white/5 text-accent hover:border-accent/50 active:scale-95"
                title="Barbell & Plate Calculator"
                aria-label="Plate Calculator"
              >
                <Calculator className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </button>

              {/* Discard X */}
              <button
                type="button"
                onClick={() => {
                  setConfirmFinishEarly(false);
                  setConfirmDiscard(true);
                }}
                className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-white/60 hover:text-[#FF2A3C] active:scale-95"
                title="Cancel session"
                aria-label="Cancel session"
              >
                <X className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </button>

              {/* FINISH CTA */}
              <button
                type="button"
                onClick={() => {
                  const allDoneOrSkipped =
                    active.exercises.length > 0 &&
                    active.exercises.every((ex) => ex.skipped || isExDone(ex));
                  if (allDoneOrSkipped && completedSetsCount > 0) {
                    onFinishWorkout();
                  } else {
                    setConfirmDiscard(false);
                    setConfirmFinishEarly(true);
                  }
                }}
                className="flex h-8 sm:h-9 items-center gap-1 rounded-xl bg-accent px-3 sm:px-4 font-display text-base sm:text-lg font-black uppercase tracking-wider text-accent-ink active:scale-95"
              >
                <Flag className="w-3.5 h-3.5" />
                FINISH
              </button>
            </div>
          </div>

          {/* Full-Width Uncluttered Workout Title (never squished by buttons!) */}
          <h1 className="mt-1.5 font-display italic text-xl sm:text-2xl md:text-3xl font-black uppercase leading-tight text-white">
            {active.routineName.replace(/\s*\/\/\s*/g, ' — ')}
          </h1>

          {/* Row 2: Slim 1-Line Quick Rest Switcher (OFF | 60s | 90s | 120s) + Share ETA */}
          <div className="mt-2 flex items-center justify-between gap-2 rounded-xl border border-white/8 bg-[#121216] px-2.5 py-1.5">
            <div className="flex items-center gap-1.5 min-w-0">
              {settings.autoStartRestTimer ? (
                <Timer className="w-3.5 h-3.5 text-accent shrink-0" />
              ) : (
                <TimerOff className="w-3.5 h-3.5 text-[#7A7A86] shrink-0" />
              )}
              <div className="inline-flex items-center rounded-lg border border-white/10 bg-[#09090B] p-0.5 gap-0.5">
                <button
                  type="button"
                  onClick={() => {
                    if (settings.autoStartRestTimer) onToggleAutoTimer();
                  }}
                  className={`rounded-md px-2 py-1 text-[10px] font-black uppercase tracking-wider transition-all ${
                    !settings.autoStartRestTimer
                      ? 'bg-white/15 text-white'
                      : 'text-[#7A7A86] hover:text-white'
                  }`}
                >
                  OFF
                </button>
                {[60, 90, 120].map((sec) => {
                  const selected = settings.autoStartRestTimer && activeRestSeconds === sec;
                  return (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => setQuickRestSeconds(sec)}
                      className={`rounded-md px-2 py-1 font-mono-num text-[10px] font-black transition-all active:scale-95 ${
                        selected
                          ? 'bg-accent text-accent-ink'
                          : 'text-[#A1A1AA] hover:text-white'
                      }`}
                      title={`Set rest timer to ${sec}s for current exercise`}
                    >
                      {sec}s
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={() => void handleShareEta()}
              className={`inline-flex shrink-0 items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[10px] font-black uppercase tracking-wider active:scale-95 transition-colors ${
                etaCopied
                  ? 'border-emerald-500/50 bg-emerald-500/20 text-emerald-300'
                  : 'border-accent/40 bg-accent/12 text-accent hover:bg-accent hover:text-accent-ink'
              }`}
              title="Text or share your live workout progress & estimated time left"
            >
              {etaCopied ? (
                <>
                  <Check className="w-3 h-3 stroke-[3]" />
                  Copied
                </>
              ) : (
                <>
                  <Share2 className="w-3 h-3" />
                  Share ETA
                </>
              )}
            </button>
          </div>

          {/* Row 3: Compact 4-Col Mobile Telemetry Strip (TIME [tap pause] | TIME LEFT | VOLUME | SETS) */}
          <div className="mt-2 grid grid-cols-4 gap-1.5 md:hidden">
            <button
              type="button"
              onClick={onTogglePauseWorkout}
              className={`rounded-xl px-2 py-1.5 border text-left active:scale-95 transition-colors ${
                isWorkoutPaused
                  ? 'border-amber-500/50 bg-amber-500/15'
                  : 'bg-[#131318] border-white/5 hover:border-white/15'
              }`}
              title={isWorkoutPaused ? 'Tap to resume workout timer' : 'Tap to pause workout timer'}
            >
              <p
                className={`flex items-center gap-1 text-[8px] font-bold uppercase tracking-widest ${
                  isWorkoutPaused ? 'text-amber-300' : 'text-[#8E8E98]'
                }`}
              >
                {isWorkoutPaused ? (
                  <>
                    <Play className="w-2 h-2 fill-current" />
                    PAUSED
                  </>
                ) : (
                  <>
                    <Pause className="w-2 h-2 fill-current opacity-70" />
                    TIME
                  </>
                )}
              </p>
              <p
                className={`font-mono-num text-xs sm:text-sm font-black ${
                  isWorkoutPaused ? 'text-amber-200' : 'text-white'
                }`}
              >
                {formatClock(elapsedSec)}
              </p>
            </button>
            <div className="rounded-xl bg-[#131318] px-2 py-1.5 border border-white/5">
              <p className="text-[8px] font-bold uppercase tracking-widest text-[#8E8E98]">
                TIME LEFT
              </p>
              <p
                className={`font-mono-num text-xs sm:text-sm font-black ${
                  estRemainingSec <= 0 ? 'text-emerald-400' : 'text-accent'
                }`}
              >
                {estRemainingLabel}
              </p>
            </div>
            <div className="rounded-xl bg-[#131318] px-2 py-1.5 border border-white/5">
              <p className="text-[8px] font-bold uppercase tracking-widest text-[#8E8E98]">VOLUME</p>
              <p className="font-mono-num text-xs sm:text-sm font-black text-white">
                {totalVolume.toLocaleString()}
              </p>
            </div>
            <div className="rounded-xl bg-[#131318] px-2 py-1.5 border border-white/5">
              <p className="text-[8px] font-bold uppercase tracking-widest text-[#8E8E98]">SETS</p>
              <p className="font-mono-num text-xs sm:text-sm font-black text-white">
                {completedSetsCount}/{totalSetsCount}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Auto-Pause / Manual Pause Banner */}
      {isWorkoutPaused && (
        <div className="mx-3 md:mx-6 mt-3 rounded-2xl border border-amber-500/50 bg-amber-500/10 p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="space-y-0.5">
            <p className="text-xs font-black uppercase tracking-wider text-amber-300">
              {active.autoPausedIdle
                ? 'Timer Auto-Paused After 15 Min Idle'
                : 'Workout Timer Paused'}
            </p>
            <p className="text-xs text-amber-100/85">
              {active.autoPausedIdle
                ? `Clock froze at your last set (${formatClock(elapsedSec)} active) so no extra time or calories were added.`
                : 'No extra time or calories are being counted while paused. Tap Resume or log a set to continue.'}
            </p>
          </div>
          <div className="flex shrink-0 gap-2">
            <button
              type="button"
              onClick={onTogglePauseWorkout}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-black uppercase tracking-wider text-[#09090B] hover:bg-amber-300 active:scale-95"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              Resume
            </button>
            <button
              type="button"
              onClick={onFinishWorkout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/8 px-3.5 py-2 text-xs font-black uppercase tracking-wider text-white hover:border-accent/50 hover:text-accent active:scale-95"
            >
              <Flag className="w-3.5 h-3.5" />
              Finish ({formatClock(elapsedSec)})
            </button>
          </div>
        </div>
      )}

      {/* Finish confirmation when sets remain unchecked */}
      {confirmFinishEarly && (
        <div className="mx-3 md:mx-6 mt-3 rounded-2xl border border-accent/55 bg-[#19160E] p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 shadow-lg">
          <div className="space-y-0.5">
            <p className="text-xs font-black uppercase tracking-wider text-accent">
              {completedSetsCount === 0
                ? 'No Sets Marked Done Yet'
                : `Finish & Save Workout Now?`}
            </p>
            <p className="text-xs text-white/80">
              {completedSetsCount === 0 ? (
                <>
                  Tap <strong className="text-white">SET DONE</strong> on your completed sets first so your weights &amp; reps save — or finish now to log{' '}
                  <strong className="font-mono-num text-white">{formatClock(elapsedSec)}</strong> total time.
                </>
              ) : (
                <>
                  Will save <strong className="font-mono-num text-white">{formatClock(elapsedSec)}</strong> total time,{' '}
                  <strong className="font-mono-num text-white">{completedSetsCount}/{totalSetsCount} sets</strong>, and{' '}
                  <strong className="font-mono-num text-accent">{totalVolume.toLocaleString()} {settings.unit}</strong> to your history &amp; cloud.
                </>
              )}
            </p>
          </div>
          <div className="flex shrink-0 gap-2">
            <button
              type="button"
              onClick={() => setConfirmFinishEarly(false)}
              className="rounded-xl bg-white/10 px-3.5 py-2 text-xs font-bold text-white hover:bg-white/15 active:scale-95"
            >
              Keep Lifting
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirmFinishEarly(false);
                onFinishWorkout();
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-xs font-black uppercase tracking-wider text-accent-ink active:scale-95"
            >
              <Flag className="w-3.5 h-3.5" />
              Finish &amp; Save
            </button>
          </div>
        </div>
      )}

      {/* Discard confirmation */}
      {confirmDiscard && (
        <div className="mx-4 mt-3 rounded-2xl border border-[#FF2A3C]/50 bg-[#1F1014] p-3.5 flex items-center justify-between gap-3">
          <p className="text-xs font-semibold text-white">Discard this live workout?</p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setConfirmDiscard(false)}
              className="rounded-lg bg-white/10 px-3 py-1.5 text-xs font-bold text-white"
            >
              Keep Going
            </button>
            <button
              type="button"
              onClick={onDiscardWorkout}
              className="rounded-lg bg-[#FF2A3C] px-3 py-1.5 text-xs font-black uppercase text-white"
            >
              Discard
            </button>
          </div>
        </div>
      )}

      {/* Dual-pane layout on Unfolded Fold / Tablet: Accordion Exercise Flow Left + Sticky Studio Clock Right */}
      <div className="px-3 md:px-6 pt-4 md:grid md:grid-cols-[minmax(0,1fr)_268px] lg:grid-cols-[minmax(0,1fr)_312px] md:gap-5 items-start">
        <div className="space-y-2.5 min-w-0">
        {active.exercises.map((ex, exIdx) => {
          const isCardio = ex.trackingMode === 'distance_time';
          const isBw = ex.bwPercent !== undefined;
          const bwPortion = isBw ? calcBodyweightPortion(effBw, ex.bwPercent) : 0;
          const exVol = getEffectiveExerciseVolume(ex, effBw, true);
          const totalDist = isCardio
            ? ex.sets.filter((s) => s.completed).reduce((sum, s) => sum + s.weight, 0)
            : 0;
          const distUnit = settings.unit === 'kg' ? 'km' : 'mi';
          const stepPrimary = isCardio ? 0.5 : weightStep;
          const doneSets = ex.sets.filter((s) => s.completed).length;
          const isSkipped = Boolean(ex.skipped);
          const isDone = isExDone(ex);
          const isExpanded = expandedExId === ex.id;
          const first = ex.sets[0];
          const firstEffLoad = calcEffectiveWeight(first?.weight ?? 0, effBw, ex.bwPercent);
          const nudge = getExerciseNudge(
            ex.exerciseId,
            ex.sets.map((s) => ({
              weight: calcEffectiveWeight(s.weight, effBw, ex.bwPercent),
              reps: s.reps,
            })),
            sessions,
            settings.unit,
            ex.trackingMode ?? 'weight_reps'
          );

          return (
            <section
              key={ex.id}
              id={`exercise-card-${ex.id}`}
              className={`scroll-mt-24 rounded-2xl border transition-all overflow-hidden ${
                isDone
                  ? 'border-emerald-500/45 bg-emerald-500/[0.07]'
                  : isSkipped
                  ? 'border-white/8 bg-[#0E0E12] opacity-65'
                  : isExpanded
                  ? 'border-accent/55 bg-[#121216] shadow-[0_0_28px_rgba(255,184,0,0.08)]'
                  : 'border-white/10 bg-[#121216] hover:border-white/20'
              }`}
            >
              {/* Compact Clickable Exercise Row Header (tap green check to undo Done, tap row to expand!) */}
              <div
                className={`flex items-center justify-between gap-2.5 px-3.5 py-3 ${
                  isExpanded ? 'border-b border-white/8 bg-[#15151C]' : ''
                }`}
              >
                {/* Left Badge: clickable Green Checkmark to UNDO Done, or numbered step badge */}
                <button
                  type="button"
                  onClick={() => {
                    if (isDone) {
                      handleUndoExerciseDone(exIdx);
                    } else if (isSkipped) {
                      handleRestoreExercise(exIdx);
                    } else {
                      isExpanded ? setExpandedExId(null) : advanceAndScrollTo(ex.id);
                    }
                  }}
                  title={
                    isDone
                      ? `Tap green check to mark ${ex.exerciseName} undone`
                      : isSkipped
                      ? `Restore ${ex.exerciseName}`
                      : ex.exerciseName
                  }
                  aria-label={
                    isDone
                      ? `Mark ${ex.exerciseName} undone`
                      : isSkipped
                      ? `Restore ${ex.exerciseName}`
                      : `Toggle ${ex.exerciseName}`
                  }
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl font-display text-lg font-black transition-all active:scale-90 ${
                    isDone
                      ? 'bg-emerald-500 text-[#09090B] shadow-[0_0_16px_rgba(16,185,129,0.5)] hover:bg-emerald-400 cursor-pointer'
                      : isSkipped
                      ? 'border border-dashed border-white/20 bg-white/5 text-[#7A7A86] text-xs hover:border-accent hover:text-accent cursor-pointer'
                      : isExpanded
                      ? 'bg-accent text-accent-ink shadow-accent-soft'
                      : 'bg-accent/15 text-accent'
                  }`}
                >
                  {isDone ? (
                    <Check className="w-5 h-5 stroke-[3.2]" />
                  ) : isSkipped ? (
                    '—'
                  ) : (
                    exIdx + 1
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => (isExpanded ? setExpandedExId(null) : advanceAndScrollTo(ex.id))}
                  className="flex flex-1 items-center gap-2.5 min-w-0 text-left"
                >
                  {/* Stick figure */}
                  {ex.figure && (
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-[#0B0B0F]">
                      <ExerciseStickFigure kind={ex.figure} className="w-8 h-8" />
                    </div>
                  )}

                  {/* Exercise Title (full width, never squished!) + Badges & Summary Line */}
                  <div className="min-w-0 flex-1">
                    <h2
                      className={`truncate font-display text-xl sm:text-2xl font-black uppercase leading-tight ${
                        isDone
                          ? 'text-emerald-400'
                          : isSkipped
                          ? 'text-[#8E8E98] line-through'
                          : 'text-white'
                      }`}
                    >
                      {ex.exerciseName}
                    </h2>
                    <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                      {isDone && (
                        <span className="shrink-0 rounded bg-emerald-500/20 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider text-emerald-400">
                          {doneSets}/{ex.sets.length} DONE
                        </span>
                      )}
                      {ex.effort && !isSkipped && (
                        <span
                          className={`shrink-0 rounded px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider ${
                            ex.effort === 'easy'
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : ex.effort === 'medium'
                              ? 'bg-accent/20 text-accent'
                              : 'bg-[#FF2A3C]/20 text-[#FF6B6B]'
                          }`}
                        >
                          {ex.effort}
                        </span>
                      )}
                      {isSkipped && (
                        <span className="shrink-0 rounded bg-white/10 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider text-[#A1A1AA]">
                          SKIPPED
                        </span>
                      )}
                      <span className="truncate font-mono-num text-[11px] text-[#8E8E98]">
                        {isSkipped
                          ? 'Skipped today'
                          : isDone
                          ? isCardio
                            ? `${totalDist.toFixed(1)} ${distUnit}`
                            : `${exVol.toLocaleString()} ${settings.unit}`
                          : isCardio
                          ? `${first?.weight ?? 0} ${distUnit} • ${first?.reps ?? 0}m • ${ex.restSeconds}s`
                          : isBw
                          ? `${ex.sets.length}×${first?.reps ?? 0} @ ${firstEffLoad}${settings.unit} (${ex.bwPercent}% BW)`
                          : `${ex.sets.length}×${first?.reps ?? 0} @ ${first?.weight ?? 0}${settings.unit} • ${ex.restSeconds}s`}
                      </span>
                    </div>
                  </div>
                </button>

                {/* Right side quick action: Restore (if skipped) OR Rest pill + Expand Chevron */}
                <div className="flex shrink-0 items-center gap-1.5">
                  {isSkipped ? (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleRestoreExercise(exIdx)}
                        className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-white/8 px-2.5 py-1.5 text-[10px] font-black uppercase text-white hover:border-accent hover:text-accent active:scale-95"
                      >
                        <RotateCcw className="w-3 h-3" />
                        Undo
                      </button>
                      {active.exercises.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveExerciseFromSession(exIdx)}
                          className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-white/50 hover:border-[#FF2A3C]/50 hover:text-[#FF6B6B] active:scale-95"
                          title={`Delete ${ex.exerciseName} from today's session`}
                          aria-label={`Delete ${ex.exerciseName}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ) : (
                    <>
                      {isExpanded && settings.autoStartRestTimer && (
                        <button
                          type="button"
                          onClick={() => cycleRestSeconds(exIdx)}
                          className="flex items-center gap-1 rounded-xl border border-accent/35 bg-accent/10 px-2 py-1.5 text-[11px] font-extrabold text-accent active:scale-95"
                          title="Tap to change rest timer"
                        >
                          <Timer className="w-3.5 h-3.5" />
                          {ex.restSeconds}s
                        </button>
                      )}
                      {active.exercises.length > 1 && (
                        <div className="flex flex-col gap-0.5">
                          <button
                            type="button"
                            disabled={exIdx === 0}
                            onClick={() => moveExerciseInSession(exIdx, exIdx - 1)}
                            className="flex h-4 w-6 items-center justify-center rounded bg-white/6 text-white/70 hover:bg-accent/20 hover:text-accent disabled:opacity-25 active:scale-95"
                            title="Move exercise up"
                            aria-label={`Move ${ex.exerciseName} up`}
                          >
                            <ArrowUp className="w-2.5 h-2.5 stroke-[3]" />
                          </button>
                          <button
                            type="button"
                            disabled={exIdx === active.exercises.length - 1}
                            onClick={() => moveExerciseInSession(exIdx, exIdx + 1)}
                            className="flex h-4 w-6 items-center justify-center rounded bg-white/6 text-white/70 hover:bg-accent/20 hover:text-accent disabled:opacity-25 active:scale-95"
                            title="Move exercise down"
                            aria-label={`Move ${ex.exerciseName} down`}
                          >
                            <ArrowDown className="w-2.5 h-2.5 stroke-[3]" />
                          </button>
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => (isExpanded ? setExpandedExId(null) : advanceAndScrollTo(ex.id))}
                        className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/6 text-white/75 hover:text-accent"
                        aria-label={isExpanded ? 'Collapse exercise' : 'Expand exercise'}
                      >
                        {isExpanded ? (
                          <ChevronUp className="w-4 h-4" />
                        ) : (
                          <ChevronDown className="w-4 h-4" />
                        )}
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* EXPANDED EXERCISE WORKSPACE (Sets + Controls + Done Early / Skip Today) */}
              {isExpanded && !isSkipped && (
                <div>
                  {/* Compact AI Coach Nudge Strip (only if actionable or first time) */}
                  {(nudge.type === 'OVERLOAD' || nudge.type === 'PLATEAU' || nudge.type === 'PR_STREAK') && (
                    <div className="mx-3 mt-3 rounded-2xl border border-white/10 bg-[#181820] px-3 py-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          {nudge.type === 'OVERLOAD' || nudge.type === 'PR_STREAK' ? (
                            <TrendingUp className="w-3.5 h-3.5 text-accent" />
                          ) : (
                            <Sparkles className="w-3.5 h-3.5 text-[#FF2A3C]" />
                          )}
                          <span
                            className={`text-[10px] font-black uppercase tracking-[0.18em] ${
                              nudge.type === 'PLATEAU' ? 'text-[#FF2A3C]' : 'text-accent'
                            }`}
                          >
                            AI COACH • {nudge.badge}
                          </span>
                        </div>
                        {nudge.recommendedSets && !isDone && (
                          <button
                            type="button"
                            onClick={() => applyAiTarget(exIdx, nudge.recommendedSets!)}
                            className="rounded-lg bg-accent px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-accent-ink active:scale-95"
                          >
                            Apply Target
                          </button>
                        )}
                      </div>
                      <p className="mt-0.5 text-[11px] leading-snug text-white/75">{nudge.message}</p>
                    </div>
                  )}

                  {/* Clean Set Rows (Tap any set or pencil icon to edit weight/reps/BW%) */}
                  <div className="px-2.5 sm:px-3 pt-2.5 pb-3 space-y-2">
                    {ex.sets.map((s, setIdx) => {
                      const effLoad = calcEffectiveWeight(s.weight, effBw, ex.bwPercent);
                      const setVol = Math.round(effLoad * s.reps);
                      const paceMin =
                        isCardio && s.weight > 0 ? Math.round((s.reps / s.weight) * 10) / 10 : null;
                      const setKey = `${ex.id}:${s.id}`;
                      const isEditingSet = editingSetKey === setKey;

                      return (
                        <div
                          key={s.id}
                          className={`rounded-2xl border transition-all overflow-hidden ${
                            s.completed
                              ? 'border-emerald-500/45 bg-emerald-500/[0.08] animate-lock-flash'
                              : isEditingSet
                              ? 'border-accent/55 bg-[#191922]'
                              : 'border-white/8 bg-[#16161D]'
                          }`}
                        >
                          {/* Clean Display Row (always uncluttered on mobile!) */}
                          <div className="flex items-center justify-between gap-2.5 px-3 py-2.5">
                            {/* Tap left/center area to toggle inline edit for this set */}
                            <button
                              type="button"
                              onClick={() => setEditingSetKey(isEditingSet ? null : setKey)}
                              className="flex flex-1 items-center gap-3 min-w-0 text-left group"
                              title="Tap to edit weight or reps for this set"
                            >
                              <span
                                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl font-display text-lg font-black ${
                                  s.completed
                                    ? 'bg-emerald-500/20 text-emerald-400'
                                    : isEditingSet
                                    ? 'bg-accent text-accent-ink'
                                    : 'bg-white/7 text-white/90'
                                }`}
                              >
                                {setIdx + 1}
                              </span>

                              <div className="min-w-0 flex-1">
                                <div className="flex items-baseline gap-1 whitespace-nowrap">
                                  {isCardio ? (
                                    <>
                                      <span className="font-mono-num text-base sm:text-lg font-black text-white leading-none">
                                        {s.weight} {distUnit}
                                      </span>
                                      <span className="text-xs font-bold text-[#7A7A86]">•</span>
                                      <span className="font-mono-num text-sm sm:text-base font-extrabold text-accent leading-none">
                                        {s.reps} min
                                      </span>
                                    </>
                                  ) : (
                                    <>
                                      <span className="font-mono-num text-base sm:text-lg font-black text-white leading-none">
                                        {effLoad}
                                        <span className="ml-0.5 text-[11px] font-bold text-[#8E8E98]">
                                          {settings.unit}
                                        </span>
                                      </span>
                                      <span className="text-xs font-black text-[#6E6E78]">×</span>
                                      <span className="font-mono-num text-base sm:text-lg font-black text-accent leading-none">
                                        {s.reps}
                                        <span className="ml-0.5 text-[10px] font-bold text-[#8E8E98]">
                                          reps
                                        </span>
                                      </span>
                                    </>
                                  )}
                                </div>
                                <p className="mt-0.5 truncate text-[10px] font-semibold text-[#7A7A86]">
                                  {isBw
                                    ? `${ex.bwPercent}% BW${s.weight > 0 ? ` + ${s.weight} ${settings.unit}` : ''} • ${setVol.toLocaleString()} ${settings.unit}`
                                    : isCardio
                                    ? paceMin !== null
                                      ? `~${paceMin} min/${distUnit}`
                                      : 'Cardio interval'
                                    : `${setVol.toLocaleString()} ${settings.unit} vol`}
                                </p>
                              </div>

                              <span
                                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                                  isEditingSet
                                    ? 'border-accent/50 bg-accent/20 text-accent'
                                    : 'border-white/8 bg-white/5 text-white/45 group-hover:text-white'
                                }`}
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </span>
                            </button>

                            {/* Big, Clean Thumb-Friendly SET DONE Button */}
                            <button
                              type="button"
                              onClick={() => {
                                if (isEditingSet) setEditingSetKey(null);
                                handleConfirmSetWithFlow(exIdx, setIdx);
                              }}
                              className={`flex h-11 min-w-[92px] sm:min-w-[104px] shrink-0 items-center justify-center gap-1.5 rounded-xl px-3 text-[11px] font-black uppercase tracking-wider transition-all active:scale-95 ${
                                s.completed
                                  ? 'bg-emerald-500 text-[#09090B] shadow-[0_0_16px_rgba(16,185,129,0.45)]'
                                  : 'border border-accent/60 bg-accent/15 text-accent hover:bg-accent hover:text-accent-ink'
                              }`}
                              title={
                                s.completed
                                  ? 'Set logged (tap to undo)'
                                  : settings.autoStartRestTimer
                                  ? `Mark set done & start ${ex.restSeconds}s rest clock`
                                  : 'Mark set done (rest timer is OFF)'
                              }
                            >
                              {s.completed ? (
                                <>
                                  <Check className="w-4 h-4 stroke-[3.2] shrink-0" />
                                  <span>DONE</span>
                                </>
                              ) : (
                                <span>SET DONE</span>
                              )}
                            </button>
                          </div>

                          {/* Expandable Inline Set Editor (ONLY visible when user taps to edit this set!) */}
                          {isEditingSet && (
                            <div className="border-t border-white/10 bg-[#101016] px-3 py-3 space-y-2.5">
                              <div className="grid grid-cols-2 gap-2.5">
                                {/* Weight or Distance Editor */}
                                <div className="space-y-1">
                                  <p className="text-[9px] font-black uppercase tracking-widest text-[#8E8E98]">
                                    {isCardio
                                      ? `DISTANCE (${distUnit})`
                                      : isBw
                                      ? `ADDED WEIGHT (${settings.unit})`
                                      : `WEIGHT (${settings.unit})`}
                                  </p>
                                  <div className="flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateSetField(
                                          exIdx,
                                          setIdx,
                                          'weight',
                                          Math.round((s.weight - stepPrimary) * 10) / 10
                                        )
                                      }
                                      className="flex h-10 w-8 shrink-0 items-center justify-center rounded-xl bg-white/10 text-base font-black text-white active:scale-90"
                                    >
                                      -
                                    </button>
                                    <input
                                      type="number"
                                      inputMode="decimal"
                                      value={s.weight}
                                      onChange={(e) =>
                                        updateSetField(
                                          exIdx,
                                          setIdx,
                                          'weight',
                                          parseFloat(e.target.value) || 0
                                        )
                                      }
                                      className="h-10 w-full min-w-0 rounded-xl border border-white/12 bg-[#09090D] text-center font-mono-num text-sm font-black text-white focus:border-accent focus:outline-none"
                                    />
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateSetField(
                                          exIdx,
                                          setIdx,
                                          'weight',
                                          Math.round((s.weight + stepPrimary) * 10) / 10
                                        )
                                      }
                                      className="flex h-10 w-8 shrink-0 items-center justify-center rounded-xl bg-white/10 text-base font-black text-white active:scale-90"
                                    >
                                      +
                                    </button>
                                  </div>
                                </div>

                                {/* Reps or Minutes Editor */}
                                <div className="space-y-1">
                                  <p className="text-[9px] font-black uppercase tracking-widest text-[#8E8E98]">
                                    {isCardio ? 'TIME (MIN)' : 'REPS'}
                                  </p>
                                  <div className="flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateSetField(exIdx, setIdx, 'reps', s.reps - 1)
                                      }
                                      className="flex h-10 w-8 shrink-0 items-center justify-center rounded-xl bg-white/10 text-base font-black text-white active:scale-90"
                                    >
                                      -
                                    </button>
                                    <input
                                      type="number"
                                      inputMode="numeric"
                                      value={s.reps}
                                      onChange={(e) =>
                                        updateSetField(
                                          exIdx,
                                          setIdx,
                                          'reps',
                                          parseInt(e.target.value, 10) || 0
                                        )
                                      }
                                      className="h-10 w-full min-w-0 rounded-xl border border-white/12 bg-[#09090D] text-center font-mono-num text-sm font-black text-white focus:border-accent focus:outline-none"
                                    />
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateSetField(exIdx, setIdx, 'reps', s.reps + 1)
                                      }
                                      className="flex h-10 w-8 shrink-0 items-center justify-center rounded-xl bg-white/10 text-base font-black text-white active:scale-90"
                                    >
                                      +
                                    </button>
                                  </div>
                                </div>
                              </div>

                              {/* Optional BW % Adjuster inside edit drawer */}
                              {isBw && (
                                <div className="flex items-center justify-between gap-2 rounded-xl border border-accent/25 bg-accent/8 px-2.5 py-1.5">
                                  <span className="text-[10px] font-bold text-white/85">
                                    <strong className="text-accent">BW {ex.bwPercent ?? 0}%</strong>{' '}
                                    ({bwPortion} {settings.unit} of {effBw} {settings.unit})
                                  </span>
                                  <div className="flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateExerciseBwPercent(exIdx, (ex.bwPercent ?? 0) - 5)
                                      }
                                      className="h-6 rounded-md bg-white/10 px-2 text-[10px] font-black text-white active:scale-90"
                                    >
                                      -5%
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateExerciseBwPercent(exIdx, (ex.bwPercent ?? 0) + 5)
                                      }
                                      className="h-6 rounded-md bg-white/10 px-2 text-[10px] font-black text-white active:scale-90"
                                    >
                                      +5%
                                    </button>
                                  </div>
                                </div>
                              )}

                              {/* Inline editor actions */}
                              <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  {!isCardio && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        onOpenPlateCalc(
                                          s.weight || (settings.unit === 'kg' ? 60 : 135),
                                          (calculatedWeight) =>
                                            updateSetField(exIdx, setIdx, 'weight', calculatedWeight),
                                          suggestBarId(ex.exerciseId)
                                        )
                                      }
                                      className="inline-flex items-center gap-1 rounded-lg border border-accent/35 bg-accent/12 px-2.5 py-1.5 text-[10px] font-black uppercase text-accent active:scale-95"
                                    >
                                      <Calculator className="w-3 h-3" />
                                      Plate Calc
                                    </button>
                                  )}
                                  {setIdx === 0 && ex.sets.length > 1 && (
                                    <button
                                      type="button"
                                      onClick={() => copySetOneAcross(exIdx)}
                                      className="inline-flex items-center gap-1 rounded-lg bg-white/8 px-2.5 py-1.5 text-[10px] font-extrabold uppercase text-accent active:scale-95"
                                    >
                                      <Copy className="w-3 h-3" />
                                      Apply to All Sets
                                    </button>
                                  )}
                                  {ex.sets.length > 1 && !s.completed && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditingSetKey(null);
                                        removeSetFromExercise(exIdx, setIdx);
                                      }}
                                      className="inline-flex items-center gap-1 rounded-lg bg-[#FF2A3C]/12 px-2.5 py-1.5 text-[10px] font-extrabold uppercase text-[#FF6B6B] active:scale-95"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                      Remove
                                    </button>
                                  )}
                                </div>
                                <button
                                  type="button"
                                  onClick={() => setEditingSetKey(null)}
                                  className="rounded-lg bg-accent px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-accent-ink active:scale-95"
                                >
                                  Done Editing
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}

                    {/* Clean Compact Helper Row */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => addSetToExercise(exIdx)}
                          className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-wider text-white/80 hover:text-white active:scale-95"
                        >
                          <Plus className="w-3 h-3" />
                          Add Set
                        </button>
                        {!isCardio && (
                          <button
                            type="button"
                            onClick={() => {
                              const currentSet =
                                ex.sets.find((st) => !st.completed) ?? ex.sets[0];
                              onOpenPlateCalc(
                                currentSet?.weight || (settings.unit === 'kg' ? 60 : 135),
                                (calculatedWeight) =>
                                  applyWeightToRemainingSets(exIdx, calculatedWeight),
                                suggestBarId(ex.exerciseId)
                              );
                            }}
                            className="inline-flex items-center gap-1 rounded-xl border border-accent/30 bg-accent/10 px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-accent hover:bg-accent/20 active:scale-95"
                            title="Calculate barbell plates and apply weight to remaining sets"
                          >
                            <Calculator className="w-3 h-3" />
                            Plates
                          </button>
                        )}
                      </div>
                      {settings.autoStartRestTimer && (
                        <button
                          type="button"
                          onClick={() =>
                            onTriggerManualRest(
                              ex.restSeconds,
                              ex.exerciseName,
                              Math.max(1, doneSets)
                            )
                          }
                          className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-wider text-white/75 hover:text-accent active:scale-95"
                        >
                          <Timer className="w-3 h-3" />
                          Start {ex.restSeconds}s Rest
                        </button>
                      )}
                    </div>

                    {/* Effort Rating Prompt (appears once exercise is done — 1 tap saves effort, collapses & expands next!) */}
                    {isDone && (
                      <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/[0.08] p-3.5 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-emerald-400">
                              HOW HARD WAS {ex.exerciseName.toUpperCase()}?
                            </p>
                            <p className="text-[11px] text-[#C4C4CC]">
                              Tap to save effort for history &amp; AI weight nudges — then auto-advance.
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setExpandedExId(findNextPendingExId(active.exercises, exIdx))}
                            className="shrink-0 text-[10px] font-extrabold uppercase tracking-wider text-[#8E8E98] hover:text-white"
                          >
                            Next →
                          </button>
                        </div>

                        <div className="grid grid-cols-3 gap-2">
                          {(
                            [
                              {
                                id: 'easy',
                                label: 'EASY',
                                hint: 'Had plenty left',
                                activeCls: 'border-emerald-400 bg-emerald-500 text-[#09090B]',
                                idleCls:
                                  'border-emerald-500/35 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/25',
                              },
                              {
                                id: 'medium',
                                label: 'MEDIUM',
                                hint: 'Solid work',
                                activeCls: 'border-accent bg-accent text-accent-ink',
                                idleCls:
                                  'border-accent/35 bg-accent/10 text-accent hover:bg-accent/25',
                              },
                              {
                                id: 'challenging',
                                label: 'CHALLENGING',
                                hint: 'Fought last reps',
                                activeCls: 'border-[#FF6B6B] bg-[#FF2A3C] text-white',
                                idleCls:
                                  'border-[#FF2A3C]/40 bg-[#FF2A3C]/12 text-[#FF6B6B] hover:bg-[#FF2A3C]/25',
                              },
                            ] as const
                          ).map((opt) => {
                            const selected = ex.effort === opt.id;
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => handleRateExerciseEffort(exIdx, opt.id)}
                                className={`flex flex-col items-center justify-center rounded-xl border py-2.5 px-1.5 text-center transition-all active:scale-95 ${
                                  selected ? opt.activeCls : opt.idleCls
                                }`}
                              >
                                <span className="font-display text-base sm:text-lg font-black uppercase leading-none">
                                  {opt.label}
                                </span>
                                <span className="mt-0.5 text-[9px] font-bold opacity-80">
                                  {opt.hint}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Row 2: Flow Controls (Delete / Skip Today / Done & Rate) */}
                    {!isDone ? (
                      <div className="flex items-center gap-2 pt-1 border-t border-white/6">
                        {active.exercises.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveExerciseFromSession(exIdx)}
                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#FF2A3C]/30 bg-[#FF2A3C]/10 text-[#FF6B6B] hover:bg-[#FF2A3C] hover:text-white active:scale-95 transition-colors"
                            title={`Delete ${ex.exerciseName} from today's session`}
                            aria-label={`Delete ${ex.exerciseName}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleSkipExerciseToday(exIdx)}
                          className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-[#0E0E12] py-2.5 text-[11px] font-extrabold uppercase tracking-wider text-[#A1A1AA] hover:border-white/25 hover:text-white active:scale-95"
                        >
                          <SkipForward className="w-3.5 h-3.5" />
                          Skip Today
                        </button>
                        <button
                          type="button"
                          onClick={() => handleFinishExerciseEarly(exIdx)}
                          className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl border py-2.5 text-[11px] font-black uppercase tracking-wider active:scale-95 transition-colors ${
                            doneSets > 0
                              ? 'bg-emerald-500/18 border-emerald-500/40 text-emerald-400 hover:bg-emerald-500 hover:text-[#09090B]'
                              : 'border-white/10 bg-[#0E0E12] text-[#A1A1AA] hover:border-emerald-500/40 hover:text-emerald-300'
                          }`}
                        >
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                          {doneSets > 0 && doneSets < ex.sets.length
                            ? `Done (${doneSets}/${ex.sets.length}) →`
                            : doneSets === 0
                            ? 'Mark Done →'
                            : 'Done & Rate →'}
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-2 pt-1 border-t border-white/6">
                        <button
                          type="button"
                          onClick={() => handleUndoExerciseDone(exIdx)}
                          className="inline-flex items-center gap-1 rounded-xl border border-white/12 bg-white/6 px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-white/85 hover:border-accent hover:text-accent active:scale-95 transition-colors"
                        >
                          <RotateCcw className="w-3 h-3" />
                          Undo Done
                        </button>
                        {active.exercises.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveExerciseFromSession(exIdx)}
                            className="inline-flex items-center gap-1 rounded-xl border border-[#FF2A3C]/30 bg-[#FF2A3C]/10 px-2.5 py-1.5 text-[10px] font-black uppercase tracking-wider text-[#FF6B6B] hover:bg-[#FF2A3C] hover:text-white active:scale-95 transition-colors"
                          >
                            <Trash2 className="w-3 h-3" />
                            Delete Exercise
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </section>
          );
        })}

        {/* All Moves Done Celebration CTA */}
        {active.exercises.length > 0 &&
          active.exercises.every((ex) => ex.skipped || isExDone(ex)) && (
            <div className="rounded-3xl border border-emerald-500/45 bg-emerald-500/10 p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-emerald-400">
                  SESSION COMPLETE
                </p>
                <p className="font-display italic text-2xl font-black uppercase text-white">
                  ALL EXERCISES CHECKED OFF
                </p>
              </div>
              <button
                type="button"
                onClick={onFinishWorkout}
                className="inline-flex items-center gap-2 rounded-2xl bg-emerald-500 px-5 py-3 font-display text-xl font-black uppercase tracking-wider text-[#09090B] shadow-[0_0_24px_rgba(16,185,129,0.4)] active:scale-95"
              >
                <Flag className="w-4 h-4" />
                FINISH &amp; LOG HISTORY
              </button>
            </div>
          )}

        {/* Add Exercise Mid-Workout */}
        <button
          type="button"
          onClick={() => setPickerOpen(true)}
          className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-white/20 bg-[#121216] py-3.5 text-xs font-extrabold uppercase tracking-widest text-white/80 hover:border-accent/60 hover:text-accent active:scale-[0.99]"
        >
          <Plus className="w-4 h-4" />
          Add Exercise To Today&apos;s Session
        </button>
        </div>

        {/* Sticky Unfolded Fold Right Pane: Live Studio Clock + Telemetry + Exercise Checklist */}
        <LiveStudioClockPane
          active={active}
          elapsedSec={elapsedSec}
          estRemainingLabel={estRemainingLabel}
          timer={restTimer}
          unit={settings.unit}
          bodyWeight={effBw}
          autoTimerEnabled={settings.autoStartRestTimer}
          onToggleAutoTimer={onToggleAutoTimer}
          onAdjustRest={onAdjustRest}
          onTogglePause={onTogglePauseRest}
          onSkipRest={onSkipRest}
          onQuickStartRest={(sec) =>
            onTriggerManualRest(sec, active.exercises[0]?.exerciseName ?? 'STUDIO REST', 1)
          }
          onJumpToExercise={handleJumpToExercise}
          onToggleExerciseComplete={handleToggleExerciseComplete}
        />
      </div>

      {pickerOpen && (
        <ExercisePickerModal
          exercises={exercisesCatalog}
          onSelect={addExerciseToSession}
          onCreateCustom={onCreateCustomExercise}
          onClose={() => setPickerOpen(false)}
        />
      )}
    </div>
  );
}
