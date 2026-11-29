import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Leaf, Plus } from 'lucide-react';
import { Button, Card, ConfirmDialog, DataTable, EmptyState, PageHeader, Select, Skeleton, useToast } from '../../components/ui';
import { useI18n } from '../../i18n/I18nProvider';
import { useFarm } from '../farm/FarmProvider';
import { useArea } from '../../hooks/useArea';
import { useCollection } from '../../hooks/useCollection';
import { cropCycleRepo, landRepo, plotRepo } from '../../repositories/farmData';
import { CYCLE_STATUS } from '../../config/farming';
import StatusBadge from './StatusBadge';
import CropFormModal from './CropFormModal';

export default function CropsPage() {
  const { t } = useI18n();
  const { farm } = useFarm();
  const area = useArea();
  const toast = useToast();
  const lands = useCollection(landRepo, farm.id);
  const plots = useCollection(plotRepo, farm.id);
  const cycles = useCollection(cropCycleRepo, farm.id);
  const [filter, setFilter] = useState('all');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  if (!lands || !plots || !cycles) return <Skeleton className="h-48 w-full" />;

  const canAdd = plots.length > 0;
  const rows = cycles
    .filter((c) => filter === 'all' || c.status === filter)
    .sort((a, b) => (b.plantingDate || b.createdAt).localeCompare(a.plantingDate || a.createdAt));

  const landName = (id) => lands.find((l) => l.id === id)?.name || '—';
  const plotName = (id) => plots.find((p) => p.id === id)?.name || '—';

  const columns = [
    { key: 'code', header: t('crop.code') },
    { key: 'name', header: t('crop.name'), render: (r) => <Link className="font-medium text-primary hover:underline" to={`/crops/${r.id}`}>{r.name}{r.variety ? ` (${r.variety})` : ''}</Link> },
    { key: 'landPlot', header: t('crop.col.landPlot'), render: (r) => `${landName(r.landId)} / ${plotName(r.plotId)}` },
    { key: 'season', header: t('crop.col.seasonYear'), render: (r) => `${t(`season.${r.season}`)} ${r.plantingDate ? r.plantingDate.slice(0, 4) : ''}` },
    { key: 'area', header: t('crop.area'), render: (r) => area.format(r.cultivatedAreaSqm) },
    { key: 'status', header: t('common.status'), render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'actions', header: t('common.actions'),
      render: (r) => {
        const locked = r.status === 'completed';
        return (
          <div className="flex gap-1">
            <Button size="sm" variant="outline" disabled={locked} title={locked ? t('crop.err.locked') : undefined} onClick={() => { setEditing(r); setFormOpen(true); }}>{t('common.edit')}</Button>
            <Button size="sm" variant="outline" onClick={() => setDeleting(r)}>{t('common.delete')}</Button>
          </div>
        );
      },
    },
  ];

  async function confirmDelete() {
    const c = deleting;
    setDeleting(null);
    if (c.status === 'active' || c.status === 'completed') {
      toast(t('crop.err.cannotDelete'), 'error');
      return;
    }
    try {
      await cropCycleRepo.softDelete(c.id, { farmId: farm.id });
    } catch {
      toast(t('common.saveFailed'), 'error');
    }
  }

  return (
    <div>
      <PageHeader
        title={t('crop.title')}
        description={t('crop.desc')}
        actions={
          <Button disabled={!canAdd} title={!canAdd ? t('crop.needPlot') : undefined} onClick={() => { setEditing(null); setFormOpen(true); }}>
            <Plus size={16} />{t('crop.add')}
          </Button>
        }
      />
      <Card>
        {cycles.length === 0 ? (
          <EmptyState icon={Leaf} title={t('crop.empty')} description={canAdd ? undefined : t('crop.emptyNote')} />
        ) : (
          <div className="space-y-3">
            <div className="max-w-[12rem]">
              <Select
                label={t('crop.filter.status')} value={filter} onChange={(e) => setFilter(e.target.value)}
                options={[{ value: 'all', label: t('common.all') }, ...CYCLE_STATUS.map((s) => ({ value: s, label: t(`crop.status.${s}`) }))]}
              />
            </div>
            <DataTable columns={columns} rows={rows} searchText={(r) => `${r.name} ${r.code} ${r.variety || ''} ${landName(r.landId)}`} />
          </div>
        )}
      </Card>
      <CropFormModal open={formOpen} onClose={() => setFormOpen(false)} cycle={editing} />
      <ConfirmDialog
        open={!!deleting}
        message={deleting ? t('crop.deleteConfirm', { name: deleting.name }) : ''}
        confirmLabel={t('common.delete')}
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}
