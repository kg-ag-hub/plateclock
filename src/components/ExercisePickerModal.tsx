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
    const rawQ = query.trim().toLowerCase();
    // Normalize plural / common spelling variants (e.g. "flys" / "flies" -> "fly")
    const normalizeSearch = (s: string) =>
      s
        .toLowerCase()
        .replace(/\bflies\b/g, 'fly')
        .replace(/\bflys\b/g, 'fly')
        .replace(/[^a-z0-9\s]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
    const normQ = normalizeSearch(rawQ);
    const stemQ = normQ.endsWith('s') && normQ.length > 3 ? normQ.slice(0, -1) : normQ;

    return exercises.filter((ex) => {
      if (muscleFilter !== 'ALL' && ex.muscle !== muscleFilter) return false;
      if (!rawQ) return true;
      const haystack = normalizeSearch(
        `${ex.name} ${ex.muscle} ${ex.equipment} ${ex.shortHint ?? ''}`
      );
      return (
        haystack.includes(normQ) ||
        (stemQ.length >= 3 && haystack.includes(stemQ))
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
            {MUSCLES.map((m) => {
              const countForMuscle =
                isMulti && m !== 'ALL'
                  ? selectedIds.filter((id) => {
                      const ex = exercises.find((e) => e.id === id);
                      return ex?.muscle === m;
                    }).length
                  : 0;
              return (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMuscleFilter(m)}
                  className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-wider transition-colors border ${
                    muscleFilter === m
                      ? 'border-accent bg-accent text-accent-ink'
                      : countForMuscle > 0
                      ? 'border-accent/45 bg-accent/12 text-accent'
                      : 'border-white/8 bg-white/5 text-[#8E8E98] hover:text-white'
                  }`}
                >
                  {m === 'ALL' ? 'ALL SECTIONS' : m}
                  {countForMuscle > 0 ? ` (${countForMuscle})` : ''}
                </button>
              );
            })}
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
              const pickedInSec = isMulti
                ? items.filter((ex) => selectedIds.includes(ex.id)).length
                : 0;
              return (
                <div key={sec.id} className="space-y-2.5">
                  <div className="flex items-end justify-between gap-2 px-1">
                    <div>
                      <span className="block font-display italic text-lg font-black uppercase leading-none text-white">
                        {sec.label}
                      </span>
                      <span className="text-[11px] text-[#7A7A86]">{sec.hint}</span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {pickedInSec > 0 && (
                        <span className="rounded-md border border-accent/40 bg-accent/15 px-2 py-0.5 font-mono-num text-[10px] font-black uppercase text-accent">
                          {pickedInSec} PICKED
                        </span>
                      )}
                      <span className="text-[10px] font-bold text-[#6E6E78]">
                        {items.length} moves
                      </span>
                    </div>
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
                          className={`relative flex min-h-[144px] flex-col items-center justify-between rounded-2xl border p-3.5 text-center transition-all active:scale-95 ${
                            isSelected
                              ? 'border-accent bg-accent text-accent-ink shadow-accent-soft'
                              : 'border-white/10 bg-[#131318] text-white hover:border-accent/50'
                          }`}
                        >
                          {/* Top-left IN DAY badge */}
                          {alreadyIn && !isSelected && (
                            <span className="absolute left-2.5 top-2.5 rounded bg-white/10 px-1.5 py-0.5 text-[8px] font-black uppercase tracking-wider text-[#9A9AA6]">
                              IN DAY
                            </span>
                          )}

                          {/* Clean subtle circle when unselected -> solid dark numbered circle when picked */}
                          <span
                            className={`absolute right-2.5 top-2.5 flex h-5 w-5 items-center justify-center rounded-full font-mono-num text-[10px] font-black transition-colors ${
                              isSelected
                                ? 'bg-[#09090B] text-accent'
                                : 'border border-white/20 bg-white/5 text-transparent'
                            }`}
                          >
                            {isSelected ? selIdx + 1 : ''}
                          </span>

                          <ExerciseStickFigure
                            kind={ex.figure}
                            active={isSelected}
                            className="w-14 h-14 my-1"
                          />

                          <div className="mt-1 w-full">
                            <p
                              className={`font-display text-lg font-black uppercase leading-tight ${
                                isSelected ? 'text-accent-ink' : 'text-white'
                              }`}
                            >
                              {ex.name}
                            </p>
                            <p
                              className={`mt-0.5 truncate text-[10px] font-bold ${
                                isSelected ? 'text-accent-ink/75' : 'text-[#8E8E98]'
                              }`}
                            >
                              {ex.shortHint ?? ex.equipment}
                            </p>
                          </div>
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
