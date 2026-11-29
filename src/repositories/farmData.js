import { createRepo } from './baseRepo';
import { db } from '../db/db';

export const landRepo = createRepo('lands');
export const plotRepo = createRepo('plots');
export const cropCycleRepo = createRepo('cropCycles');
export const activityRepo = createRepo('activities');
export const materialRepo = createRepo('materials');
export const stockTxRepo = createRepo('stockTx');
export const soilTestRepo = createRepo('soilTests');
export const monitoringRepo = createRepo('monitorings');

/** Human-readable running code (L-001, C-014). Display only; `id` stays the real key. */
export async function nextCode(table, farmId, prefix) {
  const n = await db.table(table).where('farmId').equals(farmId).count(); // includes soft-deleted
  return `${prefix}-${String(n + 1).padStart(3, '0')}`;
}
