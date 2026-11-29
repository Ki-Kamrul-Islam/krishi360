import { Link } from 'react-router-dom';
import { Modal } from '../../components/ui';
import { useI18n } from '../../i18n/I18nProvider';
import { useFarm } from '../farm/FarmProvider';
import { useCollection } from '../../hooks/useCollection';
import { cropCycleRepo, stockTxRepo } from '../../repositories/farmData';
import { balanceOf } from '../../services/stock';

/** Every stock movement of one material, newest first, with a running balance. */
export default function MaterialHistoryModal({ open, onClose, material }) {
  const { t, fmt } = useI18n();
  const { farm } = useFarm();
  const txs = useCollection(stockTxRepo, farm.id);
  const cycles = useCollection(cropCycleRepo, farm.id);
  if (!material || !txs || !cycles) return null;

  const mine = txs.filter((x) => x.materialId === material.id).sort((a, b) => `${a.date}${a.createdAt}`.localeCompare(`${b.date}${b.createdAt}`));
  let running = 0;
  const rows = mine.map((x) => {
    running += x.type === 'out' ? -x.quantity : x.quantity;
    return { ...x, running: Math.round(running * 10000) / 10000 };
  }).reverse();
  const unit = t(`munit.${material.unit}`);
  const qf = (n) => fmt.number(n, { maximumFractionDigits: 3 });

  return (
    <Modal open={open} onClose={onClose} size="lg" title={`${t('stock.history')} — ${material.name}`}>
      <p className="mb-3 text-sm text-muted">{t('stock.current')}: <span className="font-medium text-ink">{qf(balanceOf(txs, material.id))} {unit}</span></p>
      {rows.length === 0 ? (
        <p className="text-sm text-muted">{t('stock.noHistory')}</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-line">
          <table className="w-full text-left text-sm">
            <thead className="bg-surface text-muted">
              <tr>
                {['common.date', 'stock.type', 'stock.quantity', 'stock.unitPrice', 'stock.balance', 'stock.detail'].map((k) => (
                  <th key={k} className="px-3 py-2 font-medium">{t(k)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const crop = r.cropCycleId ? cycles.find((c) => c.id === r.cropCycleId) : null;
                return (
                  <tr key={r.id} className="border-t border-line">
                    <td className="px-3 py-2">{fmt.day(r.date)}</td>
                    <td className="px-3 py-2">{t(`stock.type.${r.refType || r.type}`)}</td>
                    <td className={`px-3 py-2 ${r.type === 'out' || r.quantity < 0 ? 'text-red-600' : 'text-primary'}`}>
                      {r.type === 'out' ? '−' : r.quantity > 0 ? '+' : ''}{qf(r.quantity)}
                    </td>
                    <td className="px-3 py-2">{r.type === 'in' ? fmt.money(r.unitPricePaisa || 0) : '—'}</td>
                    <td className="px-3 py-2">{qf(r.running)}</td>
                    <td className="px-3 py-2">
                      {crop ? <Link className="text-primary hover:underline" to={`/crops/${crop.id}`}>{crop.name}</Link> : r.reason || r.supplier || '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </Modal>
  );
}
