import { Crown, Dumbbell, Flame, Shield, Sparkles, Zap } from 'lucide-react';
import type { AvatarGender, GenderOption } from '../types';

export function resolveAvatarGender(
  avatarGender?: AvatarGender,
  profileGender?: GenderOption
): AvatarGender {
  if (avatarGender === 'female' || avatarGender === 'male') return avatarGender;
  return profileGender === 'female' ? 'female' : 'male';
}

export interface AvatarPreset {
  id: string;
  label: string;
  bg: string;
  fg: string;
  icon: typeof Dumbbell;
}

export const AVATAR_PRESETS: AvatarPreset[] = [
  { id: 'iron', label: 'Iron', bg: 'from-[#FFB800] to-[#F59E0B]', fg: 'text-[#09090B]', icon: Dumbbell },
  { id: 'blaze', label: 'Blaze', bg: 'from-[#FF5733] to-[#FF2A3C]', fg: 'text-white', icon: Flame },
  { id: 'volt', label: 'Volt', bg: 'from-[#CCFF00] to-[#22C55E]', fg: 'text-[#09090B]', icon: Zap },
  { id: 'crown', label: 'Crown', bg: 'from-[#FDE047] to-[#D97706]', fg: 'text-[#09090B]', icon: Crown },
  { id: 'shield', label: 'Shield', bg: 'from-[#38BDF8] to-[#2563EB]', fg: 'text-white', icon: Shield },
  { id: 'spark', label: 'Spark', bg: 'from-[#C084FC] to-[#7C3AED]', fg: 'text-white', icon: Sparkles },
];

export type FighterTier = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;

export interface EvolutionStage {
  tier: FighterTier;
  presetId: `fighter-${FighterTier}`;
  minLevel: number;
  label: string;
  nickname: string;
  circuit: 'MINOR CIRCUIT' | 'MAJOR CIRCUIT' | 'WORLD CIRCUIT' | 'DREAM MATCH';
  record: string;
  blurb: string;
}

/**
 * 12 original 8-bit retro boxing circuit parody fighters across 4 circuits
 * (Minor -> Major -> World -> Dream Match). Exponentially spaced across ~1 full year of workouts!
 * Players can equip ANY unlocked fighter at any time (even Paper Dan at LVL 20!).
 */
export const EVOLUTION_STAGES: EvolutionStage[] = [
  {
    tier: 1,
    presetId: 'fighter-1',
    minLevel: 1,
    label: 'SKINNY PETE',
    nickname: 'Skinny Pete',
    circuit: 'MINOR CIRCUIT',
    record: '1-99 • 1 KO',
    blurb: 'Wide panicked eyes, floppy ginger hair, twig arms & giant red gloves. Pure Day 1 heart — equip him anytime even at max level!',
  },
  {
    tier: 2,
    presetId: 'fighter-2',
    minLevel: 3,
    label: 'SGT. STACHE',
    nickname: 'Sgt. Stache',
    circuit: 'MINOR CIRCUIT',
    record: '8-3 • 5 KO',
    blurb: 'Stiff buzz-cut drill sergeant with a fierce handlebar mustache. Strict tempo, never misses a rest clock.',
  },
  {
    tier: 3,
    presetId: 'fighter-3',
    minLevel: 5,
    label: 'KID GRIT',
    nickname: 'Kid Grit',
    circuit: 'MINOR CIRCUIT',
    record: '12-1 • 9 KO',
    blurb: 'Compact gym prodigy with messy dark hair, tight high guard, and bright emerald-green gloves.',
  },
  {
    tier: 4,
    presetId: 'fighter-4',
    minLevel: 7,
    label: 'SLICK RICKY',
    nickname: 'Slick Ricky',
    circuit: 'MINOR CIRCUIT',
    record: '17-2 • 12 KO',
    blurb: 'High pompadour, cocky dazzling wink, and neon-cyan gloves. Minor Circuit Champ with blazing bar speed.',
  },
  {
    tier: 5,
    presetId: 'fighter-5',
    minLevel: 9,
    label: 'HEAVY HANK',
    nickname: 'Heavy Hank',
    circuit: 'MAJOR CIRCUIT',
    record: '21-2 • 16 KO',
    blurb: 'Colossal heavyweight brawler with a tiny golden crown, wide cheeky grin, belly tape X, and powerlifter bulk.',
  },
  {
    tier: 6,
    presetId: 'fighter-6',
    minLevel: 11,
    label: 'ROYAL RAJA',
    nickname: 'Royal Raja',
    circuit: 'MAJOR CIRCUIT',
    record: '25-2 • 20 KO',
    blurb: 'Jeweled royal purple turban, curled black mustache, and devastating overhead strength.',
  },
  {
    tier: 7,
    presetId: 'fighter-7',
    minLevel: 13,
    label: 'VELVET VITO',
    nickname: 'Velvet Vito',
    circuit: 'MAJOR CIRCUIT',
    record: '29-3 • 22 KO',
    blurb: 'Dramatic Major Circuit Champ with glossy slick hair, rose-red flair, and effortless swagger.',
  },
  {
    tier: 8,
    presetId: 'fighter-8',
    minLevel: 15,
    label: 'CRUSHER COLE',
    nickname: 'Crusher Cole',
    circuit: 'WORLD CIRCUIT',
    record: '33-2 • 27 KO',
    blurb: 'Bald World Circuit juggernaut with towering traps and a fierce scowl. Charges straight through every plateau.',
  },
  {
    tier: 9,
    presetId: 'fighter-9',
    minLevel: 16,
    label: 'FIZZY IVAN',
    nickname: 'Fizzy Ivan',
    circuit: 'WORLD CIRCUIT',
    record: '36-2 • 31 KO',
    blurb: 'Towering pale powerhouse with a wild walrus mustache, manic grin, and electric magenta gloves.',
  },
  {
    tier: 10,
    presetId: 'fighter-10',
    minLevel: 17,
    label: 'AXE MAN AL',
    nickname: 'Axe Man Al',
    circuit: 'WORLD CIRCUIT',
    record: '39-1 • 35 KO',
    blurb: 'Burly northern lumberjack with a knit beanie, thick red beard, flannel grit, and massive pulling strength.',
  },
  {
    tier: 11,
    presetId: 'fighter-11',
    minLevel: 18,
    label: 'SUNSET SHANE',
    nickname: 'Sunset Shane',
    circuit: 'WORLD CIRCUIT',
    record: '42-1 • 39 KO',
    blurb: 'Ultra-tanned silver-haired bodybuilding showboat in dark shades. World Circuit Champ flexing colossal traps.',
  },
  {
    tier: 12,
    presetId: 'fighter-12',
    minLevel: 20,
    label: 'IRON KING',
    nickname: 'Iron King',
    circuit: 'DREAM MATCH',
    record: '44-0 • 44 KO',
    blurb: 'Year-1 Undefeated Final Boss. Flat-top fade, gap-toothed sneer, blazing gold title belt, and pure iron dominance.',
  },
];

export const FEMALE_EVOLUTION_STAGES: EvolutionStage[] = [
  {
    tier: 1,
    presetId: 'fighter-1',
    minLevel: 1,
    label: 'SKINNY PENNY',
    nickname: 'Skinny Penny',
    circuit: 'MINOR CIRCUIT',
    record: '1-99 • 1 KO',
    blurb: 'Wide panicked eyes, ginger side-ponytail, slim arms & oversized red gloves. Pure Day 1 heart — equip her anytime even at max level!',
  },
  {
    tier: 2,
    presetId: 'fighter-2',
    minLevel: 3,
    label: 'SGT. SASHA',
    nickname: 'Sgt. Sasha',
    circuit: 'MINOR CIRCUIT',
    record: '8-3 • 5 KO',
    blurb: 'No-nonsense drill sergeant with a cropped blonde bob and olive sweatband. Strict tempo, never misses a rest clock.',
  },
  {
    tier: 3,
    presetId: 'fighter-3',
    minLevel: 5,
    label: 'KID KIRA',
    nickname: 'Kid Kira',
    circuit: 'MINOR CIRCUIT',
    record: '12-1 • 9 KO',
    blurb: 'Scrappy gym prodigy with a high dark ponytail, tight high guard, and bright emerald-green gloves.',
  },
  {
    tier: 4,
    presetId: 'fighter-4',
    minLevel: 7,
    label: 'SLICK SOFIA',
    nickname: 'Slick Sofia',
    circuit: 'MINOR CIRCUIT',
    record: '17-2 • 12 KO',
    blurb: 'Swept-up waves, dazzling wink, neon-cyan headband and gloves. Minor Circuit Champ with blazing bar speed.',
  },
  {
    tier: 5,
    presetId: 'fighter-5',
    minLevel: 9,
    label: 'HEAVY HANNAH',
    nickname: 'Heavy Hannah',
    circuit: 'MAJOR CIRCUIT',
    record: '21-2 • 16 KO',
    blurb: 'Powerhouse heavyweight with a blonde crown braid, tiny golden crown, big grin, and serious squat strength.',
  },
  {
    tier: 6,
    presetId: 'fighter-6',
    minLevel: 11,
    label: 'ROYAL RANI',
    nickname: 'Royal Rani',
    circuit: 'MAJOR CIRCUIT',
    record: '25-2 • 20 KO',
    blurb: 'Jeweled royal-purple circlet, flowing dark braid, and devastating overhead strength.',
  },
  {
    tier: 7,
    presetId: 'fighter-7',
    minLevel: 13,
    label: 'VELVET VERA',
    nickname: 'Velvet Vera',
    circuit: 'MAJOR CIRCUIT',
    record: '29-3 • 22 KO',
    blurb: 'Dramatic Major Circuit Champ with a glossy raven bob, rose-red flair, and effortless swagger.',
  },
  {
    tier: 8,
    presetId: 'fighter-8',
    minLevel: 15,
    label: 'CRUSHER CORA',
    nickname: 'Crusher Cora',
    circuit: 'WORLD CIRCUIT',
    record: '33-2 • 27 KO',
    blurb: 'Fierce World Circuit juggernaut with a crimson undercut mohawk and towering shoulders. Smashes straight through plateaus.',
  },
  {
    tier: 9,
    presetId: 'fighter-9',
    minLevel: 16,
    label: 'FIZZY FIONA',
    nickname: 'Fizzy Fiona',
    circuit: 'WORLD CIRCUIT',
    record: '36-2 • 31 KO',
    blurb: 'Towering icy powerhouse with a platinum high ponytail, frosty collar trim, and electric magenta gloves.',
  },
  {
    tier: 10,
    presetId: 'fighter-10',
    minLevel: 17,
    label: 'AXE KICK AVA',
    nickname: 'Axe Kick Ava',
    circuit: 'WORLD CIRCUIT',
    record: '39-1 • 35 KO',
    blurb: 'Rugged northern brawler with a knit forest beanie, fiery braided pigtails, and massive pulling power.',
  },
  {
    tier: 11,
    presetId: 'fighter-11',
    minLevel: 18,
    label: 'SUNSET SIERRA',
    nickname: 'Sunset Sierra',
    circuit: 'WORLD CIRCUIT',
    record: '42-1 • 39 KO',
    blurb: 'Ultra-tanned platinum-waved bodybuilding champ in dark shades. World Circuit legend flexing sculpted shoulders.',
  },
  {
    tier: 12,
    presetId: 'fighter-12',
    minLevel: 20,
    label: 'IRON QUEEN',
    nickname: 'Iron Queen',
    circuit: 'DREAM MATCH',
    record: '44-0 • 44 KO',
    blurb: 'Year-1 Undefeated Final Boss. Championship braided crown, blazing gold title belt, and pure iron dominance.',
  },
];

