import { useLiveQuery } from 'dexie-react-hooks';
import { Link } from 'react-router-dom';
import { Plus, Wifi, WifiOff } from 'lucide-react';
import { db } from '../../db/db';
import { Button, Card, DataTable, EmptyState, PageHeader, Skeleton } from '../../components/ui';
import { useI18n } from '../../i18n/I18nProvider';
import { useFarm } from '../farm/FarmProvider';
import { useArea } from '../../hooks/useArea';
import { useCollection } from '../../hooks/useCollection';
import { useOnline } from '../../hooks/useOnline';
import { activityRepo, cropCycleRepo, landRepo, plotRepo } from '../../repositories/farmData';
import { landStats } from '../../services/allocation';
import { addDays, todayLocal } from '../../utils/dates';

function Stat({ label, value }) {
  return (
    <div className="rounded-xl border border-line bg-card p-4">
      <p className="text-xs text-muted">{label}</p>
      <p className="mt-1 text-xl font-semibold">{value}</p>
    </div>
  );
}

export default function DashboardPage() {
  const { t, fmt } = useI18n();
  const { farm } = useFarm();
  const area = useArea();
  const online = useOnline();
  const lands = useCollection(landRepo, farm.id);
  const plots = useCollection(plotRepo, farm.id);
  const cycles = useCollection(cropCycleRepo, farm.id);
  const activities = useCollection(activityRepo, farm.id);

  // Real data only: pending sync count and the audit trail for this farm.
  const pending = useLiveQuery(() => db.outbox.where('status').equals('pending').count(), [], 0);
  const logs = useLiveQuery(
    () => db.auditLogs.where('farmId').equals(farm.id).sortBy('createdAt').then((a) => a.reverse().slice(0, 50)),
    [farm.id],
    [],
  );

  if (!lands || !plots || !cycles || !activities) return <Skeleton className="h-64 w-full" />;

  const stats = landStats(lands, plots, cycles);
  const pct = stats.usableSqm > 0 ? Math.round((stats.cultivatedSqm / stats.usableSqm) * 100) : 0;
  const today = todayLocal();
  const weekEnd = addDays(today, 7);
  const upcoming = activities
    .filter((a) => a.status === 'planned' && a.date >= today && a.date <= weekEnd)
    .sort((a, b) => a.date.localeCompare(b.date));
  const activeCycles = cycles.filter((c) => c.status === 'active');
  const cropName = (id) => cycles.find((c) => c.id === id)?.name || '—';

  const logColumns = [
    { key: 'createdAt', header: t('dashboard.col.time'), render: (r) => fmt.date(r.createdAt) },
    { key: 'entity', header: t('dashboard.col.item'), render: (r) => t(`audit.entity.${r.entity}`) },
    { key: 'action', header: t('dashboard.col.action'), render: (r) => t(`audit.${r.action}`) },
  ];

  return (
    <div className="space-y-5">
      <PageHeader title={t('dashboard.welcome', { farm: farm.name })} description={t('app.tagline')} />

      {lands.length === 0 ? (
        <Card>
          <EmptyState
            title={t('dashboard.noLand')}
            description={t('dashboard.noLandNote')}
            action={<Link to="/land"><Button><Plus size={16} />{t('dashboard.addLand')}</Button></Link>}
          />
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
            <Stat label={t('dashboard.stat.totalLand')} value={area.format(stats.totalSqm)} />
            <Stat label={t('dashboard.stat.cultivated')} value={area.format(stats.cultivatedSqm)} />
            <Stat label={t('dashboard.stat.available')} value={area.format(stats.availableSqm)} />
            <Stat label={t('dashboard.stat.totalCrops')} value={fmt.number(stats.totalCrops)} />
            <Stat label={t('dashboard.stat.activeCrops')} value={fmt.number(stats.activeCrops)} />
            <Stat label={t('dashboard.stat.upcoming')} value={fmt.number(upcoming.length)} />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card title={t('dashboard.utilization')}>
              <div className="h-3 overflow-hidden rounded-full bg-line">
                <div className="h-full bg-primary" style={{ width: `${pct}%` }} />
              </div>
              <p className="mt-2 text-sm text-muted">{t('dashboard.utilizationNote', { pct: fmt.number(pct) })}</p>
            </Card>

            <Card title={t('dashboard.upcomingTitle')}>
              {upcoming.length === 0 ? (
                <p className="text-sm text-muted">{t('dashboard.noUpcoming')}</p>
              ) : (
                <ul className="space-y-2 text-sm">
                  {upcoming.slice(0, 6).map((a) => (
                    <li key={a.id} className="flex justify-between gap-2">
                      <Link className="text-primary hover:underline" to={`/crops/${a.cropCycleId}`}>{t(`activity.type.${a.type}`)} — {cropName(a.cropCycleId)}</Link>
                      <span className="text-muted">{fmt.day(a.date)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>

          <Card title={t('dashboard.activeCropsTitle')}>
            {activeCycles.length === 0 ? (
              <p className="text-sm text-muted">{t('dashboard.noActiveCrops')}</p>
            ) : (
              <ul className="grid gap-2 text-sm sm:grid-cols-2 lg:grid-cols-3">
                {activeCycles.map((c) => (
                  <li key={c.id} className="rounded-lg border border-line p-3">
                    <Link className="font-medium text-primary hover:underline" to={`/crops/${c.id}`}>{c.name}</Link>
                    <p className="text-muted">{area.format(c.cultivatedAreaSqm)} · {t(`season.${c.season}`)}</p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title={t('dashboard.sync')}>
          <div className="space-y-2 text-sm">
            <p className="flex items-center gap-2 font-medium">
              {online ? <Wifi size={16} className="text-primary" /> : <WifiOff size={16} className="text-red-600" />}
              {online ? t('status.online') : t('status.offline')}
            </p>
            {!online && <p className="text-muted">{t('status.offlineNote')}</p>}
            <p>{pending > 0 ? t('status.pending', { n: fmt.number(pending) }) : t('status.allSaved')}</p>
            <p className="text-muted">{t('status.syncNote')}</p>
          </div>
        </Card>
        <Card title={t('dashboard.nextTitle')}>
          <p className="text-sm text-muted">{t('dashboard.nextBody')}</p>
        </Card>
      </div>

      <Card title={t('dashboard.recent')}>
        <DataTable columns={logColumns} rows={logs} pageSize={5} emptyTitle={t('dashboard.noActivity')} />
      </Card>
    </div>
  );
}
