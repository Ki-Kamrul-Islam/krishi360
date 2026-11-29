import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { DEFAULT_THEME, PRESETS, buildPalette, hexToRgbTriplet } from './themes';

const KEY = 'krishi360.theme';
const Ctx = createContext(null);

function load() {
  try {
    return { ...DEFAULT_THEME, ...JSON.parse(localStorage.getItem(KEY) || '{}') };
  } catch {
    return DEFAULT_THEME;
  }
}

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(load);
  const [systemDark, setSystemDark] = useState(
    () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-color-scheme: dark)').matches,
  );

  useEffect(() => {
    const mq = matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e) => setSystemDark(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const resolvedMode = theme.mode === 'system' ? (systemDark ? 'dark' : 'light') : theme.mode;
  const palette = useMemo(
    () => buildPalette(theme.preset, resolvedMode, theme.custom),
    [theme.preset, resolvedMode, theme.custom],
  );

  // Apply palette to CSS variables.
  useEffect(() => {
    const root = document.documentElement;
    const set = (name, hex) => root.style.setProperty(`--c-${name}`, hexToRgbTriplet(hex));
    Object.entries(palette).forEach(([k, v]) => set(k, v));
    set('sidebar-text', '#ffffff');
    root.setAttribute('data-theme', resolvedMode);
    root.style.colorScheme = resolvedMode;
  }, [palette, resolvedMode]);

  // Persist preference.
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(theme));
    } catch {
      /* storage unavailable: preference just won't persist */
    }
  }, [theme]);

  const setPreset = useCallback((preset) => {
    const forced = PRESETS[preset]?.forceMode;
    setTheme((t) => ({ ...t, preset, custom: {}, mode: forced || t.mode }));
  }, []);
  const setMode = useCallback((mode) => setTheme((t) => ({ ...t, mode })), []);
  const setCustomColor = useCallback(
    (key, hex) => setTheme((t) => ({ ...t, custom: { ...t.custom, [key]: hex } })),
    [],
  );
  const resetTheme = useCallback(() => setTheme(DEFAULT_THEME), []);

  const value = { ...theme, resolvedMode, palette, setPreset, setMode, setCustomColor, resetTheme };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useTheme = () => useContext(Ctx);
