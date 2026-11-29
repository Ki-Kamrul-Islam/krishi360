// Central theme configuration. Change colors here (or from Settings → Theme)
// and the whole app follows, because everything reads CSS variables.

export const COLOR_KEYS = ['primary', 'secondary', 'accent', 'sidebar', 'bg', 'card', 'text', 'border'];

export const LIGHT_BASE = { bg: '#f6f8f5', card: '#ffffff', text: '#1f2937', border: '#e2e8e0', muted: '#6b7280' };
export const DARK_BASE = { bg: '#0f1512', card: '#18211c', text: '#e6ece8', border: '#2a3630', muted: '#9aa8a0' };

export const PRESETS = {
  freshGreen: { primary: '#16a34a', secondary: '#65a30d', accent: '#f59e0b', sidebar: '#14532d' },
  forestGreen: { primary: '#166534', secondary: '#3f6212', accent: '#ca8a04', sidebar: '#052e16' },
  natureLight: { primary: '#4d9a5f', secondary: '#9bc48a', accent: '#e9b44c', sidebar: '#2f5d3a' },
  earthBrown: { primary: '#92400e', secondary: '#a16207', accent: '#65a30d', sidebar: '#44281a' },
  modernBlue: { primary: '#2563eb', secondary: '#0891b2', accent: '#f59e0b', sidebar: '#1e3a8a' },
  premiumDark: { primary: '#22c55e', secondary: '#14b8a6', accent: '#fbbf24', sidebar: '#0a0f0c', forceMode: 'dark' },
};

export const DEFAULT_THEME = { preset: 'freshGreen', mode: 'system', custom: {} };

export function hexToRgbTriplet(hex) {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  const n = parseInt(full, 16);
  return `${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255}`;
}

export function buildPalette(presetKey, resolvedMode, custom = {}) {
  const { forceMode, ...preset } = PRESETS[presetKey] || PRESETS.freshGreen;
  const base = resolvedMode === 'dark' ? DARK_BASE : LIGHT_BASE;
  return { ...base, ...preset, ...custom };
}
