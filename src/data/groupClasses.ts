export type GroupClassCategory =
  | 'HIIT & CONDITIONING'
  | 'STRENGTH & SCULPT'
  | 'CYCLING & DANCE'
  | 'PILATES & BARRE'
  | 'YOGA & RECOVERY'
  | 'SWIM, SPORTS & CUSTOM';

export interface GroupClassDef {
  id: string;
  name: string;
  category: GroupClassCategory;
  shortDesc: string;
  defaultMinutes: number;
  baseMet: number;
  muscles: Array<{ label: string; weight: number }>; // weight 1..100
}

export const GROUP_CLASS_CATEGORIES: GroupClassCategory[] = [
  'HIIT & CONDITIONING',
  'STRENGTH & SCULPT',
  'CYCLING & DANCE',
  'PILATES & BARRE',
  'YOGA & RECOVERY',
  'SWIM, SPORTS & CUSTOM',
];

/**
 * Streamlined, 100% trademark-safe universal group class catalog (1-3 clear options per group).
 * Zero decision fatigue — works for any club, boutique studio, or YMCA.
 */
export const GROUP_CLASS_CATALOG: GroupClassDef[] = [
  // HIIT & CONDITIONING (3)
  {
    id: 'full-body-hiit',
    name: 'Full-Body HIIT',
    category: 'HIIT & CONDITIONING',
    shortDesc: 'Tread/cardio + weights, boot camp, circuits & metabolic intervals',
    defaultMinutes: 50,
    baseMet: 8.8,
    muscles: [
      { label: 'Cardio', weight: 95 },
      { label: 'Legs & Glutes', weight: 85 },
      { label: 'Core', weight: 70 },
      { label: 'Upper Body', weight: 65 },
    ],
  },
  {
    id: 'athletic-strength-hiit',
    name: 'Athletic Strength & HIIT',
    category: 'HIIT & CONDITIONING',
    shortDesc: 'Heavier functional lifting, turf, sleds, kettlebells & conditioning',
    defaultMinutes: 50,
    baseMet: 8.4,
    muscles: [
      { label: 'Full Body', weight: 95 },
      { label: 'Legs & Glutes', weight: 85 },
      { label: 'Upper Body', weight: 80 },
      { label: 'Cardio', weight: 75 },
    ],
  },
  {
    id: 'cardio-boxing',
    name: 'Cardio Boxing / Kickboxing',
    category: 'HIIT & CONDITIONING',
    shortDesc: 'Punches, kicks, bag work, footwork & core conditioning',
    defaultMinutes: 50,
    baseMet: 8.0,
    muscles: [
      { label: 'Cardio', weight: 90 },
      { label: 'Shoulders & Arms', weight: 80 },
      { label: 'Core', weight: 80 },
      { label: 'Legs & Glutes', weight: 65 },
    ],
  },

  // STRENGTH & SCULPT (2)
  {
    id: 'full-body-strength',
    name: 'Full-Body Strength Class',
    category: 'STRENGTH & SCULPT',
    shortDesc: 'Barbell or dumbbell group resistance class hitting all muscle groups',
    defaultMinutes: 50,
    baseMet: 6.5,
    muscles: [
      { label: 'Full Body', weight: 95 },
      { label: 'Legs & Glutes', weight: 85 },
      { label: 'Upper Body', weight: 85 },
      { label: 'Core', weight: 65 },
    ],
  },
  {
    id: 'targeted-sculpt',
    name: 'Targeted Sculpt (Glutes / Upper / Core)',
    category: 'STRENGTH & SCULPT',
    shortDesc: 'Focused toning & strength block for lower body, arms, or abs',
    defaultMinutes: 45,
    baseMet: 5.8,
    muscles: [
      { label: 'Legs & Glutes', weight: 85 },
      { label: 'Core', weight: 80 },
      { label: 'Upper Body', weight: 70 },
    ],
  },

  // CYCLING & DANCE (2)
  {
    id: 'indoor-cycling',
    name: 'Indoor Cycling / Spin',
    category: 'CYCLING & DANCE',
    shortDesc: 'Rhythm, climb, sprint, or power-zone studio spin ride',
    defaultMinutes: 45,
    baseMet: 8.4,
    muscles: [
      { label: 'Cardio', weight: 98 },
      { label: 'Legs & Glutes', weight: 92 },
      { label: 'Core', weight: 48 },
    ],
  },
  {
    id: 'dance-step-cardio',
    name: 'Dance / Step Cardio',
    category: 'CYCLING & DANCE',
    shortDesc: 'High-energy dance fitness, rhythm cardio & step intervals',
    defaultMinutes: 50,
    baseMet: 7.2,
    muscles: [
      { label: 'Cardio', weight: 90 },
      { label: 'Legs & Glutes', weight: 80 },
      { label: 'Core', weight: 55 },
    ],
  },

  // PILATES & BARRE (2)
  {
    id: 'pilates',
    name: 'Pilates (Mat / Reformer)',
    category: 'PILATES & BARRE',
    shortDesc: 'Core control, posture & spring or mat full-body conditioning',
    defaultMinutes: 50,
    baseMet: 4.5,
    muscles: [
      { label: 'Core', weight: 95 },
      { label: 'Legs & Glutes', weight: 75 },
      { label: 'Mobility', weight: 65 },
    ],
  },
  {
    id: 'barre',
    name: 'Barre',
    category: 'PILATES & BARRE',
    shortDesc: 'Low-impact isometric pulse work for glutes, legs, core & arms',
    defaultMinutes: 50,
    baseMet: 4.8,
    muscles: [
      { label: 'Legs & Glutes', weight: 90 },
      { label: 'Core', weight: 85 },
      { label: 'Upper Body', weight: 45 },
    ],
  },

  // YOGA & RECOVERY (2)
  {
    id: 'power-sculpt-yoga',
    name: 'Power / Heated Yoga (incl. Sculpt)',
    category: 'YOGA & RECOVERY',
    shortDesc: 'Dynamic vinyasa, heated flow, or weighted yoga sculpt class',
    defaultMinutes: 60,
    baseMet: 5.4,
    muscles: [
      { label: 'Core', weight: 82 },
      { label: 'Mobility', weight: 85 },
      { label: 'Shoulders & Arms', weight: 70 },
      { label: 'Cardio', weight: 55 },
    ],
  },
  {
    id: 'restorative-yoga-stretch',
    name: 'Restorative Yoga / Stretch',
    category: 'YOGA & RECOVERY',
    shortDesc: 'Yin, deep stretching, mobility flow & active recovery',
    defaultMinutes: 60,
    baseMet: 2.5,
    muscles: [
      { label: 'Mobility', weight: 100 },
      { label: 'Recovery', weight: 100 },
    ],
  },

  // SWIM, SPORTS & CUSTOM (3)
  {
    id: 'aqua-swim',
    name: 'Aqua Fitness / Lap Swim',
    category: 'SWIM, SPORTS & CUSTOM',
    shortDesc: 'Pool conditioning class or continuous lap swimming',
    defaultMinutes: 45,
    baseMet: 6.8,
    muscles: [
      { label: 'Cardio', weight: 90 },
      { label: 'Full Body', weight: 85 },
      { label: 'Upper Body', weight: 70 },
    ],
  },
  {
    id: 'court-sports-pickleball',
    name: 'Pickleball / Court Sports',
    category: 'SWIM, SPORTS & CUSTOM',
    shortDesc: 'Pickleball, tennis, basketball or racquet court games',
    defaultMinutes: 60,
    baseMet: 6.5,
    muscles: [
      { label: 'Cardio', weight: 85 },
      { label: 'Legs & Glutes', weight: 80 },
      { label: 'Shoulders & Arms', weight: 55 },
    ],
  },
  {
    id: 'custom-group-class',
    name: 'Custom Class',
    category: 'SWIM, SPORTS & CUSTOM',
    shortDesc: 'Any other studio class, group session, or coach-led workout',
    defaultMinutes: 45,
    baseMet: 6.5,
    muscles: [
      { label: 'Full Body', weight: 80 },
      { label: 'Cardio', weight: 75 },
      { label: 'Core', weight: 65 },
    ],
  },
];

