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
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [newMuscle, setNewMuscle] = useState<MuscleGroup>('CHEST & TRICEPS');
  const [newEquip, setNewEquip] = useState('Barbell');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return exercises.filter((ex) => {
      if (muscleFilter !== 'ALL' && ex.muscle !== muscleFilter) return false;
      if (!q) return true;
      return (
        ex.name.toLowerCase().includes(q) ||
        ex.muscle.toLowerCase().includes(q) ||
        ex.equipment.toLowerCase().includes(q) ||
        (ex.shortHint?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [exercises, query, muscleFilter]);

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
      <div className="flex max-h-[92dvh] w-full max-w-[540px] md:max-w-[780px] flex-col rounded-t-3xl sm:rounded-3xl border border-white/15 bg-[#111115] shadow-2xl overflow-hidden">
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
              placeholder={`Search all ${exercises.length} exercises (bench, squat, cable, dumbbells...)`}
              className="w-full rounded-xl border border-white/10 bg-[#18181F] py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-[#6E6E78] focus:border-accent focus:outline-none"
            />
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

        <div className="flex-1 overflow-y-auto p-3.5 space-y-5">
          {filtered.length === 0 ? (
            <p className="py-10 text-center text-sm text-[#8E8E98]">
              No matching exercises. Tap &ldquo;Create Custom Exercise&rdquo; above!
            </p>
          ) : (
            MUSCLE_SECTIONS.map((sec) => {
              const items = filtered.filter((ex) => ex.muscle === sec.id);
              if (items.length === 0) return null;
              return (
                <div key={sec.id} className="space-y-2">
                  <div className="flex items-baseline justify-between px-1">
                    <span className="font-display italic text-lg font-black uppercase text-accent">
                      {sec.label}
                    </span>
                    <span className="text-[10px] font-bold text-[#6E6E78]">
                      {items.length} moves • {sec.hint}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
                    {items.map((ex) => {
                      const selIdx = isMulti ? selectedIds.indexOf(ex.id) : -1;
                      const isSelected = selIdx !== -1;
                      const alreadyIn = isMulti && existingSet.has(ex.id);
                      return (
                        <button
                          key={ex.id}
                          type="button"
                          onClick={() => (isMulti ? toggleMultiSelect(ex) : onSelect(ex))}
                          className={`relative flex flex-col items-center rounded-2xl border p-2.5 text-center active:scale-[0.98] transition-all ${
                            isSelected
                              ? 'border-white bg-accent text-accent-ink shadow-accent-soft'
                              : 'border-accent/25 bg-[#151410] hover:border-accent/70'
                          }`}
                        >
                          {/* Top-left IN DAY badge */}
                          {alreadyIn && !isSelected && (
                            <span className="absolute left-3 top-3 z-10 rounded bg-black/75 px-1.5 py-0.5 text-[8px] font-black uppercase tracking-wider text-accent">
                              IN DAY
                            </span>
                          )}

                          {/* Top-right selection number / + badge */}
                          <span
                            className={`absolute right-3 top-3 z-10 flex h-6 w-6 items-center justify-center rounded-lg border font-mono-num text-[11px] font-black transition-colors ${
                              isSelected
                                ? 'border-black/25 bg-[#09090B] text-accent shadow-sm'
                                : 'border-black/20 bg-[#09090B]/80 text-accent'
                            }`}
                          >
                            {isSelected ? selIdx + 1 : <Plus className="w-3.5 h-3.5 stroke-[2.8]" />}
                          </span>

                          {/* BIG Vibrant Studio-Accent Gold Icon Tile (inverted dark silhouette!) */}
                          <div
                            className={`flex h-20 w-full items-center justify-center rounded-xl mb-2 transition-colors ${
                              isSelected
                                ? 'bg-black/15 border border-black/15'
                                : 'bg-accent shadow-accent-soft'
                            }`}
                          >
                            <ExerciseStickFigure
                              kind={ex.figure}
                              active={true}
                              className="w-16 h-16"
                            />
                          </div>

                          <p
                            className={`w-full text-xs font-black leading-tight line-clamp-2 ${
                              isSelected ? 'text-accent-ink' : 'text-white'
                            }`}
                          >
                            {ex.name}
                          </p>
                          <p
                            className={`mt-0.5 w-full truncate text-[10px] font-bold ${
                              isSelected ? 'text-accent-ink/75' : 'text-[#9A9AA6]'
                            }`}
                          >
                            {ex.shortHint ?? ex.equipment}
                          </p>
                        </button>
                      );
                    })}
                  </div>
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
