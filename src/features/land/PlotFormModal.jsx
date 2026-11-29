import { useEffect, useState } from 'react';
import { Button, Input, Modal, Textarea, useToast } from '../../components/ui';
import { useI18n } from '../../i18n/I18nProvider';
import { useArea } from '../../hooks/useArea';
import { plotRepo } from '../../repositories/farmData';
import { landFreeForPlots, validatePlot } from '../../services/allocation';

/** Create or edit a plot. `plots` = all plots of this land (to check the remaining area). */
export default function PlotFormModal({ open, onClose, land, plots, plot }) {
  const { t } = useI18n();
  const area = useArea();
  const toast = useToast();
  const unit = land.displayUnit || area.defaultUnit;
  const [form, setForm] = useState({ name: '', area: '', notes: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setForm(plot ? { name: plot.name, area: area.forInput(plot.areaSqm, unit), notes: plot.notes || '' } : { name: '', area: '', notes: '' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, plot?.id]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const free = landFreeForPlots(land, plots) + (plot ? plot.areaSqm : 0);

  async function submit(e) {
    e.preventDefault();
    const errs = {};
    const value = Number(form.area);
    if (!form.name.trim()) errs.name = t('common.required');
    if (!(value > 0)) errs.area = t('land.err.area');
    const areaSqm = value > 0 ? area.toSqm(value, unit) : 0;
    if (!errs.area && validatePlot(land, plots, { id: plot?.id, areaSqm })) {
      errs.area = t('plot.err.exceeds', { area: area.format(free, unit) });
    }
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setBusy(true);
    try {
      const data = { name: form.name.trim(), areaSqm, notes: form.notes.trim() };
      const ctx = { farmId: land.farmId };
      if (plot) await plotRepo.update(plot.id, data, ctx);
      else await plotRepo.create({ ...data, farmId: land.farmId, landId: land.id }, ctx);
      toast(t('common.saved'));
      onClose();
    } catch {
      toast(t('common.saveFailed'), 'error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title={plot ? t('plot.edit') : t('plot.add')}>
      <form onSubmit={submit} className="space-y-3" noValidate>
        <Input label={t('plot.name')} value={form.name} onChange={set('name')} error={errors.name} autoFocus />
        <Input
          label={`${t('plot.area')} (${t(`unit.${unit}`)})`}
          type="number" step="any" min="0"
          value={form.area} onChange={set('area')} error={errors.area}
          hint={t('plot.remaining', { area: area.format(free, unit) })}
        />
        <Textarea label={t('common.notes')} value={form.notes} onChange={set('notes')} />
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={onClose}>{t('common.cancel')}</Button>
          <Button type="submit" disabled={busy}>{t('common.save')}</Button>
        </div>
      </form>
    </Modal>
  );
}
