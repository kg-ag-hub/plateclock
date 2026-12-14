import { Check, Plus, Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { MUSCLE_SECTIONS } from '../data/catalog';
import type { ExerciseDef, MuscleGroup, StickFigureKind } from '../types';
import { ExerciseStickFigure } from './ExerciseStickFigure';

interface ExercisePickerModalProps {
  exercises: ExerciseDef[];
  onSelect: (exercise: ExerciseDef) => void;
  onSelectMultiple?: (exercises: ExerciseDef[]) => void;
  existingExerciseIds?: string[];
  dayLabel?: string;
  onCreateCustom: (exercise: ExerciseDef) => void;
  onClose: () => void;
}

const MUSCLES: Array<MuscleGroup | 'ALL'> = [
  'ALL',
  ...MUSCLE_SECTIONS.map((s) => s.id),
];

function defaultFigureForMuscle(m: MuscleGroup): StickFigureKind {
  switch (m) {
    case 'CHEST & TRICEPS': return 'bench';
    case 'BACK': return 'pullup';
    case 'LEGS': return 'squat';
    case 'SHOULDERS': return 'press';
    case 'BICEPS & FOREARMS': return 'curl';
    case 'CORE': return 'crunch';
    case 'CARDIO': return 'run';
    default: return 'bench';
  }
}

export function ExercisePickerModal({
  exercises,
  onSelect,
  onSelectMultiple,
  existingExerciseIds = [],
  dayLabel,
  onCreateCustom,
  onClose,
}: ExercisePickerModalProps) {
  const isMulti = Boolean(onSelectMultiple);
  const existingSet = useMemo(() => new Set(existingExerciseIds), [existingExerciseIds]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [query, setQuery] = useState('');
  const [muscleFilter, setMuscleFilter] = useState<MuscleGroup | 'ALL'>('ALL');
  const [showProAll, setShowProAll] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [newMuscle, setNewMuscle] = useState<MuscleGroup>('CHEST & TRICEPS');
  const [newEquip, setNewEquip] = useState('Barbell');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return exercises.filter((ex) => {
      if (!q && !showProAll && ex.tier === 'pro') return false;
      if (muscleFilter !== 'ALL' && ex.muscle !== muscleFilter) return false;
      if (!q) return true;
      return (
        ex.name.toLowerCase().includes(q) ||
        ex.muscle.toLowerCase().includes(q) ||
        ex.equipment.toLowerCase().includes(q) ||
        (ex.shortHint?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [exercises, query, muscleFilter, showProAll]);

  const handleCreate = () => {
    const trimmed = newName.trim();
    if (!trimmed) return;
    const slug = trimmed.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const custom: ExerciseDef = {
      id: `custom-${slug}-${Date.now().toString(36)}`,
      name: trimmed,
      muscle: newMuscle,
      equipment: newEquip.trim() || 'Free Weight',
      locations: ['garage', 'home', 'gym', 'outdoor'],
      tier: 'essentials',
      figure: defaultFigureForMuscle(newMuscle),
      trackingMode: newMuscle === 'CARDIO' ? 'distance_time' : 'weight_reps',
      isCustom: true,
    };
    onCreateCustom(custom);
    if (isMulti) {
      setSelectedIds((prev) => (prev.includes(custom.id) ? prev : [...prev, custom.id]));
      setCreating(false);
      setNewName('');
    } else {
      onSelect(custom);
    }
  };

  const toggleMultiSelect = (ex: ExerciseDef) => {
    setSelectedIds((prev) =>
      prev.includes(ex.id) ? prev.filter((id) => id !== ex.id) : [...prev, ex.id]
    );
  };

  const handleConfirmMulti = () => {
    if (!onSelectMultiple || selectedIds.length === 0) return;
    const byId = new Map(exercises.map((e) => [e.id, e]));
    const picked = selectedIds
      .map((id) => byId.get(id))
      .filter((e): e is ExerciseDef => Boolean(e));
    if (picked.length > 0) {
      onSelectMultiple(picked);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm">
      <div className="flex max-h-[88dvh] w-full max-w-[480px] md:max-w-[560px] flex-col rounded-t-3xl sm:rounded-3xl border border-white/15 bg-[#111115] shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-accent">
              {isMulti ? (dayLabel ? `${dayLabel} • TAP ALL MOVES YOU DO` : 'TAP ALL MOVES FOR THIS DAY') : 'EXERCISE CATALOG'}
            </p>
            <h2 className="font-display italic text-2xl font-black uppercase text-white">
              {isMulti ? 'PICK EXERCISES' : 'PICK MOVEMENT'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-3 border-b border-white/10">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8E8E98]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search bench, squat, cable, dumbbells..."
              className="w-full rounded-xl border border-white/10 bg-[#18181F] py-3 pl-10 pr-4 text-sm text-white placeholder:text-[#6E6E78] focus:border-accent focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center rounded-xl border border-white/10 bg-[#0D0D11] p-1">
              <button
                type="button"
                onClick={() => setShowProAll(false)}
                className={`rounded-lg px-3 py-1 text-[10px] font-black uppercase tracking-wider ${
                  !showProAll ? 'bg-accent text-accent-ink' : 'text-[#8E8E98]'
                }`}
              >
                Essentials
              </button>
              <button
                type="button"
                onClick={() => setShowProAll(true)}
                className={`rounded-lg px-3 py-1 text-[10px] font-black uppercase tracking-wider ${
                  showProAll ? 'bg-accent text-accent-ink' : 'text-[#8E8E98]'
                }`}
              >
                Show All ({exercises.length})
              </button>
            </div>
            <span className="text-[10px] font-bold text-[#6E6E78]">
              Search matches everything
            </span>
          </div>

          <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {MUSCLES.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMuscleFilter(m)}
                className={`shrink-0 rounded-lg px-2.5 py-1.5 text-[11px] font-extrabold uppercase tracking-wider transition-colors ${
                  muscleFilter === m
                    ? 'bg-accent text-accent-ink'
                    : 'bg-white/5 text-[#8E8E98] hover:text-white'
                }`}
              >
                {m}
              </button>
            ))}
          </div>

          {!creating ? (
            <button
              type="button"
              onClick={() => {
                setCreating(true);
                setNewName(query);
              }}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-accent/45 bg-accent/5 py-2.5 text-xs font-extrabold uppercase tracking-wider text-accent active:scale-[0.99]"
            >
              <Plus className="w-4 h-4" />
              Create Custom Exercise
            </button>
          ) : (
            <div className="rounded-xl border border-accent/40 bg-accent-tint p-3 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-accent">
                  New Custom Exercise
                </span>
                <button
                  type="button"
                  onClick={() => setCreating(false)}
                  className="text-xs text-white/60"
                >
                  Cancel
                </button>
              </div>
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. Smith Machine Incline Press"
                className="w-full rounded-lg border border-white/15 bg-[#0E0E12] px-3 py-2 text-sm text-white focus:border-accent focus:outline-none"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={newMuscle}
                  onChange={(e) => setNewMuscle(e.target.value as MuscleGroup)}
                  className="rounded-lg border border-white/15 bg-[#0E0E12] px-2.5 py-2 text-xs font-bold uppercase text-white focus:border-accent focus:outline-none"
                >
                  {MUSCLES.filter((m) => m !== 'ALL').map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={newEquip}
                  onChange={(e) => setNewEquip(e.target.value)}
                  placeholder="Equipment"
                  className="rounded-lg border border-white/15 bg-[#0E0E12] px-2.5 py-2 text-xs text-white focus:border-accent focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={handleCreate}
                disabled={!newName.trim()}
                className="w-full rounded-lg bg-accent py-2.5 text-xs font-black uppercase tracking-wider text-accent-ink disabled:opacity-40"
              >
                Add &amp; Select
              </button>
            </div>
          )}
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-4">
          {filtered.length === 0 ? (
            <p className="py-10 text-center text-sm text-[#8E8E98]">
              No matching exercises. Tap &ldquo;Create Custom Exercise&rdquo; above!
            </p>
          ) : (
            MUSCLE_SECTIONS.map((sec) => {
              const items = filtered.filter((ex) => ex.muscle === sec.id);
              if (items.length === 0) return null;
              return (
                <div key={sec.id} className="space-y-1.5">
                  <div className="flex items-baseline justify-between px-1">
                    <span className="font-display italic text-base font-black uppercase text-accent">
                      {sec.label}
                    </span>
                    <span className="text-[10px] text-[#6E6E78]">{sec.hint}</span>
                  </div>
                  {items.map((ex) => {
                    const selIdx = isMulti ? selectedIds.indexOf(ex.id) : -1;
                    const isSelected = selIdx !== -1;
                    const alreadyIn = isMulti && existingSet.has(ex.id);
                    return (
                      <button
                        key={ex.id}
                        type="button"
                        onClick={() => (isMulti ? toggleMultiSelect(ex) : onSelect(ex))}
                        className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left active:scale-[0.99] transition-all ${
                          isSelected
                            ? 'border-accent bg-accent/14 shadow-accent-soft'
                            : 'border-white/5 bg-[#17171D] hover:border-accent/50'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0E0E13] border border-white/8">
                            <ExerciseStickFigure kind={ex.figure} className="w-8 h-8" />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <p className="truncate text-sm font-bold text-white">{ex.name}</p>
                              {alreadyIn && !isSelected && (
                                <span className="shrink-0 rounded bg-white/10 px-1.5 py-0.5 text-[9px] font-black uppercase text-[#9A9AA6]">
                                  IN DAY
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] font-semibold text-[#8E8E98]">
                              {ex.shortHint ?? ex.equipment}
                            </p>
                          </div>
                        </div>
                        {isMulti ? (
                          <span
                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border font-mono-num text-xs font-black transition-colors ${
                              isSelected
                                ? 'border-accent bg-accent text-accent-ink'
                                : 'border-white/15 bg-white/5 text-white/45'
                            }`}
                          >
                            {isSelected ? selIdx + 1 : <Plus className="w-4 h-4" />}
                          </span>
                        ) : (
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent/15 text-accent">
                            <Plus className="w-4 h-4" />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              );
            })
          )}
        </div>

        {isMulti && (
          <div className="border-t border-white/10 bg-[#0E0E13] px-4 py-3 flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-white/15 bg-white/6 px-4 py-3 text-xs font-extrabold uppercase tracking-wider text-white/85 active:scale-95"
            >
              {selectedIds.length > 0 ? 'Cancel' : 'Back'}
            </button>
            <button
              type="button"
              onClick={handleConfirmMulti}
              disabled={selectedIds.length === 0}
              className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-accent py-3 font-display text-lg font-black uppercase tracking-wider text-accent-ink shadow-accent-soft disabled:opacity-35 active:scale-95"
            >
              <Check className="w-4 h-4 stroke-[3]" />
              {selectedIds.length === 0
                ? 'Tap Exercises Above'
                : existingExerciseIds.length === 0
                ? `Next: Order ${selectedIds.length} ${selectedIds.length === 1 ? 'Exercise' : 'Exercises'} →`
                : `Add ${selectedIds.length} ${selectedIds.length === 1 ? 'Exercise' : 'Exercises'} →`}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
