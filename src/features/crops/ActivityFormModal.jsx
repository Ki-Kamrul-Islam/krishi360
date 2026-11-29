import { useEffect, useState } from 'react';
import { Button, Input, Modal, Select, Textarea, useToast } from '../../components/ui';
import { useI18n } from '../../i18n/I18nProvider';
import { activityRepo } from '../../repositories/farmData';
import { ACTIVITY_STATUS, LIFECYCLE } from '../../config/farming';
import { toPaisa } from '../../utils/money';
import { todayLocal } from '../../utils/dates';

/** Create/edit one activity of a crop cycle. `presetType` pre-selects a lifecycle stage. */
export default function ActivityFormModal({ open, onClose, cycle, activity, presetType }) {
  const { t } = useI18n();
  const toast = useToast();
  const [form, setForm] = useState({});
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setForm(
      activity
        ? {
            type: activity.type, date: activity.date, startTime: activity.startTime || '', endTime: activity.endTime || '',
            status: activity.status, cost: activity.costPaisa ? String(activity.costPaisa / 100) : '',
            description: activity.description || '', notes: activity.notes || '',
          }
        : { type: presetType || LIFECYCLE[0], date: todayLocal(), startTime: '', endTime: '', status: 'done', cost: '', description: '', notes: '' },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, activity?.id, presetType]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    const errs = {};
    if (!form.date) errs.date = t('activity.err.date');
    const costPaisa = form.cost === '' ? 0 : toPaisa(form.cost);
    if (Number.isNaN(costPaisa) || costPaisa < 0) errs.cost = t('common.invalidNonNegative');
    setErrors(errs);
    if (Object.keys(errs).length) return;

    const data = {
      type: form.type, date: form.date, startTime: form.startTime, endTime: form.endTime,
      status: form.status, costPaisa, description: form.description.trim(), notes: form.notes.trim(),
    };
    setBusy(true);
    try {
      const ctx = { farmId: cycle.farmId };
      if (activity) await activityRepo.update(activity.id, data, ctx);
      else {
        await activityRepo.create(
          { ...data, farmId: cycle.farmId, cropCycleId: cycle.id, landId: cycle.landId, plotId: cycle.plotId },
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
    <Modal open={open} onClose={onClose} title={activity ? t('activity.edit') : t('activity.add')}>
      <form onSubmit={submit} className="space-y-3" noValidate>
        <Select label={t('activity.type')} value={form.type || ''} onChange={set('type')} options={LIFECYCLE.map((s) => ({ value: s, label: t(`activity.type.${s}`) }))} />
        <div className="grid gap-3 sm:grid-cols-2">
          <Input label={t('common.date')} type="date" value={form.date || ''} onChange={set('date')} error={errors.date} />
          <Select label={t('common.status')} value={form.status || 'done'} onChange={set('status')} options={ACTIVITY_STATUS.map((s) => ({ value: s, label: t(`activity.status.${s}`) }))} />
          <Input label="Start" type="time" value={form.startTime || ''} onChange={set('startTime')} hint={t('common.optional')} />
          <Input label="End" type="time" value={form.endTime || ''} onChange={set('endTime')} hint={t('common.optional')} />
        </div>
        <Input label={t('activity.cost')} type="number" step="any" min="0" value={form.cost || ''} onChange={set('cost')} error={errors.cost} hint={t('activity.costHint')} />
        <Input label={t('activity.description')} value={form.description || ''} onChange={set('description')} />
        <Textarea label={t('common.notes')} value={form.notes || ''} onChange={set('notes')} />
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={onClose}>{t('common.cancel')}</Button>
          <Button type="submit" disabled={busy}>{t('common.save')}</Button>
        </div>
      </form>
    </Modal>
  );
}
