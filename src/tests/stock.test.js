import { describe, it, expect } from 'vitest';
import { avgCostPaisa, balanceOf, checkOut, expiryStatus, isLowStock, stockValuePaisa } from '../services/stock';
import { computeAlerts, phiSafeDate } from '../services/alerts';

const tx = (o) => ({ materialId: 'u', type: 'in', quantity: 0, unitPricePaisa: 0, ...o });

describe('stock balance', () => {
  const txs = [
    tx({ type: 'in', quantity: 50, unitPricePaisa: 3000 }),
    tx({ type: 'in', quantity: 50, unitPricePaisa: 3600 }),
    tx({ type: 'out', quantity: 20, refId: 'a1' }),
    tx({ type: 'adjust', quantity: -5 }),
    tx({ materialId: 'other', type: 'in', quantity: 99 }),
    tx({ type: 'out', quantity: 10, deletedAt: '2026-01-01' }),
  ];
  it('Current = in - out +/- adjust, ignoring deleted and other materials', () => {
    expect(balanceOf(txs, 'u')).toBe(75);
  });
  it('can ignore one activity when editing it', () => {
    expect(balanceOf(txs, 'u', 'a1')).toBe(95);
  });
  it('avoids float drift', () => {
    expect(balanceOf([tx({ quantity: 0.1 }), tx({ quantity: 0.2 })], 'u')).toBe(0.3);
  });
  it('average cost is weighted by quantity (30 and 36 taka -> 33)', () => {
    expect(avgCostPaisa(txs, 'u')).toBe(3300);
  });
  it('stock value = balance x average cost', () => {
    expect(stockValuePaisa(txs, 'u')).toBe(75 * 3300);
  });
  it('blocks taking out more than is in stock', () => {
    expect(checkOut(txs, 'u', 75)).toBeNull();
    expect(checkOut(txs, 'u', 75.5)).toEqual({ available: 75 });
  });
});

describe('expiry and low stock', () => {
  it('classifies expiry', () => {
    expect(expiryStatus('2026-11-01', '2026-11-30')).toBe('expired');
    expect(expiryStatus('2026-12-15', '2026-11-30')).toBe('soon');
    expect(expiryStatus('2027-06-01', '2026-11-30')).toBeNull();
    expect(expiryStatus('', '2026-11-30')).toBeNull();
  });
  it('low stock only when a reorder level is set', () => {
    expect(isLowStock({ reorderLevel: 10 }, 10)).toBe(true);
    expect(isLowStock({ reorderLevel: 10 }, 11)).toBe(false);
    expect(isLowStock({ reorderLevel: 0 }, 0)).toBe(false);
  });
});

describe('pre-harvest interval', () => {
  const spray = (o) => ({ cropCycleId: 'c1', status: 'done', date: '2026-11-20', materials: [{ kind: 'pesticide', name: 'X', phiDays: 14 }], ...o });
  it('uses the latest spray date + PHI', () => {
    const acts = [spray({}), spray({ date: '2026-11-25', materials: [{ kind: 'pesticide', name: 'Y', phiDays: 7 }] })];
    expect(phiSafeDate('c1', acts)).toEqual({ date: '2026-12-04', product: 'X' });
  });
  it('ignores planned, other crops and non-pesticides', () => {
    const acts = [spray({ status: 'planned' }), spray({ cropCycleId: 'c2' }), spray({ materials: [{ kind: 'fertilizer', phiDays: 30 }] })];
    expect(phiSafeDate('c1', acts)).toBeNull();
  });
});

describe('alerts', () => {
  const today = '2026-11-30';
  const base = { materials: [], stockTx: [], activities: [], cycles: [], monitorings: [], today };
  it('raises expiry and low stock only when stock exists / level set', () => {
    const materials = [
      { id: 'm1', name: 'Old', kind: 'pesticide', unit: 'l', expiryDate: '2026-10-01', reorderLevel: 0 },
      { id: 'm2', name: 'Empty', kind: 'seed', unit: 'kg', expiryDate: '2026-10-01', reorderLevel: 5 },
    ];
    const stockTx = [{ materialId: 'm1', type: 'in', quantity: 2 }, { materialId: 'm2', type: 'in', quantity: 3 }];
    const codes = computeAlerts({ ...base, materials, stockTx }).map((a) => a.code).sort();
    expect(codes).toEqual(['expired', 'expired', 'lowStock']);
  });
  it('flags active crops inside PHI and due inspections, danger first', () => {
    const cycles = [{ id: 'c1', name: 'Rice', status: 'active' }];
    const activities = [{ cropCycleId: 'c1', status: 'done', date: '2026-11-28', materials: [{ kind: 'pesticide', name: 'X', phiDays: 7 }] }];
    const monitorings = [{ cropCycleId: 'c1', date: '2026-11-20', nextInspectionDate: '2026-11-29' }];
    const list = computeAlerts({ ...base, cycles, activities, monitorings });
    expect(list.map((a) => a.code)).toEqual(['phiActive', 'inspectionDue']);
  });
  it('flags overdue planned work of active crops only', () => {
    const cycles = [{ id: 'c1', status: 'active' }, { id: 'c2', status: 'completed' }];
    const activities = [
      { id: 'a', cropCycleId: 'c1', status: 'planned', date: '2026-11-01', type: 'irrigation' },
      { id: 'b', cropCycleId: 'c2', status: 'planned', date: '2026-11-01', type: 'irrigation' },
    ];
    expect(computeAlerts({ ...base, cycles, activities }).length).toBe(1);
  });
});
