import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, Plus } from 'lucide-react';
import { Button, Card, ConfirmDialog, DataTable, EmptyState, PageHeader, Skeleton, Tabs, useToast } from '../../components/ui';
import { useI18n } from '../../i18n/I18nProvider';
import { useFarm } from '../farm/FarmProvider';
import { useCollection } from '../../hooks/useCollection';
import { activityRepo, cropCycleRepo, materialRepo, stockTxRepo } from '../../repositories/farmData';
import { TYPE_FOR_KIND } from '../../config/farming';
import { avgCostPaisa, balanceOf, expiryStatus, isLowStock, stockValuePaisa } from '../../services/stock';
import { todayLocal } from '../../utils/dates';
import StatusBadge from '../crops/StatusBadge';
import ActivityFormModal from '../crops/ActivityFormModal';
import MaterialFormModal from './MaterialFormModal';
import StockModal from './StockModal';
import MaterialHistoryModal from './MaterialHistoryModal';

const Pill = ({ tone, children }) => (
  <span className={`ml-1 inline-block rounded-full px-2 py-0.5 text-xs font-medium ${tone === 'danger' ? 'bg-red-500/15 text-red-600' : 'bg-amber-500/20 text-amber-700'}`}>{children}</span>
);

/** One page for seeds, fertilizers and pesticides. `kind` = 'seed' | 'fertilizer' | 'pesticide'. */
export default function MaterialsPage({ kind }) {
  const { t, fmt } = useI18n();
  const { farm } = useFarm();
  const toast = useToast();
  const materials = useCollection(materialRepo, farm.id);
  const txs = useCollection(stockTxRepo, farm.id);
  const activities = useCollection(activityRepo, farm.id);
  const cycles = useCollection(cropCycleRepo, farm.id);
  const [tab, setTab] = useState('stock');
  const [form, setForm] = useState({ open: false, material: null });
  const [stock, setStock] = useState({ mode: null, material: null });
  const [history, setHistory] = useState(null);
  const [apply, setApply] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const today = todayLocal();
  const rows = useMemo(() => {
    if (!materials || !txs) return [];
    return materials
      .filter((m) => m.kind === kind)
      .map((m) => {
        const balance = balanceOf(txs, m.id);
        return { ...m, balance, avg: avgCostPaisa(txs, m.id), value: stockValuePaisa(txs, m.id), exp: expiryStatus(m.expiryDate, today), low: isLowStock(m, balance) };
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [materials, txs, kind, today]);

  if (!materials || !txs || !activities || !cycles) return <Skeleton className="h-48 w-full" />;

  const qf = (n) => fmt.number(n, { maximumFractionDigits: 3 });
  const totalValue = rows.reduce((s, r) => s + r.value, 0);
  const alertCount = rows.filter((r) => (r.exp && r.balance > 0) || r.low).length;

  const stockColumns = [
    {
      key: 'name', header: t(`material.name.${kind}`),
      render: (r) => (
        <div>
          <span className="font-medium">{r.name}</span>
          {r.brand ? <span className="text-muted"> · {r.brand}</span> : null}
          {kind === 'seed' && r.variety ? <p className="text-xs text-muted">{r.variety}{r.germinationRate != null ? ` · ${t('material.germination')} ${fmt.number(r.germinationRate)}%` : ''}</p> : null}
          {kind === 'fertilizer' && r.fertilizerType ? <p className="text-xs text-muted">{t(`fertType.${r.fertilizerType}`)}</p> : null}
          {kind === 'pesticide' ? <p className="text-xs text-muted">{[r.category && t(`pestCat.${r.category}`), r.activeIngredient, `PHI ${r.phiDays || 0}d`, `REI ${r.reiHours || 0}h`].filter(Boolean).join(' · ')}</p> : null}
        </div>
      ),
    },
    {
      key: 'balance', header: t('stock.current'),
      render: (r) => (
        <span className={r.balance <= 0 ? 'text-muted' : ''}>
          {qf(r.balance)} {t(`munit.${r.unit}`)}
          {r.low && <Pill tone="warn">{t('alert.badge.low')}</Pill>}
        </span>
      ),
    },
    { key: 'avg', header: t('stock.avgPrice'), render: (r) => (r.avg ? fmt.money(r.avg) : '—') },
    { key: 'value', header: t('stock.value'), render: (r) => fmt.money(r.value) },
    {
      key: 'expiry', header: t('material.expiry'),
      render: (r) => (
        <span>
          {r.expiryDate ? fmt.day(r.expiryDate) : '—'}
          {r.exp === 'expired' && <Pill tone="danger">{t('alert.badge.expired')}</Pill>}
          {r.exp === 'soon' && <Pill tone="warn">{t('alert.badge.soon')}</Pill>}
        </span>
      ),
    },
    {
      key: 'actions', header: t('common.actions'),
      render: (r) => (
        <div className="flex flex-wrap gap-1">
          <Button size="sm" onClick={() => setApply(r)} disabled={r.balance <= 0}>{t(`material.apply.${kind}`)}</Button>
          <Button size="sm" variant="outline" onClick={() => setStock({ mode: 'in', material: r })}>{t('stock.in')}</Button>
          <Button size="sm" variant="outline" onClick={() => setStock({ mode: 'adjust', material: r })}>{t('stock.adjust')}</Button>
          <Button size="sm" variant="outline" onClick={() => setHistory(r)}>{t('stock.history')}</Button>
          <Button size="sm" variant="outline" onClick={() => setForm({ open: true, material: r })}>{t('common.edit')}</Button>
          <Button size="sm" variant="outline" onClick={() => setDeleting(r)}>{t('common.delete')}</Button>
        </div>
      ),
    },
  ];

  // Applications tab: every activity (done or planned) that used this kind of material.
  const cropName = (id) => cycles.find((c) => c.id === id)?.name || '—';
  const appRows = activities
    .filter((a) => (a.materials || []).some((l) => l.kind === kind))
    .sort((a, b) => b.date.localeCompare(a.date));
  const appColumns = [
    { key: 'date', header: t('common.date'), render: (r) => fmt.day(r.date) },
    { key: 'crop', header: t('activity.crop'), render: (r) => <Link className="text-primary hover:underline" to={`/crops/${r.cropCycleId}`}>{cropName(r.cropCycleId)}</Link> },
    { key: 'type', header: t('activity.type'), render: (r) => t(`activity.type.${r.type}`) },
    { key: 'mat', header: t('activity.materials'), render: (r) => r.materials.filter((l) => l.kind === kind).map((l) => `${l.name} ${qf(l.quantity)} ${t(`munit.${l.unit}`)}`).join(', ') },
    { key: 'method', header: t('activity.method'), render: (r) => (r.details?.method ? t(`method.${r.details.method}`) : '—') },
    { key: 'cost', header: t('activity.cost'), render: (r) => fmt.money(r.materials.filter((l) => l.kind === kind).reduce((s, l) => s + l.totalPaisa, 0)) },
    { key: 'status', header: t('common.status'), render: (r) => <StatusBadge status={r.status} kind="activity" /> },
  ];

  async function confirmDelete() {
    const m = deleting;
    setDeleting(null);
    if (txs.some((x) => x.materialId === m.id && x.type === 'out')) {
      toast(t('material.err.used'), 'error');
      return;
    }
    try {
      await materialRepo.softDelete(m.id, { farmId: farm.id });
    } catch {
      toast(t('common.saveFailed'), 'error');
    }
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title={t(`material.title.${kind}`)}
        description={t(`material.desc.${kind}`)}
        actions={<Button onClick={() => setForm({ open: true, material: null })}><Plus size={16} />{t(`material.add.${kind}`)}</Button>}
      />

      {kind === 'pesticide' && (
        <p className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-sm">{t('pesticide.labelFirst')}</p>
      )}

      <div className="grid grid-cols-3 gap-3">
        {[
          [t('material.count'), fmt.number(rows.length)],
          [t('stock.totalValue'), fmt.money(totalValue)],
          [t('material.needAttention'), fmt.number(alertCount)],
        ].map(([k, v]) => (
          <div key={k} className="rounded-xl border border-line bg-card p-3">
            <p className="text-xs text-muted">{k}</p>
            <p className="mt-1 text-lg font-semibold">{v}</p>
          </div>
        ))}
      </div>

      <Tabs value={tab} onChange={setTab} tabs={[{ key: 'stock', label: t('material.tab.stock') }, { key: 'apps', label: t(`material.tab.apps.${kind}`) }]} />

      <Card>
        {tab === 'stock' ? (
          rows.length === 0 ? (
            <EmptyState icon={Package} title={t(`material.empty.${kind}`)} description={t('material.emptyNote')} />
          ) : (
            <DataTable columns={stockColumns} rows={rows} searchText={(r) => `${r.name} ${r.brand || ''} ${r.variety || ''} ${r.activeIngredient || ''}`} />
          )
        ) : appRows.length === 0 ? (
          <EmptyState title={t('material.noApps')} />
        ) : (
          <DataTable columns={appColumns} rows={appRows} />
        )}
      </Card>

      <MaterialFormModal open={form.open} onClose={() => setForm({ open: false, material: null })} kind={kind} material={form.material} />
      <StockModal open={!!stock.mode} onClose={() => setStock({ mode: null, material: null })} mode={stock.mode} material={stock.material} />
      <MaterialHistoryModal open={!!history} onClose={() => setHistory(null)} material={history} />
      <ActivityFormModal open={!!apply} onClose={() => setApply(null)} presetType={TYPE_FOR_KIND[kind]} presetMaterialId={apply?.id} />
      <ConfirmDialog
        open={!!deleting}
        message={deleting ? t('material.deleteConfirm', { name: deleting.name }) : ''}
        confirmLabel={t('common.delete')}
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}