export function getEvolutionStages(gender: AvatarGender = 'male'): EvolutionStage[] {
  return gender === 'female' ? FEMALE_EVOLUTION_STAGES : EVOLUTION_STAGES;
}

export function getEvolutionStageForLevel(
  level = 1,
  gender: AvatarGender = 'male'
): EvolutionStage {
  const list = getEvolutionStages(gender);
  for (let i = list.length - 1; i >= 0; i--) {
    if (level >= list[i].minLevel) return list[i];
  }
  return list[0];
}

export function getStageByTier(
  tier: FighterTier,
  gender: AvatarGender = 'male'
): EvolutionStage {
  const list = getEvolutionStages(gender);
  return list.find((s) => s.tier === tier) ?? list[0];
}

export function isFighterPreset(avatarPreset?: string): boolean {
  if (!avatarPreset || avatarPreset === 'evolving') return true;
  return /^fighter-([1-9]|1[0-2])$/.test(avatarPreset);
}

/**
 * Resolves which 8-bit fighter portrait to display:
 * - If user explicitly equipped an unlocked fighter (`fighter-1`..`fighter-12`), show THAT fighter!
 * - Otherwise (`evolving` or undefined), auto-select the highest unlocked fighter for their level.
 */
export function resolveEquippedFighterStage(
  avatarPreset: string | undefined,
  level = 1,
  gender: AvatarGender = 'male'
): EvolutionStage {
  if (avatarPreset && /^fighter-([1-9]|1[0-2])$/.test(avatarPreset)) {
    const requestedTier = Number(avatarPreset.replace('fighter-', '')) as FighterTier;
    const requested = getStageByTier(requestedTier, gender);
    if (level >= requested.minLevel) {
      return requested;
    }
  }
  return getEvolutionStageForLevel(level, gender);
}

/**
 * Original 8-bit NES/arcade pixel-art boxing circuit parody sprites (24x24 pixel grid, crispEdges).
 */