// Legacy ID fallback map so any earlier logged or scheduled class resolves cleanly
const LEGACY_ID_MAP: Record<string, string> = {
  'tread-weights-hiit': 'full-body-hiit',
  'metabolic-hiit-agility': 'full-body-hiit',
  'total-body-circuit-hiit': 'full-body-hiit',
  'athletic-strength-cond': 'athletic-strength-hiit',
  'cardio-kickboxing': 'cardio-boxing',
  'barbell-total-body': 'full-body-strength',
  'functional-strength-mobility': 'full-body-strength',
  'lower-body-glute-sculpt': 'targeted-sculpt',
  'upper-body-core-sculpt': 'targeted-sculpt',
  'rhythm-indoor-cycling': 'indoor-cycling',
  'power-endurance-cycling': 'indoor-cycling',
  'barre-sculpt': 'barre',
  'mat-pilates': 'pilates',
  'reformer-pilates': 'pilates',
  'yoga-sculpt': 'power-sculpt-yoga',
  'power-heated-yoga': 'power-sculpt-yoga',
};

export function getGroupClassById(id: string): GroupClassDef {
  const mappedId = LEGACY_ID_MAP[id] ?? id;
  return (
    GROUP_CLASS_CATALOG.find((c) => c.id === mappedId) ??
    GROUP_CLASS_CATALOG[GROUP_CLASS_CATALOG.length - 1]
  );
}

