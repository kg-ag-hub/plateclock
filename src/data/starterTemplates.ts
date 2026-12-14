import type { WorkoutLocation, WorkoutRoutine } from '../types';

export interface StarterPlanTemplate {
  id: string;
  name: string;
  tagline: string;
  badge: string;
  location: WorkoutLocation;
  weeklyGoalDays: number;
  buildRoutines: () => WorkoutRoutine[];
}

export const STARTER_PLAN_TEMPLATES: StarterPlanTemplate[] = [
  {
    id: 'simple-3day-strength',
    name: 'SIMPLE 3-DAY STRENGTH',
    tagline: 'Beginner-friendly full-body lifts (3×10, 90s rest)',
    badge: '3 DAYS • LIFT',
    location: 'gym',
    weeklyGoalDays: 3,
    buildRoutines: () => {
      const now = new Date().toISOString();
      const s = Date.now().toString(36);
      return [
        {
          id: `tpl-3d-1-${s}`,
          name: 'DAY 1 — FULL BODY A',
          subtitle: 'Squats, Bench Press, Pull-Ups, Crunches',
          tag: 'STRENGTH',
          accent: 'volt',
          createdAt: now,
          exercises: [
            {
              id: `tpl-ex-1a-${s}`,
              exerciseId: 'back-squat',
              restSeconds: 90,
              bwPercent: 85,
              sets: [
                { weight: 45, reps: 10 },
                { weight: 45, reps: 10 },
                { weight: 45, reps: 10 },
              ],
            },
            {
              id: `tpl-ex-1b-${s}`,
              exerciseId: 'bench-press',
              restSeconds: 90,
              sets: [
                { weight: 95, reps: 10 },
                { weight: 95, reps: 10 },
                { weight: 95, reps: 10 },
              ],
            },
            {
              id: `tpl-ex-1c-${s}`,
              exerciseId: 'pull-ups',
              restSeconds: 90,
              bwPercent: 100,
              sets: [
                { weight: 0, reps: 6 },
                { weight: 0, reps: 6 },
                { weight: 0, reps: 6 },
              ],
            },
            {
              id: `tpl-ex-1d-${s}`,
              exerciseId: 'crunches',
              restSeconds: 60,
              bwPercent: 32,
              sets: [
                { weight: 0, reps: 20 },
                { weight: 0, reps: 20 },
                { weight: 0, reps: 20 },
              ],
            },
          ],
        },
        {
          id: `tpl-3d-2-${s}`,
          name: 'DAY 2 — FULL BODY B',
          subtitle: 'Deadlift, Military Press, Bicep Curls, Toe Lifts',
          tag: 'POWER',
          accent: 'chalk',
          createdAt: now,
          exercises: [
            {
              id: `tpl-ex-2a-${s}`,
              exerciseId: 'deadlift',
              restSeconds: 90,
              sets: [
                { weight: 95, reps: 8 },
                { weight: 95, reps: 8 },
                { weight: 95, reps: 8 },
              ],
            },
            {
              id: `tpl-ex-2b-${s}`,
              exerciseId: 'overhead-press',
              restSeconds: 90,
              sets: [
                { weight: 65, reps: 10 },
                { weight: 65, reps: 10 },
                { weight: 65, reps: 10 },
              ],
            },
            {
              id: `tpl-ex-2c-${s}`,
              exerciseId: 'bicep-curl',
              restSeconds: 60,
              sets: [
                { weight: 40, reps: 10 },
                { weight: 40, reps: 10 },
                { weight: 40, reps: 10 },
              ],
            },
            {
              id: `tpl-ex-2d-${s}`,
              exerciseId: 'calf-raise',
              restSeconds: 60,
              bwPercent: 100,
              sets: [
                { weight: 0, reps: 20 },
                { weight: 0, reps: 20 },
                { weight: 0, reps: 20 },
              ],
            },
          ],
        },
        {
          id: `tpl-3d-3-${s}`,
          name: 'DAY 3 — FULL BODY + CARDIO',
          subtitle: 'Lunges, Push-Ups, Sit-Ups, Run',
          tag: 'METCON',
          accent: 'crimson',
          createdAt: now,
          exercises: [
            {
              id: `tpl-ex-3a-${s}`,
              exerciseId: 'walking-lunges',
              restSeconds: 75,
              bwPercent: 85,
              sets: [
                { weight: 20, reps: 12 },
                { weight: 20, reps: 12 },
                { weight: 20, reps: 12 },
              ],
            },
            {
              id: `tpl-ex-3b-${s}`,
              exerciseId: 'push-ups',
              restSeconds: 60,
              bwPercent: 65,
              sets: [
                { weight: 0, reps: 15 },
                { weight: 0, reps: 15 },
                { weight: 0, reps: 15 },
              ],
            },
            {
              id: `tpl-ex-3c-${s}`,
              exerciseId: 'sit-ups',
              restSeconds: 60,
              bwPercent: 40,
              sets: [
                { weight: 0, reps: 20 },
                { weight: 0, reps: 20 },
                { weight: 0, reps: 20 },
              ],
            },
            {
              id: `tpl-ex-3d-${s}`,
              exerciseId: 'outdoor-run',
              restSeconds: 60,
              sets: [{ weight: 2, reps: 20 }],
            },
          ],
        },
      ];
    },
  },
  {
    id: 'studio-classes-4day',
    name: 'GROUP CLASS MIX (4-DAY)',
    tagline: 'HIIT + Spin + Pilates + Power Yoga (rate 1–10 effort)',
    badge: '4 DAYS • CLASSES',
    location: 'gym',
    weeklyGoalDays: 4,
    buildRoutines: () => {
      const now = new Date().toISOString();
      const s = Date.now().toString(36);
      return [
        {
          id: `tpl-cls-1-${s}`,
          name: 'DAY 1 — FULL-BODY HIIT',
          subtitle: 'Full-Body HIIT • 50 min',
          tag: 'GROUP CLASS',
          accent: 'volt',
          classMeta: { classTypeId: 'full-body-hiit', durationMinutes: 50 },
          createdAt: now,
          exercises: [],
        },
        {
          id: `tpl-cls-2-${s}`,
          name: 'DAY 2 — INDOOR CYCLING / SPIN',
          subtitle: 'Indoor Cycling / Spin • 45 min',
          tag: 'GROUP CLASS',
          accent: 'volt',
          classMeta: { classTypeId: 'indoor-cycling', durationMinutes: 45 },
          createdAt: now,
          exercises: [],
        },
        {
          id: `tpl-cls-3-${s}`,
          name: 'DAY 3 — PILATES (MAT / REFORMER)',
          subtitle: 'Pilates (Mat / Reformer) • 50 min',
          tag: 'GROUP CLASS',
          accent: 'volt',
          classMeta: { classTypeId: 'pilates', durationMinutes: 50 },
          createdAt: now,
          exercises: [],
        },
        {
          id: `tpl-cls-4-${s}`,
          name: 'DAY 4 — POWER / HEATED YOGA',
          subtitle: 'Power / Heated Yoga (incl. Sculpt) • 60 min',
          tag: 'GROUP CLASS',
          accent: 'volt',
          classMeta: { classTypeId: 'power-sculpt-yoga', durationMinutes: 60 },
          createdAt: now,
          exercises: [],
        },
      ];
    },
  },
  {
    id: 'hybrid-4day-upper-lower',
    name: '4-DAY HYBRID LIFT + CLASS',
    tagline: '2 Strength Days + 1 Group Class + 1 Run Day',
    badge: '4 DAYS • HYBRID',
    location: 'gym',
    weeklyGoalDays: 4,
    buildRoutines: () => {
      const now = new Date().toISOString();
      const s = Date.now().toString(36);
      return [
        {
          id: `tpl-hyb-1-${s}`,
          name: 'DAY 1 — UPPER STRENGTH',
          subtitle: 'Bench Press, Pull-Ups, Military Press, Curls',
          tag: 'STRENGTH',
          accent: 'volt',
          createdAt: now,
          exercises: [
            {
              id: `tpl-hyb-1a-${s}`,
              exerciseId: 'bench-press',
              restSeconds: 90,
              sets: [
                { weight: 115, reps: 10 },
                { weight: 115, reps: 10 },
                { weight: 115, reps: 10 },
              ],
            },
            {
              id: `tpl-hyb-1b-${s}`,
              exerciseId: 'pull-ups',
              restSeconds: 90,
              bwPercent: 100,
              sets: [
                { weight: 0, reps: 8 },
                { weight: 0, reps: 8 },
                { weight: 0, reps: 8 },
              ],
            },
            {
              id: `tpl-hyb-1c-${s}`,
              exerciseId: 'overhead-press',
              restSeconds: 90,
              sets: [
                { weight: 75, reps: 10 },
                { weight: 75, reps: 10 },
                { weight: 75, reps: 10 },
              ],
            },
            {
              id: `tpl-hyb-1d-${s}`,
              exerciseId: 'bicep-curl',
              restSeconds: 60,
              sets: [
                { weight: 45, reps: 12 },
                { weight: 45, reps: 12 },
                { weight: 45, reps: 12 },
              ],
            },
          ],
        },
        {
          id: `tpl-hyb-2-${s}`,
          name: 'DAY 2 — LEGS & CORE',
          subtitle: 'Squats, Deadlift, Toe Lifts, Crunches',
          tag: 'POWER',
          accent: 'chalk',
          createdAt: now,
          exercises: [
            {
              id: `tpl-hyb-2a-${s}`,
              exerciseId: 'back-squat',
              restSeconds: 90,
              bwPercent: 85,
              sets: [
                { weight: 95, reps: 10 },
                { weight: 95, reps: 10 },
                { weight: 95, reps: 10 },
              ],
            },
            {
              id: `tpl-hyb-2b-${s}`,
              exerciseId: 'deadlift',
              restSeconds: 90,
              sets: [
                { weight: 115, reps: 8 },
                { weight: 115, reps: 8 },
                { weight: 115, reps: 8 },
              ],
            },
            {
              id: `tpl-hyb-2c-${s}`,
              exerciseId: 'calf-raise',
              restSeconds: 60,
              bwPercent: 100,
              sets: [
                { weight: 0, reps: 25 },
                { weight: 0, reps: 25 },
                { weight: 0, reps: 25 },
              ],
            },
            {
              id: `tpl-hyb-2d-${s}`,
              exerciseId: 'crunches',
              restSeconds: 60,
              bwPercent: 32,
              sets: [
                { weight: 0, reps: 25 },
                { weight: 0, reps: 25 },
                { weight: 0, reps: 25 },
              ],
            },
          ],
        },
        {
          id: `tpl-hyb-3-${s}`,
          name: 'DAY 3 — FULL-BODY HIIT CLASS',
          subtitle: 'Full-Body HIIT • 50 min',
          tag: 'GROUP CLASS',
          accent: 'volt',
          classMeta: { classTypeId: 'full-body-hiit', durationMinutes: 50 },
          createdAt: now,
          exercises: [],
        },
        {
          id: `tpl-hyb-4-${s}`,
          name: 'DAY 4 — RUN DAY',
          subtitle: 'Run',
          tag: 'RUN / CARDIO',
          accent: 'crimson',
          createdAt: now,
          exercises: [
            {
              id: `tpl-hyb-4a-${s}`,
              exerciseId: 'outdoor-run',
              restSeconds: 60,
              sets: [{ weight: 3, reps: 28 }],
            },
          ],
        },
      ];
    },
  },
];
