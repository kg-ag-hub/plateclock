export type AccentThemeId = 'gold' | 'volt' | 'blood' | 'crimson' | 'cyan' | 'violet';

export interface AccentThemeDef {
  id: AccentThemeId;
  name: string;
  tagline: string;
  swatch: string;
  swatchEnd: string;
  rgb: string;
  ink: string;
  tint: string;
}

export const ACCENT_THEMES: AccentThemeDef[] = [
  {
    id: 'gold',
    name: 'Solar Gold',
    tagline: 'Championship iron gold',
    swatch: '#FFB800',
    swatchEnd: '#FFD84D',
    rgb: '255, 184, 0',
    ink: '#09090B',
    tint: '#19150D',
  },
  {
    id: 'volt',
    name: 'Electric Volt',
    tagline: 'High-voltage studio energy',
    swatch: '#D4FF00',
    swatchEnd: '#98FF00',
    rgb: '212, 255, 0',
    ink: '#09090B',
    tint: '#13160E',
  },
  {
    id: 'blood',
    name: 'Blood Orange',
    tagline: 'Warm coral-ember glow',
    swatch: '#F26D52',
    swatchEnd: '#FA967D',
    rgb: '242, 109, 82',
    ink: '#09090B',
    tint: '#1A1210',
  },
  {
    id: 'crimson',
    name: 'Crimson Pulse',
    tagline: 'Redline studio intensity',
    swatch: '#FF3355',
    swatchEnd: '#FF6B81',
    rgb: '255, 51, 85',
    ink: '#FFFFFF',
    tint: '#1B1014',
  },
  {
    id: 'cyan',
    name: 'Hyper Cyan',
    tagline: 'Cold precision athletic blue',
    swatch: '#00E5FF',
    swatchEnd: '#63F3FF',
    rgb: '0, 229, 255',
    ink: '#09090B',
    tint: '#0D161A',
  },
  {
    id: 'violet',
    name: 'Ultraviolet',
    tagline: 'After-hours studio purple',
    swatch: '#B46BFF',
    swatchEnd: '#D6A4FF',
    rgb: '180, 107, 255',
    ink: '#09090B',
    tint: '#16101C',
  },
];

export function applyAccentTheme(id: AccentThemeId) {
  if (typeof document === 'undefined') return;
  const theme = ACCENT_THEMES.find((t) => t.id === id) ?? ACCENT_THEMES[0];
  const root = document.documentElement;
  root.dataset.accent = theme.id;
  root.style.setProperty('--studio-accent', theme.swatch);
  root.style.setProperty('--studio-accent-end', theme.swatchEnd);
  root.style.setProperty('--studio-accent-rgb', theme.rgb);
  root.style.setProperty('--studio-accent-ink', theme.ink);
  root.style.setProperty('--studio-accent-tint', theme.tint);
}
