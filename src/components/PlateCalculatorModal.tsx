import { Calculator, RotateCcw, Undo2, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { WeightUnit } from '../types';

interface PlateCalculatorModalProps {
  unit: WeightUnit;
  initialWeight?: number;
  initialBarId?: string;
  onApplyWeight?: (totalWeight: number) => void;
  onClose: () => void;
}

interface BarPreset {
  id: string;
  name: string;
  shortName: string;
  hint: string;
  lbs: number;
  kg: number;
}

const BAR_PRESETS: BarPreset[] = [
  { id: 'olympic', name: 'Regular Olympic Bar', shortName: 'Regular Bar', hint: 'Standard gym bar', lbs: 45, kg: 20 },
  { id: 'curl', name: 'EZ Curl Bar', shortName: 'Curl Bar', hint: 'Wavy arm bar', lbs: 25, kg: 10 },
  { id: 'womens', name: 'Light / 35 Bar', shortName: '35 lb Bar', hint: 'Lighter straight bar', lbs: 35, kg: 15 },
  { id: 'standard', name: 'Standard 1" Bar', shortName: 'Standard Bar', hint: 'Thin home bar', lbs: 15, kg: 7.5 },
  { id: 'trap', name: 'Trap / Hex Bar', shortName: 'Trap Bar', hint: 'Hexagon stand-in', lbs: 55, kg: 25 },
  { id: 'dumbbell', name: 'DB Handle', shortName: 'Dumbbell', hint: 'Short 1-hand grip', lbs: 5, kg: 2.5 },
];

function BarMiniIcon({ kind, active }: { kind: string; active: boolean }) {
  const stroke = active ? '#09090B' : '#FFB800';
  const muted = active ? 'rgba(9,9,11,0.55)' : 'rgba(255,255,255,0.4)';

  if (kind === 'curl') {
    return (
      <svg viewBox="0 0 64 20" className="h-4 w-12" fill="none">
        <line x1="2" y1="10" x2="10" y2="10" stroke={muted} strokeWidth="2.5" strokeLinecap="round" />
        <line x1="54" y1="10" x2="62" y2="10" stroke={muted} strokeWidth="2.5" strokeLinecap="round" />
        <path
          d="M 10 10 L 15 10 L 21 5 L 28 15 L 32 10 L 36 15 L 43 5 L 49 10 L 54 10"
          stroke={stroke}
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (kind === 'trap') {
    return (
      <svg viewBox="0 0 64 24" className="h-4 w-12" fill="none">
        <line x1="2" y1="12" x2="12" y2="12" stroke={muted} strokeWidth="2.6" strokeLinecap="round" />
        <line x1="52" y1="12" x2="62" y2="12" stroke={muted} strokeWidth="2.6" strokeLinecap="round" />
        <path
          d="M 12 12 L 20 4 L 44 4 L 52 12 L 44 20 L 20 20 Z"
          stroke={stroke}
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <line x1="20" y1="8" x2="20" y2="16" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
        <line x1="44" y1="8" x2="44" y2="16" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    );
  }

  if (kind === 'dumbbell') {
    return (
      <svg viewBox="0 0 64 20" className="h-4 w-12" fill="none">
        <line x1="14" y1="10" x2="50" y2="10" stroke={muted} strokeWidth="2.4" strokeLinecap="round" />
        <rect x="20" y="6" width="3" height="8" rx="1" fill={stroke} />
        <rect x="41" y="6" width="3" height="8" rx="1" fill={stroke} />
        <line x1="24" y1="10" x2="40" y2="10" stroke={stroke} strokeWidth="3.2" strokeLinecap="round" />
      </svg>
    );
  }

  if (kind === 'standard') {
    return (
      <svg viewBox="0 0 64 20" className="h-4 w-12" fill="none">
        <line x1="4" y1="10" x2="60" y2="10" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
        <rect x="13" y="7" width="2" height="6" rx="0.8" fill={muted} />
        <rect x="49" y="7" width="2" height="6" rx="0.8" fill={muted} />
      </svg>
    );
  }

  // Olympic / 35 lb / Custom straight barbell
  return (
    <svg viewBox="0 0 64 20" className="h-4 w-12" fill="none">
      <line x1="2" y1="10" x2="12" y2="10" stroke={muted} strokeWidth="3.4" strokeLinecap="round" />
      <line x1="52" y1="10" x2="62" y2="10" stroke={muted} strokeWidth="3.4" strokeLinecap="round" />
      <rect x="11" y="6" width="3" height="8" rx="1" fill={stroke} />
      <rect x="50" y="6" width="3" height="8" rx="1" fill={stroke} />
      <line x1="14" y1="10" x2="50" y2="10" stroke={stroke} strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

function BarCenterGraphic({ kind, weightLabel }: { kind: string; weightLabel: string }) {
  if (kind === 'curl') {
    // Realistic W-shaped EZ Curl Bar with knurled angled grips!
    return (
      <div className="relative flex items-center justify-center w-36 sm:w-48 h-16">
        <svg viewBox="0 0 180 64" className="w-full h-full overflow-visible" fill="none">
          <defs>
            <linearGradient id="curlChrome" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#F4F4F5" />
              <stop offset="50%" stopColor="#A1A1AA" />
              <stop offset="100%" stopColor="#52525B" />
            </linearGradient>
          </defs>
          {/* Main W-shaped EZ Curl steel path */}
          <path
            d="M 0 32 L 16 32 L 38 14 L 68 48 L 90 26 L 112 48 L 142 14 L 164 32 L 180 32"
            stroke="url(#curlChrome)"
            strokeWidth="8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Knurled grip highlights on the angled EZ handles */}
          <path
            d="M 42 18 L 62 41"
            stroke="#27272A"
            strokeWidth="9"
            strokeLinecap="round"
            strokeDasharray="2 3"
            opacity="0.65"
          />
          <path
            d="M 118 41 L 138 18"
            stroke="#27272A"
            strokeWidth="9"
            strokeLinecap="round"
            strokeDasharray="2 3"
            opacity="0.65"
          />
        </svg>
        <span className="absolute -bottom-1 rounded-md border border-white/15 bg-[#09090B]/92 px-2 py-0.5 font-mono-num text-[9px] font-extrabold text-accent whitespace-nowrap">
          EZ {weightLabel}
        </span>
      </div>
    );
  }

  if (kind === 'trap') {
    // Realistic Hexagonal Trap Bar with parallel side handles!
    return (
      <div className="relative flex items-center justify-center w-36 sm:w-48 h-20">
        <svg viewBox="0 0 180 80" className="w-full h-full overflow-visible" fill="none">
          <defs>
            <linearGradient id="trapChrome" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#E4E4E7" />
              <stop offset="50%" stopColor="#A1A1AA" />
              <stop offset="100%" stopColor="#52525B" />
            </linearGradient>
          </defs>
          {/* Sleeve connectors into hex frame */}
          <line x1="0" y1="40" x2="18" y2="40" stroke="url(#trapChrome)" strokeWidth="8" />
          <line x1="162" y1="40" x2="180" y2="40" stroke="url(#trapChrome)" strokeWidth="8" />
          {/* Hexagonal cage */}
          <path
            d="M 16 40 L 44 10 L 136 10 L 164 40 L 136 70 L 44 70 Z"
            stroke="url(#trapChrome)"
            strokeWidth="7"
            strokeLinejoin="round"
          />
          {/* Parallel neutral-grip side handles */}
          <line x1="34" y1="22" x2="34" y2="58" stroke="#FFB800" strokeWidth="5.5" strokeLinecap="round" />
          <line x1="146" y1="22" x2="146" y2="58" stroke="#FFB800" strokeWidth="5.5" strokeLinecap="round" />
        </svg>
        <span className="absolute rounded-md border border-white/15 bg-[#09090B]/92 px-2 py-0.5 font-mono-num text-[9px] font-extrabold text-accent whitespace-nowrap">
          HEX {weightLabel}
        </span>
      </div>
    );
  }

  if (kind === 'dumbbell') {
    // Short compact Dumbbell Handle right between the plates!
    return (
      <div className="relative flex items-center justify-center w-16 sm:w-20 h-12">
        <svg viewBox="0 0 80 48" className="w-full h-full" fill="none">
          <defs>
            <linearGradient id="dbChrome" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#F4F4F5" />
              <stop offset="50%" stopColor="#A1A1AA" />
              <stop offset="100%" stopColor="#52525B" />
            </linearGradient>
          </defs>
          <line x1="0" y1="24" x2="80" y2="24" stroke="url(#dbChrome)" strokeWidth="9" />
          <line
            x1="14"
            y1="24"
            x2="66"
            y2="24"
            stroke="#18181B"
            strokeWidth="10"
            strokeDasharray="2 2.5"
            opacity="0.7"
          />
        </svg>
        <span className="absolute -bottom-1 rounded bg-[#09090B]/90 px-1.5 py-0.5 font-mono-num text-[8px] font-extrabold text-accent whitespace-nowrap">
          {weightLabel}
        </span>
      </div>
    );
  }

  // Straight Barbell (Olympic 45, Light 35, Standard 1" thin, or Custom)
  const isThin = kind === 'standard';
  const widthClass = kind === 'womens' ? 'w-28 sm:w-40' : 'w-32 sm:w-48';
  return (
    <div className={`relative flex items-center justify-center ${widthClass} h-12`}>
      <svg viewBox="0 0 180 48" className="w-full h-full" fill="none">
        <defs>
          <linearGradient id="straightChrome" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#F4F4F5" />
            <stop offset="50%" stopColor="#A1A1AA" />
            <stop offset="100%" stopColor="#52525B" />
          </linearGradient>
        </defs>
        <line
          x1="0"
          y1="24"
          x2="180"
          y2="24"
          stroke="url(#straightChrome)"
          strokeWidth={isThin ? '5.5' : '9'}
        />
        {/* Left & right knurling grip zones */}
        <line
          x1="20"
          y1="24"
          x2="66"
          y2="24"
          stroke="#18181B"
          strokeWidth={isThin ? '6' : '9.5'}
          strokeDasharray="2 2.5"
          opacity="0.65"
        />
        <line
          x1="114"
          y1="24"
          x2="160"
          y2="24"
          stroke="#18181B"
          strokeWidth={isThin ? '6' : '9.5'}
          strokeDasharray="2 2.5"
          opacity="0.65"
        />
        {/* Powerlifting ring marks */}
        {!isThin && (
          <>
            <line x1="36" y1="19" x2="36" y2="29" stroke="#F4F4F5" strokeWidth="1.5" />
            <line x1="144" y1="19" x2="144" y2="29" stroke="#F4F4F5" strokeWidth="1.5" />
          </>
        )}
      </svg>
      <span className="absolute rounded-md border border-white/15 bg-[#09090B]/92 px-2 py-0.5 font-mono-num text-[9px] font-extrabold text-white whitespace-nowrap">
        {weightLabel}
      </span>
    </div>
  );
}

interface PlateSpec {
  weight: number;
  heightClass: string;
  bgClass: string;
  textClass: string;
  borderClass: string;
}

const PLATES_LBS: PlateSpec[] = [
  { weight: 45, heightClass: 'h-24', bgClass: 'bg-[#E53935]', textClass: 'text-white', borderClass: 'border-[#FF6F60]' },
  { weight: 35, heightClass: 'h-21', bgClass: 'bg-[#1E88E5]', textClass: 'text-white', borderClass: 'border-[#64B5F6]' },
  { weight: 25, heightClass: 'h-18', bgClass: 'bg-[#2E7D32]', textClass: 'text-white', borderClass: 'border-[#66BB6A]' },
  { weight: 15, heightClass: 'h-15', bgClass: 'bg-[#FFB800]', textClass: 'text-[#09090B]', borderClass: 'border-[#FFE082]' },
  { weight: 10, heightClass: 'h-13', bgClass: 'bg-[#E4E4E7]', textClass: 'text-[#09090B]', borderClass: 'border-white' },
  { weight: 5, heightClass: 'h-10', bgClass: 'bg-[#52525B]', textClass: 'text-white', borderClass: 'border-[#A1A1AA]' },
  { weight: 2.5, heightClass: 'h-8', bgClass: 'bg-[#27272A]', textClass: 'text-[#D4D4D8]', borderClass: 'border-white/30' },
];

const PLATES_KG: PlateSpec[] = [
  { weight: 25, heightClass: 'h-24', bgClass: 'bg-[#E53935]', textClass: 'text-white', borderClass: 'border-[#FF6F60]' },
  { weight: 20, heightClass: 'h-22', bgClass: 'bg-[#1E88E5]', textClass: 'text-white', borderClass: 'border-[#64B5F6]' },
  { weight: 15, heightClass: 'h-19', bgClass: 'bg-[#FFB800]', textClass: 'text-[#09090B]', borderClass: 'border-[#FFE082]' },
  { weight: 10, heightClass: 'h-16', bgClass: 'bg-[#2E7D32]', textClass: 'text-white', borderClass: 'border-[#66BB6A]' },
  { weight: 5, heightClass: 'h-13', bgClass: 'bg-[#E4E4E7]', textClass: 'text-[#09090B]', borderClass: 'border-white' },
  { weight: 2.5, heightClass: 'h-10', bgClass: 'bg-[#52525B]', textClass: 'text-white', borderClass: 'border-[#A1A1AA]' },
  { weight: 1.25, heightClass: 'h-8', bgClass: 'bg-[#27272A]', textClass: 'text-[#D4D4D8]', borderClass: 'border-white/30' },
];

function countWord(n: number): string {
  const words = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
  return n <= 10 ? words[n] : String(n);
}

function solvePlatesPerSide(
  targetTotal: number,
  barWeight: number,
  availablePlates: PlateSpec[]
): { platesPerSide: number[]; remainder: number } {
  let perSide = Math.max(0, (targetTotal - barWeight) / 2);
  const picked: number[] = [];
  for (const p of availablePlates) {
    while (perSide + 0.001 >= p.weight) {
      picked.push(p.weight);
      perSide = Math.round((perSide - p.weight) * 100) / 100;
    }
  }
  return {
    platesPerSide: picked,
    remainder: Math.round(perSide * 2 * 10) / 10,
  };
}

export function PlateCalculatorModal({
  unit,
  initialWeight,
  initialBarId,
  onApplyWeight,
  onClose,
}: PlateCalculatorModalProps) {
  const plateCatalog = unit === 'kg' ? PLATES_KG : PLATES_LBS;
  const plateByWeight = useMemo(
    () => new Map(plateCatalog.map((p) => [p.weight, p])),
    [plateCatalog]
  );

  const [mode, setMode] = useState<'BUILD' | 'TARGET'>('BUILD');
  const [barId, setBarId] = useState<string>(initialBarId ?? 'olympic');
  const [customBarWeight, setCustomBarWeight] = useState<number>(unit === 'kg' ? 20 : 45);

  const selectedBar = BAR_PRESETS.find((b) => b.id === barId);
  const barWeight =
    barId === 'custom'
      ? Math.max(0, customBarWeight)
      : unit === 'kg'
      ? selectedBar?.kg ?? 20
      : selectedBar?.lbs ?? 45;
  const barLabel =
    barId === 'custom' ? `Custom Bar (${barWeight})` : selectedBar?.shortName ?? 'Regular Bar';

  // Plates loaded PER SIDE (each entry represents 1 pair = 2 total plates on the bar)
  const [builtPerSide, setBuiltPerSide] = useState<number[]>(() => {
    const startBar = BAR_PRESETS.find((b) => b.id === (initialBarId ?? 'olympic'));
    const startBarW = unit === 'kg' ? startBar?.kg ?? 20 : startBar?.lbs ?? 45;
    if (initialWeight && initialWeight > startBarW) {
      return solvePlatesPerSide(initialWeight, startBarW, plateCatalog).platesPerSide;
    }
    if (initialBarId === 'curl') {
      return [unit === 'kg' ? 5 : 15]; // Curl bar + two 15s = 55 lbs!
    }
    return [unit === 'kg' ? 20 : 45]; // Default example: Regular bar + two 45s = 135 lbs!
  });

  const [targetInput, setTargetInput] = useState<number>(() =>
    initialWeight && initialWeight > 0 ? initialWeight : unit === 'kg' ? 60 : 135
  );

  const targetSolution = useMemo(
    () => solvePlatesPerSide(targetInput, barWeight, plateCatalog),
    [targetInput, barWeight, plateCatalog]
  );

  const activePlatesPerSide = mode === 'BUILD' ? builtPerSide : targetSolution.platesPerSide;
  const sortedPerSide = useMemo(
    () => [...activePlatesPerSide].sort((a, b) => b - a),
    [activePlatesPerSide]
  );

  const platesTotalWeight = useMemo(
    () => Math.round(sortedPerSide.reduce((sum, w) => sum + w * 2, 0) * 10) / 10,
    [sortedPerSide]
  );
  const totalWeight = Math.round((barWeight + platesTotalWeight) * 10) / 10;

  // Build plain-English equation: "Regular Bar (45) + two 45s + two 15s = 165 lbs"
  const plainEquation = useMemo(() => {
    const counts = new Map<number, number>();
    for (const w of sortedPerSide) {
      counts.set(w, (counts.get(w) ?? 0) + 2); // total plates across both sides
    }
    const parts: string[] = [`${barLabel} (${barWeight})`];
    for (const [w, totalCount] of counts.entries()) {
      parts.push(`${countWord(totalCount)} ${w}s`);
    }
    return `${parts.join(' + ')} = ${totalWeight} ${unit}`;
  }, [barLabel, barWeight, sortedPerSide, totalWeight, unit]);

  const addPair = (weight: number) => {
    setMode('BUILD');
    setBuiltPerSide((prev) => [...prev, weight]);
  };

  const removeLastPair = () => {
    setBuiltPerSide((prev) => prev.slice(0, -1));
  };

  const removePairAt = (sortedIdx: number) => {
    const weightToRemove = sortedPerSide[sortedIdx];
    setBuiltPerSide((prev) => {
      const i = prev.indexOf(weightToRemove);
      if (i === -1) return prev;
      const next = [...prev];
      next.splice(i, 1);
      return next;
    });
  };

  const clearPlates = () => {
    setBuiltPerSide([]);
  };

  return (
    <div className="fixed inset-0 z-[90] flex items-end sm:items-center justify-center bg-black/85 backdrop-blur-sm">
      <div className="flex max-h-[92dvh] w-full max-w-[600px] flex-col rounded-t-3xl sm:rounded-3xl border border-accent/40 bg-[#101015] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 bg-[#14141B] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent text-accent-ink shadow-accent-soft">
              <Calculator className="w-4 h-4 stroke-[2.5]" />
            </div>
            <div>
              <p className="text-[10px] font-black tracking-[0.22em] text-accent">
                PlateClock UTILITY
              </p>
              <h2 className="font-display italic text-2xl font-black uppercase leading-none text-white">
                BARBELL &amp; PLATE CALCULATOR
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white hover:bg-white/15"
            aria-label="Close calculator"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 sm:px-5 py-4 space-y-4">
          {/* Mode Switcher */}
          <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-white/10 bg-[#0B0B0F] p-1">
            <button
              type="button"
              onClick={() => setMode('BUILD')}
              className={`rounded-xl py-2 text-[11px] font-black uppercase tracking-wider transition-all ${
                mode === 'BUILD' ? 'bg-accent text-accent-ink' : 'text-[#8E8E98] hover:text-white'
              }`}
            >
              Build The Bar (Tap Plates)
            </button>
            <button
              type="button"
              onClick={() => {
                setTargetInput(totalWeight);
                setMode('TARGET');
              }}
              className={`rounded-xl py-2 text-[11px] font-black uppercase tracking-wider transition-all ${
                mode === 'TARGET' ? 'bg-accent text-accent-ink' : 'text-[#8E8E98] hover:text-white'
              }`}
            >
              Target Weight → Plates
            </button>
          </div>

          {/* Step 1: Choose Bar Type */}
          <div className="space-y-2">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#8E8E98]">
              1. PICK YOUR BAR
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {BAR_PRESETS.map((b) => {
                const active = barId === b.id;
                const w = unit === 'kg' ? b.kg : b.lbs;
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setBarId(b.id)}
                    className={`rounded-xl border px-2.5 py-2 text-left transition-all active:scale-95 ${
                      active
                        ? 'border-accent bg-accent text-accent-ink shadow-accent-soft'
                        : 'border-white/10 bg-[#16161E] text-white/85 hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 mb-1">
                      <BarMiniIcon kind={b.id} active={active} />
                      <span
                        className={`font-mono-num text-[10px] font-extrabold ${
                          active ? 'text-accent-ink' : 'text-accent'
                        }`}
                      >
                        {w} {unit}
                      </span>
                    </div>
                    <p className="truncate text-[11px] font-black uppercase leading-tight">
                      {b.shortName}
                    </p>
                    <p
                      className={`truncate text-[9px] font-semibold leading-tight mt-0.5 ${
                        active ? 'text-accent-ink/75' : 'text-[#8E8E98]'
                      }`}
                    >
                      {b.hint}
                    </p>
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => setBarId('custom')}
                className={`rounded-xl border px-2.5 py-2 text-left transition-all active:scale-95 ${
                  barId === 'custom'
                    ? 'border-accent bg-accent text-accent-ink shadow-accent-soft'
                    : 'border-white/10 bg-[#16161E] text-white/85 hover:border-white/25'
                }`}
              >
                <div className="flex items-center justify-between gap-1 mb-1">
                  <BarMiniIcon kind="custom" active={barId === 'custom'} />
                  <span
                    className={`font-mono-num text-[10px] font-extrabold ${
                      barId === 'custom' ? 'text-accent-ink' : 'text-accent'
                    }`}
                  >
                    {customBarWeight} {unit}
                  </span>
                </div>
                <p className="truncate text-[11px] font-black uppercase leading-tight">
                  Custom Bar
                </p>
                <p
                  className={`truncate text-[9px] font-semibold leading-tight mt-0.5 ${
                    barId === 'custom' ? 'text-accent-ink/75' : 'text-[#8E8E98]'
                  }`}
                >
                  Set any bar weight
                </p>
              </button>
            </div>

            {barId === 'custom' && (
              <div className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#16161E] px-3 py-2">
                <span className="text-[11px] font-bold text-[#A1A1AA]">
                  Custom bar weight ({unit}):
                </span>
                <input
                  type="number"
                  inputMode="decimal"
                  value={customBarWeight}
                  onChange={(e) => setCustomBarWeight(Math.max(0, parseFloat(e.target.value) || 0))}
                  className="w-24 rounded-lg border border-white/15 bg-[#0B0B0F] px-2.5 py-1.5 text-center font-mono-num text-sm font-extrabold text-accent focus:border-accent focus:outline-none"
                />
              </div>
            )}
          </div>

          {/* Visual Loaded Barbell Display + Big Total Weight */}
          <div className="rounded-3xl border border-accent/35 bg-[#0B0B0F] p-4 sm:p-5 space-y-4">
            <div className="text-center">
              <p className="text-[10px] font-black uppercase tracking-[0.22em] text-[#8E8E98]">
                TOTAL LOADED WEIGHT
              </p>
              <p className="font-display italic text-5xl sm:text-6xl font-black leading-none text-accent mt-1">
                {totalWeight} <span className="text-2xl text-white/80">{unit.toUpperCase()}</span>
              </p>
              <p className="mt-2 text-xs font-bold text-white/90">{plainEquation}</p>
              {mode === 'TARGET' && targetSolution.remainder > 0 && (
                <p className="mt-1 text-[11px] font-bold text-[#FF6B6B]">
                  Closest standard plate combo ({targetSolution.remainder} {unit} short of {targetInput} {unit})
                </p>
              )}
            </div>

            {/* Symmetrical Visual Barbell Graphic */}
            <div className="relative flex items-center justify-center py-4 overflow-x-auto no-scrollbar">
              <div className="flex items-center">
                {/* Left sleeve tip */}
                <div className="h-3 w-4 rounded-l-full bg-[#52525B]" />

                {/* Left Plates (outer to inner = reversed sortedPerSide) */}
                <div className="flex items-center gap-[3px] min-h-[96px]">
                  {[...sortedPerSide].reverse().map((w, idx) => {
                    const spec = plateByWeight.get(w) ?? plateCatalog[plateCatalog.length - 1];
                    const origIdx = sortedPerSide.length - 1 - idx;
                    return (
                      <button
                        key={`L-${idx}-${w}`}
                        type="button"
                        onClick={() => mode === 'BUILD' && removePairAt(origIdx)}
                        title={mode === 'BUILD' ? `Tap to remove pair of ${w}s` : `${w} ${unit}`}
                        className={`flex w-5 sm:w-6 items-center justify-center rounded-md border ${spec.heightClass} ${spec.bgClass} ${spec.borderClass} ${spec.textClass} shadow-md transition-transform ${
                          mode === 'BUILD' ? 'hover:scale-105 cursor-pointer' : 'cursor-default'
                        }`}
                      >
                        <span className="-rotate-90 text-[9px] font-black tracking-tighter select-none">
                          {w}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Left Collar */}
                <div
                  className={`rounded-sm bg-[#A1A1AA] mx-0.5 ${
                    barId === 'dumbbell' ? 'h-5 w-1.5' : barId === 'standard' ? 'h-5 w-2' : 'h-7 w-2.5'
                  }`}
                />

                {/* Realistic Center Bar Shaft (W-shaped EZ Curl, Hex Trap Bar, Short Dumbbell, or Knurled Straight Bar) */}
                <BarCenterGraphic kind={barId} weightLabel={`${barWeight} ${unit}`} />

                {/* Right Collar */}
                <div
                  className={`rounded-sm bg-[#A1A1AA] mx-0.5 ${
                    barId === 'dumbbell' ? 'h-5 w-1.5' : barId === 'standard' ? 'h-5 w-2' : 'h-7 w-2.5'
                  }`}
                />

                {/* Right Plates (inner to outer = sortedPerSide) */}
                <div className="flex items-center gap-[3px] min-h-[96px]">
                  {sortedPerSide.map((w, idx) => {
                    const spec = plateByWeight.get(w) ?? plateCatalog[plateCatalog.length - 1];
                    return (
                      <button
                        key={`R-${idx}-${w}`}
                        type="button"
                        onClick={() => mode === 'BUILD' && removePairAt(idx)}
                        title={mode === 'BUILD' ? `Tap to remove pair of ${w}s` : `${w} ${unit}`}
                        className={`flex w-5 sm:w-6 items-center justify-center rounded-md border ${spec.heightClass} ${spec.bgClass} ${spec.borderClass} ${spec.textClass} shadow-md transition-transform ${
                          mode === 'BUILD' ? 'hover:scale-105 cursor-pointer' : 'cursor-default'
                        }`}
                      >
                        <span className="-rotate-90 text-[9px] font-black tracking-tighter select-none">
                          {w}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Right sleeve tip */}
                <div className="h-3 w-4 rounded-r-full bg-[#52525B]" />
              </div>
            </div>

            {/* Per-side quick breakdown */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/8 pt-3 text-[11px]">
              <span className="font-bold text-[#8E8E98]">
                PER SIDE:{' '}
                <strong className="font-mono-num text-white">
                  {sortedPerSide.length > 0
                    ? sortedPerSide.map((w) => `${w}`).join(' + ') + ` (${platesTotalWeight / 2} ${unit}/side)`
                    : 'Empty bar (no plates)'}
                </strong>
              </span>
              {mode === 'BUILD' && sortedPerSide.length > 0 && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={removeLastPair}
                    className="inline-flex items-center gap-1 rounded-lg bg-white/8 px-2.5 py-1 text-[10px] font-black uppercase text-white/85 hover:text-accent"
                  >
                    <Undo2 className="w-3 h-3" />
                    Undo
                  </button>
                  <button
                    type="button"
                    onClick={clearPlates}
                    className="inline-flex items-center gap-1 rounded-lg bg-white/8 px-2.5 py-1 text-[10px] font-black uppercase text-[#FF6B6B]"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Clear
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Step 2: Plate Rack OR Target Weight Input */}
          {mode === 'BUILD' ? (
            <div className="space-y-2">
              <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#8E8E98]">
                2. TAP TO ADD A PAIR (1 PLATE EACH SIDE)
              </p>
              <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
                {plateCatalog.map((p) => (
                  <button
                    key={p.weight}
                    type="button"
                    onClick={() => addPair(p.weight)}
                    className={`flex flex-col items-center justify-center rounded-2xl border py-3 transition-all active:scale-90 ${p.bgClass} ${p.borderClass} ${p.textClass} shadow-md hover:brightness-110`}
                  >
                    <span className="font-display text-2xl font-black leading-none">
                      +{p.weight}
                    </span>
                    <span className="mt-0.5 text-[9px] font-extrabold uppercase opacity-80">
                      pair (+{p.weight * 2})
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-2.5 rounded-2xl border border-white/10 bg-[#16161E] p-4">
              <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#8E8E98]">
                2. ENTER YOUR TARGET WEIGHT ({unit.toUpperCase()})
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setTargetInput((v) => Math.max(barWeight, v - (unit === 'kg' ? 5 : 10)))}
                  className="h-12 w-12 shrink-0 rounded-xl bg-white/10 font-mono-num text-sm font-black text-white active:scale-90"
                >
                  -{unit === 'kg' ? 5 : 10}
                </button>
                <input
                  type="number"
                  inputMode="decimal"
                  value={targetInput}
                  onChange={(e) => setTargetInput(Math.max(0, parseFloat(e.target.value) || 0))}
                  className="h-12 flex-1 rounded-xl border border-white/15 bg-[#0B0B0F] text-center font-mono-num text-2xl font-extrabold text-accent focus:border-accent focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setTargetInput((v) => v + (unit === 'kg' ? 5 : 10))}
                  className="h-12 w-12 shrink-0 rounded-xl bg-white/10 font-mono-num text-sm font-black text-white active:scale-90"
                >
                  +{unit === 'kg' ? 5 : 10}
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {(unit === 'kg' ? [40, 60, 80, 100, 120, 140] : [95, 115, 135, 165, 185, 225]).map(
                  (preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setTargetInput(preset)}
                      className={`rounded-lg px-2.5 py-1 font-mono-num text-xs font-extrabold transition-colors ${
                        targetInput === preset
                          ? 'bg-accent text-accent-ink'
                          : 'bg-white/8 text-white/80 hover:text-accent'
                      }`}
                    >
                      {preset} {unit}
                    </button>
                  )
                )}
              </div>
            </div>
          )}

          {/* Quick Reference Cheatsheet */}
          <div className="rounded-2xl border border-white/8 bg-[#14141A] px-3.5 py-2.5 text-[11px] text-[#8E8E98] space-y-1">
            <p className="text-[9px] font-black uppercase tracking-[0.2em] text-accent">
              QUICK BAR EXAMPLES
            </p>
            <p>
              • <strong className="text-white">Regular Bar (45)</strong> + two 45s ={' '}
              <strong className="text-accent">135 lbs</strong> • + four 45s ={' '}
              <strong className="text-accent">225 lbs</strong>
            </p>
            <p>
              • <strong className="text-white">EZ Curl Bar (25)</strong> + two 15s ={' '}
              <strong className="text-accent">55 lbs</strong> • + two 25s ={' '}
              <strong className="text-accent">75 lbs</strong>
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-white/10 bg-[#0D0D11] px-5 py-3.5 flex items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-2xl border border-white/15 bg-white/6 px-4 py-3 text-xs font-extrabold uppercase tracking-wider text-white active:scale-95"
          >
            Done
          </button>
          {onApplyWeight && (
            <button
              type="button"
              onClick={() => {
                onApplyWeight(totalWeight);
                onClose();
              }}
              className="flex-1 rounded-2xl bg-accent py-3 font-display text-xl font-black uppercase tracking-wider text-accent-ink shadow-accent-soft active:scale-95"
            >
              Use {totalWeight} {unit}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
