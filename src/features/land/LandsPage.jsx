import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Map as MapIcon, Plus } from 'lucide-react';
import { Button, Card, ConfirmDialog, DataTable, EmptyState, PageHeader, Skeleton, useToast } from '../../components/ui';
import { useI18n } from '../../i18n/I18nProvider';
import { useFarm } from '../farm/FarmProvider';
import { useArea } from '../../hooks/useArea';
import { useCollection } from '../../hooks/useCollection';
import { cropCycleRepo, landRepo, plotRepo } from '../../repositories/farmData';
import LandFormModal from './LandFormModal';

export default function LandsPage() {
  const { t } = useI18n();
  const { farm } = useFarm();
  const area = useArea();
  const toast = useToast();
  const lands = useCollection(landRepo, farm.id);
  const plots = useCollection(plotRepo, farm.id);
  const cycles = useCollection(cropCycleRepo, farm.id);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  if (!lands || !plots || !cycles) return <Skeleton className="h-48 w-full" />;

  const rows = lands.map((l) => ({
    ...l,
    plotCount: plots.filter((p) => p.landId === l.id).length,
    activeCrops: cycles.filter((c) => c.landId === l.id && c.status === 'active').length,
  }));

  const columns = [
    { key: 'code', header: t('land.code') },
    { key: 'name', header: t('land.name'), render: (r) => <Link className="font-medium text-primary hover:underline" to={`/land/${r.id}`}>{r.name}</Link> },
    { key: 'ownerName', header: t('land.owner'), render: (r) => r.ownerName || '—' },
    { key: 'area', header: t('land.col.area'), render: (r) => area.format(r.totalAreaSqm) },
    { key: 'ownership', header: t('land.ownership'), render: (r) => t(`land.ownership.${r.ownershipType || 'own'}`) },
    { key: 'plotCount', header: t('land.col.plots') },
    { key: 'activeCrops', header: t('land.col.activeCrops') },
    {
      key: 'actions', header: t('common.actions'),
      render: (r) => (
        <div className="flex gap-1">
          <Button size="sm" variant="outline" onClick={() => { setEditing(r); setFormOpen(true); }}>{t('common.edit')}</Button>
          <Button size="sm" variant="outline" onClick={() => setDeleting(r)}>{t('common.delete')}</Button>
        </div>
      ),
    },
  ];

  async function confirmDelete() {
    const land = deleting;
    setDeleting(null);
    if (plots.some((p) => p.landId === land.id)) {
      toast(t('land.err.hasPlots'), 'error');
      return;
    }
    try {
      await landRepo.softDelete(land.id, { farmId: farm.id });
    } catch {
      toast(t('common.saveFailed'), 'error');
    }
  }

  return (
    <div>
      <PageHeader
        title={t('land.title')}
        description={t('land.desc')}
        actions={<Button onClick={() => { setEditing(null); setFormOpen(true); }}><Plus size={16} />{t('land.add')}</Button>}
      />
      <Card>
        {rows.length === 0 ? (
          <EmptyState icon={MapIcon} title={t('land.empty')} description={t('land.emptyNote')} />
        ) : (
          <DataTable columns={columns} rows={rows} searchText={(r) => `${r.name} ${r.code} ${r.ownerName || ''} ${r.village || ''}`} />
        )}
      </Card>

      <LandFormModal open={formOpen} onClose={() => setFormOpen(false)} land={editing} />
      <ConfirmDialog
        open={!!deleting}
        message={deleting ? t('land.deleteConfirm', { name: deleting.name }) : ''}
        confirmLabel={t('common.delete')}
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}
