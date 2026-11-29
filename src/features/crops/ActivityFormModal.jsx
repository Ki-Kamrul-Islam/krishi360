import { useEffect, useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Button, Input, Modal, Select, Textarea, useToast } from '../../components/ui';
import { useI18n } from '../../i18n/I18nProvider';
import { useFarm } from '../farm/FarmProvider';
import { useCollection } from '../../hooks/useCollection';
import { activityRepo, cropCycleRepo, materialRepo, stockTxRepo } from '../../repositories/farmData';
import {
  ACTIVITY_STATUS, APPLICATION_METHODS, IRRIGATION_METHODS, KIND_FOR_TYPE, LIFECYCLE, PPE_ITEMS,
} from '../../config/farming';
import { saveActivity } from '../../services/activityService';
import { avgCostPaisa, balanceOf, checkOut, expiryStatus } from '../../services/stock';
import { phiSafeDate } from '../../services/alerts';
import { lineTotal, toPaisa } from '../../utils/money';
import { todayLocal } from '../../utils/dates';

const SPRAY_TYPES = ['pestManagement', 'diseaseManagement', 'weedManagement'];
const blank = (v) => v === '' || v === null || v === undefined;
const taka = (v) => (blank(v) ? 0 : toPaisa(v)); // NaN when invalid
const paisaToInput = (p) => (p ? String(p / 100) : '');

const EMPTY = {
  cycleId: '', type: LIFECYCLE[0], date: '', startTime: '', endTime: '', status: 'done', description: '', notes: '',
  extraCost: '', method: '', appliedBy: '', waterQty: '', durationMin: '', pump: '', electricity: '', diesel: '',
  result: '', nextDate: '', ppe: [], lines: [],
};

/**
 * Create/edit one activity. Works from a crop page (pass `cycle`) or from Fertilizer / Pesticide /
 * Seed / Irrigation pages (no `cycle`: the user picks the crop).
 */