export function EvolvingPhysiqueSvg({
  tier,
  gender = 'male',
  locked = false,
  className = 'w-full h-full',
}: {
  tier: FighterTier;
  gender?: AvatarGender;
  locked?: boolean;
  className?: string;
}) {
  const bgMap: Record<FighterTier, string> = {
    1: '#1B35D8', // Classic NES ring blue
    2: '#233D29', // Military olive ring
    3: '#0F4D2A', // Emerald training ring
    4: '#0B3A57', // Neon cyan spotlight
    5: '#114A6B', // Heavyweight cerulean
    6: '#3B1566', // Royal purple arena
    7: '#59122E', // Matador crimson
    8: '#4D121D', // World circuit red
    9: '#3E144F', // Fizzy magenta arena
    10: '#1D3B2A', // Deep pine forest
    11: '#1F2347', // Hollywood midnight
    12: '#16110A', // Dream Match gold spotlight
  };

  const bg = locked ? '#0F0F16' : bgMap[tier];
  const rope = locked ? '#1E1E2A' : '#E5E7EB';
  const out = '#09090D';
  const white = locked ? '#424252' : '#FFFFFF';
  const accent = locked ? '#4A4A5A' : 'var(--studio-accent, #FFB800)';

  const skinPale = locked ? '#343442' : '#FCE0D6';
  const skinPaleD = locked ? '#262632' : '#DDB6A8';
  const skinLight = locked ? '#323240' : '#F9BEA9';
  const skinLightD = locked ? '#252531' : '#DA8F78';
  const skinTan = locked ? '#323240' : '#E2A478';
  const skinTanD = locked ? '#242430' : '#B8774C';
  const skinBronzed = locked ? '#31313F' : '#C97B4B';
  const skinBronzedD = locked ? '#23232F' : '#94522A';
  const skinMid = locked ? '#323240' : '#C8845A';
  const skinMidD = locked ? '#242430' : '#995E3B';
  const skinDeep = locked ? '#30303E' : '#7B4628';
  const skinDeepD = locked ? '#22222E' : '#522C16';

  const redGlove = locked ? '#3C3C4A' : '#E11D48';
  const redHi = locked ? '#4D4D5E' : '#FB7185';
  const greenGlove = locked ? '#3C3C4A' : '#16A34A';
  const greenHi = locked ? '#4D4D5E' : '#4ADE80';
  const cyanGlove = locked ? '#3C3C4A' : '#06B6D4';
  const cyanHi = locked ? '#4D4D5E' : '#67E8F9';
  const purpleGlove = locked ? '#3C3C4A' : '#9333EA';
  const purpleHi = locked ? '#4D4D5E' : '#C084FC';
  const blueGlove = locked ? '#3C3C4A' : '#0284C7';
  const blueHi = locked ? '#4D4D5E' : '#38BDF8';
  const pinkGlove = locked ? '#3C3C4A' : '#EC4899';
  const pinkHi = locked ? '#4D4D5E' : '#F9A8D4';
  const amberGlove = locked ? '#3C3C4A' : '#D97706';
  const amberHi = locked ? '#4D4D5E' : '#FCD34D';
  const gold = locked ? '#4A4A5A' : '#FACC15';
  const goldD = locked ? '#363644' : '#CA8A04';
  const silver = locked ? '#444452' : '#E2E8F0';

  return (
    <svg
      viewBox="0 0 24 24"
      shapeRendering="crispEdges"
      className={className}
      aria-hidden="true"
    >
      {/* Arcade ring backdrop */}
      <rect x="0" y="0" width="24" height="24" fill={bg} />
      {/* Retro ring ropes */}
      <rect x="0" y="13" width="24" height="1" fill={rope} opacity={locked ? 0.35 : 0.8} />
      <rect x="0" y="18" width="24" height="1" fill={rope} opacity={locked ? 0.25 : 0.6} />

      {/* ========================================================================
          FEMALE 8-BIT BOXING CIRCUIT ROSTER (12 Matching Levels — Crisp 24x24 NES)
         ======================================================================== */}
      {gender === 'female' ? (
        <>
          {/* === FEMALE TIER 1: SKINNY PENNY (Ginger side-ponytail, wide eyes, gritted smile, white crop top, red gloves) === */}
          {tier === 1 && (
            <g>
              {/* Floppy ginger bangs + bouncy side ponytail */}
              <rect x="8" y="2" width="8" height="1" fill={out} />
              <rect x="7" y="3" width="10" height="3" fill={out} />
              <rect x="8" y="3" width="8" height="2" fill={locked ? '#282834' : '#F27D16'} />
              <rect x="7" y="4" width="2" height="4" fill={locked ? '#282834' : '#D9620B'} />
              <rect x="16" y="4" width="3" height="2" fill={out} />
              <rect x="16" y="5" width="3" height="4" fill={out} />
              <rect x="16" y="5" width="2" height="3" fill={locked ? '#282834' : '#F27D16'} />
              <rect x="17" y="7" width="2" height="2" fill={locked ? '#282834' : '#D9620B'} />
              {/* Hair tie */}
              <rect x="15" y="4" width="1" height="2" fill={redGlove} />
              {/* Face */}
              <rect x="8" y="5" width="8" height="7" fill={out} />
              <rect x="9" y="5" width="6" height="6" fill={skinLight} />
              <rect x="10" y="11" width="4" height="1" fill={out} />
              {/* Wide panicked eyes + lashes */}
              <rect x="9" y="6" width="2" height="2" fill={white} />
              <rect x="13" y="6" width="2" height="2" fill={white} />
              <rect x="10" y="7" width="1" height="1" fill={out} />
              <rect x="13" y="7" width="1" height="1" fill={out} />
              {/* Nervous gritted smile */}
              <rect x="10" y="9" width="4" height="2" fill={out} />
              <rect x="11" y="9" width="2" height="1" fill={white} />
              {!locked && <rect x="6" y="7" width="1" height="2" fill="#38BDF8" />}
              {/* Slim neck & shoulders */}
              <rect x="10" y="11" width="4" height="3" fill={out} />
              <rect x="11" y="11" width="2" height="3" fill={skinLightD} />
              <rect x="8" y="14" width="8" height="10" fill={out} />
              <rect x="9" y="14" width="6" height="10" fill={skinLight} />
              {/* White athletic boxing top + red trim */}
              <rect x="9" y="15" width="6" height="4" fill={white} />
              <rect x="9" y="18" width="6" height="1" fill={redGlove} />
              {/* White shorts */}
              <rect x="8" y="21" width="8" height="3" fill={white} />
              <rect x="10" y="21" width="1" height="3" fill={out} />
              <rect x="13" y="21" width="1" height="3" fill={out} />
              {/* Twig arms + big red gloves */}
              <rect x="6" y="15" width="2" height="5" fill={out} />
              <rect x="7" y="15" width="1" height="4" fill={skinLight} />
              <rect x="16" y="15" width="2" height="5" fill={out} />
              <rect x="16" y="15" width="1" height="4" fill={skinLight} />
              <rect x="4" y="17" width="4" height="4" fill={out} />
              <rect x="5" y="18" width="2" height="2" fill={redGlove} />
              <rect x="5" y="18" width="1" height="1" fill={redHi} />
              <rect x="16" y="16" width="4" height="4" fill={out} />
              <rect x="17" y="17" width="2" height="2" fill={redGlove} />
              <rect x="17" y="17" width="1" height="1" fill={redHi} />
            </g>
          )}

          {/* === FEMALE TIER 2: SGT. SASHA (Cropped blonde bob, olive sweatband, fierce brows, olive top & red gloves) === */}
          {tier === 2 && (
            <g>
              <rect x="7" y="2" width="10" height="4" fill={out} />
              <rect x="8" y="3" width="8" height="2" fill={locked ? '#282834' : '#D4A24C'} />
              <rect x="7" y="5" width="2" height="5" fill={locked ? '#282834' : '#B4833E'} />
              <rect x="15" y="5" width="2" height="5" fill={locked ? '#282834' : '#B4833E'} />
              {/* Olive headband */}
              <rect x="8" y="5" width="8" height="1" fill={locked ? '#242430' : '#4D7C0F'} />
              <rect x="8" y="6" width="8" height="6" fill={out} />
              <rect x="9" y="6" width="6" height="5" fill={skinLight} />
              <rect x="9" y="7" width="2" height="1" fill={out} />
              <rect x="13" y="7" width="2" height="1" fill={out} />
              <rect x="10" y="8" width="1" height="1" fill={out} />
              <rect x="13" y="8" width="1" height="1" fill={out} />
              <rect x="10" y="10" width="4" height="1" fill={locked ? '#383846' : '#B91C1C'} />
              <rect x="10" y="11" width="4" height="3" fill={out} />
              <rect x="11" y="11" width="2" height="3" fill={skinLightD} />
              <rect x="7" y="14" width="10" height="10" fill={out} />
              <rect x="8" y="14" width="8" height="10" fill={skinLight} />
              {/* Olive athletic tank + gold stripe */}
              <rect x="8" y="15" width="8" height="5" fill={locked ? '#242430' : '#4D7C0F'} />
              <rect x="8" y="19" width="8" height="1" fill={gold} />
              <rect x="8" y="21" width="8" height="3" fill={locked ? '#242430' : '#3F6212'} />
              <rect x="5" y="15" width="3" height="6" fill={out} />
              <rect x="6" y="16" width="1" height="4" fill={skinLight} />
              <rect x="16" y="15" width="3" height="6" fill={out} />
              <rect x="17" y="16" width="1" height="4" fill={skinLight} />
              <rect x="3" y="16" width="4" height="4" fill={out} />
              <rect x="4" y="17" width="2" height="2" fill={redGlove} />
              <rect x="17" y="16" width="4" height="4" fill={out} />
              <rect x="18" y="17" width="2" height="2" fill={redGlove} />
            </g>
          )}

          {/* === FEMALE TIER 3: KID KIRA (High dark ponytail, black tank, bright emerald gloves up high!) === */}
          {tier === 3 && (
            <g>
              {/* High dark ponytail */}
              <rect x="10" y="0" width="5" height="3" fill={out} />
              <rect x="11" y="1" width="3" height="2" fill={locked ? '#242430' : '#1E1B24'} />
              <rect x="14" y="1" width="3" height="4" fill={out} />
              <rect x="15" y="2" width="2" height="3" fill={locked ? '#242430' : '#2D2738'} />
              <rect x="10" y="2" width="4" height="1" fill={greenGlove} />
              <rect x="8" y="3" width="8" height="3" fill={out} />
              <rect x="9" y="4" width="6" height="2" fill={locked ? '#242430' : '#1E1B24'} />
              <rect x="8" y="6" width="8" height="6" fill={out} />
              <rect x="9" y="6" width="6" height="5" fill={skinLight} />
              <rect x="9" y="7" width="2" height="1" fill={white} />
              <rect x="13" y="7" width="2" height="1" fill={white} />
              <rect x="10" y="7" width="1" height="1" fill={out} />
              <rect x="13" y="7" width="1" height="1" fill={out} />
              <rect x="10" y="9" width="4" height="1" fill={out} />
              <rect x="10" y="11" width="4" height="3" fill={out} />
              <rect x="11" y="11" width="2" height="3" fill={skinLightD} />
              <rect x="7" y="14" width="10" height="10" fill={out} />
              <rect x="8" y="14" width="8" height="10" fill={skinLight} />
              <rect x="8" y="15" width="8" height="5" fill={locked ? '#20202A' : '#18181F'} />
              <rect x="8" y="19" width="8" height="1" fill={greenGlove} />
              <rect x="8" y="21" width="8" height="3" fill={greenGlove} />
              <rect x="8" y="21" width="8" height="1" fill={white} />
              {/* High guard emerald gloves */}
              <rect x="5" y="15" width="3" height="5" fill={out} />
              <rect x="6" y="16" width="1" height="4" fill={skinLight} />
              <rect x="16" y="15" width="3" height="5" fill={out} />
              <rect x="17" y="16" width="1" height="4" fill={skinLight} />
              <rect x="4" y="12" width="5" height="5" fill={out} />
              <rect x="5" y="13" width="3" height="3" fill={greenGlove} />
              <rect x="5" y="13" width="1" height="1" fill={greenHi} />
              <rect x="15" y="12" width="5" height="5" fill={out} />
              <rect x="16" y="13" width="3" height="3" fill={greenGlove} />
              <rect x="16" y="13" width="1" height="1" fill={greenHi} />
            </g>
          )}

          {/* === FEMALE TIER 4: SLICK SOFIA (Swept waves, cyan headband, dazzling wink, cyan top & gloves) === */}
          {tier === 4 && (
            <g>
              <rect x="6" y="2" width="12" height="4" fill={out} />
              <rect x="7" y="3" width="10" height="2" fill={locked ? '#242430' : '#1E293B'} />
              <rect x="6" y="5" width="2" height="6" fill={locked ? '#242430' : '#1E293B'} />
              <rect x="16" y="5" width="2" height="6" fill={locked ? '#242430' : '#1E293B'} />
              <rect x="9" y="3" width="5" height="1" fill={locked ? '#343442' : '#64748B'} />
              <rect x="8" y="5" width="8" height="1" fill={cyanGlove} />
              <rect x="8" y="6" width="8" height="6" fill={out} />
              <rect x="9" y="6" width="6" height="5" fill={skinTan} />
              {/* Left eye open, right eye winking */}
              <rect x="9" y="7" width="2" height="1" fill={white} />
              <rect x="10" y="7" width="1" height="1" fill={out} />
              <rect x="13" y="7" width="2" height="1" fill={out} />
              <rect x="10" y="9" width="4" height="1" fill={white} />
              {!locked && <rect x="15" y="9" width="1" height="1" fill={gold} />}
              <rect x="10" y="11" width="4" height="3" fill={out} />
              <rect x="11" y="11" width="2" height="3" fill={skinTanD} />
              <rect x="7" y="14" width="10" height="10" fill={out} />
              <rect x="8" y="14" width="8" height="10" fill={skinTan} />
              <rect x="8" y="15" width="8" height="4" fill={cyanGlove} />
              <rect x="8" y="18" width="8" height="1" fill={white} />
              <rect x="8" y="21" width="8" height="3" fill={cyanGlove} />
              <rect x="8" y="21" width="8" height="1" fill={white} />
              <rect x="4" y="14" width="4" height="5" fill={out} />
              <rect x="5" y="15" width="2" height="3" fill={cyanGlove} />
              <rect x="5" y="15" width="1" height="1" fill={cyanHi} />
              <rect x="16" y="13" width="4" height="5" fill={out} />
              <rect x="17" y="14" width="2" height="3" fill={cyanGlove} />
              <rect x="17" y="14" width="1" height="1" fill={cyanHi} />
            </g>
          )}

          {/* === FEMALE TIER 5: HEAVY HANNAH (Blonde crown braid, tiny golden crown, powerhouse singlet, blue gloves) === */}
          {tier === 5 && (
            <g>
              {/* Tiny golden crown */}
              <rect x="9" y="1" width="6" height="3" fill={out} />
              <rect x="10" y="1" width="1" height="2" fill={gold} />
              <rect x="12" y="1" width="1" height="2" fill={gold} />
              <rect x="14" y="1" width="1" height="2" fill={gold} />
              <rect x="10" y="2" width="4" height="1" fill={goldD} />
              {/* Thick blonde crown braid */}
              <rect x="6" y="3" width="12" height="3" fill={out} />
              <rect x="7" y="4" width="10" height="2" fill={locked ? '#2C2C3A' : '#EAB308'} />
              <rect x="6" y="5" width="2" height="6" fill={locked ? '#2C2C3A' : '#CA8A04'} />
              <rect x="16" y="5" width="2" height="6" fill={locked ? '#2C2C3A' : '#CA8A04'} />
              {/* Strong friendly face */}
              <rect x="8" y="5" width="8" height="7" fill={out} />
              <rect x="9" y="6" width="6" height="5" fill={skinLight} />
              <rect x="9" y="7" width="2" height="1" fill={out} />
              <rect x="13" y="7" width="2" height="1" fill={out} />
              <rect x="9" y="9" width="6" height="2" fill={out} />
              <rect x="10" y="9" width="4" height="1" fill={white} />
              {/* Powerhouse broad shoulders + singlet */}
              <rect x="5" y="12" width="14" height="12" fill={out} />
              <rect x="6" y="13" width="12" height="11" fill={skinLight} />
              <rect x="6" y="14" width="12" height="7" fill={blueGlove} />
              <rect x="10" y="16" width="4" height="3" fill={white} />
              <rect x="11" y="17" width="2" height="1" fill={blueGlove} />
              <rect x="6" y="21" width="12" height="3" fill={gold} />
              <rect x="2" y="14" width="4" height="6" fill={out} />
              <rect x="3" y="15" width="2" height="4" fill={blueGlove} />
              <rect x="3" y="15" width="1" height="1" fill={blueHi} />
              <rect x="18" y="14" width="4" height="6" fill={out} />
              <rect x="19" y="15" width="2" height="4" fill={blueGlove} />
              <rect x="19" y="15" width="1" height="1" fill={blueHi} />
            </g>
          )}

          {/* === FEMALE TIER 6: ROYAL RANI (Jeweled purple circlet, flowing dark braid, purple & gold trim) === */}
          {tier === 6 && (
            <g>
              {/* Dark hair + long side braid */}
              <rect x="7" y="2" width="10" height="4" fill={out} />
              <rect x="8" y="3" width="8" height="2" fill={locked ? '#20202A' : '#18141E'} />
              <rect x="16" y="4" width="3" height="9" fill={out} />
              <rect x="17" y="5" width="1" height="7" fill={locked ? '#20202A' : '#18141E'} />
              {/* Royal purple & gold circlet */}
              <rect x="7" y="4" width="10" height="2" fill={purpleGlove} />
              <rect x="11" y="3" width="2" height="2" fill={gold} />
              {!locked && <rect x="11" y="4" width="2" height="1" fill="#FF2A3C" />}
              <rect x="8" y="6" width="8" height="6" fill={out} />
              <rect x="9" y="6" width="6" height="5" fill={skinMid} />
              <rect x="9" y="7" width="2" height="1" fill={white} />
              <rect x="13" y="7" width="2" height="1" fill={white} />
              <rect x="10" y="7" width="1" height="1" fill={out} />
              <rect x="13" y="7" width="1" height="1" fill={out} />
              <rect x="10" y="9" width="4" height="1" fill={gold} />
              <rect x="10" y="11" width="4" height="3" fill={out} />
              <rect x="11" y="11" width="2" height="3" fill={skinMidD} />
              <rect x="7" y="14" width="10" height="10" fill={out} />
              <rect x="8" y="14" width="8" height="10" fill={skinMid} />
              <rect x="8" y="15" width="8" height="4" fill={purpleGlove} />
              <rect x="8" y="18" width="8" height="1" fill={gold} />
              <rect x="8" y="21" width="8" height="3" fill={purpleGlove} />
              <rect x="8" y="21" width="8" height="1" fill={gold} />
              <rect x="3" y="14" width="4" height="5" fill={out} />
              <rect x="4" y="15" width="2" height="3" fill={purpleGlove} />
              <rect x="4" y="15" width="1" height="1" fill={purpleHi} />
              <rect x="17" y="14" width="4" height="5" fill={out} />
              <rect x="18" y="15" width="2" height="3" fill={purpleGlove} />
              <rect x="18" y="15" width="1" height="1" fill={purpleHi} />
            </g>
          )}

          {/* === FEMALE TIER 7: VELVET VERA (Glossy raven bob, rose hair clip, crimson & gold flair) === */}
          {tier === 7 && (
            <g>
              <rect x="6" y="2" width="12" height="4" fill={out} />
              <rect x="7" y="3" width="10" height="2" fill={locked ? '#20202A' : '#161622'} />
              <rect x="6" y="5" width="2" height="6" fill={locked ? '#20202A' : '#161622'} />
              <rect x="16" y="5" width="2" height="6" fill={locked ? '#20202A' : '#161622'} />
              {/* Rose clip */}
              {!locked && <rect x="15" y="3" width="2" height="2" fill="#F43F5E" />}
              <rect x="8" y="5" width="8" height="7" fill={out} />
              <rect x="9" y="6" width="6" height="5" fill={skinTan} />
              <rect x="9" y="7" width="2" height="1" fill={white} />
              <rect x="13" y="7" width="2" height="1" fill={white} />
              <rect x="10" y="7" width="1" height="1" fill={out} />
              <rect x="13" y="7" width="1" height="1" fill={out} />
              <rect x="10" y="9" width="4" height="1" fill={redGlove} />
              <rect x="10" y="11" width="4" height="3" fill={out} />
              <rect x="11" y="11" width="2" height="3" fill={skinTanD} />
              <rect x="6" y="14" width="12" height="10" fill={out} />
              <rect x="7" y="14" width="10" height="10" fill={skinTan} />
              <rect x="7" y="15" width="10" height="4" fill={redGlove} />
              <rect x="7" y="18" width="10" height="1" fill={gold} />
              <rect x="7" y="21" width="10" height="3" fill={locked ? '#242430' : '#9F1239'} />
              <rect x="7" y="21" width="10" height="1" fill={gold} />
              <rect x="3" y="13" width="4" height="5" fill={out} />
              <rect x="4" y="14" width="2" height="3" fill={redGlove} />
              <rect x="4" y="14" width="1" height="1" fill={redHi} />
              <rect x="17" y="15" width="4" height="5" fill={out} />
              <rect x="18" y="16" width="2" height="3" fill={redGlove} />
              <rect x="18" y="16" width="1" height="1" fill={redHi} />
            </g>
          )}

          {/* === FEMALE TIER 8: CRUSHER CORA (Bold crimson mohawk undercut, fierce scowl, broad shoulders, red wraps) === */}
          {tier === 8 && (
            <g>
              {/* Crimson mohawk strip */}
              <rect x="10" y="0" width="4" height="4" fill={out} />
              <rect x="11" y="1" width="2" height="3" fill={redGlove} />
              <rect x="8" y="4" width="8" height="8" fill={out} />
              <rect x="9" y="5" width="6" height="6" fill={skinMid} />
              {/* Fierce scowl */}
              <rect x="9" y="6" width="2" height="1" fill={out} />
              <rect x="13" y="6" width="2" height="1" fill={out} />
              <rect x="10" y="7" width="1" height="1" fill={white} />
              <rect x="13" y="7" width="1" height="1" fill={white} />
              <rect x="9" y="9" width="6" height="2" fill={out} />
              <rect x="10" y="9" width="4" height="1" fill={white} />
              {/* Broad World-Circuit shoulders */}
              <rect x="5" y="12" width="14" height="12" fill={out} />
              <rect x="6" y="13" width="12" height="11" fill={skinMid} />
              <rect x="6" y="14" width="12" height="5" fill={locked ? '#242430' : '#7F1D1D'} />
              <rect x="6" y="18" width="12" height="1" fill={redHi} />
              <rect x="6" y="21" width="12" height="3" fill={locked ? '#20202A' : '#18181F'} />
              <rect x="6" y="21" width="12" height="1" fill={redGlove} />
              <rect x="2" y="12" width="5" height="5" fill={out} />
              <rect x="3" y="13" width="3" height="3" fill={redGlove} />
              <rect x="3" y="13" width="1" height="1" fill={redHi} />
              <rect x="17" y="12" width="5" height="5" fill={out} />
              <rect x="18" y="13" width="3" height="3" fill={redGlove} />
              <rect x="18" y="13" width="1" height="1" fill={redHi} />
            </g>
          )}

          {/* === FEMALE TIER 9: FIZZY FIONA (Icy platinum ponytail, frosty trim, electric magenta gloves) === */}
          {tier === 9 && (
            <g>
              <rect x="9" y="0" width="6" height="3" fill={out} />
              <rect x="10" y="1" width="4" height="2" fill={silver} />
              <rect x="15" y="1" width="3" height="6" fill={out} />
              <rect x="16" y="2" width="1" height="4" fill={silver} />
              <rect x="10" y="3" width="4" height="1" fill={pinkGlove} />
              <rect x="8" y="4" width="8" height="8" fill={out} />
              <rect x="9" y="5" width="6" height="6" fill={skinPale} />
              <rect x="9" y="6" width="2" height="1" fill={white} />
              <rect x="13" y="6" width="2" height="1" fill={white} />
              <rect x="10" y="6" width="1" height="1" fill={out} />
              <rect x="13" y="6" width="1" height="1" fill={out} />
              <rect x="9" y="9" width="6" height="2" fill={out} />
              <rect x="10" y="9" width="4" height="1" fill={white} />
              <rect x="5" y="12" width="14" height="12" fill={out} />
              <rect x="6" y="13" width="12" height="11" fill={skinPale} />
              <rect x="6" y="14" width="12" height="5" fill={pinkGlove} />
              <rect x="6" y="14" width="12" height="1" fill={white} />
              <rect x="6" y="21" width="12" height="3" fill={pinkGlove} />
              <rect x="6" y="21" width="12" height="1" fill={white} />
              <rect x="2" y="13" width="5" height="5" fill={out} />
              <rect x="3" y="14" width="3" height="3" fill={pinkGlove} />
              <rect x="3" y="14" width="1" height="1" fill={pinkHi} />
              <rect x="17" y="13" width="5" height="5" fill={out} />
              <rect x="18" y="14" width="3" height="3" fill={pinkGlove} />
              <rect x="18" y="14" width="1" height="1" fill={pinkHi} />
            </g>
          )}

          {/* === FEMALE TIER 10: AXE KICK AVA (Knit forest beanie, fiery braided pigtails, rugged amber gloves) === */}
          {tier === 10 && (
            <g>
              {/* Knit forest beanie */}
              <rect x="8" y="1" width="8" height="4" fill={out} />
              <rect x="9" y="2" width="6" height="2" fill={locked ? '#242430' : '#15803D'} />
              <rect x="8" y="4" width="8" height="1" fill={redGlove} />
              {/* Fiery braided pigtails */}
              <rect x="5" y="5" width="3" height="7" fill={out} />
              <rect x="6" y="6" width="1" height="5" fill={locked ? '#2C2C38' : '#EA580C'} />
              <rect x="16" y="5" width="3" height="7" fill={out} />
              <rect x="17" y="6" width="1" height="5" fill={locked ? '#2C2C38' : '#EA580C'} />
              <rect x="8" y="5" width="8" height="7" fill={out} />
              <rect x="9" y="6" width="6" height="5" fill={skinLight} />
              <rect x="9" y="7" width="2" height="1" fill={out} />
              <rect x="13" y="7" width="2" height="1" fill={out} />
              <rect x="10" y="9" width="4" height="1" fill={out} />
              <rect x="5" y="12" width="14" height="12" fill={out} />
              <rect x="6" y="13" width="12" height="11" fill={skinLight} />
              {/* Flannel crop top */}
              <rect x="6" y="14" width="12" height="5" fill={locked ? '#242430' : '#B91C1C'} />
              <rect x="9" y="14" width="2" height="5" fill={out} />
              <rect x="13" y="14" width="2" height="5" fill={out} />
              <rect x="6" y="16" width="12" height="1" fill={out} />
              <rect x="6" y="21" width="12" height="3" fill={locked ? '#242430' : '#166534'} />
              <rect x="2" y="13" width="5" height="5" fill={out} />
              <rect x="3" y="14" width="3" height="3" fill={amberGlove} />
              <rect x="3" y="14" width="1" height="1" fill={amberHi} />
              <rect x="17" y="13" width="5" height="5" fill={out} />
              <rect x="18" y="14" width="3" height="3" fill={amberGlove} />
              <rect x="18" y="14" width="1" height="1" fill={amberHi} />
            </g>
          )}

          {/* === FEMALE TIER 11: SUNSET SIERRA (Silver-blonde beach waves, dark shades, bronzed champ, gold trim) === */}
          {tier === 11 && (
            <g>
              <rect x="5" y="2" width="14" height="4" fill={out} />
              <rect x="6" y="3" width="12" height="2" fill={silver} />
              <rect x="5" y="5" width="3" height="7" fill={out} />
              <rect x="6" y="5" width="2" height="6" fill={silver} />
              <rect x="16" y="5" width="3" height="7" fill={out} />
              <rect x="16" y="5" width="2" height="6" fill={silver} />
              <rect x="8" y="5" width="8" height="7" fill={out} />
              <rect x="9" y="6" width="6" height="5" fill={skinBronzed} />
              {/* Dark Hollywood shades */}
              <rect x="8" y="7" width="8" height="2" fill={out} />
              <rect x="9" y="7" width="2" height="1" fill={locked ? '#383846' : '#38BDF8'} />
              <rect x="13" y="7" width="2" height="1" fill={locked ? '#383846' : '#38BDF8'} />
              <rect x="10" y="9" width="4" height="1" fill={white} />
              <rect x="5" y="12" width="14" height="12" fill={out} />
              <rect x="6" y="13" width="12" height="11" fill={skinBronzed} />
              <rect x="6" y="14" width="12" height="4" fill={locked ? '#242430' : '#1E1B4B'} />
              <rect x="6" y="17" width="12" height="1" fill={gold} />
              <rect x="6" y="21" width="12" height="3" fill={gold} />
              <rect x="2" y="12" width="5" height="5" fill={out} />
              <rect x="3" y="13" width="3" height="3" fill={amberGlove} />
              <rect x="3" y="13" width="1" height="1" fill={gold} />
              <rect x="17" y="12" width="5" height="5" fill={out} />
              <rect x="18" y="13" width="3" height="3" fill={amberGlove} />
              <rect x="18" y="13" width="1" height="1" fill={gold} />
            </g>
          )}

          {/* === FEMALE TIER 12: IRON QUEEN (Undefeated Final Boss! Golden aura, braided crown, championship belt, red/gold gloves) === */}
          {tier === 12 && (
            <g>
              {!locked && (
                <>
                  <rect x="1" y="2" width="1" height="2" fill={gold} />
                  <rect x="22" y="2" width="1" height="2" fill={gold} />
                  <rect x="3" y="6" width="1" height="1" fill={accent} />
                  <rect x="20" y="6" width="1" height="1" fill={accent} />
                </>
              )}
              {/* Championship braided crown + gold diadem */}
              <rect x="7" y="1" width="10" height="4" fill={out} />
              <rect x="8" y="2" width="8" height="2" fill={locked ? '#20202A' : '#18181F'} />
              <rect x="8" y="3" width="8" height="1" fill={gold} />
              <rect x="11" y="1" width="2" height="2" fill={gold} />
              <rect x="6" y="4" width="2" height="7" fill={out} />
              <rect x="16" y="4" width="2" height="7" fill={out} />
              {/* Fierce undefeated face */}
              <rect x="8" y="4" width="8" height="8" fill={out} />
              <rect x="9" y="5" width="6" height="6" fill={skinDeep} />
              <rect x="9" y="6" width="2" height="1" fill={out} />
              <rect x="13" y="6" width="2" height="1" fill={out} />
              <rect x="9" y="7" width="2" height="1" fill={white} />
              <rect x="13" y="7" width="2" height="1" fill={white} />
              <rect x="10" y="7" width="1" height="1" fill={out} />
              <rect x="13" y="7" width="1" height="1" fill={out} />
              <rect x="10" y="9" width="4" height="1" fill={white} />
              {/* Championship sculpted shoulders + black/gold tank + gold title belt */}
              <rect x="4" y="12" width="16" height="12" fill={out} />
              <rect x="5" y="13" width="14" height="7" fill={skinDeep} />
              <rect x="6" y="14" width="12" height="5" fill={locked ? '#20202A' : '#111116'} />
              <rect x="6" y="14" width="12" height="1" fill={gold} />
              <rect x="11" y="15" width="2" height="3" fill={gold} />
              <rect x="4" y="20" width="16" height="4" fill={out} />
              <rect x="4" y="20" width="16" height="2" fill={gold} />
              <rect x="10" y="20" width="4" height="3" fill={goldD} />
              <rect x="11" y="20" width="2" height="2" fill={white} />
              {/* Champion crimson & gold gloves */}
              <rect x="1" y="11" width="5" height="5" fill={out} />
              <rect x="2" y="12" width="3" height="3" fill={redGlove} />
              <rect x="2" y="12" width="1" height="1" fill={gold} />
              <rect x="18" y="11" width="5" height="5" fill={out} />
              <rect x="19" y="12" width="3" height="3" fill={redGlove} />
              <rect x="19" y="12" width="1" height="1" fill={gold} />
            </g>
          )}
        </>
      ) : (
        <>

      {/* === TIER 1: PAPER DAN (Scrawny ginger underdog, wide eyes, gritted teeth, twig arms, red gloves) === */}
      {tier === 1 && (
        <g>
          <rect x="8" y="2" width="8" height="1" fill={out} />
          <rect x="7" y="3" width="10" height="3" fill={out} />
          <rect x="8" y="3" width="8" height="2" fill={locked ? '#282834' : '#F27D16'} />
          <rect x="7" y="4" width="3" height="2" fill={locked ? '#282834' : '#F27D16'} />
          <rect x="14" y="4" width="3" height="2" fill={locked ? '#282834' : '#F27D16'} />
          <rect x="15" y="6" width="2" height="2" fill={locked ? '#282834' : '#D9620B'} />
          <rect x="8" y="5" width="8" height="8" fill={out} />
          <rect x="9" y="5" width="6" height="7" fill={skinLight} />
          <rect x="9" y="12" width="5" height="1" fill={out} />
          <rect x="10" y="11" width="3" height="1" fill={skinLightD} />
          <rect x="9" y="6" width="2" height="2" fill={white} />
          <rect x="13" y="6" width="2" height="2" fill={white} />
          <rect x="10" y="7" width="1" height="1" fill={out} />
          <rect x="13" y="7" width="1" height="1" fill={out} />
          <rect x="9" y="9" width="5" height="2" fill={out} />
          <rect x="10" y="9" width="3" height="1" fill={white} />
          {!locked && <rect x="17" y="7" width="1" height="2" fill="#38BDF8" />}
          <rect x="10" y="12" width="4" height="3" fill={out} />
          <rect x="11" y="12" width="2" height="3" fill={skinLightD} />
          <rect x="7" y="15" width="10" height="9" fill={out} />
          <rect x="8" y="15" width="8" height="9" fill={skinLight} />
          <rect x="9" y="16" width="2" height="1" fill={skinLightD} />
          <rect x="13" y="16" width="2" height="1" fill={skinLightD} />
          <rect x="8" y="22" width="8" height="2" fill={white} />
          <rect x="9" y="22" width="1" height="2" fill={out} />
          <rect x="12" y="22" width="1" height="2" fill={out} />
          <rect x="14" y="22" width="1" height="2" fill={out} />
          <rect x="5" y="16" width="3" height="5" fill={out} />
          <rect x="6" y="16" width="1" height="4" fill={skinLight} />
          <rect x="16" y="16" width="3" height="5" fill={out} />
          <rect x="17" y="16" width="1" height="4" fill={skinLight} />
          <rect x="4" y="18" width="4" height="4" fill={out} />
          <rect x="5" y="19" width="2" height="2" fill={redGlove} />
          <rect x="5" y="19" width="1" height="1" fill={redHi} />
          <rect x="15" y="17" width="4" height="4" fill={out} />
          <rect x="16" y="18" width="2" height="2" fill={redGlove} />
          <rect x="16" y="18" width="1" height="1" fill={redHi} />
        </g>
      )}

      {/* === TIER 2: VON BARK (Military buzz-cut, bushy blonde handlebar stache, stiff shoulders, olive/red trim) === */}
      {tier === 2 && (
        <g>
          {/* Tall flat buzz-cut */}
          <rect x="8" y="2" width="8" height="4" fill={out} />
          <rect x="9" y="3" width="6" height="2" fill={locked ? '#282834' : '#B4833E'} />
          {/* Stern rectangular face */}
          <rect x="8" y="5" width="8" height="8" fill={out} />
          <rect x="9" y="5" width="6" height="7" fill={skinLight} />
          {/* Angry slanted brows & tiny stern eyes */}
          <rect x="9" y="6" width="2" height="1" fill={out} />
          <rect x="13" y="6" width="2" height="1" fill={out} />
          <rect x="10" y="7" width="1" height="1" fill={out} />
          <rect x="13" y="7" width="1" height="1" fill={out} />
          {/* Big bushy handlebar mustache! */}
          <rect x="7" y="9" width="10" height="2" fill={out} />
          <rect x="8" y="9" width="8" height="1" fill={locked ? '#2A2A36' : '#C99648'} />
          <rect x="10" y="11" width="4" height="1" fill={white} />
          {/* Stiff upright shoulders */}
          <rect x="10" y="12" width="4" height="2" fill={out} />
          <rect x="11" y="12" width="2" height="2" fill={skinLightD} />
          <rect x="6" y="14" width="12" height="10" fill={out} />
          <rect x="7" y="15" width="10" height="7" fill={skinLight} />
          <rect x="8" y="17" width="3" height="1" fill={skinLightD} />
          <rect x="13" y="17" width="3" height="1" fill={skinLightD} />
          {/* Olive green shorts with yellow stripe */}
          <rect x="7" y="21" width="10" height="3" fill={locked ? '#242430' : '#4D7C0F'} />
          <rect x="7" y="21" width="10" height="1" fill={gold} />
          {/* Rigid boxing arms + dark crimson gloves */}
          <rect x="4" y="15" width="3" height="7" fill={out} />
          <rect x="5" y="16" width="1" height="5" fill={skinLight} />
          <rect x="17" y="15" width="3" height="7" fill={out} />
          <rect x="18" y="16" width="1" height="5" fill={skinLight} />
          <rect x="3" y="16" width="4" height="4" fill={out} />
          <rect x="4" y="17" width="2" height="2" fill={redGlove} />
          <rect x="17" y="16" width="4" height="4" fill={out} />
          <rect x="18" y="17" width="2" height="2" fill={redGlove} />
        </g>
      )}

      {/* === TIER 3: TINY TERRY (Compact scrappy underdog, messy black hair, black tank, bright green gloves up high) === */}
      {tier === 3 && (
        <g>
          <rect x="8" y="3" width="8" height="3" fill={out} />
          <rect x="7" y="4" width="10" height="3" fill={out} />
          <rect x="9" y="4" width="6" height="2" fill={locked ? '#242430' : '#1E1B24'} />
          <rect x="8" y="6" width="8" height="7" fill={out} />
          <rect x="9" y="6" width="6" height="6" fill={skinLight} />
          <rect x="9" y="7" width="2" height="1" fill={out} />
          <rect x="13" y="7" width="2" height="1" fill={out} />
          <rect x="9" y="8" width="2" height="1" fill={white} />
          <rect x="13" y="8" width="2" height="1" fill={white} />
          <rect x="10" y="8" width="1" height="1" fill={out} />
          <rect x="13" y="8" width="1" height="1" fill={out} />
          <rect x="10" y="10" width="4" height="1" fill={out} />
          <rect x="10" y="12" width="4" height="2" fill={out} />
          <rect x="11" y="12" width="2" height="2" fill={skinLightD} />
          <rect x="6" y="14" width="12" height="10" fill={out} />
          <rect x="7" y="15" width="10" height="9" fill={locked ? '#20202A' : '#18181F'} />
          <rect x="9" y="15" width="6" height="2" fill={skinLight} />
          <rect x="7" y="22" width="10" height="2" fill={greenGlove} />
          <rect x="7" y="21" width="10" height="1" fill={white} />
          <rect x="4" y="15" width="3" height="6" fill={out} />
          <rect x="5" y="16" width="2" height="4" fill={skinLight} />
          <rect x="17" y="15" width="3" height="6" fill={out} />
          <rect x="17" y="16" width="2" height="4" fill={skinLight} />
          <rect x="4" y="12" width="5" height="5" fill={out} />
          <rect x="5" y="13" width="3" height="3" fill={greenGlove} />
          <rect x="5" y="13" width="1" height="1" fill={greenHi} />
          <rect x="15" y="12" width="5" height="5" fill={out} />
          <rect x="16" y="13" width="3" height="3" fill={greenGlove} />
          <rect x="16" y="13" width="1" height="1" fill={greenHi} />
        </g>
      )}

      {/* === TIER 4: FAST FRANKIE (Slick pompadour, sparkling wink, headband, lean athletic frame, neon cyan gloves) === */}
      {tier === 4 && (
        <g>
          {/* High glossy pompadour */}
          <rect x="7" y="1" width="10" height="4" fill={out} />
          <rect x="8" y="2" width="8" height="2" fill={locked ? '#242430' : '#1E293B'} />
          <rect x="9" y="2" width="4" height="1" fill={locked ? '#343442' : '#64748B'} />
          {/* Headband */}
          <rect x="8" y="5" width="8" height="1" fill={cyanGlove} />
          {/* Cocky face with wink & dazzling tooth sparkle */}
          <rect x="8" y="6" width="8" height="7" fill={out} />
          <rect x="9" y="6" width="6" height="6" fill={skinTan} />
          {/* Left eye open, right eye winking */}
          <rect x="9" y="7" width="2" height="1" fill={white} />
          <rect x="10" y="7" width="1" height="1" fill={out} />
          <rect x="13" y="7" width="2" height="1" fill={out} />
          {/* Big flashy grin + tooth sparkle */}
          <rect x="9" y="9" width="6" height="2" fill={out} />
          <rect x="10" y="9" width="4" height="1" fill={white} />
          {!locked && <rect x="15" y="9" width="1" height="1" fill={gold} />}
          {/* Lean athletic torso */}
          <rect x="10" y="12" width="4" height="2" fill={out} />
          <rect x="11" y="12" width="2" height="2" fill={skinTanD} />
          <rect x="6" y="14" width="12" height="10" fill={out} />
          <rect x="7" y="15" width="10" height="7" fill={skinTan} />
          <rect x="8" y="17" width="3" height="1" fill={skinTanD} />
          <rect x="13" y="17" width="3" height="1" fill={skinTanD} />
          <rect x="7" y="21" width="10" height="3" fill={cyanGlove} />
          <rect x="7" y="21" width="10" height="1" fill={white} />
          {/* Quick snappy arms & neon cyan gloves */}
          <rect x="4" y="14" width="3" height="7" fill={out} />
          <rect x="5" y="15" width="2" height="5" fill={skinTan} />
          <rect x="17" y="14" width="3" height="7" fill={out} />
          <rect x="17" y="15" width="2" height="5" fill={skinTan} />
          <rect x="3" y="15" width="4" height="4" fill={out} />
          <rect x="4" y="16" width="2" height="2" fill={cyanGlove} />
          <rect x="4" y="16" width="1" height="1" fill={cyanHi} />
          <rect x="17" y="13" width="4" height="4" fill={out} />
          <rect x="18" y="14" width="2" height="2" fill={cyanGlove} />
          <rect x="18" y="14" width="1" height="1" fill={cyanHi} />
        </g>
      )}

      {/* === TIER 5: BIG CHOMP (Colossal barrel heavyweight, tiny crown, wide cheeky grin, belly tape X, blue gloves) === */}
      {tier === 5 && (
        <g>
          <rect x="10" y="1" width="4" height="2" fill={out} />
          <rect x="10" y="1" width="1" height="1" fill={gold} />
          <rect x="12" y="1" width="1" height="1" fill={gold} />
          <rect x="10" y="2" width="4" height="1" fill={gold} />
          <rect x="7" y="3" width="10" height="9" fill={out} />
          <rect x="8" y="4" width="8" height="7" fill={skinLight} />
          <rect x="9" y="5" width="2" height="1" fill={out} />
          <rect x="13" y="5" width="2" height="1" fill={out} />
          <rect x="10" y="6" width="1" height="1" fill={out} />
          <rect x="13" y="6" width="1" height="1" fill={out} />
          <rect x="9" y="8" width="6" height="3" fill={out} />
          <rect x="10" y="8" width="4" height="1" fill={white} />
          <rect x="10" y="10" width="4" height="1" fill={locked ? '#3A3A4A' : '#FB7185'} />
          <rect x="3" y="11" width="18" height="13" fill={out} />
          <rect x="4" y="12" width="16" height="10" fill={skinLight} />
          <rect x="6" y="15" width="4" height="1" fill={skinLightD} />
          <rect x="14" y="15" width="4" height="1" fill={skinLightD} />
          <rect x="15" y="17" width="3" height="2" fill={white} />
          <rect x="16" y="17" width="1" height="2" fill={skinLightD} />
          <rect x="4" y="21" width="16" height="3" fill={blueGlove} />
          <rect x="4" y="21" width="16" height="1" fill={gold} />
          <rect x="1" y="12" width="4" height="9" fill={out} />
          <rect x="2" y="13" width="2" height="6" fill={skinLight} />
          <rect x="19" y="12" width="4" height="9" fill={out} />
          <rect x="20" y="13" width="2" height="6" fill={skinLight} />
          <rect x="1" y="17" width="5" height="4" fill={out} />
          <rect x="2" y="18" width="3" height="2" fill={blueGlove} />
          <rect x="2" y="18" width="1" height="1" fill={blueHi} />
          <rect x="18" y="17" width="5" height="4" fill={out} />
          <rect x="19" y="18" width="3" height="2" fill={blueGlove} />
          <rect x="19" y="18" width="1" height="1" fill={blueHi} />
        </g>
      )}

      {/* === TIER 6: CROWN PRINCE (Jeweled royal turban, curled black mustache, broad tan chest, purple & gold gloves) === */}
      {tier === 6 && (
        <g>
          <rect x="7" y="1" width="10" height="5" fill={out} />
          <rect x="6" y="2" width="12" height="4" fill={out} />
          <rect x="7" y="2" width="10" height="3" fill={purpleGlove} />
          <rect x="8" y="1" width="8" height="1" fill={purpleHi} />
          <rect x="7" y="4" width="10" height="1" fill={locked ? '#282834' : '#6B21A8'} />
          <rect x="11" y="2" width="2" height="2" fill={gold} />
          <rect x="11" y="2" width="1" height="1" fill={redGlove} />
          <rect x="8" y="5" width="8" height="8" fill={out} />
          <rect x="9" y="6" width="6" height="6" fill={skinTan} />
          <rect x="9" y="7" width="2" height="1" fill={out} />
          <rect x="13" y="7" width="2" height="1" fill={out} />
          <rect x="9" y="8" width="2" height="1" fill={white} />
          <rect x="13" y="8" width="2" height="1" fill={white} />
          <rect x="10" y="8" width="1" height="1" fill={out} />
          <rect x="13" y="8" width="1" height="1" fill={out} />
          <rect x="7" y="10" width="10" height="1" fill={out} />
          <rect x="9" y="9" width="6" height="2" fill={out} />
          <rect x="11" y="11" width="2" height="1" fill={white} />
          <rect x="9" y="12" width="6" height="2" fill={out} />
          <rect x="10" y="12" width="4" height="2" fill={skinTanD} />
          <rect x="5" y="14" width="14" height="10" fill={out} />
          <rect x="6" y="15" width="12" height="7" fill={skinTan} />
          <rect x="7" y="17" width="4" height="1" fill={skinTanD} />
          <rect x="13" y="17" width="4" height="1" fill={skinTanD} />
          <rect x="6" y="21" width="12" height="3" fill={purpleGlove} />
          <rect x="6" y="21" width="12" height="1" fill={gold} />
          <rect x="11" y="21" width="2" height="2" fill={redGlove} />
          <rect x="3" y="14" width="3" height="7" fill={out} />
          <rect x="4" y="15" width="2" height="5" fill={skinTan} />
          <rect x="18" y="14" width="3" height="7" fill={out} />
          <rect x="18" y="15" width="2" height="5" fill={skinTan} />
          <rect x="2" y="17" width="4" height="4" fill={out} />
          <rect x="3" y="18" width="2" height="2" fill={purpleGlove} />
          <rect x="3" y="18" width="1" height="1" fill={gold} />
          <rect x="18" y="16" width="4" height="4" fill={out} />
          <rect x="19" y="17" width="2" height="2" fill={purpleGlove} />
          <rect x="19" y="17" width="1" height="1" fill={gold} />
        </g>
      )}

      {/* === TIER 7: FLAMINGO DON (Suave matador-style boxer, tall glossy slick hair, red rose accent, smug grin) === */}
      {tier === 7 && (
        <g>
          {/* Tall glossy slick hair */}
          <rect x="8" y="1" width="8" height="4" fill={out} />
          <rect x="9" y="2" width="6" height="2" fill={locked ? '#242430' : '#18181F'} />
          <rect x="10" y="2" width="3" height="1" fill={silver} opacity="0.65" />
          {/* Suave narrow face */}
          <rect x="8" y="5" width="8" height="8" fill={out} />
          <rect x="9" y="5" width="6" height="7" fill={skinTan} />
          {/* Arched smug brows & eyes */}
          <rect x="9" y="6" width="2" height="1" fill={out} />
          <rect x="13" y="6" width="2" height="1" fill={out} />
          <rect x="10" y="7" width="1" height="1" fill={out} />
          <rect x="13" y="7" width="1" height="1" fill={out} />
          {/* Smug grin + tiny rose pixel at corner */}
          <rect x="9" y="9" width="6" height="2" fill={out} />
          <rect x="10" y="9" width="4" height="1" fill={white} />
          {!locked && (
            <>
              <rect x="15" y="10" width="2" height="1" fill={greenGlove} />
              <rect x="17" y="9" width="2" height="2" fill={redGlove} />
            </>
          )}
          {/* Tall proud torso + crimson/gold matador sash */}
          <rect x="9" y="12" width="6" height="2" fill={out} />
          <rect x="10" y="12" width="4" height="2" fill={skinTanD} />
          <rect x="5" y="14" width="14" height="10" fill={out} />
          <rect x="6" y="15" width="12" height="6" fill={skinTan} />
          <rect x="7" y="17" width="4" height="1" fill={skinTanD} />
          <rect x="13" y="17" width="4" height="1" fill={skinTanD} />
          <rect x="6" y="20" width="12" height="4" fill={redGlove} />
          <rect x="6" y="20" width="12" height="1" fill={gold} />
          {/* Dramatic flair pose + crimson/gold gloves */}
          <rect x="3" y="14" width="3" height="7" fill={out} />
          <rect x="4" y="15" width="2" height="5" fill={skinTan} />
          <rect x="18" y="12" width="3" height="8" fill={out} />
          <rect x="18" y="13" width="2" height="6" fill={skinTan} />
          <rect x="2" y="17" width="4" height="4" fill={out} />
          <rect x="3" y="18" width="2" height="2" fill={redGlove} />
          <rect x="18" y="10" width="4" height="4" fill={out} />
          <rect x="19" y="11" width="2" height="2" fill={redGlove} />
          <rect x="19" y="11" width="1" height="1" fill={gold} />
        </g>
      )}

      {/* === TIER 8: BULLDOZER (Bald World-Circuit juggernaut, thick scowl, goatee, mountain traps, red/gold gloves) === */}
      {tier === 8 && (
        <g>
          {!locked && <rect x="2" y="2" width="20" height="20" fill={accent} opacity="0.08" />}
          <rect x="8" y="2" width="8" height="9" fill={out} />
          <rect x="9" y="3" width="6" height="7" fill={skinMid} />
          <rect x="10" y="3" width="2" height="1" fill={skinTan} />
          <rect x="9" y="5" width="2" height="1" fill={out} />
          <rect x="13" y="5" width="2" height="1" fill={out} />
          <rect x="11" y="6" width="2" height="1" fill={out} />
          <rect x="9" y="6" width="2" height="1" fill={white} />
          <rect x="13" y="6" width="2" height="1" fill={white} />
          <rect x="10" y="6" width="1" height="1" fill={out} />
          <rect x="13" y="6" width="1" height="1" fill={out} />
          <rect x="9" y="8" width="6" height="2" fill={out} />
          <rect x="10" y="9" width="4" height="1" fill={white} />
          <rect x="10" y="10" width="4" height="1" fill={out} />
          <rect x="5" y="10" width="14" height="4" fill={out} />
          <rect x="6" y="11" width="12" height="3" fill={skinMidD} />
          <rect x="3" y="13" width="18" height="11" fill={out} />
          <rect x="4" y="14" width="16" height="8" fill={skinMid} />
          <rect x="6" y="16" width="5" height="1" fill={skinMidD} />
          <rect x="13" y="16" width="5" height="1" fill={skinMidD} />
          <rect x="11" y="15" width="2" height="5" fill={skinMidD} />
          <rect x="4" y="21" width="16" height="3" fill={locked ? '#242430' : '#18181F'} />
          <rect x="4" y="21" width="16" height="1" fill={gold} />
          <rect x="10" y="21" width="4" height="2" fill={gold} />
          <rect x="0" y="11" width="5" height="9" fill={out} />
          <rect x="1" y="12" width="3" height="7" fill={skinMid} />
          <rect x="19" y="11" width="5" height="9" fill={out} />
          <rect x="20" y="12" width="3" height="7" fill={skinMid} />
          <rect x="1" y="10" width="4" height="4" fill={out} />
          <rect x="2" y="11" width="2" height="2" fill={redGlove} />
          <rect x="2" y="11" width="1" height="1" fill={gold} />
          <rect x="19" y="10" width="4" height="4" fill={out} />
          <rect x="20" y="11" width="2" height="2" fill={redGlove} />
          <rect x="20" y="11" width="1" height="1" fill={gold} />
        </g>
      )}

      {/* === TIER 9: SODA POP (Towering pale bald giant, giant drooping walrus mustache, wild grin, neon pink gloves!) === */}
      {tier === 9 && (
        <g>
          {/* Fizzy bubbles in backdrop */}
          {!locked && (
            <g fill={pinkHi} opacity="0.65">
              <rect x="2" y="3" width="1" height="1" />
              <rect x="20" y="4" width="2" height="2" />
              <rect x="3" y="8" width="2" height="2" />
              <rect x="21" y="9" width="1" height="1" />
            </g>
          )}
          {/* Shiny bald pale giant head */}
          <rect x="8" y="1" width="8" height="10" fill={out} />
          <rect x="9" y="2" width="6" height="8" fill={skinPale} />
          <rect x="10" y="2" width="2" height="1" fill={white} />
          {/* Wild maniacal eyes */}
          <rect x="9" y="5" width="2" height="2" fill={white} />
          <rect x="13" y="5" width="2" height="2" fill={white} />
          <rect x="10" y="6" width="1" height="1" fill={out} />
          <rect x="13" y="6" width="1" height="1" fill={out} />
          {/* Giant drooping walrus mustache! */}
          <rect x="7" y="8" width="10" height="3" fill={out} />
          <rect x="8" y="8" width="8" height="2" fill={locked ? '#282834' : '#3F2A1D'} />
          <rect x="10" y="10" width="4" height="1" fill={white} />
          {/* Towering wide pale torso */}
          <rect x="6" y="10" width="12" height="4" fill={out} />
          <rect x="7" y="11" width="10" height="3" fill={skinPaleD} />
          <rect x="3" y="13" width="18" height="11" fill={out} />
          <rect x="4" y="14" width="16" height="7" fill={skinPale} />
          <rect x="6" y="16" width="5" height="1" fill={skinPaleD} />
          <rect x="13" y="16" width="5" height="1" fill={skinPaleD} />
          {/* Pink & gold trunks */}
          <rect x="4" y="20" width="16" height="4" fill={pinkGlove} />
          <rect x="4" y="20" width="16" height="1" fill={white} />
          {/* Giant arms & bright magenta gloves */}
          <rect x="0" y="13" width="5" height="8" fill={out} />
          <rect x="1" y="14" width="3" height="6" fill={skinPale} />
          <rect x="19" y="13" width="5" height="8" fill={out} />
          <rect x="20" y="14" width="3" height="6" fill={skinPale} />
          <rect x="1" y="15" width="5" height="4" fill={out} />
          <rect x="2" y="16" width="3" height="2" fill={pinkGlove} />
          <rect x="2" y="16" width="1" height="1" fill={pinkHi} />
          <rect x="18" y="15" width="5" height="4" fill={out} />
          <rect x="19" y="16" width="3" height="2" fill={pinkGlove} />
          <rect x="19" y="16" width="1" height="1" fill={pinkHi} />
        </g>
      )}

      {/* === TIER 10: TIMBER JACK (Northern lumberjack brawler, knit beanie, big red beard, broad chest, amber gloves!) === */}
      {tier === 10 && (
        <g>
          {/* Red & black knit beanie / tuque */}
          <rect x="8" y="1" width="8" height="5" fill={out} />
          <rect x="9" y="2" width="6" height="2" fill={redGlove} />
          <rect x="11" y="1" width="2" height="1" fill={white} />
          <rect x="8" y="4" width="8" height="1" fill={white} />
          {/* Rugged face + huge thick red/brown lumberjack beard */}
          <rect x="8" y="5" width="8" height="8" fill={out} />
          <rect x="9" y="5" width="6" height="4" fill={skinLight} />
          <rect x="9" y="6" width="2" height="1" fill={out} />
          <rect x="13" y="6" width="2" height="1" fill={out} />
          <rect x="10" y="7" width="1" height="1" fill={out} />
          <rect x="13" y="7" width="1" height="1" fill={out} />
          {/* Full bushy red beard */}
          <rect x="7" y="8" width="10" height="5" fill={out} />
          <rect x="8" y="8" width="8" height="4" fill={locked ? '#282834' : '#B45309'} />
          <rect x="10" y="9" width="4" height="1" fill={white} />
          {/* Colossal lumberjack shoulders & chest */}
          <rect x="3" y="13" width="18" height="11" fill={out} />
          <rect x="4" y="14" width="16" height="7" fill={skinLight} />
          {/* Chest hair pixel detailing */}
          <rect x="8" y="15" width="8" height="2" fill={locked ? '#282834' : '#92400E'} opacity="0.6" />
          <rect x="10" y="17" width="4" height="2" fill={locked ? '#282834' : '#92400E'} opacity="0.5" />
          {/* Plaid-style red/black trunks */}
          <rect x="4" y="20" width="16" height="4" fill={redGlove} />
          <rect x="4" y="20" width="16" height="1" fill={out} />
          <rect x="6" y="21" width="2" height="3" fill={out} />
          <rect x="11" y="21" width="2" height="3" fill={out} />
          <rect x="16" y="21" width="2" height="3" fill={out} />
          {/* Heavy bear-hug arms + amber/gold gloves */}
          <rect x="0" y="12" width="5" height="9" fill={out} />
          <rect x="1" y="13" width="3" height="7" fill={skinLight} />
          <rect x="19" y="12" width="5" height="9" fill={out} />
          <rect x="20" y="13" width="3" height="7" fill={skinLight} />
          <rect x="1" y="15" width="5" height="4" fill={out} />
          <rect x="2" y="16" width="3" height="2" fill={amberGlove} />
          <rect x="2" y="16" width="1" height="1" fill={amberHi} />
          <rect x="18" y="15" width="5" height="4" fill={out} />
          <rect x="19" y="16" width="3" height="2" fill={amberGlove} />
          <rect x="19" y="16" width="1" height="1" fill={amberHi} />
        </g>
      )}

      {/* === TIER 11: MEGA MACHO (Ultra-tanned silver-haired showboat, dark sunglasses, gleaming grin, colossal traps!) === */}
      {tier === 11 && (
        <g>
          {!locked && (
            <g fill={silver} opacity="0.7">
              <rect x="2" y="3" width="1" height="1" />
              <rect x="21" y="4" width="1" height="1" />
              <rect x="3" y="7" width="1" height="1" />
            </g>
          )}
          {/* Slick silver/white showboat hair */}
          <rect x="7" y="1" width="10" height="4" fill={out} />
          <rect x="8" y="2" width="8" height="2" fill={silver} />
          <rect x="9" y="2" width="5" height="1" fill={white} />
          {/* Ultra-tanned jaw + cool dark sunglasses */}
          <rect x="8" y="4" width="8" height="8" fill={out} />
          <rect x="9" y="5" width="6" height="6" fill={skinBronzed} />
          {/* Dark shades with gleam */}
          <rect x="8" y="6" width="8" height="2" fill={out} />
          <rect x="9" y="6" width="1" height="1" fill={white} opacity="0.8" />
          <rect x="14" y="6" width="1" height="1" fill={white} opacity="0.8" />
          {/* Dazzling movie-star grin */}
          <rect x="9" y="9" width="6" height="2" fill={out} />
          <rect x="10" y="9" width="4" height="1" fill={white} />
          {/* Colossal flexing bodybuilding traps & torso */}
          <rect x="5" y="11" width="14" height="3" fill={out} />
          <rect x="6" y="11" width="12" height="3" fill={skinBronzedD} />
          <rect x="3" y="13" width="18" height="11" fill={out} />
          <rect x="4" y="14" width="16" height="7" fill={skinBronzed} />
          <rect x="6" y="16" width="5" height="1" fill={skinBronzedD} />
          <rect x="13" y="16" width="5" height="1" fill={skinBronzedD} />
          <rect x="11" y="15" width="2" height="5" fill={skinBronzedD} />
          {/* Royal blue & gold superstar trunks */}
          <rect x="4" y="20" width="16" height="4" fill={blueGlove} />
          <rect x="4" y="20" width="16" height="1" fill={gold} />
          {/* Raised flexing double-bicep arms + gold/silver gloves */}
          <rect x="0" y="8" width="5" height="10" fill={out} />
          <rect x="1" y="9" width="3" height="8" fill={skinBronzed} />
          <rect x="19" y="8" width="5" height="10" fill={out} />
          <rect x="20" y="9" width="3" height="8" fill={skinBronzed} />
          <rect x="1" y="8" width="4" height="4" fill={out} />
          <rect x="2" y="9" width="2" height="2" fill={gold} />
          <rect x="19" y="8" width="4" height="4" fill={out} />
          <rect x="20" y="9" width="2" height="2" fill={gold} />
        </g>
      )}

      {/* === TIER 12: IRON KNOCKOUT (Year-1 Dream Match Final Boss: sharp flat-top fade, piercing stare, gap-tooth sneer, colossal shoulders, gold title belt & sparkles!) === */}
      {tier === 12 && (
        <g>
          {!locked && (
            <g fill={gold}>
              <rect x="2" y="2" width="1" height="1" />
              <rect x="21" y="2" width="1" height="1" />
              <rect x="4" y="5" width="1" height="1" opacity="0.75" />
              <rect x="19" y="5" width="1" height="1" opacity="0.75" />
              <rect x="1" y="8" width="1" height="1" opacity="0.6" />
              <rect x="22" y="8" width="1" height="1" opacity="0.6" />
            </g>
          )}
          <rect x="8" y="2" width="8" height="3" fill={out} />
          <rect x="9" y="2" width="6" height="1" fill={locked ? '#282834' : '#272730'} />
          <rect x="8" y="4" width="8" height="8" fill={out} />
          <rect x="9" y="5" width="6" height="6" fill={skinDeep} />
          <rect x="9" y="6" width="2" height="1" fill={out} />
          <rect x="13" y="6" width="2" height="1" fill={out} />
          <rect x="9" y="7" width="2" height="1" fill={white} />
          <rect x="13" y="7" width="2" height="1" fill={white} />
          <rect x="10" y="7" width="1" height="1" fill={out} />
          <rect x="13" y="7" width="1" height="1" fill={out} />
          <rect x="9" y="9" width="6" height="2" fill={out} />
          <rect x="10" y="9" width="1" height="1" fill={white} />
          <rect x="12" y="9" width="2" height="1" fill={white} />
          <rect x="6" y="11" width="12" height="3" fill={out} />
          <rect x="7" y="11" width="10" height="3" fill={skinDeepD} />
          <rect x="3" y="13" width="18" height="11" fill={out} />
          <rect x="4" y="14" width="16" height="7" fill={skinDeep} />
          <rect x="5" y="16" width="5" height="1" fill={skinDeepD} />
          <rect x="14" y="16" width="5" height="1" fill={skinDeepD} />
          <rect x="11" y="15" width="2" height="5" fill={skinDeepD} />
          <rect x="8" y="19" width="8" height="1" fill={skinDeepD} />
          <rect x="4" y="20" width="16" height="4" fill={out} />
          <rect x="4" y="20" width="16" height="2" fill={gold} />
          <rect x="10" y="20" width="4" height="3" fill={goldD} />
          <rect x="11" y="20" width="2" height="2" fill={white} />
          <rect x="0" y="11" width="5" height="10" fill={out} />
          <rect x="1" y="12" width="3" height="8" fill={skinDeep} />
          <rect x="19" y="11" width="5" height="10" fill={out} />
          <rect x="20" y="12" width="3" height="8" fill={skinDeep} />
          <rect x="2" y="11" width="5" height="5" fill={out} />
          <rect x="3" y="12" width="3" height="3" fill={redGlove} />
          <rect x="3" y="12" width="1" height="1" fill={gold} />
          <rect x="17" y="11" width="5" height="5" fill={out} />
          <rect x="18" y="12" width="3" height="3" fill={redGlove} />
          <rect x="18" y="12" width="1" height="1" fill={gold} />
        </g>
      )}
        </>
      )}
    </svg>
  );
}

