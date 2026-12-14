import type {
  BaselineSet,
  CoachNudge,
  EffortRating,
  LoggedExercise,
  LoggedSet,
  PRHit,
  SessionDebrief,
  WeightUnit,
  WorkoutRoutine,
  WorkoutSession,
} from '../types';

export function calcSetVolume(set: Pick<LoggedSet, 'weight' | 'reps'>): number {
  return Math.max(0, Math.round(set.weight * set.reps));
}

export function calcExerciseVolume(sets: LoggedSet[], onlyCompleted = true): number {
  return sets.reduce((sum, s) => {
    if (onlyCompleted && !s.completed) return sum;
    return sum + calcSetVolume(s);
  }, 0);
}

export function calcEst1RM(weight: number, reps: number): number {
  if (weight <= 0 || reps <= 0) return 0;
  if (reps === 1) return Math.round(weight);
  return Math.round(weight * (1 + reps / 30));
}

export function getBestEst1RM(sets: LoggedSet[], onlyCompleted = true): number {
  return sets.reduce((best, s) => {
    if (onlyCompleted && !s.completed) return best;
    return Math.max(best, calcEst1RM(s.weight, s.reps));
  }, 0);
}

export function getMaxWeight(sets: LoggedSet[], onlyCompleted = true): number {
  return sets.reduce((best, s) => {
    if (onlyCompleted && !s.completed) return best;
    return Math.max(best, s.weight);
  }, 0);
}

export interface ExerciseHistoryEntry {
  sessionId: string;
  date: string;
  volume: number;
  maxWeight: number;
  est1RM: number;
  effort?: EffortRating;
  sets: LoggedSet[];
}

export function getExerciseHistory(
  exerciseId: string,
  sessions: WorkoutSession[]
): ExerciseHistoryEntry[] {
  const entries: ExerciseHistoryEntry[] = [];
  const sorted = [...sessions].sort(
    (a, b) => new Date(a.completedAt).getTime() - new Date(b.completedAt).getTime()
  );

  for (const session of sorted) {
    const found = session.exercises.find((e) => e.exerciseId === exerciseId);
    if (!found) continue;
    const completedSets = found.sets.filter((s) => s.completed);
    if (completedSets.length === 0) continue;

    entries.push({
      sessionId: session.id,
      date: session.completedAt,
      volume: calcExerciseVolume(completedSets, false),
      maxWeight: getMaxWeight(completedSets, false),
      est1RM: getBestEst1RM(completedSets, false),
      effort: found.effort,
      sets: completedSets,
    });
  }

  return entries;
}

export function detectPRsForWorkout(
  exercises: LoggedExercise[],
  priorSessions: WorkoutSession[]
): PRHit[] {
  const prs: PRHit[] = [];

  for (const ex of exercises) {
    const completed = ex.sets.filter((s) => s.completed && s.reps > 0);
    if (completed.length === 0) continue;

    const history = getExerciseHistory(ex.exerciseId, priorSessions);
    if (history.length === 0) continue; // First session sets the baseline

    const curVol = calcExerciseVolume(completed, false);
    const cur1RM = getBestEst1RM(completed, false);
    const curMaxW = getMaxWeight(completed, false);

    const prevBestVol = Math.max(...history.map((h) => h.volume));
    const prevBest1RM = Math.max(...history.map((h) => h.est1RM));
    const prevBestW = Math.max(...history.map((h) => h.maxWeight));

    if (curMaxW > prevBestW && curMaxW > 0) {
      prs.push({
        exerciseId: ex.exerciseId,
        exerciseName: ex.exerciseName,
        kind: 'WEIGHT',
        value: curMaxW,
        previousBest: prevBestW,
      });
    } else if (cur1RM > prevBest1RM && cur1RM > 0) {
      prs.push({
        exerciseId: ex.exerciseId,
        exerciseName: ex.exerciseName,
        kind: 'EST_1RM',
        value: cur1RM,
        previousBest: prevBest1RM,
      });
    } else if (curVol > prevBestVol && curVol > 0) {
      prs.push({
        exerciseId: ex.exerciseId,
        exerciseName: ex.exerciseName,
        kind: 'VOLUME',
        value: curVol,
        previousBest: prevBestVol,
      });
    }
  }

  return prs;
}

