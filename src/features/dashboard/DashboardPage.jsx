import { useLiveQuery } from 'dexie-react-hooks';
import { Wifi, WifiOff } from 'lucide-react';
import { db } from '../../db/db';
import { Card, DataTable, PageHeader } from '../../components/ui';
import { useI18n } from '../../i18n/I18nProvider';
import { useFarm } from '../farm/FarmProvider';
import { useOnline } from '../../hooks/useOnline';

export default function DashboardPage() {
  const { t, fmt } = useI18n();
  const { farm } = useFarm();
  const online = useOnline();

  // Real data only: pending sync count and the audit trail for this farm.
  const pending = useLiveQuery(() => db.outbox.where('status').equals('pending').count(), [], 0);
  const logs = useLiveQuery(
    () =>
      db.auditLogs
        .where('farmId')
        .equals(farm.id)
        .sortBy('createdAt')
        .then((a) => a.reverse().slice(0, 50)),
    [farm.id],
    [],
  );

  const columns = [
    { key: 'createdAt', header: t('dashboard.col.time'), render: (r) => fmt.date(r.createdAt) },
    { key: 'entity', header: t('dashboard.col.item'), render: (r) => t(`audit.entity.${r.entity}`) },
    { key: 'action', header: t('dashboard.col.action'), render: (r) => t(`audit.${r.action}`) },
  ];

  return (
    <div className="space-y-5">
      <PageHeader title={t('dashboard.welcome', { farm: farm.name })} description={t('app.tagline')} />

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
        <DataTable columns={columns} rows={logs} pageSize={5} emptyTitle={t('dashboard.noActivity')} />
      </Card>
    </div>
  );
}
