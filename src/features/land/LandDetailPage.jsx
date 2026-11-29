import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Plus } from 'lucide-react';
import { Button, Card, ConfirmDialog, DataTable, EmptyState, PageHeader, Skeleton, Tabs, useToast } from '../../components/ui';
import { useI18n } from '../../i18n/I18nProvider';
import { useFarm } from '../farm/FarmProvider';
import { useArea } from '../../hooks/useArea';
import { useCollection } from '../../hooks/useCollection';
import { cropCycleRepo, landRepo, plotRepo } from '../../repositories/farmData';
import { landStats, landUsable } from '../../services/allocation';
import StatusBadge from '../crops/StatusBadge';
import LandFormModal from './LandFormModal';
import PlotFormModal from './PlotFormModal';

function Stat({ label, value }) {
  return (
    <div className="rounded-lg border border-line p-3">
      <p className="text-xs text-muted">{label}</p>
      <p className="mt-1 text-lg font-semibold">{value}</p>
    </div>
  );
}

export default function LandDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t, fmt } = useI18n();
  const { farm } = useFarm();
  const area = useArea();
  const toast = useToast();
  const lands = useCollection(landRepo, farm.id);
  const allPlots = useCollection(plotRepo, farm.id);
  const allCycles = useCollection(cropCycleRepo, farm.id);
  const [tab, setTab] = useState('overview');
  const [landForm, setLandForm] = useState(false);
  const [plotForm, setPlotForm] = useState({ open: false, plot: null });
  const [deletingPlot, setDeletingPlot] = useState(null);

  if (!lands || !allPlots || !allCycles) return <Skeleton className="h-48 w-full" />;
  const land = lands.find((l) => l.id === id);
  if (!land) {
    return (
      <Card>
        <EmptyState title={t('land.notFound')} action={<Button variant="outline" onClick={() => navigate('/land')}>{t('common.back')}</Button>} />
      </Card>
    );
  }

  const plots = allPlots.filter((p) => p.landId === land.id);
  const cycles = allCycles.filter((c) => c.landId === land.id);
  const stats = landStats([land], plots, cycles);
  const unit = land.displayUnit || area.defaultUnit;
  const pct = stats.usableSqm > 0 ? Math.round((stats.cultivatedSqm / stats.usableSqm) * 100) : 0;
  const plotName = (pid) => plots.find((p) => p.id === pid)?.name || '—';

  const plotRows = plots.map((p) => ({ ...p, cropCount: cycles.filter((c) => c.plotId === p.id).length }));
  const plotColumns = [
    { key: 'name', header: t('plot.name') },
    { key: 'area', header: t('plot.area'), render: (r) => area.format(r.areaSqm, unit) },
    { key: 'cropCount', header: t('plot.col.crops') },
    {
      key: 'actions', header: t('common.actions'),
      render: (r) => (
        <div className="flex gap-1">
          <Button size="sm" variant="outline" onClick={() => setPlotForm({ open: true, plot: r })}>{t('common.edit')}</Button>
          <Button size="sm" variant="outline" onClick={() => setDeletingPlot(r)}>{t('common.delete')}</Button>
        </div>
      ),
    },
  ];

  // History: newest first, nothing is ever removed when a new season starts.
  const history = [...cycles].sort((a, b) => (b.plantingDate || '').localeCompare(a.plantingDate || ''));
  const historyColumns = [
    { key: 'name', header: t('crop.name'), render: (r) => <Link className="font-medium text-primary hover:underline" to={`/crops/${r.id}`}>{r.name}</Link> },
    { key: 'plot', header: t('crop.plot'), render: (r) => plotName(r.plotId) },
    { key: 'season', header: t('crop.season'), render: (r) => `${t(`season.${r.season}`)} ${r.plantingDate ? r.plantingDate.slice(0, 4) : ''}` },
    { key: 'area', header: t('crop.area'), render: (r) => area.format(r.cultivatedAreaSqm, unit) },
    { key: 'status', header: t('common.status'), render: (r) => <StatusBadge status={r.status} /> },
  ];

  async function removePlot() {
    const plot = deletingPlot;
    setDeletingPlot(null);
    if (cycles.some((c) => c.plotId === plot.id)) {
      toast(t('plot.err.hasCrops'), 'error');
      return;
    }
    try {
      await plotRepo.softDelete(plot.id, { farmId: farm.id });
    } catch {
      toast(t('common.saveFailed'), 'error');
    }
  }

  const location = [land.village, land.union, land.upazila, land.district].filter(Boolean).join(', ');

  return (
    <div className="space-y-4">
      <PageHeader
        title={`${land.name} (${land.code})`}
        description={location || undefined}
        actions={
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => navigate('/land')}><ArrowLeft size={16} />{t('common.back')}</Button>
            <Button variant="outline" onClick={() => setLandForm(true)}>{t('common.edit')}</Button>
          </div>
        }
      />

      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          { key: 'overview', label: t('land.tab.overview') },
          { key: 'plots', label: `${t('land.tab.plots')} (${fmt.number(plots.length)})` },
          { key: 'history', label: t('land.tab.history') },
        ]}
      />

      {tab === 'overview' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat label={t('land.totalArea')} value={area.format(land.totalAreaSqm, unit)} />
            <Stat label={t('land.usable')} value={area.format(landUsable(land), unit)} />
            <Stat label={t('land.cultivated')} value={area.format(stats.cultivatedSqm, unit)} />
            <Stat label={t('land.available')} value={area.format(stats.availableSqm, unit)} />
          </div>
          <Card title={t('land.utilization')}>
            <div className="h-3 overflow-hidden rounded-full bg-line">
              <div className="h-full bg-primary" style={{ width: `${pct}%` }} />
            </div>
            <p className="mt-2 text-sm text-muted">{t('dashboard.utilizationNote', { pct: fmt.number(pct) })}</p>
          </Card>
          <Card title={t('crop.info')}>
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              {[
                [t('land.owner'), land.ownerName || '—'],
                [t('land.ownership'), t(`land.ownership.${land.ownershipType || 'own'}`)],
                land.leaseInfo ? [t('land.leaseInfo'), land.leaseInfo] : null,
                [t('land.soilType'), t(`soil.${land.soilType || 'other'}`)],
                [t('land.soilPh'), land.soilPh ?? '—'],
                [t('land.irrigation'), land.irrigation ? t('land.irrigationYes') : t('land.irrigationNo')],
                [t('land.drainage'), land.drainage || '—'],
                [t('land.location'), location || '—'],
                land.lat != null && land.lng != null ? ['GPS', `${land.lat}, ${land.lng}`] : null,
                [t('common.notes'), land.notes || '—'],
              ].filter(Boolean).map(([k, v]) => (
                <div key={k}><dt className="text-muted">{k}</dt><dd className="font-medium">{v}</dd></div>
              ))}
            </dl>
          </Card>
        </div>
      )}

      {tab === 'plots' && (
        <Card
          actions={<Button size="sm" onClick={() => setPlotForm({ open: true, plot: null })}><Plus size={14} />{t('plot.add')}</Button>}
        >
          {plots.length === 0 ? (
            <EmptyState title={t('plot.empty')} description={t('plot.emptyNote')} />
          ) : (
            <DataTable columns={plotColumns} rows={plotRows} />
          )}
        </Card>
      )}

      {tab === 'history' && (
        <Card>
          {history.length === 0 ? (
            <EmptyState title={t('dashboard.noActiveCrops')} />
          ) : (
            <DataTable columns={historyColumns} rows={history} />
          )}
        </Card>
      )}

      <LandFormModal open={landForm} onClose={() => setLandForm(false)} land={land} />
      <PlotFormModal open={plotForm.open} onClose={() => setPlotForm({ open: false, plot: null })} land={land} plots={plots} plot={plotForm.plot} />
      <ConfirmDialog
        open={!!deletingPlot}
        message={deletingPlot ? t('plot.deleteConfirm', { name: deletingPlot.name }) : ''}
        confirmLabel={t('common.delete')}
        onConfirm={removePlot}
        onCancel={() => setDeletingPlot(null)}
      />
    </div>
  );
}
