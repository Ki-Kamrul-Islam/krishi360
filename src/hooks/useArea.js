import { useMemo } from 'react';
import { convert, DEFAULT_UNIT_FACTORS } from '../utils/units';
import { useFarm } from '../features/farm/FarmProvider';
import { useI18n } from '../i18n/I18nProvider';

/** Area helpers bound to the current farm's (editable) unit factors and default unit. */
export function useArea() {
  const { farm } = useFarm();
  const { t, fmt } = useI18n();
  return useMemo(() => {
    const factors = farm?.unitFactors || DEFAULT_UNIT_FACTORS;
    const defaultUnit = farm?.areaUnit || 'decimal';
    const toSqm = (value, unit) => convert(value, unit, 'sqm', factors);
    const fromSqm = (sqm, unit = defaultUnit) => convert(sqm, 'sqm', unit, factors);
    const format = (sqm, unit = defaultUnit) =>
      `${fmt.number(fromSqm(sqm, unit), { maximumFractionDigits: 2 })} ${t(`unit.${unit}`)}`;
    // Number for an <input>: trim float noise.
    const forInput = (sqm, unit) => String(Number(fromSqm(sqm, unit).toFixed(4)));
    return { factors, defaultUnit, toSqm, fromSqm, format, forInput };
  }, [farm, t, fmt]);
}