export function getEffortLabel(score: number): {
  label: string;
  colorClass: string;
  hint: string;
} {
  if (score <= 3) {
    return {
      label: 'LIGHT / RECOVERY',
      colorClass: 'text-sky-400',
      hint: 'Easy breathing, active recovery pace',
    };
  }
  if (score <= 6) {
    return {
      label: 'STEADY / MODERATE',
      colorClass: 'text-emerald-400',
      hint: 'Solid sweat, controlled form throughout',
    };
  }
  if (score <= 8) {
    return {
      label: 'HARD / PUSHING',
      colorClass: 'text-accent',
      hint: 'Challenging intervals, high focus',
    };
  }
  return {
    label: 'ALL-OUT / MAX',
    colorClass: 'text-[#FF4D5E]',
    hint: 'Peak heart rate, left it all on the floor',
  };
}

/**
 * Computes science-backed calorie burn, sRPE Training Load, and scaled muscle credit
 * from class MET, duration, 1-10 effort score, and user body weight.
 */
export function calcGroupClassMetrics(params: {
  classDef: GroupClassDef;
  durationMinutes: number;
  effortScore: number; // 1..10
  bodyWeight: number;
  unit: 'lbs' | 'kg';
}): {
  estimatedCalories: number;
  trainingLoad: number;
  adjustedMet: number;
  musclesWorked: Array<{ label: string; pct: number }>;
} {
  const mins = Math.max(5, Math.min(240, Math.round(params.durationMinutes || 45)));
  const effort = Math.max(1, Math.min(10, Math.round(params.effortScore || 7)));

  const rawBw = params.bodyWeight > 0 ? params.bodyWeight : params.unit === 'kg' ? 73 : 160;
  const weightKg = params.unit === 'kg' ? rawBw : rawBw * 0.453592;

  // Effort 1 -> 0.72x MET, Effort 6 -> 1.00x MET, Effort 10 -> 1.28x MET
  const effortFactor = 0.72 + ((effort - 1) / 9) * 0.56;
  const adjustedMet = Number((params.classDef.baseMet * effortFactor).toFixed(1));

  // Net Active Calories = (MET - 1.0 resting BMR) * kg * hours (extra calories burned BECAUSE of the workout!)
  const netMet = Math.max(1.2, adjustedMet - 1.0);
  const estimatedCalories = Math.max(15, Math.round(netMet * weightKg * (mins / 60)));

  // Pro sports-science Session-RPE (sRPE) load = duration * effort
  const trainingLoad = mins * effort;

  // Scale muscle engagement smoothly by effort (0.65x..1.0x)
  const muscleScale = 0.65 + ((effort - 1) / 9) * 0.35;
  const musclesWorked = params.classDef.muscles.map((m) => ({
    label: m.label,
    pct: Math.min(100, Math.round(m.weight * muscleScale)),
  }));

  return {
    estimatedCalories,
    trainingLoad,
    adjustedMet,
    musclesWorked,
  };
}
