import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import en from './en';
import bn from './bn';
import enFarm from './en.farm';
import bnFarm from './bn.farm';
import enP3 from './en.p3';
import bnP3 from './bn.p3';
import { formatTaka } from '../utils/money';
import { parseDay } from '../utils/dates';

const KEY = 'krishi360.lang';
// Later files override earlier ones, so a phase can refine a string.
const DICT = { en: { ...en, ...enFarm, ...enP3 }, bn: { ...bn, ...bnFarm, ...bnP3 } };
const Ctx = createContext(null);

export function I18nProvider({ children }) {
  const [lang, setLangState] = useState(() => {
    try {
      return localStorage.getItem(KEY) || 'bn';
    } catch {
      return 'bn';
    }
  });

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((l) => {
    setLangState(l);
    try {
      localStorage.setItem(KEY, l);
    } catch {
      /* preference just won't persist */
    }
  }, []);

  const value = useMemo(() => {
    const locale = lang === 'bn' ? 'bn-BD' : 'en-BD';
    // Missing keys fall back to English, then to the key itself (easy to spot).
    const t = (key, vars) => {
      let s = DICT[lang][key] ?? DICT.en[key] ?? key;
      if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v));
      return s;
    };
    const fmt = {
      number: (n, opts) => new Intl.NumberFormat(locale, opts).format(n),
      money: (paisa) => formatTaka(paisa, locale),
      date: (d) => new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(d)),
      // For date-only values stored as "YYYY-MM-DD".
      day: (d) => (d ? new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(parseDay(d)) : '—'),
    };
    return { lang, setLang, t, locale, fmt };
  }, [lang, setLang]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useI18n = () => useContext(Ctx);
