// Alerts (pure functions): expiry, low stock, pre-harvest interval (PHI), inspections, overdue work.
import { addDays } from '../utils/dates';
import { balanceOf, expiryStatus, isLowStock } from './stock';

const KIND_PATH = { seed: '/seeds', fertilizer: '/fertilizers', pesticide: '/pesticides' };

/**
 * Earliest safe harvest date of a crop: latest (spray date + PHI days) over DONE activities.
 * Uses the PHI snapshot saved on each activity line, so later edits of a product don't rewrite history.
 */
export function phiSafeDate(cycleId, activities) {
  let best = null;
  for (const a of activities) {
    if (a.cropCycleId !== cycleId || a.status !== 'done' || a.deletedAt) continue;
    for (const line of a.materials || []) {
      if (line.kind !== 'pesticide' || !(line.phiDays > 0)) continue;
      const date = addDays(a.date, line.phiDays);
      if (!best || date > best.date) best = { date, product: line.name };
    }
  }
  return best;
}

const LEVEL_ORDER = { danger: 0, warn: 1, info: 2 };

export function computeAlerts({ materials, stockTx, activities, cycles, monitorings, today }) {
  const out = [];

  for (const m of materials) {
    const bal = balanceOf(stockTx, m.id);
    const exp = expiryStatus(m.expiryDate, today);
    if (bal > 0 && exp === 'expired') {
      out.push({ id: `exp-${m.id}`, level: 'danger', code: 'expired', params: { name: m.name, date: m.expiryDate }, link: KIND_PATH[m.kind] });
    } else if (bal > 0 && exp === 'soon') {
      out.push({ id: `soon-${m.id}`, level: 'warn', code: 'expiringSoon', params: { name: m.name, date: m.expiryDate }, link: KIND_PATH[m.kind] });
    }
    if (isLowStock(m, bal)) {
      out.push({ id: `low-${m.id}`, level: 'warn', code: 'lowStock', params: { name: m.name, qty: bal, unit: m.unit }, link: KIND_PATH[m.kind] });
    }
  }

  for (const c of cycles.filter((x) => x.status === 'active')) {
    const safe = phiSafeDate(c.id, activities);
    if (safe && safe.date > today) {
      out.push({ id: `phi-${c.id}`, level: 'danger', code: 'phiActive', params: { crop: c.name, product: safe.product, date: safe.date }, link: `/crops/${c.id}` });
    }
    const latest = monitorings
      .filter((m) => m.cropCycleId === c.id && !m.deletedAt)
      .sort((a, b) => b.date.localeCompare(a.date))[0];
    if (latest?.nextInspectionDate && latest.nextInspectionDate <= today) {
      out.push({ id: `insp-${c.id}`, level: 'warn', code: 'inspectionDue', params: { crop: c.name, date: latest.nextInspectionDate }, link: `/crops/${c.id}` });
    }
  }

  const activeIds = new Set(cycles.filter((c) => c.status === 'active').map((c) => c.id));
  for (const a of activities) {
    if (!a.deletedAt && a.status === 'planned' && a.date < today && activeIds.has(a.cropCycleId)) {
      out.push({ id: `late-${a.id}`, level: 'info', code: 'overdueActivity', params: { type: a.type, date: a.date }, link: `/crops/${a.cropCycleId}` });
    }
  }

  return out.sort((a, b) => LEVEL_ORDER[a.level] - LEVEL_ORDER[b.level]);
}
