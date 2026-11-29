import { useEffect, useMemo, useState } from 'react';
import { Button, Input, Modal, Select, Textarea, useToast } from '../../components/ui';
import { useI18n } from '../../i18n/I18nProvider';
import { useFarm } from '../farm/FarmProvider';
import { useArea } from '../../hooks/useArea';
import { useCollection } from '../../hooks/useCollection';
import { cropCycleRepo, landRepo, nextCode, plotRepo } from '../../repositories/farmData';
import { CROP_CATEGORIES, SEASONS } from '../../config/farming';
import { plotFreeFor, plotUsedBy, validateCycle } from '../../services/allocation';

const EMPTY = {
  name: '', category: 'cereal', variety: '', landId: '', plotId: '', season: 'rabi', area: '',
  plantingDate: '', sowingDate: '', expectedHarvestDate: '', actualHarvestDate: '',
  expectedProduction: '', intercrop: false, notes: '',
};

export default function CropFormModal({ open, onClose, cycle, presetLandId }) {
  const { t } = useI18n();
  const { farm } = useFarm();
  const area = useArea();
  const toast = useToast();
  const lands = useCollection(landRepo, farm.id);
  const plots = useCollection(plotRepo, farm.id);
  const cycles = useCollection(cropCycleRepo, farm.id);
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const landPlots = useMemo(() => (plots || []).filter((p) => p.landId === form.landId), [plots, form.landId]);
  const plot = landPlots.find((p) => p.id === form.plotId);
  const land = (lands || []).find((l) => l.id === form.landId);
  const unit = land?.displayUnit || area.defaultUnit;

  useEffect(() => {
    if (!open || !lands) return;
    setErrors({});
    if (cycle) {
      const l = lands.find((x) => x.id === cycle.landId);
      const u = l?.displayUnit || area.defaultUnit;
      setForm({
        ...EMPTY,
        name: cycle.name, category: cycle.category || 'other', variety: cycle.variety || '',
        landId: cycle.landId, plotId: cycle.plotId, season: cycle.season || 'rabi',
        area: area.forInput(cycle.cultivatedAreaSqm, u),
        plantingDate: cycle.plantingDate || '', sowingDate: cycle.sowingDate || '',
        expectedHarvestDate: cycle.expectedHarvestDate || '', actualHarvestDate: cycle.actualHarvestDate || '',
        expectedProduction: cycle.expectedProductionKg ?? '', intercrop: !!cycle.intercrop, notes: cycle.notes || '',
      });
    } else {
      setForm({ ...EMPTY, landId: presetLandId || lands[0]?.id || '' });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, cycle?.id, !!lands]);

  // Pick the first plot automatically when the land changes.
  useEffect(() => {
    if (!open || cycle) return;
    if (!landPlots.some((p) => p.id === form.plotId)) {
      setForm((f) => ({ ...f, plotId: landPlots[0]?.id || '' }));
    }
  }, [open, cycle, landPlots, form.plotId]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  function candidate(areaSqm) {
    return {
      id: cycle?.id, plotId: form.plotId, status: cycle?.status || 'planned', intercrop: form.intercrop,
      cultivatedAreaSqm: areaSqm, plantingDate: form.plantingDate || form.sowingDate,
      expectedHarvestDate: form.expectedHarvestDate, actualHarvestDate: form.actualHarvestDate,
    };
  }

  async function submit(e) {
    e.preventDefault();
    const errs = {};
    const value = Number(form.area);
    if (!form.name.trim()) errs.name = t('common.required');
    if (!form.landId) errs.landId = t('common.required');
    if (!form.plotId) errs.plotId = form.landId ? t('crop.noPlotsOnLand') : t('common.required');
    if (!(value > 0)) errs.area = t('land.err.area');
    const harvest = form.actualHarvestDate || form.expectedHarvestDate;
    const start = form.plantingDate || form.sowingDate;
    if (start && harvest && harvest < start) errs.expectedHarvestDate = t('crop.err.dates');
    if (!isBlankNum(form.expectedProduction) && !(Number(form.expectedProduction) >= 0)) {
      errs.expectedProduction = t('common.invalidNonNegative');
    }

    const areaSqm = value > 0 ? area.toSqm(value, unit) : 0;
    if (!errs.area && !errs.plotId && plot) {
      const code = validateCycle(plot, cycles || [], candidate(areaSqm));
      if (code === 'cycleExceedsPlot') errs.area = t('crop.err.exceedsPlot', { area: area.format(plot.areaSqm, unit) });
      if (code === 'plotOverAllocated') {
        errs.area = t('crop.err.overAllocated', {
          used: area.format(plotUsedBy(cycles || [], candidate(areaSqm)), unit),
          free: area.format(plotFreeFor(plot, cycles || [], candidate(areaSqm)), unit),
        });
      }
    }
    setErrors(errs);
    if (Object.keys(errs).length) return;

    const data = {
      name: form.name.trim(), category: form.category, variety: form.variety.trim(),
      landId: form.landId, plotId: form.plotId, season: form.season, cultivatedAreaSqm: areaSqm,
      plantingDate: form.plantingDate, sowingDate: form.sowingDate,
      expectedHarvestDate: form.expectedHarvestDate, actualHarvestDate: form.actualHarvestDate,
      expectedProductionKg: isBlankNum(form.expectedProduction) ? null : Number(form.expectedProduction),
      intercrop: form.intercrop, notes: form.notes.trim(),
    };

    setBusy(true);
    try {
      const ctx = { farmId: farm.id };
      if (cycle) await cropCycleRepo.update(cycle.id, data, ctx);
      else {
        await cropCycleRepo.create(
          { ...data, farmId: farm.id, status: 'planned', code: await nextCode('cropCycles', farm.id, 'C') },
          ctx,
        );
      }
      toast(t('common.saved'));
      onClose();
    } catch {
      toast(t('common.saveFailed'), 'error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} size="lg" title={cycle ? t('crop.edit') : t('crop.add')}>
      <form onSubmit={submit} className="space-y-3" noValidate>
        <div className="grid gap-3 sm:grid-cols-2">
          <Input label={t('crop.name')} value={form.name} onChange={set('name')} error={errors.name} autoFocus />
          <Select label={t('crop.category')} value={form.category} onChange={set('category')} options={CROP_CATEGORIES.map((c) => ({ value: c, label: t(`crop.cat.${c}`) }))} />
          <Input label={t('crop.variety')} value={form.variety} onChange={set('variety')} hint={t('common.optional')} />
          <Select label={t('crop.season')} value={form.season} onChange={set('season')} options={SEASONS.map((s) => ({ value: s, label: t(`season.${s}`) }))} />
          <Select
            label={t('crop.land')} value={form.landId} onChange={set('landId')} error={errors.landId} disabled={!!cycle}
            options={(lands || []).map((l) => ({ value: l.id, label: `${l.name} (${l.code})` }))}
          />
          <Select
            label={t('crop.plot')} value={form.plotId} onChange={set('plotId')} error={errors.plotId} disabled={!!cycle}
            options={landPlots.length ? landPlots.map((p) => ({ value: p.id, label: p.name })) : [{ value: '', label: t('crop.noPlotsOnLand') }]}
          />
          <Input
            label={`${t('crop.area')} (${t(`unit.${unit}`)})`} type="number" step="any" min="0"
            value={form.area} onChange={set('area')} error={errors.area}
            hint={plot ? t('plot.remaining', { area: area.format(plotFreeFor(plot, cycles || [], candidate(0)), unit) }) : undefined}
          />
          <Input label={t('crop.expectedProduction')} type="number" step="any" min="0" value={form.expectedProduction} onChange={set('expectedProduction')} error={errors.expectedProduction} hint={t('common.optional')} />
          <Input label={t('crop.plantingDate')} type="date" value={form.plantingDate} onChange={set('plantingDate')} />
          <Input label={t('crop.sowingDate')} type="date" value={form.sowingDate} onChange={set('sowingDate')} />
          <Input label={t('crop.expectedHarvest')} type="date" value={form.expectedHarvestDate} onChange={set('expectedHarvestDate')} error={errors.expectedHarvestDate} />
          <Input label={t('crop.actualHarvest')} type="date" value={form.actualHarvestDate} onChange={set('actualHarvestDate')} />
        </div>

        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" checked={form.intercrop} onChange={set('intercrop')} className="mt-0.5 h-4 w-4 accent-[rgb(var(--c-primary))]" />
          <span>
            {t('crop.intercrop')}
            <span className="block text-xs text-muted">{t('crop.intercropHint')}</span>
          </span>
        </label>
        <Textarea label={t('common.notes')} value={form.notes} onChange={set('notes')} />

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={onClose}>{t('common.cancel')}</Button>
          <Button type="submit" disabled={busy}>{t('common.save')}</Button>
        </div>
      </form>
    </Modal>
  );
}

const isBlankNum = (v) => v === '' || v === null || v === undefined;
