// Stock rules (pure functions). The ledger `stockTx` rows look like:
//   { materialId, type: 'in' | 'out' | 'adjust', quantity, unitPricePaisa, date, refType, refId, deletedAt }
// 'in' and 'out' quantities are positive; 'adjust' quantity is signed (+ more, - less).
import { addDays } from '../utils/dates';

const r4 = (n) => Math.round(n * 10000) / 10000; // avoid 0.1 + 0.2 style drift in quantities
const signed = (tx) => (tx.type === 'out' ? -tx.quantity : tx.quantity);

/** Current stock = Σ in − Σ out ± adjustments. `exceptRefId` ignores rows of one activity (for edits). */
export function balanceOf(txs, materialId, exceptRefId) {
  return r4(
    txs
      .filter((t) => !t.deletedAt && t.materialId === materialId && !(exceptRefId && t.refId === exceptRefId))
      .reduce((s, t) => s + signed(t), 0),
  );
}

/** Weighted-average purchase price per unit (paisa). Used to cost what is taken out of stock. */
export function avgCostPaisa(txs, materialId) {
  let qty = 0;
  let cost = 0;
  for (const t of txs) {
    if (t.deletedAt || t.materialId !== materialId || t.type !== 'in' || !(t.quantity > 0)) continue;
    qty += t.quantity;
    cost += t.quantity * (t.unitPricePaisa || 0);
  }
  return qty > 0 ? Math.round(cost / qty) : 0;
}

export const stockValuePaisa = (txs, materialId) =>
  Math.round(Math.max(0, balanceOf(txs, materialId)) * avgCostPaisa(txs, materialId));

/** Returns null when `qty` can be taken out, otherwise { available }. */
export function checkOut(txs, materialId, qty, exceptRefId) {
  const available = balanceOf(txs, materialId, exceptRefId);
  return qty > available + 1e-9 ? { available } : null;
}

export function expiryStatus(expiryDate, today, warnDays = 30) {
  if (!expiryDate) return null;
  if (expiryDate < today) return 'expired';
  return expiryDate <= addDays(today, warnDays) ? 'soon' : null;
}

export const isLowStock = (material, balance) => material.reorderLevel > 0 && balance <= material.reorderLevel;
