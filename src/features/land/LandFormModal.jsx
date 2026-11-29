import { useEffect, useState } from 'react';
import { Button, Input, Modal, Select, Textarea, useToast } from '../../components/ui';
import { useI18n } from '../../i18n/I18nProvider';
import { useFarm } from '../farm/FarmProvider';
import { useArea } from '../../hooks/useArea';
import { useCollection } from '../../hooks/useCollection';
import { landRepo, plotRepo, nextCode } from '../../repositories/farmData';
import { OWNERSHIP, SOIL_TYPES } from '../../config/farming';
import { AREA_UNITS } from '../../utils/units';
import { plotsTotal } from '../../services/allocation';

const EMPTY = {
  name: '', ownerName: '', district: '', upazila: '', union: '', village: '',
  totalArea: '', areaUnit: 'decimal', unusedArea: '', ownershipType: 'own', leaseInfo: '',
  soilType: 'loam', soilPh: '', irrigation: false, drainage: '', lat: '', lng: '', notes: '',
};

const isBlank = (v) => String(v).trim() === '';

export default function LandFormModal({ open, onClose, land }) {
  const { t } = useI18n();
  const { farm } = useFarm();
  const area = useArea();
  const toast = useToast();
  const plots = useCollection(plotRepo, farm.id);
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  // Load the form whenever it opens (new land or editing).
  useEffect(() => {
    if (!open) return;
    setErrors({});
    if (land) {
      const unit = land.displayUnit || area.defaultUnit;
      setForm({
        ...EMPTY,
        name: land.name, ownerName: land.ownerName || '', district: land.district || '',
        upazila: land.upazila || '', union: land.union || '', village: land.village || '',
        totalArea: area.forInput(land.totalAreaSqm, unit),
        areaUnit: unit,
        unusedArea: land.unusedAreaSqm ? area.forInput(land.unusedAreaSqm, unit) : '',
        ownershipType: land.ownershipType || 'own', leaseInfo: land.leaseInfo || '',
        soilType: land.soilType || 'loam', soilPh: land.soilPh ?? '', irrigation: !!land.irrigation,
        drainage: land.drainage || '', lat: land.lat ?? '', lng: land.lng ?? '', notes: land.notes || '',
      });
    } else {
      setForm({ ...EMPTY, areaUnit: area.defaultUnit, district: farm.district || '', upazila: farm.upazila || '', village: farm.village || '' });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, land?.id]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  async function submit(e) {
    e.preventDefault();
    const errs = {};
    const name = form.name.trim();
    const total = Number(form.totalArea);
    const unused = isBlank(form.unusedArea) ? 0 : Number(form.unusedArea);

    if (!name) errs.name = t('common.required');
    if (!(total > 0)) errs.totalArea = t('land.err.area');
    if (!(unused >= 0)) errs.unusedArea = t('common.invalidNonNegative');
    else if (unused > total) errs.unusedArea = t('land.err.unused');
    if (!isBlank(form.soilPh) && !(Number(form.soilPh) >= 0 && Number(form.soilPh) <= 14)) errs.soilPh = t('land.err.ph');
    if (!isBlank(form.lat) && !(Math.abs(Number(form.lat)) <= 90)) errs.lat = t('land.err.lat');
    if (!isBlank(form.lng) && !(Math.abs(Number(form.lng)) <= 180)) errs.lng = t('land.err.lng');

    const totalAreaSqm = errs.totalArea ? 0 : area.toSqm(total, form.areaUnit);
    const unusedAreaSqm = errs.unusedArea ? 0 : area.toSqm(unused, form.areaUnit);

    // Cannot shrink the land below the plots already carved out of it.
    if (land && !errs.totalArea && !errs.unusedArea) {
      const used = plotsTotal((plots || []).filter((p) => p.landId === land.id));
      if (totalAreaSqm - unusedAreaSqm < used - 1e-6) {
        errs.totalArea = t('land.err.belowPlots', { area: area.format(used, form.areaUnit) });
      }
    }
    setErrors(errs);
    if (Object.keys(errs).length) return;

    const data = {
      name, ownerName: form.ownerName.trim(), district: form.district.trim(), upazila: form.upazila.trim(),
      union: form.union.trim(), village: form.village.trim(),
      totalAreaSqm, unusedAreaSqm, displayUnit: form.areaUnit,
      ownershipType: form.ownershipType, leaseInfo: form.ownershipType === 'own' ? '' : form.leaseInfo.trim(),
      soilType: form.soilType, soilPh: isBlank(form.soilPh) ? null : Number(form.soilPh),
      irrigation: form.irrigation, drainage: form.drainage.trim(),
      lat: isBlank(form.lat) ? null : Number(form.lat), lng: isBlank(form.lng) ? null : Number(form.lng),
      notes: form.notes.trim(),
    };

    setBusy(true);
    try {
      const ctx = { farmId: farm.id };
      if (land) await landRepo.update(land.id, data, ctx);
      else await landRepo.create({ ...data, farmId: farm.id, code: await nextCode('lands', farm.id, 'L') }, ctx);
      toast(t('common.saved'));
      onClose();
    } catch {
      toast(t('common.saveFailed'), 'error');
    } finally {
      setBusy(false);
    }
  }

  const unitOptions = AREA_UNITS.map((u) => ({ value: u, label: t(`unit.${u}`) }));

  return (
    <Modal open={open} onClose={onClose} size="lg" title={land ? t('land.edit') : t('land.add')}>
      <form onSubmit={submit} className="space-y-3" noValidate>
        <div className="grid gap-3 sm:grid-cols-2">
          <Input label={t('land.name')} value={form.name} onChange={set('name')} error={errors.name} autoFocus />
          <Input label={t('land.owner')} value={form.ownerName} onChange={set('ownerName')} />
          <Input label={t('farmSetup.district')} value={form.district} onChange={set('district')} />
          <Input label={t('farmSetup.upazila')} value={form.upazila} onChange={set('upazila')} />
          <Input label={t('land.union')} value={form.union} onChange={set('union')} />
          <Input label={t('farmSetup.village')} value={form.village} onChange={set('village')} />
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <Input label={t('land.totalArea')} type="number" step="any" min="0" value={form.totalArea} onChange={set('totalArea')} error={errors.totalArea} />
          <Select label={t('land.areaUnit')} value={form.areaUnit} onChange={set('areaUnit')} options={unitOptions} />
          <Input label={t('land.unusedArea')} type="number" step="any" min="0" value={form.unusedArea} onChange={set('unusedArea')} error={errors.unusedArea} hint={t('land.unusedHint')} />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <Select label={t('land.ownership')} value={form.ownershipType} onChange={set('ownershipType')} options={OWNERSHIP.map((o) => ({ value: o, label: t(`land.ownership.${o}`) }))} />
          {form.ownershipType !== 'own' && <Input label={t('land.leaseInfo')} value={form.leaseInfo} onChange={set('leaseInfo')} />}
          <Select label={t('land.soilType')} value={form.soilType} onChange={set('soilType')} options={SOIL_TYPES.map((s) => ({ value: s, label: t(`soil.${s}`) }))} />
          <Input label={t('land.soilPh')} type="number" step="0.1" min="0" max="14" value={form.soilPh} onChange={set('soilPh')} error={errors.soilPh} hint={t('common.optional')} />
          <Input label={t('land.lat')} type="number" step="any" value={form.lat} onChange={set('lat')} error={errors.lat} hint={t('common.optional')} />
          <Input label={t('land.lng')} type="number" step="any" value={form.lng} onChange={set('lng')} error={errors.lng} hint={t('common.optional')} />
        </div>

        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={form.irrigation} onChange={set('irrigation')} className="h-4 w-4 accent-[rgb(var(--c-primary))]" />
          {t('land.irrigation')}
        </label>
        <Input label={t('land.drainage')} value={form.drainage} onChange={set('drainage')} />
        <Textarea label={t('common.notes')} value={form.notes} onChange={set('notes')} />

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={onClose}>{t('common.cancel')}</Button>
          <Button type="submit" disabled={busy}>{t('common.save')}</Button>
        </div>
      </form>
    </Modal>
  );
}
