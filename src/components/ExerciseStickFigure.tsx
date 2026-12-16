import type { StickFigureKind } from '../types';

interface ExerciseStickFigureProps {
  kind: StickFigureKind;
  active?: boolean;
  className?: string;
}

/**
 * Clean, studio-contrast stick-figure illustrations for every major movement.
 * Chalk white body + Electric Volt (#D4FF00) bar/equipment highlights.
 */
export function ExerciseStickFigure({
  kind,
  active = false,
  className = 'w-12 h-12',
}: ExerciseStickFigureProps) {
  const body = active ? 'var(--studio-accent-ink)' : '#F5F5F7';
  const accent = active ? 'var(--studio-accent-ink)' : 'var(--studio-accent)';
  const muted = active ? 'rgba(9,9,11,0.45)' : '#525260';

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {kind === 'bench' && (
        <>
          {/* Bench & legs */}
          <line x1="10" y1="45" x2="48" y2="45" stroke={muted} strokeWidth="3.5" />
          <line x1="16" y1="45" x2="16" y2="56" stroke={muted} strokeWidth="3" />
          <line x1="42" y1="45" x2="42" y2="56" stroke={muted} strokeWidth="3" />
          {/* Lifter lying flat */}
          <circle cx="17" cy="37" r="4.2" fill={body} />
          <line x1="21" y1="40" x2="41" y2="40" stroke={body} strokeWidth="3.2" />
          <polyline points="41,40 49,42 52,55" stroke={body} strokeWidth="3" />
          {/* Arms pressing barbell up */}
          <polyline points="27,40 27,22" stroke={body} strokeWidth="3" />
          {/* Barbell */}
          <line x1="14" y1="20" x2="40" y2="20" stroke={accent} strokeWidth="3" />
          <rect x="12" y="14" width="4" height="12" rx="1" fill={accent} />
          <rect x="38" y="14" width="4" height="12" rx="1" fill={accent} />
        </>
      )}

      {kind === 'pullup' && (
        <>
          {/* Pull-up bar */}
          <line x1="10" y1="12" x2="54" y2="12" stroke={accent} strokeWidth="3.5" />
          {/* Head & torso */}
          <circle cx="32" cy="22" r="4.5" fill={body} />
          <line x1="32" y1="27" x2="32" y2="42" stroke={body} strokeWidth="3.2" />
          {/* Bent arms gripping bar */}
          <polyline points="32,29 22,22 22,12" stroke={body} strokeWidth="3" />
          <polyline points="32,29 42,22 42,12" stroke={body} strokeWidth="3" />
          {/* Bent hanging legs */}
          <polyline points="32,42 27,51 31,56" stroke={body} strokeWidth="3" />
          <polyline points="32,42 37,51 33,56" stroke={body} strokeWidth="3" />
        </>
      )}

      {kind === 'squat' && (
        <>
          {/* Barbell across shoulders */}
          <line x1="12" y1="22" x2="52" y2="22" stroke={accent} strokeWidth="3" />
          <rect x="10" y="16" width="4" height="12" rx="1" fill={accent} />
          <rect x="50" y="16" width="4" height="12" rx="1" fill={accent} />
          {/* Head & squatting torso */}
          <circle cx="32" cy="14" r="4.2" fill={body} />
          <line x1="32" y1="20" x2="29" y2="36" stroke={body} strokeWidth="3.2" />
          {/* Arms holding bar */}
          <polyline points="31,24 23,27 21,22" stroke={body} strokeWidth="2.6" />
          <polyline points="31,24 41,27 43,22" stroke={body} strokeWidth="2.6" />
          {/* Deep squat legs */}
          <polyline points="29,36 42,42 36,56" stroke={body} strokeWidth="3.2" />
          <polyline points="29,36 22,44 25,56" stroke={body} strokeWidth="3.2" />
        </>
      )}

      {kind === 'deadlift' && (
        <>
          {/* Barbell on floor */}
          <line x1="10" y1="50" x2="54" y2="50" stroke={accent} strokeWidth="3" />
          <circle cx="14" cy="50" r="6" stroke={accent} strokeWidth="3" />
          <circle cx="50" cy="50" r="6" stroke={accent} strokeWidth="3" />
          {/* Hinged back & head */}
          <circle cx="39" cy="18" r="4.2" fill={body} />
          <line x1="36" y1="22" x2="23" y2="36" stroke={body} strokeWidth="3.2" />
          {/* Straight arms down to bar */}
          <line x1="34" y1="25" x2="34" y2="50" stroke={body} strokeWidth="3" />
          {/* Hip-hinged legs */}
          <polyline points="23,36 30,44 28,56" stroke={body} strokeWidth="3.2" />
          <polyline points="23,36 20,46 21,56" stroke={body} strokeWidth="3.2" />
        </>
      )}

      {kind === 'sidefly' && (
        <>
          {/* Standing upright body */}
          <circle cx="32" cy="14" r="4.5" fill={body} />
          <line x1="32" y1="19" x2="32" y2="39" stroke={body} strokeWidth="3.2" />
          <line x1="32" y1="39" x2="26" y2="56" stroke={body} strokeWidth="3.2" />
          <line x1="32" y1="39" x2="38" y2="56" stroke={body} strokeWidth="3.2" />
          {/* Both arms lifted straight out to the sides */}
          <line x1="32" y1="24" x2="12" y2="24" stroke={body} strokeWidth="3" />
          <line x1="32" y1="24" x2="52" y2="24" stroke={body} strokeWidth="3" />
          {/* Left & right dumbbells */}
          <line x1="10" y1="19" x2="10" y2="29" stroke={accent} strokeWidth="3.2" />
          <circle cx="10" cy="19" r="2.2" fill={accent} />
          <circle cx="10" cy="29" r="2.2" fill={accent} />
          <line x1="54" y1="19" x2="54" y2="29" stroke={accent} strokeWidth="3.2" />
          <circle cx="54" cy="19" r="2.2" fill={accent} />
          <circle cx="54" cy="29" r="2.2" fill={accent} />
          {/* Subtle upward arc motion cues */}
          <path d="M16 36 Q13 32 14 28" stroke={accent} strokeWidth="1.8" opacity="0.7" />
          <path d="M48 36 Q51 32 50 28" stroke={accent} strokeWidth="1.8" opacity="0.7" />
        </>
      )}

      {kind === 'curl' && (
        <>
          {/* Standing lifter */}
          <circle cx="30" cy="13" r="4.5" fill={body} />
          <line x1="30" y1="18" x2="30" y2="38" stroke={body} strokeWidth="3.2" />
          <line x1="30" y1="38" x2="25" y2="56" stroke={body} strokeWidth="3.2" />
          <line x1="30" y1="38" x2="35" y2="56" stroke={body} strokeWidth="3.2" />
          {/* Arm curling up */}
          <polyline points="30,22 33,33 43,27" stroke={body} strokeWidth="3" />
          {/* Dumbbell */}
          <line x1="41" y1="22" x2="46" y2="31" stroke={accent} strokeWidth="3" />
          <circle cx="41" cy="22" r="2.8" fill={accent} />
          <circle cx="46" cy="31" r="2.8" fill={accent} />
        </>
      )}

      {kind === 'forearm' && (
        <>
          {/* Seated bench */}
          <line x1="12" y1="44" x2="36" y2="44" stroke={muted} strokeWidth="3.5" />
          <line x1="18" y1="44" x2="18" y2="56" stroke={muted} strokeWidth="3" />
          {/* Seated figure leaning forward */}
          <circle cx="28" cy="17" r="4.2" fill={body} />
          <line x1="26" y1="22" x2="22" y2="39" stroke={body} strokeWidth="3.2" />
          <polyline points="22,39 38,39 38,56" stroke={body} strokeWidth="3.2" />
          {/* Forearm resting on thigh + wrist curl */}
          <polyline points="25,26 32,37 46,35" stroke={body} strokeWidth="3" />
          {/* Barbell/wrist curl arc */}
          <circle cx="48" cy="34" r="4" fill={accent} />
          <path d="M47 24 Q53 26 52 31" stroke={accent} strokeWidth="2.2" />
        </>
      )}

      {kind === 'press' && (
        <>
          {/* Overhead barbell */}
          <line x1="14" y1="12" x2="50" y2="12" stroke={accent} strokeWidth="3" />
          <rect x="12" y="7" width="4" height="10" rx="1" fill={accent} />
          <rect x="48" y="7" width="4" height="10" rx="1" fill={accent} />
          {/* Strict standing military press */}
          <circle cx="32" cy="21" r="4.2" fill={body} />
          <line x1="32" y1="26" x2="32" y2="42" stroke={body} strokeWidth="3.2" />
          <line x1="32" y1="42" x2="27" y2="57" stroke={body} strokeWidth="3.2" />
          <line x1="32" y1="42" x2="37" y2="57" stroke={body} strokeWidth="3.2" />
          {/* Arms locked overhead */}
          <polyline points="32,27 23,22 22,12" stroke={body} strokeWidth="2.8" />
          <polyline points="32,27 41,22 42,12" stroke={body} strokeWidth="2.8" />
        </>
      )}

      {kind === 'pushpress' && (
        <>
          {/* Overhead barbell with upward drive chevrons */}
          <line x1="14" y1="11" x2="50" y2="11" stroke={accent} strokeWidth="3" />
          <rect x="12" y="6" width="4" height="10" rx="1" fill={accent} />
          <rect x="48" y="6" width="4" height="10" rx="1" fill={accent} />
          <polyline points="8,36 11,31 14,36" stroke={accent} strokeWidth="2.2" />
          <polyline points="50,36 53,31 56,36" stroke={accent} strokeWidth="2.2" />
          {/* Explosive dip-drive stance */}
          <circle cx="32" cy="21" r="4.2" fill={body} />
          <line x1="32" y1="26" x2="32" y2="41" stroke={body} strokeWidth="3.2" />
          <polyline points="32,41 26,48 27,57" stroke={body} strokeWidth="3.2" />
          <polyline points="32,41 38,48 37,57" stroke={body} strokeWidth="3.2" />
          <polyline points="32,27 22,20 22,11" stroke={body} strokeWidth="2.8" />
          <polyline points="32,27 42,20 42,11" stroke={body} strokeWidth="2.8" />
        </>
      )}

      {kind === 'crunch' && (
        <>
          {/* Floor mat */}
          <line x1="8" y1="52" x2="56" y2="52" stroke={muted} strokeWidth="3" />
          {/* Crunching torso + bent knees */}
          <circle cx="21" cy="28" r="4.5" fill={body} />
          <path d="M23 33 Q28 48 37 48" stroke={body} strokeWidth="3.2" />
          {/* Hands behind head */}
          <polyline points="27,37 18,36 16,29" stroke={body} strokeWidth="2.6" />
          {/* Knees bent */}
          <polyline points="37,48 45,35 52,50" stroke={body} strokeWidth="3.2" />
          {/* Crunch motion arc */}
          <path d="M16 18 Q24 14 31 20" stroke={accent} strokeWidth="2.5" />
        </>
      )}

      {kind === 'situp' && (
        <>
          {/* Floor mat */}
          <line x1="8" y1="52" x2="56" y2="52" stroke={muted} strokeWidth="3" />
          {/* Full sit-up upright torso reaching forward */}
          <circle cx="30" cy="18" r="4.5" fill={body} />
          <line x1="29" y1="23" x2="27" y2="48" stroke={body} strokeWidth="3.2" />
          {/* Arms reaching toward knees */}
          <line x1="29" y1="29" x2="42" y2="33" stroke={body} strokeWidth="2.8" />
          {/* Bent legs anchored */}
          <polyline points="27,48 42,36 51,50" stroke={body} strokeWidth="3.2" />
          {/* Upward sit-up arc */}
          <path d="M14 34 Q18 18 24 16" stroke={accent} strokeWidth="2.4" />
          <polyline points="20,14 25,16 22,21" stroke={accent} strokeWidth="2.2" />
        </>
      )}

      {kind === 'toelift' && (
        <>
          {/* Standing tall up on toes */}
          <circle cx="32" cy="12" r="4.5" fill={body} />
          <line x1="32" y1="17" x2="32" y2="35" stroke={body} strokeWidth="3.2" />
          <line x1="32" y1="21" x2="23" y2="32" stroke={body} strokeWidth="2.8" />
          <line x1="32" y1="21" x2="41" y2="32" stroke={body} strokeWidth="2.8" />
          {/* Raised calves on tiptoes */}
          <polyline points="32,35 28,49 25,53" stroke={body} strokeWidth="3.2" />
          <polyline points="32,35 36,49 39,53" stroke={body} strokeWidth="3.2" />
          {/* Step block + upward arrows */}
          <rect x="20" y="53" width="24" height="5" rx="1.5" fill={muted} />
          <line x1="14" y1="48" x2="14" y2="38" stroke={accent} strokeWidth="2.5" />
          <polyline points="10,42 14,38 18,42" stroke={accent} strokeWidth="2.5" />
          <line x1="50" y1="48" x2="50" y2="38" stroke={accent} strokeWidth="2.5" />
          <polyline points="46,42 50,38 54,42" stroke={accent} strokeWidth="2.5" />
        </>
      )}

      {kind === 'run' && (
        <>
          {/* Speed lines */}
          <line x1="8" y1="22" x2="18" y2="22" stroke={accent} strokeWidth="2.5" />
          <line x1="6" y1="30" x2="15" y2="30" stroke={accent} strokeWidth="2.5" />
          <line x1="10" y1="38" x2="17" y2="38" stroke={accent} strokeWidth="2.5" />
          {/* Runner leaning forward */}
          <circle cx="40" cy="14" r="4.5" fill={body} />
          <line x1="38" y1="19" x2="31" y2="35" stroke={body} strokeWidth="3.2" />
          {/* Pumping arms */}
          <polyline points="36,23 46,27 51,21" stroke={body} strokeWidth="2.8" />
          <polyline points="36,23 26,25 22,31" stroke={body} strokeWidth="2.8" />
          {/* Striding legs */}
          <polyline points="31,35 43,41 48,54" stroke={body} strokeWidth="3.2" />
          <polyline points="31,35 23,44 14,49" stroke={body} strokeWidth="3.2" />
        </>
      )}

      {kind === 'walk' && (
        <>
          <circle cx="33" cy="13" r="4.5" fill={body} />
          <line x1="32" y1="18" x2="31" y2="36" stroke={body} strokeWidth="3.2" />
          <polyline points="32,22 40,29 44,27" stroke={body} strokeWidth="2.8" />
          <polyline points="32,22 24,29 21,33" stroke={body} strokeWidth="2.8" />
          <polyline points="31,36 39,46 42,56" stroke={body} strokeWidth="3.2" />
          <polyline points="31,36 25,46 21,56" stroke={body} strokeWidth="3.2" />
          <line x1="12" y1="57" x2="52" y2="57" stroke={accent} strokeWidth="2.4" />
        </>
      )}

      {kind === 'elliptical' && (
        <>
          {/* Elliptical console & arms */}
          <line x1="46" y1="18" x2="46" y2="52" stroke={muted} strokeWidth="3" />
          <line x1="39" y1="22" x2="49" y2="18" stroke={accent} strokeWidth="3" />
          <ellipse cx="32" cy="52" rx="18" ry="4" stroke={accent} strokeWidth="2.6" />
          {/* Figure striding */}
          <circle cx="28" cy="14" r="4.2" fill={body} />
          <line x1="28" y1="19" x2="28" y2="35" stroke={body} strokeWidth="3.2" />
          <polyline points="28,23 36,26 42,22" stroke={body} strokeWidth="2.8" />
          <polyline points="28,35 37,43 38,52" stroke={body} strokeWidth="3" />
          <polyline points="28,35 21,44 20,52" stroke={body} strokeWidth="3" />
        </>
      )}

      {kind === 'stairs' && (
        <>
          {/* Stair steps */}
          <polyline
            points="10,56 22,56 22,46 34,46 34,36 46,36 46,26 56,26"
            stroke={accent}
            strokeWidth="3"
          />
          {/* Climbing figure */}
          <circle cx="29" cy="13" r="4.2" fill={body} />
          <line x1="28" y1="18" x2="25" y2="32" stroke={body} strokeWidth="3.2" />
          <polyline points="27,22 36,24 39,20" stroke={body} strokeWidth="2.6" />
          <polyline points="25,32 35,34 36,44" stroke={body} strokeWidth="3" />
          <polyline points="25,32 19,43 18,54" stroke={body} strokeWidth="3" />
        </>
      )}

      {kind === 'plank' && (
        <>
          <line x1="8" y1="50" x2="56" y2="50" stroke={muted} strokeWidth="3" />
          <circle cx="48" cy="34" r="4.2" fill={body} />
          <line x1="44" y1="37" x2="12" y2="46" stroke={body} strokeWidth="3.4" />
          <polyline points="42,38 43,48 49,48" stroke={accent} strokeWidth="3" />
        </>
      )}

      {kind === 'pushup' && (
        <>
          <line x1="8" y1="50" x2="56" y2="50" stroke={muted} strokeWidth="3" />
          <circle cx="48" cy="30" r="4.2" fill={body} />
          <line x1="44" y1="34" x2="14" y2="46" stroke={body} strokeWidth="3.2" />
          <polyline points="41,36 45,48" stroke={body} strokeWidth="3" />
          <line x1="30" y1="22" x2="30" y2="31" stroke={accent} strokeWidth="2.4" />
          <polyline points="26,26 30,22 34,26" stroke={accent} strokeWidth="2.4" />
        </>
      )}

      {kind === 'row' && (
        <>
          <circle cx="42" cy="18" r="4.2" fill={body} />
          <line x1="38" y1="22" x2="22" y2="34" stroke={body} strokeWidth="3.2" />
          <polyline points="22,34 26,45 25,56" stroke={body} strokeWidth="3.2" />
          <polyline points="22,34 18,46 18,56" stroke={body} strokeWidth="3.2" />
          <polyline points="34,25 36,36 41,42" stroke={body} strokeWidth="3" />
          <line x1="33" y1="43" x2="52" y2="43" stroke={accent} strokeWidth="3" />
          <circle cx="35" cy="43" r="4.5" stroke={accent} strokeWidth="2.5" />
          <circle cx="50" cy="43" r="4.5" stroke={accent} strokeWidth="2.5" />
        </>
      )}

      {kind === 'lunge' && (
        <>
          <circle cx="32" cy="13" r="4.2" fill={body} />
          <line x1="32" y1="18" x2="32" y2="36" stroke={body} strokeWidth="3.2" />
          <line x1="32" y1="22" x2="25" y2="33" stroke={body} strokeWidth="2.6" />
          <line x1="32" y1="22" x2="39" y2="33" stroke={body} strokeWidth="2.6" />
          <circle cx="24" cy="36" r="2.8" fill={accent} />
          <circle cx="40" cy="36" r="2.8" fill={accent} />
          {/* Split lunge legs */}
          <polyline points="32,36 44,41 44,56" stroke={body} strokeWidth="3.2" />
          <polyline points="32,36 22,49 14,55" stroke={body} strokeWidth="3.2" />
        </>
      )}

      {kind === 'dip' && (
        <>
          <line x1="16" y1="34" x2="16" y2="56" stroke={muted} strokeWidth="3" />
          <line x1="48" y1="34" x2="48" y2="56" stroke={muted} strokeWidth="3" />
          <line x1="12" y1="34" x2="24" y2="34" stroke={accent} strokeWidth="3.2" />
          <line x1="40" y1="34" x2="52" y2="34" stroke={accent} strokeWidth="3.2" />
          <circle cx="32" cy="15" r="4.2" fill={body} />
          <line x1="32" y1="20" x2="32" y2="38" stroke={body} strokeWidth="3.2" />
          <polyline points="32,23 22,25 22,34" stroke={body} strokeWidth="2.8" />
          <polyline points="32,23 42,25 42,34" stroke={body} strokeWidth="2.8" />
          <polyline points="32,38 29,48 34,53" stroke={body} strokeWidth="3" />
        </>
      )}

      {kind === 'kettlebell' && (
        <>
          <circle cx="26" cy="16" r="4.2" fill={body} />
          <line x1="26" y1="21" x2="24" y2="38" stroke={body} strokeWidth="3.2" />
          <line x1="24" y1="38" x2="19" y2="56" stroke={body} strokeWidth="3.2" />
          <line x1="24" y1="38" x2="30" y2="56" stroke={body} strokeWidth="3.2" />
          <line x1="26" y1="25" x2="44" y2="28" stroke={body} strokeWidth="3" />
          <circle cx="48" cy="29" r="5" fill={accent} />
        </>
      )}

      {(kind === 'cable' || kind === 'machine') && (
        <>
          {/* Cable stack tower */}
          <rect x="44" y="10" width="10" height="44" rx="2" stroke={muted} strokeWidth="2.5" />
          <line x1="44" y1="14" x2="34" y2="28" stroke={accent} strokeWidth="2.4" />
          {/* Lifter */}
          <circle cx="22" cy="16" r="4.2" fill={body} />
          <line x1="22" y1="21" x2="22" y2="39" stroke={body} strokeWidth="3.2" />
          <line x1="22" y1="39" x2="17" y2="56" stroke={body} strokeWidth="3.2" />
          <line x1="22" y1="39" x2="27" y2="56" stroke={body} strokeWidth="3.2" />
          <polyline points="22,25 28,32 35,28" stroke={body} strokeWidth="2.8" />
        </>
      )}
    </svg>
  );
}