export default function ActivityFormModal({ open, onClose, cycle, activity, presetType, presetMaterialId }) {
  const { t, fmt } = useI18n();
  const { farm } = useFarm();
  const toast = useToast();
  const cycles = useCollection(cropCycleRepo, farm.id);
  const materials = useCollection(materialRepo, farm.id);
  const stockTx = useCollection(stockTxRepo, farm.id);
  const activities = useCollection(activityRepo, farm.id);
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const ready = !!(cycles && materials && stockTx && activities);

  useEffect(() => {
    if (!open || !ready) return;
    setErrors({});
    if (activity) {
      const d = activity.details || {};
      setForm({
        ...EMPTY,
        cycleId: activity.cropCycleId, type: activity.type, date: activity.date, startTime: activity.startTime || '',
        endTime: activity.endTime || '', status: activity.status, description: activity.description || '', notes: activity.notes || '',
        // Old Phase 02 activities only had one total cost; keep it as "other cost".
        extraCost: paisaToInput(activity.extraCostPaisa ?? (activity.materials?.length ? 0 : activity.costPaisa)),
        method: d.method || '', appliedBy: d.appliedBy || '', waterQty: d.waterQtyL ?? '', durationMin: d.durationMin ?? '',
        pump: d.pump || '', electricity: paisaToInput(d.electricityPaisa), diesel: paisaToInput(d.dieselPaisa),
        result: d.result || '', nextDate: d.nextDate || '', ppe: d.ppe || [],
        lines: (activity.materials || []).map((l) => ({ materialId: l.materialId, quantity: String(l.quantity) })),
      });
    } else {
      const m = presetMaterialId ? materials.find((x) => x.id === presetMaterialId) : null;
      setForm({
        ...EMPTY,
        cycleId: cycle?.id || '',
        type: presetType || LIFECYCLE[0],
        date: todayLocal(),
        lines: m ? [{ materialId: m.id, quantity: '' }] : [],
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, ready, activity?.id, presetType, presetMaterialId]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const matById = useMemo(() => Object.fromEntries((materials || []).map((m) => [m.id, m])), [materials]);

  const pickable = (cycles || []).filter((c) => c.status === 'planned' || c.status === 'active');
  const theCycle = cycle || (cycles || []).find((c) => c.id === form.cycleId) || null;

  const isFert = form.type === 'fertilization';
  const isSpray = SPRAY_TYPES.includes(form.type);
  const isIrr = form.type === 'irrigation';
  const kind = KIND_FOR_TYPE[form.type];

  const setLine = (i, patch) => setForm((f) => ({ ...f, lines: f.lines.map((l, j) => (j === i ? { ...l, ...patch } : l)) }));
  const addLine = () => setForm((f) => ({ ...f, lines: [...f.lines, { materialId: '', quantity: '' }] }));
  const removeLine = (i) => setForm((f) => ({ ...f, lines: f.lines.filter((_, j) => j !== i) }));
  const togglePpe = (item) =>
    setForm((f) => ({ ...f, ppe: f.ppe.includes(item) ? f.ppe.filter((x) => x !== item) : [...f.ppe, item] }));

  // Cost preview: materials at average purchase price + other costs.
  const lineCost = (l) => {
    const q = Number(l.quantity);
    return l.materialId && q > 0 ? lineTotal(avgCostPaisa(stockTx || [], l.materialId), q) : 0;
  };
  const otherPaisa = [form.extraCost, form.electricity, form.diesel].reduce((s, v) => s + (taka(v) || 0), 0);
  const totalPaisa = form.lines.reduce((s, l) => s + lineCost(l), 0) + otherPaisa;

  const safe = form.type === 'harvesting' && theCycle ? phiSafeDate(theCycle.id, (activities || []).filter((a) => a.id !== activity?.id)) : null;
  const phiWarn = safe && form.date && form.date < safe.date ? safe : null;

  function optionsFor(line) {
    return (materials || [])
      .filter((m) => !kind || m.kind === kind || m.id === line.materialId)
      .map((m) => ({ value: m.id, label: `${m.name} — ${fmt.number(balanceOf(stockTx || [], m.id), { maximumFractionDigits: 3 })} ${t(`munit.${m.unit}`)}` }));
  }

  async function submit(e) {
    e.preventDefault();
    const errs = {};
    if (!theCycle) errs.cycleId = t('common.required');
    if (!form.date) errs.date = t('activity.err.date');
    for (const k of ['extraCost', 'electricity', 'diesel']) {
      const v = taka(form[k]);
      if (Number.isNaN(v) || v < 0) errs[k] = t('common.invalidNonNegative');
    }
    for (const k of ['waterQty', 'durationMin']) {
      if (!blank(form[k]) && !(Number(form[k]) >= 0)) errs[k] = t('common.invalidNonNegative');
    }

    const seen = new Set();
    const lines = [];
    for (const l of form.lines) {
      const m = matById[l.materialId];
      const q = Number(l.quantity);
      if (!m) errs.lines = t('activity.err.pickMaterial');
      else if (!(q > 0)) errs.lines = t('common.invalidNumber');
      else if (seen.has(m.id)) errs.lines = t('activity.err.duplicateMaterial', { name: m.name });
      else {
        seen.add(m.id);
        if (form.status === 'done') {
          const short = checkOut(stockTx || [], m.id, q, activity?.id);
          if (short) errs.lines = t('activity.err.insufficient', { name: m.name, available: fmt.number(short.available, { maximumFractionDigits: 3 }), unit: t(`munit.${m.unit}`) });
          else if (m.kind === 'pesticide' && expiryStatus(m.expiryDate, form.date) === 'expired') errs.lines = t('activity.err.expiredPesticide', { name: m.name });
        }
        lines.push({ material: m, quantity: q });
      }
    }
    setErrors(errs);
    if (Object.keys(errs).length) return;

    const extraCostPaisa = otherPaisa;
    const data = {
      type: form.type, date: form.date, startTime: form.startTime, endTime: form.endTime, status: form.status,
      description: form.description.trim(), notes: form.notes.trim(), extraCostPaisa,
      details: {
        method: form.method, appliedBy: form.appliedBy.trim(), pump: form.pump.trim(), result: form.result.trim(),
        nextDate: form.nextDate, ppe: isSpray ? form.ppe : [],
        waterQtyL: blank(form.waterQty) ? null : Number(form.waterQty),
        durationMin: blank(form.durationMin) ? null : Number(form.durationMin),
        electricityPaisa: taka(form.electricity) || 0, dieselPaisa: taka(form.diesel) || 0,
      },
    };

    setBusy(true);
    try {
      await saveActivity({ cycle: theCycle, existing: activity, data, lines, ctx: { farmId: farm.id } });
      toast(t('common.saved'));
      onClose();
    } catch (err) {
      const msg = err.code ? t(`activity.err.${err.code}`, { ...err.params, available: fmt.number(err.params?.available ?? 0, { maximumFractionDigits: 3 }) }) : t('common.saveFailed');
      toast(msg, 'error');
    } finally {
      setBusy(false);
    }
  }

  const methodOptions = (isIrr ? IRRIGATION_METHODS : APPLICATION_METHODS).map((m) => ({ value: m, label: t(`method.${m}`) }));

  return (
    <Modal open={open} onClose={onClose} size="lg" title={activity ? t('activity.edit') : t('activity.add')}>
      {!ready ? null : (
        <form onSubmit={submit} className="space-y-3" noValidate>
          {!cycle && (
            <Select
              label={t('activity.crop')} value={form.cycleId} onChange={set('cycleId')} error={errors.cycleId} disabled={!!activity}
              options={[{ value: '', label: '—' }, ...(activity ? (cycles || []) : pickable).map((c) => ({ value: c.id, label: `${c.name} (${c.code})` }))]}
            />
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <Select label={t('activity.type')} value={form.type} onChange={set('type')} options={LIFECYCLE.map((s) => ({ value: s, label: t(`activity.type.${s}`) }))} />
            <Select label={t('common.status')} value={form.status} onChange={set('status')} options={ACTIVITY_STATUS.map((s) => ({ value: s, label: t(`activity.status.${s}`) }))} />
            <Input label={t('common.date')} type="date" value={form.date} onChange={set('date')} error={errors.date} />
            <div className="grid grid-cols-2 gap-3">
              <Input label={t('activity.start')} type="time" value={form.startTime} onChange={set('startTime')} />
              <Input label={t('activity.end')} type="time" value={form.endTime} onChange={set('endTime')} />
            </div>
          </div>

          {phiWarn && (
            <p className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-600">
              {t('activity.phiWarning', { product: phiWarn.product, date: fmt.day(phiWarn.date) })}
            </p>
          )}

          {(isFert || isSpray || isIrr) && (
            <div className="grid gap-3 sm:grid-cols-2">
              <Select label={t('activity.method')} value={form.method} onChange={set('method')} options={[{ value: '', label: '—' }, ...methodOptions]} />
              {(isFert || isSpray) && <Input label={t('activity.appliedBy')} value={form.appliedBy} onChange={set('appliedBy')} />}
              {(isSpray || isIrr) && <Input label={isIrr ? t('activity.waterIrrigation') : t('activity.waterSpray')} type="number" step="any" min="0" value={form.waterQty} onChange={set('waterQty')} error={errors.waterQty} />}
              {isIrr && <Input label={t('activity.duration')} type="number" step="any" min="0" value={form.durationMin} onChange={set('durationMin')} error={errors.durationMin} />}
              {isIrr && <Input label={t('activity.pump')} value={form.pump} onChange={set('pump')} />}
              {isIrr && <Input label={t('activity.electricity')} type="number" step="any" min="0" value={form.electricity} onChange={set('electricity')} error={errors.electricity} />}
              {isIrr && <Input label={t('activity.diesel')} type="number" step="any" min="0" value={form.diesel} onChange={set('diesel')} error={errors.diesel} />}
              {isSpray && <Input label={t('activity.result')} value={form.result} onChange={set('result')} />}
              <Input label={isSpray ? t('activity.nextInspection') : t('activity.nextPlanned')} type="date" value={form.nextDate} onChange={set('nextDate')} />
            </div>
          )}

          {isSpray && (
            <fieldset className="rounded-lg border border-line p-3">
              <legend className="px-1 text-sm font-medium">{t('activity.ppe')}</legend>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
                {PPE_ITEMS.map((p) => (
                  <label key={p} className="flex items-center gap-2">
                    <input type="checkbox" checked={form.ppe.includes(p)} onChange={() => togglePpe(p)} className="h-4 w-4 accent-[rgb(var(--c-primary))]" />
                    {t(`ppe.${p}`)}
                  </label>
                ))}
              </div>
            </fieldset>
          )}

          <fieldset className="rounded-lg border border-line p-3">
            <legend className="px-1 text-sm font-medium">{t('activity.materials')}</legend>
            {form.lines.length === 0 && <p className="mb-2 text-sm text-muted">{t('activity.noMaterials')}</p>}
            <div className="space-y-3">
              {form.lines.map((l, i) => {
                const m = matById[l.materialId];
                return (
                  <div key={i} className="space-y-1">
                    <div className="grid grid-cols-[1fr_7rem_auto] items-end gap-2">
                      <Select
                        label={i === 0 ? t('activity.material') : undefined} value={l.materialId}
                        onChange={(e) => setLine(i, { materialId: e.target.value })}
                        options={[{ value: '', label: '—' }, ...optionsFor(l)]}
                      />
                      <Input
                        label={i === 0 ? `${t('activity.quantity')}${m ? ` (${t(`munit.${m.unit}`)})` : ''}` : undefined}
                        type="number" step="any" min="0" value={l.quantity} onChange={(e) => setLine(i, { quantity: e.target.value })}
                      />
                      <Button variant="outline" size="icon" aria-label={t('common.delete')} onClick={() => removeLine(i)}><Trash2 size={16} /></Button>
                    </div>
                    {m?.kind === 'pesticide' && (
                      <p className="text-xs text-muted">
                        {t('pesticide.labelInfo', { phi: m.phiDays || 0, rei: m.reiHours || 0, expiry: m.expiryDate ? fmt.day(m.expiryDate) : '—' })}
                        {m.safetyInstructions ? ` · ${m.safetyInstructions}` : ''}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
            {errors.lines && <p className="mt-2 text-xs text-red-600">{errors.lines}</p>}
            <Button variant="outline" size="sm" className="mt-3" onClick={addLine}><Plus size={14} />{t('activity.addMaterial')}</Button>
          </fieldset>

          <Input label={t('activity.otherCost')} type="number" step="any" min="0" value={form.extraCost} onChange={set('extraCost')} error={errors.extraCost} hint={t('activity.costHint')} />
          <p className="text-sm">{t('activity.totalCostPreview')}: <span className="font-semibold">{fmt.money(totalPaisa)}</span></p>

          <Input label={t('activity.description')} value={form.description} onChange={set('description')} />
          <Textarea label={t('common.notes')} value={form.notes} onChange={set('notes')} />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={onClose}>{t('common.cancel')}</Button>
            <Button type="submit" disabled={busy}>{t('common.save')}</Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
