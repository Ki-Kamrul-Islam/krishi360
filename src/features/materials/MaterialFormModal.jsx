import { useEffect, useState } from 'react';
import { Button, Input, Modal, Select, Textarea, useToast } from '../../components/ui';
import { useI18n } from '../../i18n/I18nProvider';
import { useFarm } from '../farm/FarmProvider';
import { db } from '../../db/db';
import { materialRepo, stockTxRepo } from '../../repositories/farmData';
import { FERTILIZER_SUGGEST, FERTILIZER_TYPES, MATERIAL_UNITS, PESTICIDE_CATEGORIES } from '../../config/farming';
import { toPaisa } from '../../utils/money';
import { todayLocal } from '../../utils/dates';

const blank = (v) => v === '' || v === null || v === undefined;

const EMPTY = {
  name: '', brand: '', unit: 'kg', supplier: '', reorderLevel: '', expiryDate: '', notes: '',
  variety: '', manufacturer: '', germinationRate: '',
  fertilizerType: 'chemical',
  activeIngredient: '', category: 'insecticide', targets: '', phiDays: '', reiHours: '', safetyInstructions: '',
  openQty: '', openPrice: '', openDate: todayLocal(),
};

export default function MaterialFormModal({ open, onClose, kind, material }) {
  const { t } = useI18n();
  const { farm } = useFarm();
  const toast = useToast();
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setForm(
      material
        ? {
            ...EMPTY, ...material,
            reorderLevel: material.reorderLevel || '', germinationRate: material.germinationRate ?? '',
            phiDays: material.phiDays ?? '', reiHours: material.reiHours ?? '', expiryDate: material.expiryDate || '',
          }
        : { ...EMPTY, unit: kind === 'pesticide' ? 'l' : 'kg', openDate: todayLocal() },
    );
  }, [open, material, kind]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    const errs = {};
    if (!form.name.trim()) errs.name = t('common.required');
    const num = (k, max) => {
      if (blank(form[k])) return;
      const v = Number(form[k]);
      if (!(v >= 0) || (max && v > max)) errs[k] = max ? t('material.err.range', { max }) : t('common.invalidNonNegative');
    };
    num('reorderLevel'); num('germinationRate', 100); num('phiDays'); num('reiHours');
    const qty = blank(form.openQty) ? 0 : Number(form.openQty);
    const price = blank(form.openPrice) ? 0 : toPaisa(form.openPrice);
    if (!material) {
      if (!(qty >= 0)) errs.openQty = t('common.invalidNonNegative');
      if (Number.isNaN(price) || price < 0) errs.openPrice = t('common.invalidNonNegative');
    }
    setErrors(errs);
    if (Object.keys(errs).length) return;

    const data = {
      kind, name: form.name.trim(), brand: form.brand.trim(), unit: form.unit, supplier: form.supplier.trim(),
      reorderLevel: blank(form.reorderLevel) ? 0 : Number(form.reorderLevel), expiryDate: form.expiryDate,
      notes: form.notes.trim(),
      ...(kind === 'seed' && {
        variety: form.variety.trim(), manufacturer: form.manufacturer.trim(),
        germinationRate: blank(form.germinationRate) ? null : Number(form.germinationRate),
      }),
      ...(kind === 'fertilizer' && { fertilizerType: form.fertilizerType }),
      ...(kind === 'pesticide' && {
        activeIngredient: form.activeIngredient.trim(), category: form.category, targets: form.targets.trim(),
        phiDays: blank(form.phiDays) ? 0 : Number(form.phiDays), reiHours: blank(form.reiHours) ? 0 : Number(form.reiHours),
        safetyInstructions: form.safetyInstructions.trim(),
      }),
    };

    setBusy(true);
    try {
      const ctx = { farmId: farm.id };
      if (material) await materialRepo.update(material.id, data, ctx);
      else {
        await db.transaction('rw', db.materials, db.stockTx, db.outbox, db.auditLogs, async () => {
          const m = await materialRepo.create({ ...data, farmId: farm.id }, ctx);
          if (qty > 0) {
            await stockTxRepo.create(
              {
                farmId: farm.id, materialId: m.id, type: 'in', quantity: qty, unitPricePaisa: price, date: form.openDate || todayLocal(),
                supplier: data.supplier, refType: 'opening',
              },
              ctx,
            );
          }
        });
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
    <Modal open={open} onClose={onClose} size="lg" title={material ? t(`material.edit.${kind}`) : t(`material.add.${kind}`)}>
      <form onSubmit={submit} className="space-y-3" noValidate>
        <div className="grid gap-3 sm:grid-cols-2">
          <Input
            label={t(`material.name.${kind}`)} value={form.name} onChange={set('name')} error={errors.name} autoFocus
            list={kind === 'fertilizer' ? 'fert-suggest' : undefined}
          />
          {kind === 'fertilizer' && <datalist id="fert-suggest">{FERTILIZER_SUGGEST.map((n) => <option key={n} value={n} />)}</datalist>}
          <Input label={t('material.brand')} value={form.brand} onChange={set('brand')} />
          <Select label={t('material.unit')} value={form.unit} onChange={set('unit')} options={MATERIAL_UNITS.map((u) => ({ value: u, label: t(`munit.${u}`) }))} />
          <Input label={t('material.supplier')} value={form.supplier} onChange={set('supplier')} />

          {kind === 'seed' && (
            <>
              <Input label={t('material.variety')} value={form.variety} onChange={set('variety')} />
              <Input label={t('material.manufacturer')} value={form.manufacturer} onChange={set('manufacturer')} />
              <Input label={t('material.germination')} type="number" step="any" min="0" max="100" value={form.germinationRate} onChange={set('germinationRate')} error={errors.germinationRate} />
            </>
          )}
          {kind === 'fertilizer' && (
            <Select label={t('material.fertType')} value={form.fertilizerType} onChange={set('fertilizerType')} options={FERTILIZER_TYPES.map((x) => ({ value: x, label: t(`fertType.${x}`) }))} />
          )}
          {kind === 'pesticide' && (
            <>
              <Input label={t('material.activeIngredient')} value={form.activeIngredient} onChange={set('activeIngredient')} />
              <Select label={t('material.category')} value={form.category} onChange={set('category')} options={PESTICIDE_CATEGORIES.map((x) => ({ value: x, label: t(`pestCat.${x}`) }))} />
              <Input label={t('material.targets')} value={form.targets} onChange={set('targets')} hint={t('material.targetsHint')} />
              <Input label={t('material.phi')} type="number" step="1" min="0" value={form.phiDays} onChange={set('phiDays')} error={errors.phiDays} hint={t('material.phiHint')} />
              <Input label={t('material.rei')} type="number" step="any" min="0" value={form.reiHours} onChange={set('reiHours')} error={errors.reiHours} />
            </>
          )}
          <Input label={t('material.expiry')} type="date" value={form.expiryDate} onChange={set('expiryDate')} />
          <Input label={t('material.reorder')} type="number" step="any" min="0" value={form.reorderLevel} onChange={set('reorderLevel')} error={errors.reorderLevel} hint={t('material.reorderHint')} />
        </div>
        {kind === 'pesticide' && (
          <Textarea label={t('material.safety')} value={form.safetyInstructions} onChange={set('safetyInstructions')} hint={t('pesticide.labelFirst')} />
        )}
        <Textarea label={t('common.notes')} value={form.notes} onChange={set('notes')} />

        {!material && (
          <fieldset className="rounded-lg border border-line p-3">
            <legend className="px-1 text-sm font-medium">{t('material.opening')}</legend>
            <p className="mb-2 text-xs text-muted">{t('material.openingHint')}</p>
            <div className="grid gap-3 sm:grid-cols-3">
              <Input label={`${t('stock.quantity')} (${t(`munit.${form.unit}`)})`} type="number" step="any" min="0" value={form.openQty} onChange={set('openQty')} error={errors.openQty} />
              <Input label={t('stock.unitPrice')} type="number" step="any" min="0" value={form.openPrice} onChange={set('openPrice')} error={errors.openPrice} />
              <Input label={t('common.date')} type="date" value={form.openDate} onChange={set('openDate')} />
            </div>
          </fieldset>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={onClose}>{t('common.cancel')}</Button>
          <Button type="submit" disabled={busy}>{t('common.save')}</Button>
        </div>
      </form>
    </Modal>
  );
}
