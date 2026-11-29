import { useState } from 'react';
import { Button, Card, Input, PageHeader, Select, useToast } from '../../components/ui';
import { useI18n } from '../../i18n/I18nProvider';
import { useFarm } from '../farm/FarmProvider';
import { AREA_UNITS, DEFAULT_UNIT_FACTORS } from '../../utils/units';

const AREA_EDITABLE = ['decimal', 'katha', 'bigha', 'acre', 'hectare'];
const WEIGHT_EDITABLE = ['maund', 'quintal', 'ton'];

export default function FarmSettingsPage() {
  const { t } = useI18n();
  const { farm, updateFarm } = useFarm();
  const toast = useToast();

  const [form, setForm] = useState({
    name: farm.name || '',
    ownerName: farm.ownerName || '',
    district: farm.district || '',
    upazila: farm.upazila || '',
    village: farm.village || '',
  });
  const [factors, setFactors] = useState(farm.unitFactors || DEFAULT_UNIT_FACTORS);
  const [areaUnit, setAreaUnit] = useState(farm.areaUnit || 'decimal');
  const [errors, setErrors] = useState({});

  const setField = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const setFactor = (group, unit) => (e) =>
    setFactors((f) => ({ ...f, [group]: { ...f[group], [unit]: e.target.value } }));

  async function save(e) {
    e.preventDefault();
    const errs = {};
    if (!form.name.trim()) errs.name = t('common.required');

    const clean = { area: { ...factors.area }, weight: { ...factors.weight } };
    for (const [group, units] of [['area', AREA_EDITABLE], ['weight', WEIGHT_EDITABLE]]) {
      for (const u of units) {
        const n = Number(clean[group][u]);
        if (!(n > 0)) errs[`${group}.${u}`] = t('common.invalidNumber');
        clean[group][u] = n;
      }
    }
    setErrors(errs);
    if (Object.keys(errs).length) return;

    try {
      await updateFarm({ ...form, name: form.name.trim(), unitFactors: clean, areaUnit });
      toast(t('common.saved'));
    } catch {
      toast('Error', 'error');
    }
  }

  return (
    <form onSubmit={save} className="max-w-3xl space-y-5" noValidate>
      <PageHeader title={t('fs.title')} actions={<Button type="submit">{t('common.save')}</Button>} />

      <Card title={t('fs.details')}>
        <div className="grid gap-3 sm:grid-cols-2">
          <Input label={t('farmSetup.name')} value={form.name} onChange={setField('name')} error={errors.name} />
          <Input label={t('farmSetup.owner')} value={form.ownerName} onChange={setField('ownerName')} />
          <Input label={t('farmSetup.district')} value={form.district} onChange={setField('district')} />
          <Input label={t('farmSetup.upazila')} value={form.upazila} onChange={setField('upazila')} />
          <Input label={t('farmSetup.village')} value={form.village} onChange={setField('village')} />
        </div>
      </Card>

      <Card
        title={t('fs.units')}
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setFactors(DEFAULT_UNIT_FACTORS);
              setErrors({});
            }}
          >
            {t('fs.resetUnits')}
          </Button>
        }
      >
        <p className="mb-3 text-sm text-muted">{t('fs.unitsNote')}</p>
        <div className="mb-3 max-w-xs">
          <Select
            label={t('farm.defaultAreaUnit')}
            value={areaUnit}
            onChange={(e) => setAreaUnit(e.target.value)}
            options={AREA_UNITS.map((u) => ({ value: u, label: t(`unit.${u}`) }))}
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {AREA_EDITABLE.map((u) => (
            <Input
              key={u}
              type="number"
              step="any"
              min="0"
              label={`${t(`unit.${u}`)} — ${t('fs.perSqm')}`}
              value={factors.area[u]}
              onChange={setFactor('area', u)}
              error={errors[`area.${u}`]}
            />
          ))}
          {WEIGHT_EDITABLE.map((u) => (
            <Input
              key={u}
              type="number"
              step="any"
              min="0"
              label={`${t(`unit.${u}`)} — ${t('fs.perKg')}`}
              value={factors.weight[u]}
              onChange={setFactor('weight', u)}
              error={errors[`weight.${u}`]}
            />
          ))}
        </div>
      </Card>
    </form>
  );
}
