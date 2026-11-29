import { useState } from 'react';
import { Mountain, Plus } from 'lucide-react';
import { Button, Card, ConfirmDialog, DataTable, EmptyState, PageHeader, Select, Skeleton, useToast } from '../../components/ui';
import { useI18n } from '../../i18n/I18nProvider';
import { useFarm } from '../farm/FarmProvider';
import { useCollection } from '../../hooks/useCollection';
import { landRepo, soilTestRepo } from '../../repositories/farmData';
import SoilTestModal from './SoilTestModal';

export default function SoilPage() {
  const { t, fmt } = useI18n();
  const { farm } = useFarm();
  const toast = useToast();
  const lands = useCollection(landRepo, farm.id);
  const tests = useCollection(soilTestRepo, farm.id);
  const [landFilter, setLandFilter] = useState('all');
  const [form, setForm] = useState({ open: false, test: null });
  const [deleting, setDeleting] = useState(null);

  if (!lands || !tests) return <Skeleton className="h-48 w-full" />;

  const rows = tests.filter((x) => landFilter === 'all' || x.landId === landFilter).sort((a, b) => b.date.localeCompare(a.date));
  const landName = (id) => lands.find((l) => l.id === id)?.name || '—';
  const n = (v) => (v == null ? '—' : fmt.number(v, { maximumFractionDigits: 2 }));

  const columns = [
    { key: 'date', header: t('common.date'), render: (r) => fmt.day(r.date) },
    { key: 'land', header: t('crop.land'), render: (r) => landName(r.landId) },
    { key: 'soilType', header: t('land.soilType'), render: (r) => t(`soil.${r.soilType || 'other'}`) },
    { key: 'ph', header: t('soil.ph'), render: (r) => n(r.ph) },
    { key: 'nitrogen', header: t('soil.nitrogen'), render: (r) => n(r.nitrogen) },
    { key: 'phosphorus', header: t('soil.phosphorus'), render: (r) => n(r.phosphorus) },
    { key: 'potassium', header: t('soil.potassium'), render: (r) => n(r.potassium) },
    { key: 'om', header: t('soil.organicMatter'), render: (r) => n(r.organicMatter) },
    { key: 'moisture', header: t('soil.moisture'), render: (r) => n(r.moisture) },
    { key: 'plan', header: t('soil.plan'), render: (r) => r.plan || '—' },
    {
      key: 'actions', header: t('common.actions'),
      render: (r) => (
        <div className="flex gap-1">
          <Button size="sm" variant="outline" onClick={() => setForm({ open: true, test: r })}>{t('common.edit')}</Button>
          <Button size="sm" variant="outline" onClick={() => setDeleting(r)}>{t('common.delete')}</Button>
        </div>
      ),
    },
  ];

  async function confirmDelete() {
    const x = deleting;
    setDeleting(null);
    try {
      await soilTestRepo.softDelete(x.id, { farmId: farm.id });
    } catch {
      toast(t('common.saveFailed'), 'error');
    }
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title={t('soil.title')}
        description={t('soil.desc')}
        actions={<Button disabled={lands.length === 0} title={lands.length === 0 ? t('soil.needLand') : undefined} onClick={() => setForm({ open: true, test: null })}><Plus size={16} />{t('soil.add')}</Button>}
      />
      <Card>
        {tests.length === 0 ? (
          <EmptyState icon={Mountain} title={t('soil.empty')} description={lands.length === 0 ? t('soil.needLand') : t('soil.emptyNote')} />
        ) : (
          <div className="space-y-3">
            <div className="max-w-xs">
              <Select label={t('crop.land')} value={landFilter} onChange={(e) => setLandFilter(e.target.value)} options={[{ value: 'all', label: t('common.all') }, ...lands.map((l) => ({ value: l.id, label: l.name }))]} />
            </div>
            <DataTable columns={columns} rows={rows} />
          </div>
        )}
      </Card>
      <SoilTestModal open={form.open} onClose={() => setForm({ open: false, test: null })} test={form.test} presetLandId={landFilter !== 'all' ? landFilter : undefined} />
      <ConfirmDialog open={!!deleting} message={t('soil.deleteConfirm')} confirmLabel={t('common.delete')} onConfirm={confirmDelete} onCancel={() => setDeleting(null)} />
    </div>
  );
}
