// Saving an activity that uses materials must change stock in the SAME database transaction,
// otherwise a crash could leave stock and history disagreeing.
import { db } from '../db/db';
import { newId } from '../utils/id';
import { lineTotal } from '../utils/money';
import { activityRepo, stockTxRepo } from '../repositories/farmData';
import { avgCostPaisa, balanceOf, expiryStatus } from './stock';

export class ActivityError extends Error {
  constructor(code, params = {}) {
    super(code);
    this.code = code;
    this.params = params;
  }
}

const TABLES = () => [db.activities, db.stockTx, db.outbox, db.auditLogs];
const liveFarmTx = async (farmId) => (await db.stockTx.where('farmId').equals(farmId).toArray()).filter((t) => !t.deletedAt);

/**
 * data  : activity fields (type, date, status, extraCostPaisa, details, ...)
 * lines : [{ material, quantity }]  (material = full material record)
 * Stock is taken out only when status is 'done'. Planned work just remembers its materials.
 */
export async function saveActivity({ cycle, existing, data, lines, ctx }) {
  if (cycle.status === 'completed') throw new ActivityError('locked');

  return db.transaction('rw', ...TABLES(), async () => {
    const id = existing?.id || newId();

    // 1. Give back stock used by the previous version of this activity.
    if (existing) {
      const old = (await db.stockTx.where('refId').equals(existing.id).toArray()).filter((t) => !t.deletedAt);
      for (const t of old) await stockTxRepo.softDelete(t.id, ctx);
    }
    const txs = await liveFarmTx(cycle.farmId);

    // 2. Cost every line at the average purchase price and check the rules.
    const snapshot = [];
    for (const { material, quantity } of lines) {
      const qty = Math.round(quantity * 10000) / 10000;
      if (data.status === 'done') {
        if (qty > balanceOf(txs, material.id) + 1e-9) {
          throw new ActivityError('insufficient', { name: material.name, available: balanceOf(txs, material.id), unit: material.unit });
        }
        if (material.kind === 'pesticide' && expiryStatus(material.expiryDate, data.date) === 'expired') {
          throw new ActivityError('expiredPesticide', { name: material.name });
        }
      }
      const unitPricePaisa = avgCostPaisa(txs, material.id);
      snapshot.push({
        materialId: material.id, kind: material.kind, name: material.name, unit: material.unit,
        quantity: qty, unitPricePaisa, totalPaisa: lineTotal(unitPricePaisa, qty),
        phiDays: material.kind === 'pesticide' ? material.phiDays || 0 : 0,
      });
    }
    const materialsCostPaisa = snapshot.reduce((s, l) => s + l.totalPaisa, 0);
    const record = {
      ...data,
      materials: snapshot,
      materialsCostPaisa,
      costPaisa: materialsCostPaisa + (data.extraCostPaisa || 0),
    };

    // 3. Save the activity, then its stock movements.
    const saved = existing
      ? await activityRepo.update(id, record, ctx)
      : await activityRepo.create({ ...record, id, farmId: cycle.farmId, cropCycleId: cycle.id, landId: cycle.landId, plotId: cycle.plotId }, ctx);

    if (data.status === 'done') {
      for (const l of snapshot) {
        await stockTxRepo.create(
          {
            farmId: cycle.farmId, materialId: l.materialId, type: 'out', quantity: l.quantity,
            unitPricePaisa: l.unitPricePaisa, date: data.date, refType: 'activity', refId: id, cropCycleId: cycle.id,
          },
          ctx,
        );
      }
    }
    return saved;
  });
}

export async function deleteActivity({ cycle, activity, ctx }) {
  if (cycle.status === 'completed') throw new ActivityError('locked');
  return db.transaction('rw', ...TABLES(), async () => {
    const old = (await db.stockTx.where('refId').equals(activity.id).toArray()).filter((t) => !t.deletedAt);
    for (const t of old) await stockTxRepo.softDelete(t.id, ctx);
    await activityRepo.softDelete(activity.id, ctx);
  });
}