/**
 * Center-crops and compresses any uploaded image to 160x160 JPEG (~6-12 KB)
 * so it renders crisply and syncs seamlessly across devices via Cloudflare D1.
 */
export async function compressAvatarFile(file: File): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('Could not read image file.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Invalid image file.'));
    el.src = dataUrl;
  });

  const size = 160;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');

  const minSide = Math.min(img.width, img.height);
  const sx = Math.floor((img.width - minSide) / 2);
  const sy = Math.floor((img.height - minSide) / 2);
  ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);

  return canvas.toDataURL('image/jpeg', 0.78);
}

interface AthleteAvatarProps {
  avatarUrl?: string;
  avatarPreset?: string;
  avatarGender?: AvatarGender;
  displayName?: string;
  userId?: string;
  level?: number;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showLevelBadge?: boolean;
}

export function AthleteAvatar({
  avatarUrl,
  avatarPreset,
  avatarGender = 'male',
  level = 1,
  size = 'md',
  showLevelBadge = true,
}: AthleteAvatarProps) {
  const dims =
    size === 'sm'
      ? 'h-9 w-9 text-xs'
      : size === 'xl'
      ? 'h-32 w-32 text-3xl'
      : size === 'lg'
      ? 'h-16 w-16 text-xl'
      : 'h-11 w-11 text-sm';

  const iconSize =
    size === 'sm' ? 'w-4 h-4' : size === 'xl' ? 'w-14 h-14' : size === 'lg' ? 'w-7 h-7' : 'w-5 h-5';

  const iconPreset =
    avatarPreset && !isFighterPreset(avatarPreset)
      ? AVATAR_PRESETS.find((p) => p.id === avatarPreset)
      : undefined;
  const equippedFighter = resolveEquippedFighterStage(avatarPreset, level, avatarGender);

  return (
    <div className="relative inline-flex shrink-0">
      <div
        className={`${dims} relative overflow-hidden ${
          size === 'xl' ? 'rounded-3xl border-[3px]' : 'rounded-full border-2'
        } border-accent/80 bg-[#14141C] flex items-center justify-center shadow-accent-soft`}
      >
        {avatarUrl ? (
          <img
            src={avatarUrl}
            alt="Athlete avatar"
            className="h-full w-full object-cover"
          />
        ) : iconPreset ? (
          <div
            className={`flex h-full w-full items-center justify-center bg-gradient-to-br ${iconPreset.bg} ${iconPreset.fg}`}
          >
            <iconPreset.icon className={`${iconSize} stroke-[2.4]`} />
          </div>
        ) : (
          <EvolvingPhysiqueSvg tier={equippedFighter.tier} gender={avatarGender} />
        )}
      </div>

      {showLevelBadge && typeof level === 'number' && (
        <span
          className={`absolute -bottom-1 -right-1 flex items-center justify-center rounded-full border-2 border-[#0C0C10] bg-accent font-mono-num font-black text-accent-ink ${
            size === 'sm'
              ? 'h-4 min-w-4 px-1 text-[8px]'
              : size === 'xl'
              ? 'h-8 min-w-8 px-2 text-xs'
              : size === 'lg'
              ? 'h-6 min-w-6 px-1.5 text-[10px]'
              : 'h-5 min-w-5 px-1 text-[9px]'
          }`}
          title={`Level ${level} • ${equippedFighter.nickname}`}
        >
          {size === 'xl' ? `LVL ${level}` : level}
        </span>
      )}
    </div>
  );
}
