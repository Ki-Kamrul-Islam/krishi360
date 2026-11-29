import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Droplets, Plus } from 'lucide-react';
import { Button, Card, ConfirmDialog, DataTable, EmptyState, PageHeader, Skeleton, useToast } from '../../components/ui';
import { useI18n } from '../../i18n/I18nProvider';
import { useFarm } from '../farm/FarmProvider';
import { useCollection } from '../../hooks/useCollection';
import { activityRepo, cropCycleRepo, landRepo } from '../../repositories/farmData';
import { deleteActivity } from '../../services/activityService';
import StatusBadge from '../crops/StatusBadge';
import ActivityFormModal from '../crops/ActivityFormModal';

// Irrigation is a kind of crop activity, so it also shows in each crop's timeline and costs.
export default function IrrigationPage() {
  const { t, fmt } = useI18n();
  const { farm } = useFarm();
  const toast = useToast();
  const activities = useCollection(activityRepo, farm.id);
  const cycles = useCollection(cropCycleRepo, farm.id);
  const lands = useCollection(landRepo, farm.id);
  const [form, setForm] = useState({ open: false, activity: null });
  const [deleting, setDeleting] = useState(null);

  if (!activities || !cycles || !lands) return <Skeleton className="h-48 w-full" />;

  const rows = activities.filter((a) => a.type === 'irrigation').sort((a, b) => b.date.localeCompare(a.date));
  const cycleOf = (id) => cycles.find((c) => c.id === id);
  const total = rows.filter((a) => a.status === 'done').reduce((s, a) => s + (a.costPaisa || 0), 0);
  const canAdd = cycles.some((c) => c.status === 'planned' || c.status === 'active');

  const columns = [
    { key: 'date', header: t('common.date'), render: (r) => fmt.day(r.date) },
    { key: 'crop', header: t('activity.crop'), render: (r) => { const c = cycleOf(r.cropCycleId); return c ? <Link className="text-primary hover:underline" to={`/crops/${c.id}`}>{c.name}</Link> : '—'; } },
    { key: 'land', header: t('crop.land'), render: (r) => lands.find((l) => l.id === r.landId)?.name || '—' },
    { key: 'method', header: t('activity.method'), render: (r) => (r.details?.method ? t(`method.${r.details.method}`) : '—') },
    { key: 'time', header: t('activity.start'), render: (r) => r.startTime || '—' },
    { key: 'dur', header: t('activity.duration'), render: (r) => r.details?.durationMin ?? '—' },
    { key: 'water', header: t('activity.waterIrrigation'), render: (r) => r.details?.waterQtyL ?? '—' },
    { key: 'cost', header: t('activity.cost'), render: (r) => fmt.money(r.costPaisa || 0) },
    { key: 'next', header: t('activity.nextPlanned'), render: (r) => (r.details?.nextDate ? fmt.day(r.details.nextDate) : '—') },
    { key: 'status', header: t('common.status'), render: (r) => <StatusBadge status={r.status} kind="activity" /> },
    {
      key: 'actions', header: t('common.actions'),
      render: (r) => {
        const locked = cycleOf(r.cropCycleId)?.status === 'completed';
        return (
          <div className="flex gap-1">
            <Button size="sm" variant="outline" disabled={locked} onClick={() => setForm({ open: true, activity: r })}>{t('common.edit')}</Button>
            <Button size="sm" variant="outline" disabled={locked} onClick={() => setDeleting(r)}>{t('common.delete')}</Button>
          </div>
        );
      },
    },
  ];

  async function confirmDelete() {
    const a = deleting;
    setDeleting(null);
    try {
      await deleteActivity({ cycle: cycleOf(a.cropCycleId), activity: a, ctx: { farmId: farm.id } });
    } catch {
      toast(t('common.saveFailed'), 'error');
    }
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title={t('irrigation.title')}
        description={t('irrigation.desc')}
        actions={<Button disabled={!canAdd} title={!canAdd ? t('crop.needPlot') : undefined} onClick={() => setForm({ open: true, activity: null })}><Plus size={16} />{t('irrigation.add')}</Button>}
      />
      <Card>
        {rows.length === 0 ? (
          <EmptyState icon={Droplets} title={t('irrigation.empty')} description={canAdd ? undefined : t('crop.emptyNote')} />
        ) : (
          <>
            <DataTable columns={columns} rows={rows} />
            <p className="mt-3 border-t border-line pt-3 text-sm">{t('irrigation.totalCost')}: <span className="font-semibold">{fmt.money(total)}</span></p>
          </>
        )}
      </Card>
      <ActivityFormModal open={form.open} onClose={() => setForm({ open: false, activity: null })} activity={form.activity} presetType="irrigation" />
      <ConfirmDialog open={!!deleting} message={t('activity.deleteConfirm')} confirmLabel={t('common.delete')} onConfirm={confirmDelete} onCancel={() => setDeleting(null)} />
    </div>
  );
}
