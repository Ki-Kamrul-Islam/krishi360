import { useEffect, useState } from 'react';
import { Button, Input, Modal, Select, Textarea, useToast } from '../../components/ui';
import { useI18n } from '../../i18n/I18nProvider';
import { useFarm } from '../farm/FarmProvider';
import { useCollection } from '../../hooks/useCollection';
import { materialRepo, stockTxRepo } from '../../repositories/farmData';
import { balanceOf } from '../../services/stock';
import { toPaisa } from '../../utils/money';
import { todayLocal } from '../../utils/dates';

/** mode: 'in' (purchase / stock in) or 'adjust' (correction after a physical count). */
export default function StockModal({ open, onClose, mode, material }) {
  const { t, fmt } = useI18n();
  const { farm } = useFarm();
  const toast = useToast();
  const txs = useCollection(stockTxRepo, farm.id);
  const [form, setForm] = useState({});
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setForm({ date: todayLocal(), quantity: '', price: '', supplier: material?.supplier || '', expiry: '', direction: 'decrease', reason: '', notes: '' });
  }, [open, material?.id]);

  if (!material) return null;
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const bal = balanceOf(txs || [], material.id);
  const unit = t(`munit.${material.unit}`);

  async function submit(e) {
    e.preventDefault();
    const errs = {};
    const q = Number(form.quantity);
    if (!(q > 0)) errs.quantity = t('common.invalidNumber');
    if (!form.date) errs.date = t('common.required');
    let price = 0;
    if (mode === 'in') {
      price = form.price === '' ? 0 : toPaisa(form.price);
      if (Number.isNaN(price) || price < 0) errs.price = t('common.invalidNonNegative');
    } else {
      if (!form.reason.trim()) errs.reason = t('common.required');
      if (form.direction === 'decrease' && q > bal + 1e-9) errs.quantity = t('stock.err.belowZero', { available: fmt.number(bal, { maximumFractionDigits: 3 }), unit });
    }
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setBusy(true);
    try {
      const ctx = { farmId: farm.id };
      if (mode === 'in') {
        await stockTxRepo.create({ farmId: farm.id, materialId: material.id, type: 'in', quantity: q, unitPricePaisa: price, date: form.date, supplier: form.supplier.trim(), refType: 'purchase', notes: form.notes.trim() }, ctx);
        if (form.expiry && form.expiry !== material.expiryDate) await materialRepo.update(material.id, { expiryDate: form.expiry }, ctx);
      } else {
        await stockTxRepo.create({ farmId: farm.id, materialId: material.id, type: 'adjust', quantity: form.direction === 'decrease' ? -q : q, unitPricePaisa: 0, date: form.date, refType: 'adjustment', reason: form.reason.trim() }, ctx);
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
    <Modal open={open} onClose={onClose} title={`${mode === 'in' ? t('stock.in') : t('stock.adjust')} — ${material.name}`}>
      <form onSubmit={submit} className="space-y-3" noValidate>
        <p className="text-sm text-muted">{t('stock.current')}: <span className="font-medium text-ink">{fmt.number(bal, { maximumFractionDigits: 3 })} {unit}</span></p>
        <div className="grid gap-3 sm:grid-cols-2">
          <Input label={t('common.date')} type="date" value={form.date || ''} onChange={set('date')} error={errors.date} />
          {mode === 'adjust' && (
            <Select label={t('stock.direction')} value={form.direction} onChange={set('direction')} options={[{ value: 'decrease', label: t('stock.decrease') }, { value: 'increase', label: t('stock.increase') }]} />
          )}
          <Input label={`${t('stock.quantity')} (${unit})`} type="number" step="any" min="0" value={form.quantity || ''} onChange={set('quantity')} error={errors.quantity} autoFocus />
          {mode === 'in' && <Input label={t('stock.unitPrice')} type="number" step="any" min="0" value={form.price || ''} onChange={set('price')} error={errors.price} />}
          {mode === 'in' && <Input label={t('material.supplier')} value={form.supplier || ''} onChange={set('supplier')} />}
          {mode === 'in' && <Input label={t('material.expiry')} type="date" value={form.expiry || ''} onChange={set('expiry')} hint={t('stock.expiryHint')} />}
        </div>
        {mode === 'adjust' && <Input label={t('stock.reason')} value={form.reason || ''} onChange={set('reason')} error={errors.reason} />}
        {mode === 'in' && <Textarea label={t('common.notes')} value={form.notes || ''} onChange={set('notes')} />}
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={onClose}>{t('common.cancel')}</Button>
          <Button type="submit" disabled={busy}>{t('common.save')}</Button>
        </div>
      </form>
    </Modal>
  );
}
