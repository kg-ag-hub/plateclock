import {
  Activity,
  Bot,
  Flame,
  RotateCcw,
  Send,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { getSessionActiveCalories } from '../data/catalog';
import { getGroupClassById } from '../data/groupClasses';
import { askGeminiCoach, getExerciseNudge } from '../lib/aiCoach';
import { calcEffectiveWeight, getEffectiveExerciseVolume } from '../lib/bodyweight';
import type {
  AppSettings,
  CoachChatMessage,
  ExerciseDef,
  ExperienceLevel,
  MuscleGroup,
  WorkoutRoutine,
  WorkoutSession,
} from '../types';
import { formatClock } from './RestTimerDock';

interface ProgressCoachViewProps {
  sessions: WorkoutSession[];
  routines: WorkoutRoutine[];
  exercisesCatalog: ExerciseDef[];
  settings: AppSettings;
  autoAssess?: boolean;
  onAssessStarted?: () => void;
  onUpdateSettings: (next: AppSettings) => void;
  onOpenSettings: () => void;
}

type ChatMsg = CoachChatMessage;

const COACH_CHAT_STORAGE_KEY = 'plateclock_coach_chat_v1';
const MAX_SAVED_CHAT_MSGS = 30;

function loadCachedCoachChat(): ChatMsg[] {
  try {
    const raw = window.localStorage.getItem(COACH_CHAT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (m): m is ChatMsg =>
          Boolean(m) &&
          typeof m === 'object' &&
          ((m as ChatMsg).role === 'user' || (m as ChatMsg).role === 'coach') &&
          typeof (m as ChatMsg).text === 'string' &&
          (m as ChatMsg).text.trim().length > 0
      )
      .slice(-MAX_SAVED_CHAT_MSGS);
  } catch {
    return [];
  }
}

function saveCachedCoachChat(msgs: ChatMsg[]) {
  try {
    window.localStorage.setItem(
      COACH_CHAT_STORAGE_KEY,
      JSON.stringify(msgs.slice(-MAX_SAVED_CHAT_MSGS))
    );
  } catch {
    // ignore storage quota errors
  }
}

const BIG_COMPOUND_IDS = new Set([
  'back-squat',
  'deadlift',
  'bench-press',
  'incline-db-press',
  'overhead-press',
  'push-press',
  'barbell-row',
  'pull-ups',
  'romanian-deadlift',
]);

function analyzePlan(
  routines: WorkoutRoutine[],
  exMap: Map<string, ExerciseDef>,
  settings: AppSettings
) {
  const effBw = settings.bodyWeight > 0 ? settings.bodyWeight : 185;
  const muscleSets = new Map<MuscleGroup, number>();
  let totalSets = 0;
  let totalVolume = 0;
  let liftDays = 0;
  let cardioDays = 0;
  let classDays = 0;
  const orderTips: string[] = [];
  const shortRestHeavy: string[] = [];

  for (const r of routines) {
    if (r.tag === 'GROUP CLASS' && r.classMeta) {
      classDays++;
      const cls = getGroupClassById(r.classMeta.classTypeId);
      const bump = (m: MuscleGroup, n: number) =>
        muscleSets.set(m, (muscleSets.get(m) ?? 0) + n);
      for (const mus of cls.muscles) {
        const lbl = mus.label.toLowerCase();
        const estSets = mus.weight >= 80 ? 4 : 2;
        if (lbl.includes('full body')) {
          bump('LEGS', 3);
          bump('CHEST & TRICEPS', 2);
          bump('BACK', 2);
          bump('CORE', 2);
        } else if (lbl.includes('leg') || lbl.includes('glute')) {
          bump('LEGS', estSets);
        } else if (lbl.includes('core')) {
          bump('CORE', estSets);
        } else if (lbl.includes('upper')) {
          bump('CHEST & TRICEPS', 2);
          bump('BACK', 2);
          bump('SHOULDERS', 2);
        } else if (lbl.includes('shoulder') || lbl.includes('arm')) {
          bump('SHOULDERS', 2);
          bump('BICEPS & FOREARMS', 2);
        } else if (lbl.includes('cardio')) {
          cardioDays++;
        }
      }
      totalSets += 6;
      continue;
    }

    const isCardioDay =
      r.tag === 'RUN / CARDIO' ||
      (r.exercises.length > 0 &&
        r.exercises.every((re) => exMap.get(re.exerciseId)?.trackingMode === 'distance_time'));
    if (isCardioDay) cardioDays++;
    else liftDays++;

    let seenCoreOrIso = false;
    let firstCoreName = '';

    r.exercises.forEach((re) => {
      const def = exMap.get(re.exerciseId);
      const muscle = def?.muscle ?? 'CHEST & TRICEPS';
      const setsCount = re.sets.length;
      totalSets += setsCount;
      muscleSets.set(muscle, (muscleSets.get(muscle) ?? 0) + setsCount);

      if (def?.trackingMode !== 'distance_time') {
        const bwPct =
          re.bwPercent !== undefined
            ? re.bwPercent
            : def?.isBodyweight
            ? def.defaultBwPercent ?? 100
            : undefined;
        totalVolume += re.sets.reduce(
          (sv, st) => sv + Math.round(calcEffectiveWeight(st.weight, effBw, bwPct) * st.reps),
          0
        );
      }

      const isCompound = BIG_COMPOUND_IDS.has(re.exerciseId);
      if (muscle === 'CORE' || re.exerciseId === 'forearm-curl' || re.exerciseId === 'calf-raise') {
        if (!seenCoreOrIso) {
          seenCoreOrIso = true;
          firstCoreName = def?.name ?? re.exerciseId;
        }
      } else if (isCompound && seenCoreOrIso) {
        orderTips.push(
          `${r.name.replace(/\s*\/\/\s*/g, ' — ')}: move ${def?.name ?? re.exerciseId} ahead of ${firstCoreName} so you hit heavy compounds fresh and finish with ${firstCoreName}.`
        );
        seenCoreOrIso = false;
      }

      if (isCompound && re.restSeconds < 75) {
        shortRestHeavy.push(
          `${def?.name ?? re.exerciseId} (${re.restSeconds}s on ${r.name.replace(/\s*\/\/\s*/g, ' — ')})`
        );
      }
    });
  }

  const allStrengthGroups: MuscleGroup[] = [
    'CHEST & TRICEPS',
    'BACK',
    'SHOULDERS',
    'BICEPS & FOREARMS',
    'LEGS',
    'CORE',
  ];
  const covered = allStrengthGroups
    .map((m) => ({ muscle: m, sets: muscleSets.get(m) ?? 0 }))
    .sort((a, b) => b.sets - a.sets);
  const missingGroups = covered.filter((c) => c.sets === 0).map((c) => c.muscle);
  const lightGroups = covered.filter((c) => c.sets > 0 && c.sets < 4).map((c) => c.muscle);
  const topGroups = covered.filter((c) => c.sets > 0).slice(0, 3);
  const coveredCount = 6 - missingGroups.length;

  const uniqueExIds = new Set(routines.flatMap((r) => r.exercises.map((e) => e.exerciseId)));
  let compoundCount = 0;
  for (const id of uniqueExIds) {
    if (BIG_COMPOUND_IDS.has(id)) compoundCount++;
  }

  const hasRow =
    uniqueExIds.has('barbell-row') ||
    uniqueExIds.has('dumbbell-row') ||
    uniqueExIds.has('t-bar-row') ||
    uniqueExIds.has('seated-cable-row');
  const hasLateralOrRear =
    uniqueExIds.has('lateral-raise') ||
    uniqueExIds.has('rear-delt-fly') ||
    uniqueExIds.has('face-pulls');

  const dayPts =
    routines.length >= 5
      ? 14
      : routines.length === 4
      ? 12
      : routines.length === 3
      ? 10
      : routines.length >= 1
      ? 7
      : 0;
  const musclePts = Math.round((coveredCount / 6) * 18);
  const compoundPts = Math.min(10, compoundCount * 2 + classDays * 2);
  const cardioPts = cardioDays > 0 ? 5 : 0;
  const balancePts = (hasRow ? 3 : 0) + (hasLateralOrRear ? 3 : 0);
  const orderPts = orderTips.length === 0 ? 5 : 0;
  const volPts = totalSets >= 24 ? 3 : totalSets >= 12 ? 2 : 0;
  const goHardScore =
    routines.length === 0
      ? 0
      : Math.min(
          100,
          42 + dayPts + musclePts + compoundPts + cardioPts + balancePts + orderPts + volPts
        );
  const goHardTier =
    goHardScore >= 94
      ? 'BEAST MODE'
      : goHardScore >= 84
      ? 'CERTIFIED GRINDER'
      : goHardScore >= 72
      ? 'LOCKED IN'
      : 'BUILDING UP';

  const chestSets = muscleSets.get('CHEST & TRICEPS') ?? 0;
  const backSets = muscleSets.get('BACK') ?? 0;
  const pushHeavyImbalance = chestSets >= 12 && backSets < chestSets * 0.65;

  return {
    totalSets,
    totalVolume,
    liftDays,
    cardioDays,
    topGroups,
    missingGroups,
    lightGroups,
    coveredCount,
    compoundCount,
    hasRow,
    hasLateralOrRear,
    pushHeavyImbalance,
    goHardScore,
    goHardTier,
    orderTips,
    shortRestHeavy,
  };
}

const MUSCLE_SUGGESTIONS: Record<MuscleGroup, string> = {
  'CHEST & TRICEPS': 'Bench Press, Push-Ups, or Dips',
  BACK: 'Pull-Ups, Barbell Rows, or Dumbbell Rows',
  SHOULDERS: 'Military Press, Push Press, or Lateral Raises',
  'BICEPS & FOREARMS': 'Bicep Curls, Hammer Curls, or Forearm Curls',
  LEGS: 'Squats, Lunges, or Toe Lifts',
  CORE: 'Crunches, Sit-Ups, or Plank',
  CARDIO: 'a Run, Brisk Walk, or Stairs day',
};

function buildPlanContextString(
  routines: WorkoutRoutine[],
  exMap: Map<string, ExerciseDef>,
  settings: AppSettings
): string {
  if (routines.length === 0) return 'No routines created yet.';
  const effBw = settings.bodyWeight > 0 ? settings.bodyWeight : 185;
  return routines
    .map((r) => {
      const cleanName = r.name.replace(/\s*\/\/\s*/g, ' — ');
      if (r.tag === 'GROUP CLASS' && r.classMeta) {
        const cls = getGroupClassById(r.classMeta.classTypeId);
        return `• ${cleanName} [GROUP CLASS]: ${cls.name} (${r.classMeta.durationMinutes} min)`;
      }
      const exLines = r.exercises
        .map((re) => {
          const def = exMap.get(re.exerciseId);
          const name = def?.name ?? re.exerciseId;
          if (def?.trackingMode === 'distance_time') {
            const dUnit = settings.unit === 'kg' ? 'km' : 'mi';
            return `${name} (${re.sets[0]?.weight ?? 2} ${dUnit} / ${re.sets[0]?.reps ?? 20} min)`;
          }
          const bwPct =
            re.bwPercent !== undefined
              ? re.bwPercent
              : def?.isBodyweight
              ? def.defaultBwPercent ?? 100
              : undefined;
          const load = calcEffectiveWeight(re.sets[0]?.weight ?? 0, effBw, bwPct);
          const reps = re.sets[0]?.reps ?? 10;
          return `${name} ${re.sets.length}×${reps} @ ${load}${settings.unit}${bwPct ? ` (${bwPct}% BW)` : ''} (${re.restSeconds}s rest)`;
        })
        .join(', ');
      return `• ${cleanName} [${r.tag}]: ${exLines}`;
    })
    .join('\n');
}

function buildRecentSessionsContextString(
  sessions: WorkoutSession[],
  routines: WorkoutRoutine[],
  settings: AppSettings
): string {
  const realSessions = sessions.filter((s) => !s.id.startsWith('demo-')).slice(0, 5);
  if (realSessions.length === 0) return 'No completed workouts logged yet.';
  const effBw = settings.bodyWeight > 0 ? settings.bodyWeight : 185;
  const unit = settings.unit;

  return realSessions
    .map((s, idx) => {
      const dt = new Date(s.completedAt).toLocaleDateString(undefined, {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
      });
      const activeKcal = getSessionActiveCalories(s, settings);
      const matchedRoutine = routines.find((r) => r.id === s.routineId);
      const plannedSets = matchedRoutine
        ? matchedRoutine.exercises.reduce((sum, ex) => sum + ex.sets.length, 0)
        : null;

      if (s.groupClass) {
        return `${idx + 1}. ${dt} — ${s.routineName.replace(/\s*\/\/\s*/g, ' — ')} (GROUP CLASS: ${s.groupClass.className}, ${s.groupClass.durationMinutes}m, effort ${s.groupClass.effortScore}/10, ~${activeKcal} active kcal)`;
      }

      const exDetails = s.exercises
        .map((ex) => {
          if (ex.skipped) return `   - ${ex.exerciseName}: SKIPPED`;
          const done = ex.sets.filter((st) => st.completed);
          if (done.length === 0) return `   - ${ex.exerciseName}: 0 sets logged`;
          if (ex.trackingMode === 'distance_time') {
            const dUnit = unit === 'kg' ? 'km' : 'mi';
            const dist = done.reduce((acc, st) => acc + st.weight, 0);
            const mins = done.reduce((acc, st) => acc + st.reps, 0);
            return `   - ${ex.exerciseName}: ${dist} ${dUnit} in ${mins} min${ex.effort ? ` [Effort: ${ex.effort.toUpperCase()}]` : ''}`;
          }
          const vol = getEffectiveExerciseVolume(ex, effBw, true);
          const setStr = done
            .map((st) => `${calcEffectiveWeight(st.weight, effBw, ex.bwPercent)}×${st.reps}`)
            .join(', ');
          return `   - ${ex.exerciseName}: ${done.length} sets (${setStr}) = ${vol.toLocaleString()} ${unit}${ex.effort ? ` [Effort: ${ex.effort.toUpperCase()}]` : ''}`;
        })
        .join('\n');

      const header = `${idx + 1}. ${dt} — ${s.routineName.replace(/\s*\/\/\s*/g, ' — ')} | Duration: ${formatClock(s.durationSeconds)} | Volume: ${s.totalVolume.toLocaleString()} ${unit} | Sets: ${s.totalSets}${plannedSets ? `/${plannedSets} planned` : ''} | Reps: ${s.totalReps} | Net Active Burn: ~${activeKcal} kcal${s.prs.length > 0 ? ` | PRs: ${s.prs.length}` : ''}`;
      return `${header}\n${exDetails}`;
    })
    .join('\n\n');
}

function buildPlanAssessmentMessage(
  routines: WorkoutRoutine[],
  exMap: Map<string, ExerciseDef>,
  settings: AppSettings,
  levelOverride?: ExperienceLevel
): string {
  const who = settings.displayName?.trim();
  const level: ExperienceLevel = levelOverride ?? settings.experienceLevel ?? 'consistent';
  if (routines.length === 0) {
    return `${who ? `${who}, create` : 'Create'} a plan on the PLAN tab, then hit "Assess Plan" for your Go Hard Score!`;
  }

  const a = analyzePlan(routines, exMap, settings);
  const uniqueNames: string[] = [];
  for (const r of routines) {
    for (const re of r.exercises) {
      const nm = exMap.get(re.exerciseId)?.name;
      if (nm && !uniqueNames.includes(nm)) uniqueNames.push(nm);
    }
  }
  const highlightedPicks = uniqueNames.slice(0, 4).join(', ');
  const lines: string[] = [];

  const opener = who ? `${who}, you're doing amazing` : `You're doing amazing`;
  const levelPraise =
    level === 'starter'
      ? `Just showing up consistently on a ${routines.length}-day plan puts you ahead of 90% of people.`
      : level === 'veteran'
      ? `Clean, sustainable ${routines.length}-day split with strong staples (${highlightedPicks}).`
      : `Great start locking in your ${routines.length}-day plan — your exercise picks are solid (${highlightedPicks}).`;

  lines.push(
    `🔥 GO HARD SCORE: ${a.goHardScore}/100 • ${a.goHardTier}\n${opener} — ${levelPraise}`
  );

  const missingBullets: string[] = [];
  for (const m of a.missingGroups) {
    missingBullets.push(`• ${m}: add ${MUSCLE_SUGGESTIONS[m]}.`);
  }
  for (const m of a.lightGroups) {
    missingBullets.push(`• ${m} (light): add 1 more move like ${MUSCLE_SUGGESTIONS[m]}.`);
  }
  if (a.cardioDays === 0) {
    missingBullets.push(`• CARDIO: add 1 quick ${MUSCLE_SUGGESTIONS.CARDIO}.`);
  }

  if (level !== 'starter') {
    if (!a.missingGroups.includes('BACK') && !a.hasRow && missingBullets.length < 3) {
      missingBullets.push(
        a.pushHeavyImbalance
          ? `• MID-BACK (Push/Pull balance): you press a lot — add Barbell or Dumbbell Rows to protect your shoulders & boost Pull-Ups.`
          : `• MID-BACK: add Barbell or Dumbbell Rows for upper-back thickness & posture.`
      );
    }
    if (!a.missingGroups.includes('SHOULDERS') && !a.hasLateralOrRear && missingBullets.length < 3) {
      missingBullets.push(`• SIDE SHOULDERS: add Lateral Raises to round out your delts.`);
    }
  }

  const maxBullets = level === 'starter' ? 2 : 3;
  if (missingBullets.length > 0) {
    lines.push(`\nMUSCLES YOU COULD ADD:\n${missingBullets.slice(0, maxBullets).join('\n')}`);
  } else {
    lines.push(`\nEvery major muscle group is covered — balanced, high-output week!`);
  }

  if (a.orderTips.length > 0) {
    lines.push(`\nQUICK TIP: ${a.orderTips[0]}`);
  }

  lines.push(`\nWhat's your main goal right now — muscle, strength, fat loss, or endurance?`);
  return lines.join('\n');
}

function buildCompletedWorkoutAssessment(
  latest: WorkoutSession,
  routines: WorkoutRoutine[],
  settings: AppSettings
): string {
  const unit = settings.unit;
  const effBw = settings.bodyWeight > 0 ? settings.bodyWeight : 185;
  const bump = unit === 'kg' ? 2.5 : 5;
  const activeKcal = getSessionActiveCalories(latest, settings);
  const cleanName = latest.routineName.replace(/\s*\/\/\s*/g, ' — ');

  if (latest.groupClass) {
    return [
      `COMPLETED CLASS DEBRIEF — ${cleanName}`,
      `• ${latest.groupClass.className} • ${latest.groupClass.durationMinutes} min • Effort ${latest.groupClass.effortScore}/10 • ~${activeKcal} net active kcal.`,
      `• Consistency wins: showing up for structured conditioning pairs cleanly with your lifting days.`,
      `\nHow did your energy feel on the back half of class?`,
    ].join('\n');
  }

  const matchedRoutine = routines.find((r) => r.id === latest.routineId);
  const plannedSets = matchedRoutine
    ? matchedRoutine.exercises.reduce((sum, ex) => sum + ex.sets.length, 0)
    : null;
  const minutes = Math.max(1, Math.round(latest.durationSeconds / 60));
  const setsPerMin = (latest.totalSets / minutes).toFixed(2);

  const challenging = latest.exercises.filter((e) => e.effort === 'challenging' && !e.skipped);
  const easy = latest.exercises.filter((e) => e.effort === 'easy' && !e.skipped);
  const skipped = latest.exercises.filter((e) => e.skipped);

  const ranked = [...latest.exercises]
    .filter((e) => !e.skipped && e.sets.some((st) => st.completed))
    .map((e) => ({
      name: e.exerciseName,
      vol: getEffectiveExerciseVolume(e, effBw, true),
      sets: e.sets.filter((st) => st.completed).length,
      effort: e.effort,
    }))
    .sort((a, b) => b.vol - a.vol);

  const lines: string[] = [];
  lines.push(`COMPLETED WORKOUT DEBRIEF — ${cleanName}`);
  lines.push(
    `• Output: ${latest.totalVolume.toLocaleString()} ${unit} across ${latest.totalSets} sets (${latest.totalReps} reps) in ${formatClock(latest.durationSeconds)} (~${activeKcal} active kcal).`
  );

  if (plannedSets && latest.totalSets > plannedSets) {
    lines.push(
      `• Extra work: You logged ${latest.totalSets - plannedSets} bonus set${latest.totalSets - plannedSets > 1 ? 's' : ''} beyond your ${plannedSets}-set plan — strong grit.`
    );
  } else if (skipped.length > 0) {
    lines.push(
      `• Skipped: ${skipped.map((s) => s.exerciseName).join(', ')} — totally fine to listen to your body and hit it fresh next round.`
    );
  }

  lines.push(
    `• Pacing: ~${setsPerMin} sets/min (${minutes} min total) — crisp, focused studio tempo without wasting time.`
  );

  if (ranked.length > 0) {
    const top = ranked[0];
    lines.push(
      `• Biggest volume driver: ${top.name} (${top.vol.toLocaleString()} ${unit} over ${top.sets} sets).`
    );
  }

  if (challenging.length > 0) {
    lines.push(
      `• Hold & own next time: ${challenging.map((e) => e.exerciseName).join(', ')} felt CHALLENGING — repeat the exact load next session until reps feel smoother before jumping.`
    );
  }
  if (easy.length > 0) {
    lines.push(
      `• Ready to bump: ${easy.map((e) => e.exerciseName).join(', ')} felt EASY — add +${bump}–${bump * 2} ${unit} next time.`
    );
  }
  if (challenging.length === 0 && easy.length === 0) {
    lines.push(
      `• Next session cue: Rate each move Easy / Medium / Challenging as you finish so I can dial in your exact +${bump} ${unit} jumps.`
    );
  }

  lines.push(`\nWant me to zoom in on a specific lift from this session or adjust next week's targets?`);
  return lines.join('\n');
}

function buildLocalCoachReply(
  prompt: string,
  sessions: WorkoutSession[],
  routines: WorkoutRoutine[],
  exMap: Map<string, ExerciseDef>,
  settings: AppSettings
): string {
  const q = prompt.toLowerCase();
  const unit = settings.unit;
  const effBw = settings.bodyWeight > 0 ? settings.bodyWeight : 185;
  const bump = unit === 'kg' ? 2.5 : 5;
  const a = analyzePlan(routines, exMap, settings);
  const realSessions = sessions.filter((s) => !s.id.startsWith('demo-'));
  const latest = realSessions[0];

  // 1. Check if asking about an ACTUAL / COMPLETED / LAST workout first!
  const askingAboutActualSession =
    q.includes('completed') ||
    q.includes('actual') ||
    q.includes('last workout') ||
    q.includes('last session') ||
    q.includes('did i do') ||
    q.includes('how did') ||
    q.includes('today') ||
    q.includes('work out');

  if (askingAboutActualSession && !q.includes('plan')) {
    if (!latest) {
      return `You don't have a completed workout logged yet — knock out Day 1 on the SESSION tab and I'll break down your exact sets, pace, effort ratings, and next-session weight jumps!`;
    }
    return buildCompletedWorkoutAssessment(latest, routines, settings);
  }

  // 2. Check if asking about a SPECIFIC exercise in their recent session or plan
  if (latest) {
    const matchedEx = latest.exercises.find(
      (ex) =>
        ex.exerciseName.length >= 4 &&
        (q.includes(ex.exerciseName.toLowerCase()) ||
          q.includes(ex.exerciseName.toLowerCase().replace(/s$/, '')))
    );
    if (matchedEx) {
      const done = matchedEx.sets.filter((st) => st.completed);
      const vol = getEffectiveExerciseVolume(matchedEx, effBw, true);
      const setList = done
        .map((st) => `${calcEffectiveWeight(st.weight, effBw, matchedEx.bwPercent)}×${st.reps}`)
        .join(', ');
      const nudge = getExerciseNudge(matchedEx.exerciseId, [], realSessions, unit);
      return [
        `${matchedEx.exerciseName.toUpperCase()} BREAKDOWN (LAST SESSION):`,
        `• Logged: ${done.length} sets (${setList}) = ${vol.toLocaleString()} ${unit}${matchedEx.effort ? ` • Rated ${matchedEx.effort.toUpperCase()}` : ''}.`,
        `• Next-session call: ${nudge.headline} — ${nudge.message}`,
      ].join('\n');
    }
  }

  // 3. Plan assessment
  if (q.includes('assess') || q.includes('review') || q.includes('my plan')) {
    return buildPlanAssessmentMessage(routines, exMap, settings);
  }

  // 4. Pacing / Duration / Calories
  if (q.includes('pace') || q.includes('pacing') || q.includes('time') || q.includes('calorie') || q.includes('burn')) {
    if (!latest) {
      return `STUDIO PACING GUIDE:\n• Heavy compounds: 90–120s rest.\n• Accessories: 60–90s rest.\n• Finish a session and I'll review your exact pace & net active burn.`;
    }
    const kcal = getSessionActiveCalories(latest, settings);
    const mins = Math.max(1, Math.round(latest.durationSeconds / 60));
    return [
      `PACING & BURN CHECK (${latest.routineName.replace(/\s*\/\/\s*/g, ' — ')}):`,
      `• You finished ${latest.totalSets} sets (${latest.totalReps} reps) in ${formatClock(latest.durationSeconds)} — roughly ${(latest.totalSets / mins).toFixed(2)} sets/min.`,
      `• Net active burn: ~${kcal} kcal (extra work above resting metabolism).`,
      `• That's a super efficient tempo — keep 90s rest on heavy compounds and 60s on isolation/core to stay right in this sweet spot.`,
    ].join('\n');
  }

  if (q.includes('order') || q.includes('sequence')) {
    if (a.orderTips.length > 0) {
      return `EXERCISE ORDER REVIEW:\n${a.orderTips.map((t) => `• ${t}`).join('\n')}\n\nRule of thumb: Big compounds first (Squat, Deadlift, Bench, Pull-Ups, Press), isolation next, and Core last so your bracing stays rock-solid for heavy lifts!`;
    }
    return `Your exercise order looks solid across all ${routines.length} days — big compound lifts lead when you're freshest, and accessories finish strong.`;
  }

  if (q.includes('balance') || q.includes('missing') || q.includes('gap') || q.includes('muscle group')) {
    const parts: string[] = [];
    if (a.topGroups.length > 0) {
      parts.push(`Heaviest volume: ${a.topGroups.map((g) => `${g.muscle} (${g.sets} sets)`).join(', ')}.`);
    }
    if (a.missingGroups.length > 0) {
      parts.push(`Currently 0 sets: ${a.missingGroups.join(', ')} — try adding Military Press/Lateral Raises for shoulders or Rows for mid-back.`);
    } else {
      parts.push(`Nice — every major muscle group is represented in your weekly plan!`);
    }
    return `MUSCLE BALANCE CHECK:\n• ${parts.join('\n• ')}`;
  }

  if (q.includes('build muscle') || q.includes('hypertrophy') || q.includes('size')) {
    return `HYPERTROPHY TUNING:\n• Keep most lifts in the 8–12 rep range with 90s rest.\n• You're programmed for ${a.totalSets} weekly sets across ${a.liftDays} lift days — right in the muscle-growth pocket.\n• When a lift feels MEDIUM or EASY across all 3 sets, bump +${bump} ${unit} next session.`;
  }

  if (q.includes('stronger') || q.includes('strength') || q.includes('heavy')) {
    return `STRENGTH TUNING:\n• Lead each lifting day with your heaviest compound at 5–8 reps and 90–120s rest.\n• Rate heavy sets honestly — hold weight on CHALLENGING days until bar speed cleans up, then jump +${bump} ${unit}.`;
  }

  if (q.includes('fat') || q.includes('lean') || q.includes('cut') || q.includes('weight loss')) {
    return `LEAN-OUT TUNING:\n• Keep lifting weights heavy so you preserve muscle while leaning out.\n• Hold rest strict at 60–90s to keep session density high.\n• ${a.cardioDays > 0 ? `Your ${a.cardioDays} cardio day${a.cardioDays > 1 ? 's' : ''} pair well with your lifting split.` : `Adding 1 brisk walk or run day helps burn extra calories without taxing recovery.`}`;
  }

  if (q.includes('bump') || q.includes('next') || q.includes('overload') || q.includes('weight')) {
    if (!latest) {
      return `Log your first session on the SESSION tab and I'll calculate exact +${bump} ${unit} weight jumps based on your reps & effort ratings.`;
    }
    const recs: string[] = [];
    for (const r of routines) {
      for (const re of r.exercises) {
        const nudge = getExerciseNudge(re.exerciseId, re.sets, realSessions, unit);
        if (nudge.type === 'OVERLOAD' || nudge.type === 'PLATEAU' || nudge.type === 'HOLD') {
          const name = exMap.get(re.exerciseId)?.name ?? re.exerciseId;
          recs.push(`• ${name}: ${nudge.headline} — ${nudge.message}`);
        }
      }
    }
    if (recs.length > 0) {
      return `NEXT-SESSION WEIGHT CALLS:\n${recs.slice(0, 5).join('\n')}`;
    }
    return `Focus on hitting uniform reps across all 3 sets — once a move feels Medium or Easy, bump +${bump} ${unit}.`;
  }

  if (latest) {
    return buildCompletedWorkoutAssessment(latest, routines, settings);
  }

  return `Your ${routines.length}-day plan (${a.totalSets} sets/wk) is locked and ready! Ask me about your exercise order, muscle balance, rest timing, or log a workout so we can review your actual numbers.`;
}

export function ProgressCoachView({
  sessions,
  routines,
  exercisesCatalog,
  settings,
  autoAssess = false,
  onAssessStarted,
  onUpdateSettings,
  onOpenSettings,
}: ProgressCoachViewProps) {
  const chatScrollRef = useRef<HTMLDivElement>(null);

  const realSessions = useMemo(
    () => sessions.filter((s) => !s.id.startsWith('demo-')),
    [sessions]
  );

  const locationLabel =
    settings.workoutLocation === 'gym'
      ? 'COMMERCIAL GYM'
      : settings.workoutLocation === 'garage'
      ? 'HOME / GARAGE GYM'
      : settings.workoutLocation === 'home'
      ? 'NO / LIMITED WEIGHTS'
      : 'OUTDOOR & RUN';

  const exMap = useMemo(
    () => new Map(exercisesCatalog.map((e) => [e.id, e])),
    [exercisesCatalog]
  );

  // Priority AI nudges across routines
  const priorityNudges = useMemo(() => {
    const seen = new Set<string>();
    const list: Array<{
      exerciseId: string;
      exerciseName: string;
      routineName: string;
      nudge: ReturnType<typeof getExerciseNudge>;
    }> = [];

    for (const r of routines) {
      for (const re of r.exercises) {
        if (seen.has(re.exerciseId)) continue;
        seen.add(re.exerciseId);
        const nudge = getExerciseNudge(re.exerciseId, re.sets, realSessions, settings.unit);
        list.push({
          exerciseId: re.exerciseId,
          exerciseName: exMap.get(re.exerciseId)?.name ?? re.exerciseId,
          routineName: r.name,
          nudge,
        });
      }
    }
    const priorityOrder = { OVERLOAD: 0, PLATEAU: 1, PUSH_REPS: 2, PR_STREAK: 3, HOLD: 4, BASELINE: 5 };
    return list.sort((a, b) => priorityOrder[a.nudge.type] - priorityOrder[b.nudge.type]);
  }, [routines, realSessions, settings.unit, exMap]);

  const planAnalysis = useMemo(
    () => analyzePlan(routines, exMap, settings),
    [routines, exMap, settings]
  );

  const planSummaryText = useMemo(
    () => buildPlanContextString(routines, exMap, settings),
    [routines, exMap, settings]
  );

  const recentSessionsSummaryText = useMemo(
    () => buildRecentSessionsContextString(realSessions, routines, settings),
    [realSessions, routines, settings]
  );

  const defaultGreeting = useMemo(() => {
    if (realSessions.length > 0) {
      const latest = realSessions[0];
      const cleanName = latest.routineName.replace(/\s*\/\/\s*/g, ' — ');
      return `Coach is live with your full plan and ${realSessions.length} logged workout${realSessions.length === 1 ? '' : 's'} (latest: ${cleanName}). Hit "Assess Last Workout" or ask me anything about your sets, weights, pacing, or plan.`;
    }
    return `Coach is live with your ${routines.length}-day plan. Hit "Assess Plan" or ask me anything about your exercise order, muscle balance, weights, or rest clock.`;
  }, [realSessions, routines.length]);

  const [messages, setMessages] = useState<ChatMsg[]>(() => {
    const fromCloud =
      Array.isArray(settings.coachChatHistory) && settings.coachChatHistory.length > 0
        ? settings.coachChatHistory.slice(-MAX_SAVED_CHAT_MSGS)
        : [];
    if (fromCloud.length > 0) {
      saveCachedCoachChat(fromCloud);
      return fromCloud;
    }
    const fromLocal = loadCachedCoachChat();
    if (fromLocal.length > 0) return fromLocal;
    return [{ role: 'coach', text: defaultGreeting, ts: new Date().toISOString() }];
  });
  const [chatInput, setChatInput] = useState('');
  const [sending, setSending] = useState(false);
  const [aiStatus, setAiStatus] = useState<'cloud' | 'gemini' | 'offline'>(() =>
    settings.geminiApiKey.trim() ? 'gemini' : 'cloud'
  );

  // Keep a ref to latest settings so async replies persist cleanly without stale closures
  const settingsRef = useRef(settings);
  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  // If cloud sync hydrates chat history from another device while we only had the default greeting, adopt it!
  useEffect(() => {
    const cloudMsgs = settings.coachChatHistory;
    if (
      Array.isArray(cloudMsgs) &&
      cloudMsgs.length > 1 &&
      messages.length <= 1
    ) {
      const trimmed = cloudMsgs.slice(-MAX_SAVED_CHAT_MSGS);
      saveCachedCoachChat(trimmed);
      setMessages(trimmed);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.coachChatHistory]);

  const persistMessages = (nextMsgs: ChatMsg[], syncToSettings = true) => {
    const trimmed = nextMsgs.slice(-MAX_SAVED_CHAT_MSGS).map((m) => ({
      role: m.role,
      text: m.text.slice(0, 2000),
      ts: m.ts ?? new Date().toISOString(),
    }));
    setMessages(trimmed);
    saveCachedCoachChat(trimmed);
    if (syncToSettings) {
      onUpdateSettings({
        ...settingsRef.current,
        coachChatHistory: trimmed,
      });
    }
  };

  useEffect(() => {
    setAiStatus(settings.geminiApiKey.trim() ? 'gemini' : 'cloud');
  }, [settings.geminiApiKey]);

  useEffect(() => {
    const el = chatScrollRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages, sending]);

  const callLiveCoach = async (
    conversation: ChatMsg[],
    levelOverride?: ExperienceLevel
  ): Promise<string> => {
    const latestUserText =
      [...conversation].reverse().find((m) => m.role === 'user')?.text ?? '';
    const activeLevel = levelOverride ?? settings.experienceLevel ?? 'consistent';
    const scoreHint = `GO HARD SCORE: ${planAnalysis.goHardScore}/100 • ${planAnalysis.goHardTier}`;

    // 1. User's personal Gemini key (if they connected one in Settings)
    if (settings.geminiApiKey.trim()) {
      const enrichedPrompt = `${latestUserText}\n\n[ATHLETE CONTEXT — Level: ${activeLevel} | ${scoreHint}]\nPLAN:\n${planSummaryText}\n\nRECENT COMPLETED WORKOUTS:\n${recentSessionsSummaryText}`;
      const reply = await askGeminiCoach(
        settings.geminiApiKey,
        enrichedPrompt,
        realSessions,
        routines,
        settings.unit
      );
      setAiStatus('gemini');
      return reply;
    }

    // 2. Built-in Cloudflare Workers AI endpoint (/api/coach) — free real LLM for everyone!
    const res = await fetch('/api/coach', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: conversation.slice(-10),
        profile: {
          name: settings.displayName?.trim() || settings.userId || 'Athlete',
          bodyWeight: settings.bodyWeight > 0 ? settings.bodyWeight : 185,
          unit: settings.unit,
          experienceLevel: activeLevel,
          location: locationLabel,
          planName: settings.planName || 'My Plan',
        },
        planSummary: planSummaryText,
        recentSessionsSummary: recentSessionsSummaryText,
        planScoreHint: scoreHint,
      }),
    });

    if (!res.ok) {
      throw new Error(`Coach API ${res.status}`);
    }
    const data = (await res.json()) as { reply?: string };
    if (!data.reply || !data.reply.trim()) {
      throw new Error('Empty AI reply');
    }
    setAiStatus('cloud');
    return data.reply.trim();
  };

  const sendPrompt = async (promptText: string, levelOverride?: ExperienceLevel) => {
    const clean = promptText.trim();
    if (!clean || sending) return;
    setChatInput('');

    const nextHistory: ChatMsg[] = [
      ...messages,
      { role: 'user', text: clean, ts: new Date().toISOString() },
    ];
    persistMessages(nextHistory, false);
    setSending(true);

    try {
      const reply = await callLiveCoach(nextHistory, levelOverride);
      persistMessages([
        ...nextHistory,
        { role: 'coach', text: reply, ts: new Date().toISOString() },
      ]);
    } catch {
      setAiStatus('offline');
      const fallback = buildLocalCoachReply(clean, realSessions, routines, exMap, settings);
      persistMessages([
        ...nextHistory,
        { role: 'coach', text: fallback, ts: new Date().toISOString() },
      ]);
    } finally {
      setSending(false);
    }
  };

  // Automatically start talking when the user clicks "Assess My Workout" from HOME or PLAN (appends, never wipes history!)
  useEffect(() => {
    if (autoAssess) {
      onAssessStarted?.();
      const initialPrompt =
        realSessions.length > 0
          ? 'Assess my workout plan and how my latest completed workout went.'
          : 'Assess my workout plan.';
      const nextHistory: ChatMsg[] = [
        ...messages,
        { role: 'user', text: initialPrompt, ts: new Date().toISOString() },
      ];
      persistMessages(nextHistory, false);
      setSending(true);
      void callLiveCoach(nextHistory)
        .then((reply) => {
          persistMessages([
            ...nextHistory,
            { role: 'coach', text: reply, ts: new Date().toISOString() },
          ]);
        })
        .catch(() => {
          setAiStatus('offline');
          const fallback = buildPlanAssessmentMessage(routines, exMap, settings);
          persistMessages([
            ...nextHistory,
            { role: 'coach', text: fallback, ts: new Date().toISOString() },
          ]);
        })
        .finally(() => setSending(false));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoAssess]);

  const quickChips = useMemo(() => {
    const list: string[] = [];
    if (realSessions.length > 0) {
      list.push('Assess my last completed workout');
      list.push('How was my pacing & rest?');
    }
    list.push('Where should I add weight next?');
    list.push('Check my exercise order');
    list.push('Check my muscle balance');
    list.push('How do I optimize for muscle growth?');
    return list;
  }, [realSessions.length]);

  return (
    <div className="px-2.5 sm:px-4 md:px-6 pt-2.5 sm:pt-5 pb-24 md:pb-12 max-w-[1080px] mx-auto space-y-3 sm:space-y-5">
      {/* Desktop Header (hidden on mobile to maximize live chat screen real estate!) */}
      <div className="hidden sm:flex flex-wrap items-end justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <p className="text-[11px] font-bold tracking-[0.22em] text-accent">
              PlateClock PRO • INTELLIGENCE
            </p>
            <span className="rounded bg-accent/18 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-widest text-accent">
              LIVE AI
            </span>
          </div>
          <h1 className="font-display italic text-3xl md:text-4xl font-black uppercase leading-none text-white">
            AI STRENGTH COACH
          </h1>
        </div>
      </div>

      {/* FULL-SCREEN PREMIUM AI COACH CONSOLE */}
      <div className="space-y-3 sm:space-y-4">
          {/* MOBILE COMPACT SCORE + LEVEL BAR (single 48px strip instead of 210px card!) */}
          <div className="sm:hidden flex items-center justify-between gap-2 rounded-2xl border border-accent/35 bg-gradient-to-r from-[#17150E] to-[#121216] px-3 py-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-9 w-9 shrink-0 flex-col items-center justify-center rounded-xl bg-accent text-accent-ink shadow-accent-soft leading-none">
                <span className="font-display italic text-xl font-black leading-none">
                  {planAnalysis.goHardScore}
                </span>
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="font-display italic text-base font-black uppercase leading-none text-white">
                    AI COACH
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[8px] font-black uppercase tracking-wider ${
                      aiStatus === 'offline'
                        ? 'bg-white/10 text-[#A1A1AA]'
                        : 'bg-emerald-500/15 text-emerald-300'
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        aiStatus === 'offline' ? 'bg-[#A1A1AA]' : 'bg-emerald-400 animate-pulse'
                      }`}
                    />
                    {aiStatus === 'offline' ? 'OFFLINE' : 'LIVE'}
                  </span>
                </div>
                <p className="mt-0.5 truncate text-[10px] font-bold text-[#9A9AA6]">
                  Go Hard {planAnalysis.goHardScore}/100 • {planAnalysis.coveredCount}/6 muscles
                </p>
              </div>
            </div>

            <select
              aria-label="Coaching Level"
              value={settings.experienceLevel ?? 'consistent'}
              onChange={(e) => {
                const lvlId = e.target.value as ExperienceLevel;
                const labelMap: Record<ExperienceLevel, string> = {
                  starter: 'Just Starting',
                  consistent: 'Consistent',
                  veteran: 'Veteran',
                };
                const updated = { ...settingsRef.current, experienceLevel: lvlId };
                settingsRef.current = updated;
                onUpdateSettings(updated);
                void sendPrompt(
                  `Switch my coaching style to "${labelMap[lvlId]}" and give me your honest take on my setup.`,
                  lvlId
                );
              }}
              className="shrink-0 rounded-lg border border-white/12 bg-[#0B0B10] px-2 py-1.5 text-[10px] font-black uppercase tracking-wider text-accent focus:border-accent focus:outline-none"
            >
              <option value="starter">Starter</option>
              <option value="consistent">Consistent</option>
              <option value="veteran">Veteran</option>
            </select>
          </div>

          {/* DESKTOP GO HARD SCORE + Experience Level Strip */}
          <div className="hidden sm:block rounded-3xl border border-accent/35 bg-gradient-to-br from-[#161510] via-[#121216] to-[#0E0E12] p-5 shadow-[0_0_50px_rgba(255,184,0,0.08)]">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-2xl bg-accent text-accent-ink shadow-accent-glow">
                  <span className="font-display italic text-4xl font-black leading-none">
                    {planAnalysis.goHardScore}
                  </span>
                  <span className="text-[8px] font-black uppercase tracking-widest opacity-80">
                    / 100
                  </span>
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-[0.22em] text-accent">
                      <Flame className="w-3.5 h-3.5" />
                      GO HARD SCORE
                    </span>
                    <span className="rounded bg-accent px-2 py-0.5 text-[9px] font-black uppercase tracking-widest text-accent-ink">
                      {planAnalysis.goHardTier}
                    </span>
                  </div>
                  <p className="mt-1 font-display italic text-xl sm:text-2xl font-black uppercase leading-tight text-white">
                    YOU&apos;RE DOING AMAZING — STEADY WORK WINS
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] font-mono-num font-bold text-[#A1A1AA]">
                    <span>{routines.length} DAYS/WK</span>
                    <span>•</span>
                    <span className="text-accent">{planAnalysis.coveredCount}/6 MUSCLES</span>
                    <span>•</span>
                    <span>{realSessions.length} LOGGED</span>
                  </div>
                </div>
              </div>

              {/* Experience Level Context Toggle */}
              <div className="flex flex-col items-start lg:items-end gap-1.5">
                <span className="text-[9px] font-black uppercase tracking-[0.2em] text-[#8E8E98]">
                  COACHING LEVEL
                </span>
                <div className="inline-flex rounded-xl border border-white/10 bg-[#0A0A0D] p-1 gap-1">
                  {(
                    [
                      { id: 'starter', label: 'Just Starting' },
                      { id: 'consistent', label: 'Consistent' },
                      { id: 'veteran', label: 'Veteran' },
                    ] as const
                  ).map((lvl) => {
                    const active = (settings.experienceLevel ?? 'consistent') === lvl.id;
                    return (
                      <button
                        key={lvl.id}
                        type="button"
                        onClick={() => {
                          const updated = { ...settingsRef.current, experienceLevel: lvl.id };
                          settingsRef.current = updated;
                          onUpdateSettings(updated);
                          void sendPrompt(
                            `Switch my coaching style to "${lvl.label}" and give me your honest take on my setup.`,
                            lvl.id
                          );
                        }}
                        className={`rounded-lg px-2.5 py-1.5 text-[10px] font-black uppercase tracking-wider transition-all ${
                          active
                            ? 'bg-accent text-accent-ink shadow-accent-soft'
                            : 'text-[#8E8E98] hover:text-white'
                        }`}
                      >
                        {lvl.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="mt-3.5 h-2 w-full overflow-hidden rounded-full bg-black/50">
              <div
                className="h-full rounded-full bg-gradient-to-r from-accent to-accent-end transition-all duration-500"
                style={{ width: `${Math.max(8, planAnalysis.goHardScore)}%` }}
              />
            </div>
          </div>

          {/* FULL-WIDTH PREMIUM AI COACH CONVERSATION STAGE (Viewport-sized on mobile so input is ALWAYS visible!) */}
          <div className="flex flex-col rounded-2xl sm:rounded-3xl border border-accent/35 bg-[#101015] shadow-[0_20px_70px_rgba(0,0,0,0.65)] overflow-hidden h-[calc(100dvh-195px)] min-h-[400px] sm:h-auto sm:min-h-[560px]">
            {/* Coach Studio Top Bar (Single slim horizontal action bar on mobile!) */}
            <div className="flex items-center justify-between gap-2 border-b border-white/10 bg-[#14141B] px-3 sm:px-5 py-2 sm:py-3.5">
              <div className="hidden sm:flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent text-accent-ink shadow-accent-soft">
                  <Sparkles className="w-4 h-4 stroke-[2.5]" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-display italic text-xl font-black uppercase leading-none text-white">
                      PlateClock AI COACH
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-black uppercase tracking-widest ${
                        aiStatus === 'offline'
                          ? 'bg-white/10 text-[#A1A1AA]'
                          : 'bg-emerald-500/15 text-emerald-300'
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          aiStatus === 'offline' ? 'bg-[#A1A1AA]' : 'bg-emerald-400 animate-pulse'
                        }`}
                      />
                      {aiStatus === 'gemini'
                        ? 'GEMINI LIVE'
                        : aiStatus === 'cloud'
                        ? 'AI LIVE'
                        : 'SMART OFFLINE'}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#8E8E98]">
                    Reads your real workouts, effort ratings &amp; plan for live coaching
                  </p>
                </div>
              </div>

              <div className="flex flex-1 sm:flex-initial items-center gap-1.5 overflow-x-auto">
                {realSessions.length > 0 && (
                  <button
                    type="button"
                    disabled={sending}
                    onClick={() => void sendPrompt('Assess my last completed workout in detail.')}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg sm:rounded-xl bg-accent px-2.5 py-1.5 sm:px-3 sm:py-2 text-[10px] font-black uppercase tracking-wider text-accent-ink shadow-accent-soft active:scale-95 disabled:opacity-50"
                  >
                    <Activity className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                    <span className="sm:hidden">Last Workout</span>
                    <span className="hidden sm:inline">Assess Last Workout</span>
                  </button>
                )}
                <button
                  type="button"
                  disabled={sending}
                  onClick={() => void sendPrompt('Assess my weekly workout plan.')}
                  className={`inline-flex shrink-0 items-center gap-1 rounded-lg sm:rounded-xl px-2.5 py-1.5 sm:px-3 sm:py-2 text-[10px] font-black uppercase tracking-wider active:scale-95 disabled:opacity-50 ${
                    realSessions.length > 0
                      ? 'border border-accent/40 bg-accent/12 text-accent hover:bg-accent/20'
                      : 'bg-accent text-accent-ink shadow-accent-soft'
                  }`}
                >
                  <Sparkles className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                  Assess Plan
                </button>
                {messages.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      persistMessages([
                        { role: 'coach', text: defaultGreeting, ts: new Date().toISOString() },
                      ])
                    }
                    title="Clear saved chat & start fresh"
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg sm:rounded-xl border border-white/10 bg-white/5 px-2 py-1.5 sm:px-2.5 sm:py-2 text-[10px] font-extrabold uppercase tracking-wider text-[#A1A1AA] hover:text-white ml-auto sm:ml-0"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Clear
                  </button>
                )}
                {settings.geminiApiKey.trim() && (
                  <button
                    type="button"
                    onClick={onOpenSettings}
                    className="shrink-0 rounded-lg sm:rounded-xl border border-accent/35 bg-accent/12 px-2 py-1.5 sm:px-2.5 sm:py-2 text-[10px] font-extrabold uppercase tracking-wider text-accent"
                  >
                    API Key
                  </button>
                )}
              </div>
            </div>

            {/* Spacious Full-Width Chat Feed */}
            <div
              ref={chatScrollRef}
              className="flex-1 min-h-0 overflow-y-auto px-3 sm:px-6 py-3 sm:py-5 space-y-3 sm:space-y-4 sm:max-h-[58dvh]"
            >
              {messages.map((m, idx) => (
                <div
                  key={idx}
                  className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[90%] sm:max-w-[82%] rounded-2xl sm:rounded-3xl px-3.5 sm:px-5 py-2.5 sm:py-3.5 text-[13px] sm:text-sm leading-relaxed whitespace-pre-line ${
                      m.role === 'user'
                        ? 'bg-accent font-bold text-accent-ink shadow-accent-soft rounded-br-sm sm:rounded-br-md'
                        : 'border border-white/10 bg-[#171720] text-white/95 shadow-lg rounded-bl-sm sm:rounded-bl-md'
                    }`}
                  >
                    {m.role === 'coach' && (
                      <div className="mb-1 flex items-center gap-1.5 text-[9px] sm:text-[10px] font-black uppercase tracking-[0.2em] text-accent">
                        <Bot className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                        COACH
                      </div>
                    )}
                    {m.text}
                  </div>
                </div>
              ))}
              {sending && (
                <div className="flex justify-start">
                  <div className="rounded-2xl sm:rounded-3xl rounded-bl-sm border border-accent/35 bg-[#171720] px-4 py-2.5 text-xs sm:text-sm font-bold text-accent animate-pulse">
                    Analyzing your sets, effort &amp; plan...
                  </div>
                </div>
              )}
            </div>

            {/* Bottom Dock: Single-Row Swipeable Quick-Reply Chips on Mobile + Always-Visible Input Composer */}
            <div className="border-t border-white/10 bg-[#131319] px-3 sm:px-6 py-2.5 sm:py-4 space-y-2 sm:space-y-3">
              <div className="flex flex-nowrap sm:flex-wrap gap-1.5 sm:gap-2 overflow-x-auto pb-0.5">
                {quickChips.map((q) => (
                  <button
                    key={q}
                    type="button"
                    disabled={sending}
                    onClick={() => void sendPrompt(q)}
                    className="shrink-0 rounded-full border border-white/12 bg-[#1B1B24] px-3 py-1 sm:px-3.5 sm:py-1.5 text-[11px] sm:text-xs font-bold text-white/90 hover:border-accent hover:bg-accent/12 hover:text-accent active:scale-95 transition-all disabled:opacity-45"
                  >
                    {q}
                  </button>
                ))}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void sendPrompt(chatInput);
                }}
                className="flex items-center gap-2"
              >
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Ask Coach about a lift, plan, or goal..."
                  className="flex-1 min-w-0 rounded-xl sm:rounded-2xl border border-white/12 bg-[#0B0B0F] px-3.5 sm:px-4 py-2.5 sm:py-3.5 text-sm text-white placeholder:text-[#6E6E78] focus:border-accent focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!chatInput.trim() || sending}
                  className="flex h-10 w-10 sm:h-12 sm:w-auto sm:px-5 shrink-0 items-center justify-center gap-2 rounded-xl sm:rounded-2xl bg-accent font-display text-lg font-black uppercase tracking-wider text-accent-ink shadow-accent-soft disabled:opacity-40 active:scale-95"
                  aria-label="Send message"
                >
                  <span className="hidden sm:inline">SEND</span>
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          </div>

          {/* Secondary Section Below the Fold: Active Overload Radar */}
          <div className="rounded-2xl sm:rounded-3xl border border-white/10 bg-[#121216] p-3.5 sm:p-5 space-y-2.5 sm:space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-accent" />
                <span className="text-xs font-black uppercase tracking-[0.18em] text-white">
                  OVERLOAD RADAR
                </span>
              </div>
              <span className="rounded-lg bg-accent/15 px-2 py-0.5 text-[10px] font-extrabold uppercase text-accent">
                AUTO-TRACKED
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-2.5">
              {priorityNudges.slice(0, 6).map((item) => (
                <div
                  key={item.exerciseId}
                  className="rounded-xl sm:rounded-2xl border border-white/8 bg-[#18181F] p-3 sm:p-3.5 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-display text-base sm:text-lg font-extrabold uppercase text-white">
                      {item.exerciseName}
                    </span>
                    <span
                      className={`shrink-0 rounded px-2 py-0.5 text-[9px] sm:text-[10px] font-black uppercase tracking-wider ${
                        item.nudge.type === 'OVERLOAD'
                          ? 'bg-accent text-accent-ink'
                          : item.nudge.type === 'PLATEAU'
                          ? 'bg-[#FF2A3C] text-white'
                          : 'bg-white/10 text-white/80'
                      }`}
                    >
                      {item.nudge.badge}
                    </span>
                  </div>
                  <p className="text-[11px] sm:text-xs text-white/75 leading-snug">{item.nudge.message}</p>
                </div>
              ))}
            </div>
          </div>
      </div>
    </div>
  );
}
