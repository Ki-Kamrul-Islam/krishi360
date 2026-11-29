import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { farmRepo } from '../../repositories/farmRepo';
import { DEFAULT_UNIT_FACTORS } from '../../utils/units';

const KEY = 'krishi360.currentFarm';
const Ctx = createContext(null);

export function FarmProvider({ children }) {
  const farms = useLiveQuery(() => farmRepo.list(), []); // undefined while loading
  const [currentId, setCurrentId] = useState(() => {
    try {
      return localStorage.getItem(KEY);
    } catch {
      return null;
    }
  });

  const farm = useMemo(
    () => (farms ? farms.find((f) => f.id === currentId) ?? farms[0] ?? null : null),
    [farms, currentId],
  );

  const selectFarm = useCallback((id) => {
    setCurrentId(id);
    try {
      localStorage.setItem(KEY, id);
    } catch {
      /* ignore */
    }
  }, []);

  const createFarm = useCallback(
    async (data) => {
      const rec = await farmRepo.create({ ...data, unitFactors: DEFAULT_UNIT_FACTORS, areaUnit: 'decimal' });
      selectFarm(rec.id);
      return rec;
    },
    [selectFarm],
  );

  const updateFarm = useCallback((changes) => farmRepo.update(farm.id, changes, { farmId: farm.id }), [farm]);

  const value = { loading: farms === undefined, farms: farms ?? [], farm, selectFarm, createFarm, updateFarm };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useFarm = () => useContext(Ctx);