export function getExerciseNudge(
  exerciseId: string,
  plannedSets: BaselineSet[],
  sessions: WorkoutSession[],
  unit: WeightUnit,
  trackingMode: 'weight_reps' | 'distance_time' = 'weight_reps'
): CoachNudge {
  const history = getExerciseHistory(exerciseId, sessions);
  const bump = unit === 'kg' ? 2.5 : 5;
  const fallbackWeight = plannedSets[0]?.weight ?? 100;
  const fallbackReps = plannedSets[0]?.reps ?? 10;

  if (trackingMode === 'distance_time') {
    const distUnit = unit === 'kg' ? 'km' : 'mi';
    if (history.length === 0) {
      return {
        type: 'BASELINE',
        badge: 'PACE BASELINE',
        headline: 'Set Your Run Benchmark',
        message: `Log ${fallbackWeight} ${distUnit} in ~${fallbackReps} min to calibrate your pace & weekly calorie tracking.`,
      };
    }
    const latestRun = history[history.length - 1];
    const lastDist = latestRun.sets[0]?.weight ?? fallbackWeight;
    const lastMin = latestRun.sets[0]?.reps ?? fallbackReps;
    const nextDist = Math.round((lastDist + 0.25) * 100) / 100;
    return {
      type: 'OVERLOAD',
      badge: `PUSH +0.25 ${distUnit.toUpperCase()}`,
      headline: `Chase ${nextDist} ${distUnit} Today`,
      message: `Last run was ${lastDist} ${distUnit} in ${lastMin} min. Push to ${nextDist} ${distUnit} or shave 1 min off your time.`,
      recommendedSets: [{ weight: nextDist, reps: lastMin }],
    };
  }

  if (history.length === 0) {
    return {
      type: 'BASELINE',
      badge: 'BASELINE RUN',
      headline: 'Lock Your Benchmark',
      message: `Complete all ${plannedSets.length} sets @ ${fallbackWeight} ${unit} × ${fallbackReps} reps to establish your baseline. AI overload targets unlock next session.`,
    };
  }

  const latest = history[history.length - 1];
  const prev = history.length >= 2 ? history[history.length - 2] : null;
  const latestTopWeight = latest.maxWeight;
  const allSetsEqualWeight = latest.sets.every((s) => s.weight === latestTopWeight);
  const minRepsHit = Math.min(...latest.sets.map((s) => s.reps));
  const maxRepsHit = Math.max(...latest.sets.map((s) => s.reps));
  const cleanUniformReps = maxRepsHit - minRepsHit <= 1 && latest.sets.length >= 3;

  // Effort-aware coaching: if last session felt CHALLENGING, hold & own the weight before bumping!
  if (latest.effort === 'challenging' && latestTopWeight > 0) {
    return {
      type: 'HOLD',
      badge: 'OWN THIS WEIGHT',
      headline: `Consolidate ${latestTopWeight} ${unit}`,
      message: `You rated ${latestTopWeight} ${unit} CHALLENGING last time. Hold this load today and chase smoother reps until it feels MEDIUM — then we jump.`,
      deltaLabel: 'LAST: CHALLENGING',
      recommendedSets: latest.sets.map((s) => ({ weight: s.weight, reps: s.reps })),
    };
  }

  // Plateau detection: 2+ consecutive sessions with same or lower volume and no weight increase
  if (prev && latest.volume <= prev.volume && latest.maxWeight <= prev.maxWeight) {
    const recommendedSets = latest.sets.map((s) => ({
      weight: s.weight,
      reps: s.reps + 1,
    }));
    const deltaPct = prev.volume > 0 ? Math.round(((latest.volume - prev.volume) / prev.volume) * 100) : 0;

    return {
      type: 'PLATEAU',
      badge: 'PLATEAU BUSTER',
      headline: 'Break the Stall Today',
      message: `Volume was flat (${deltaPct <= 0 ? `${deltaPct}%` : '0%'}) vs your prior run. Keep ${latestTopWeight} ${unit} on the bar and hunt +1 rep on every set.`,
      deltaLabel: `${latest.volume.toLocaleString()} ${unit} vol`,
      recommendedSets,
    };
  }

  // Clean uniform completion -> Progressive overload weight bump (bigger bump if rated EASY!)
  if (allSetsEqualWeight && cleanUniformReps && latestTopWeight > 0) {
    const appliedBump = latest.effort === 'easy' ? bump * 2 : bump;
    const nextWeight = latestTopWeight + appliedBump;
    const recommendedSets = latest.sets.map(() => ({
      weight: nextWeight,
      reps: minRepsHit,
    }));
    const volDelta = prev
      ? Math.round(((latest.volume - prev.volume) / Math.max(1, prev.volume)) * 100)
      : null;

    return {
      type: 'OVERLOAD',
      badge:
        latest.effort === 'easy'
          ? `READY TO JUMP +${appliedBump} ${unit.toUpperCase()}`
          : `LEVEL UP +${appliedBump} ${unit.toUpperCase()}`,
      headline: `Ready for ${nextWeight} ${unit}`,
      message:
        latest.effort === 'easy'
          ? `You rated ${latest.sets.length}×${minRepsHit} @ ${latestTopWeight} ${unit} EASY last time — jump +${appliedBump} ${unit} today!`
          : latest.effort === 'medium'
          ? `Solid MEDIUM effort on ${latest.sets.length}×${minRepsHit} @ ${latestTopWeight} ${unit}. Add +${appliedBump} ${unit} today and own it.`
          : `You owned ${latest.sets.length}×${minRepsHit} @ ${latestTopWeight} ${unit} cleanly last time. Add +${appliedBump} ${unit} today and hold your rest clock tight.`,
      deltaLabel: volDelta !== null ? `${volDelta >= 0 ? '+' : ''}${volDelta}% last run` : `${latest.volume.toLocaleString()} ${unit} last`,
      recommendedSets,
    };
  }

  // Rep drop-off across sets -> Stabilize reps before increasing load
  if (maxRepsHit - minRepsHit >= 2) {
    const targetReps = maxRepsHit;
    const recommendedSets = latest.sets.map(() => ({
      weight: latestTopWeight,
      reps: targetReps,
    }));

    return {
      type: 'PUSH_REPS',
      badge: 'CLOSE THE GAP',
      headline: `Match ${targetReps} Reps Across All Sets`,
      message: `Last session faded from ${maxRepsHit} down to ${minRepsHit} reps on your final set. Hold ${latestTopWeight} ${unit} and lock all ${latest.sets.length} sets at ${targetReps} reps.`,
      deltaLabel: `Peak ${latestTopWeight} × ${maxRepsHit}`,
      recommendedSets,
    };
  }

  // Steady progress streak -> push +1 rep
  const recommendedSets = latest.sets.map((s) => ({
    weight: s.weight,
    reps: s.reps + 1,
  }));

  return {
    type: 'PR_STREAK',
    badge: 'MOMENTUM +1 REP',
    headline: 'Keep the Climb Alive',
    message: `Strong ${latest.volume.toLocaleString()} ${unit} total volume last session (Est. 1RM: ${latest.est1RM} ${unit}). Add +1 rep per set today to force adaptation.`,
    deltaLabel: `Est. 1RM ${latest.est1RM} ${unit}`,
    recommendedSets,
  };
}

