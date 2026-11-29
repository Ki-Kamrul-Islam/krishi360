import { useEffect, useState } from 'react';
import { Button, Input, Modal, Select, Textarea, useToast } from '../../components/ui';
import { useI18n } from '../../i18n/I18nProvider';
import { useFarm } from '../farm/FarmProvider';
import { db } from '../../db/db';
import { useCollection } from '../../hooks/useCollection';
import { landRepo, soilTestRepo } from '../../repositories/farmData';
import { SOIL_TYPES } from '../../config/farming';
import { todayLocal } from '../../utils/dates';

const blank = (v) => v === '' || v === null || v === undefined;
const FIELDS = [
  // key, label key, max (null = no upper limit)
  ['ph', 'soil.ph', 14],
  ['nitrogen', 'soil.nitrogen', null],
  ['phosphorus', 'soil.phosphorus', null],
  ['potassium', 'soil.potassium', null],
  ['organicMatter', 'soil.organicMatter', 100],
  ['moisture', 'soil.moisture', 100],
];

export default function SoilTestModal({ open, onClose, test, presetLandId }) {
  const { t } = useI18n();
  const { farm } = useFarm();
  const toast = useToast();
  const lands = useCollection(landRepo, farm.id);
  const [form, setForm] = useState({});
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open || !lands) return;
    setErrors({});
    const base = { landId: presetLandId || lands[0]?.id || '', date: todayLocal(), soilType: 'loam', ph: '', nitrogen: '', phosphorus: '', potassium: '', organicMatter: '', moisture: '', plan: '', notes: '' };
    setForm(test ? { ...base, ...Object.fromEntries(Object.entries(test).map(([k, v]) => [k, v ?? ''])) } : base);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, !!lands, test?.id]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    const errs = {};
    if (!form.landId) errs.landId = t('common.required');
    if (!form.date) errs.date = t('common.required');
    for (const [k, , max] of FIELDS) {
      if (blank(form[k])) continue;
      const v = Number(form[k]);
      if (!(v >= 0) || (max != null && v > max)) errs[k] = max != null ? t('material.err.range', { max }) : t('common.invalidNonNegative');
    }
    setErrors(errs);
    if (Object.keys(errs).length) return;

    const data = {
      landId: form.landId, date: form.date, soilType: form.soilType, plan: form.plan.trim(), notes: form.notes.trim(),
      ...Object.fromEntries(FIELDS.map(([k]) => [k, blank(form[k]) ? null : Number(form[k])])),
    };
    setBusy(true);
    try {
      const ctx = { farmId: farm.id };
      await db.transaction('rw', db.soilTests, db.lands, db.outbox, db.auditLogs, async () => {
        const saved = test ? await soilTestRepo.update(test.id, data, ctx) : await soilTestRepo.create({ ...data, farmId: farm.id }, ctx);
        // Keep the land profile in step with its newest test (no double entry).
        const newer = (await db.soilTests.where('landId').equals(saved.landId).toArray()).some((x) => !x.deletedAt && x.id !== saved.id && x.date > saved.date);
        const land = lands.find((l) => l.id === saved.landId);
        if (land && !newer && saved.ph != null) {
          await landRepo.update(land.id, { soilPh: saved.ph, soilType: saved.soilType }, ctx);
        }
      });
      toast(t('common.saved'));
      onClose();
    } catch {
      toast(t('common.saveFailed'), 'error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} size="lg" title={test ? t('soil.edit') : t('soil.add')}>
      <form onSubmit={submit} className="space-y-3" noValidate>
        <div className="grid gap-3 sm:grid-cols-3">
          <Select label={t('crop.land')} value={form.landId || ''} onChange={set('landId')} error={errors.landId} options={(lands || []).map((l) => ({ value: l.id, label: l.name }))} />
          <Input label={t('common.date')} type="date" value={form.date || ''} onChange={set('date')} error={errors.date} />
          <Select label={t('land.soilType')} value={form.soilType || 'loam'} onChange={set('soilType')} options={SOIL_TYPES.map((s) => ({ value: s, label: t(`soil.${s}`) }))} />
        </div>
        <p className="text-xs text-muted">{t('soil.unitsNote')}</p>
        <div className="grid gap-3 sm:grid-cols-3">
          {FIELDS.map(([k, label, max]) => (
            <Input key={k} label={t(label)} type="number" step="any" min="0" max={max ?? undefined} value={form[k] ?? ''} onChange={set(k)} error={errors[k]} />
          ))}
        </div>
        <Textarea label={t('soil.plan')} value={form.plan || ''} onChange={set('plan')} />
        <Textarea label={t('common.notes')} value={form.notes || ''} onChange={set('notes')} />
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={onClose}>{t('common.cancel')}</Button>
          <Button type="submit" disabled={busy}>{t('common.save')}</Button>
        </div>
      </form>
    </Modal>
  );
}