export function generateSessionDebrief(
  session: WorkoutSession,
  priorSessions: WorkoutSession[],
  unit: WeightUnit
): SessionDebrief {
  const sameRoutinePrior = priorSessions
    .filter((s) => s.routineId === session.routineId)
    .sort((a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime())[0];

  const volumeDeltaPct =
    sameRoutinePrior && sameRoutinePrior.totalVolume > 0
      ? Math.round(((session.totalVolume - sameRoutinePrior.totalVolume) / sameRoutinePrior.totalVolume) * 1000) / 10
      : null;

  let headline = 'BASELINE LOCKED IN.';
  if (session.prs.length > 0) {
    headline = `${session.prs.length} NEW ${session.prs.length === 1 ? 'PR' : 'PRS'} SMASHED.`;
  } else if (volumeDeltaPct !== null && volumeDeltaPct > 0) {
    headline = `OUTPUT UP +${volumeDeltaPct}% VS LAST RUN.`;
  } else if (volumeDeltaPct !== null && volumeDeltaPct < 0) {
    headline = 'WORK BANKED. RELOAD & CLIMB.';
  }

  const topExercise = [...session.exercises].sort(
    (a, b) => calcExerciseVolume(b.sets) - calcExerciseVolume(a.sets)
  )[0];

  const topExVol = topExercise ? calcExerciseVolume(topExercise.sets) : 0;

  const summary = sameRoutinePrior
    ? `You moved ${session.totalVolume.toLocaleString()} ${unit} across ${session.totalSets} confirmed sets (${session.totalReps} reps) — ${
        volumeDeltaPct !== null && volumeDeltaPct >= 0 ? `up ${volumeDeltaPct}%` : `down ${Math.abs(volumeDeltaPct ?? 0)}%`
      } vs your previous ${session.routineName}.`
    : `You moved ${session.totalVolume.toLocaleString()} ${unit} across ${session.totalSets} sets (${session.totalReps} reps). Your baseline is officially calibrated for future AI overload nudges.`;

  const callout = topExercise
    ? `Heaviest engine today: ${topExercise.exerciseName} (${topExVol.toLocaleString()} ${unit} total volume).`
    : 'Great consistency staying on the clock.';

  const bump = unit === 'kg' ? 2.5 : 5;
  const nextTargets = session.exercises.slice(0, 3).map((ex) => {
    const done = ex.sets.filter((s) => s.completed);
    if (done.length === 0) {
      return { exerciseName: ex.exerciseName, suggestion: 'Log working sets next session' };
    }
    const maxW = getMaxWeight(done, false);
    const minR = Math.min(...done.map((s) => s.reps));
    const maxR = Math.max(...done.map((s) => s.reps));
    if (maxR - minR <= 1 && done.length >= 3 && maxW > 0) {
      return {
        exerciseName: ex.exerciseName,
        suggestion: `Bump to ${maxW + bump} ${unit} × ${minR} reps`,
      };
    }
    return {
      exerciseName: ex.exerciseName,
      suggestion: `Hold ${maxW} ${unit} and match ${maxR} reps across all sets`,
    };
  });

  return {
    headline,
    volumeDeltaPct,
    summary,
    callout,
    nextTargets,
  };
}

export async function askGeminiCoach(
  apiKey: string,
  userMessage: string,
  sessions: WorkoutSession[],
  routines: WorkoutRoutine[],
  unit: WeightUnit
): Promise<string> {
  const recentSummary = sessions
    .slice(0, 6)
    .map((s) => {
      const exLines = s.exercises
        .map((e) => {
          const done = e.sets.filter((st) => st.completed);
          const setsTxt = done.map((st) => `${st.weight}${unit}x${st.reps}`).join(', ');
          return `  - ${e.exerciseName} (rest ${e.restSeconds}s): ${setsTxt || 'none'}`;
        })
        .join('\n');
      return `[${new Date(s.completedAt).toLocaleDateString()}] ${s.routineName} | Vol: ${s.totalVolume} ${unit} | Sets: ${s.totalSets}\n${exLines}`;
    })
    .join('\n\n');

  const routineSummary = routines
    .map(
      (r) =>
        `${r.name} (${r.tag}): ${r.exercises
          .map((e) => `${e.exerciseId} ${e.sets.length}x${e.sets[0]?.reps ?? 0}@${e.sets[0]?.weight ?? 0}${unit}`)
          .join(', ')}`
    )
    .join('\n');

  const systemPrompt = `You are PLATECLOCK AI COACH — an elite, high-energy, Les Mills GRIT-inspired strength & conditioning coach.
Be concise, punchy, motivating, and grounded in progressive overload science. Use crisp bullet points, concrete weight/rep/rest numbers, and bold callouts.

USER'S UNIT: ${unit}
SAVED ROUTINES:
${routineSummary || 'None yet'}

RECENT LOGGED SESSIONS (most recent first):
${recentSummary || 'No completed sessions yet.'}`;

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
    apiKey.trim()
  )}`;

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      system_instruction: { parts: [{ text: systemPrompt }] },
      contents: [{ role: 'user', parts: [{ text: userMessage }] }],
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 450,
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini API ${res.status}: ${errText.slice(0, 140)}`);
  }

  const data = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const reply = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!reply) throw new Error('Empty response from Gemini Coach.');
  return reply.trim();
}
