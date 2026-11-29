import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Lock, Plus } from 'lucide-react';
import { Button, Card, ConfirmDialog, EmptyState, PageHeader, Skeleton, useToast } from '../../components/ui';
import { useI18n } from '../../i18n/I18nProvider';
import { useFarm } from '../farm/FarmProvider';
import { useArea } from '../../hooks/useArea';
import { useCollection } from '../../hooks/useCollection';
import { activityRepo, cropCycleRepo, landRepo, plotRepo } from '../../repositories/farmData';
import { LIFECYCLE } from '../../config/farming';
import { plotFreeFor, plotUsedBy, validateCycle } from '../../services/allocation';
import StatusBadge from './StatusBadge';
import CropFormModal from './CropFormModal';
import ActivityFormModal from './ActivityFormModal';
import { todayLocal } from '../../utils/dates';

export default function CropDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t, fmt } = useI18n();
  const { farm } = useFarm();
  const area = useArea();
  const toast = useToast();
  const cycles = useCollection(cropCycleRepo, farm.id);
  const lands = useCollection(landRepo, farm.id);
  const plots = useCollection(plotRepo, farm.id);
  const activities = useCollection(activityRepo, farm.id);
  const [editOpen, setEditOpen] = useState(false);
  const [actForm, setActForm] = useState({ open: false, activity: null, type: null });
  const [stage, setStage] = useState(null); // lifecycle stage filter
  const [confirm, setConfirm] = useState(null); // { kind, activity? }

  if (!cycles || !lands || !plots || !activities) return <Skeleton className="h-48 w-full" />;
  const cycle = cycles.find((c) => c.id === id);
  if (!cycle) {
    return (
      <Card>
        <EmptyState title={t('crop.notFound')} action={<Button variant="outline" onClick={() => navigate('/crops')}>{t('common.back')}</Button>} />
      </Card>
    );
  }

  const land = lands.find((l) => l.id === cycle.landId);
  const plot = plots.find((p) => p.id === cycle.plotId);
  const unit = land?.displayUnit || area.defaultUnit;
  const locked = cycle.status === 'completed';
  const mine = activities.filter((a) => a.cropCycleId === cycle.id);
  const doneCount = (type) => mine.filter((a) => a.type === type && a.status === 'done').length;
  const shown = (stage ? mine.filter((a) => a.type === stage) : mine).sort((a, b) =>
    `${b.date} ${b.startTime || ''}`.localeCompare(`${a.date} ${a.startTime || ''}`),
  );
  const totalCost = mine.filter((a) => a.status !== 'skipped').reduce((s, a) => s + (a.costPaisa || 0), 0);
  const ctx = { farmId: farm.id };

  async function changeStatus(status) {
    // Starting or reopening makes the crop occupy the plot again: re-check the area rule.
    if ((status === 'active') && plot) {
      const code = validateCycle(plot, cycles, { ...cycle, status });
      if (code) {
        const probe = { ...cycle, status };
        toast(t(code === 'cycleExceedsPlot' ? 'crop.err.exceedsPlot' : 'crop.err.overAllocated', {
          area: area.format(plot.areaSqm, unit),
          used: area.format(plotUsedBy(cycles, probe), unit),
          free: area.format(plotFreeFor(plot, cycles, probe), unit),
        }), 'error');
        return;
      }
    }
    const patch = { status };
    if (status === 'completed' && !cycle.actualHarvestDate) patch.actualHarvestDate = todayLocal();
    try {
      await cropCycleRepo.update(cycle.id, patch, ctx);
      toast(t('common.saved'));
    } catch {
      toast(t('common.saveFailed'), 'error');
    }
  }

  async function runConfirm() {
    const c = confirm;
    setConfirm(null);
    if (c.kind === 'complete') await changeStatus('completed');
    if (c.kind === 'reopen') await changeStatus('active');
    if (c.kind === 'cancel') await changeStatus('cancelled');
    if (c.kind === 'deleteActivity') {
      try {
        await activityRepo.softDelete(c.activity.id, ctx);
      } catch {
        toast(t('common.saveFailed'), 'error');
      }
    }
  }

  const confirmText = {
    complete: t('crop.completeConfirm', { name: cycle.name }),
    reopen: t('crop.reopenConfirm', { name: cycle.name }),
    cancel: t('crop.cancelConfirm', { name: cycle.name }),
    deleteActivity: t('activity.deleteConfirm'),
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title={`${cycle.name}${cycle.variety ? ` (${cycle.variety})` : ''}`}
        description={`${cycle.code} · ${t(`season.${cycle.season}`)} ${cycle.plantingDate ? cycle.plantingDate.slice(0, 4) : ''}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={cycle.status} />
            {locked && <span className="inline-flex items-center gap-1 text-xs text-muted"><Lock size={14} />{t('crop.locked')}</span>}
            <Button variant="outline" onClick={() => navigate('/crops')}><ArrowLeft size={16} />{t('common.back')}</Button>
            <Button variant="outline" disabled={locked} onClick={() => setEditOpen(true)}>{t('common.edit')}</Button>
            {cycle.status === 'planned' && <Button onClick={() => changeStatus('active')}>{t('crop.start')}</Button>}
            {cycle.status === 'active' && <Button onClick={() => setConfirm({ kind: 'complete' })}>{t('crop.complete')}</Button>}
            {locked && <Button variant="outline" onClick={() => setConfirm({ kind: 'reopen' })}>{t('crop.reopen')}</Button>}
            {(cycle.status === 'planned' || cycle.status === 'active') && (
              <Button variant="outline" onClick={() => setConfirm({ kind: 'cancel' })}>{t('crop.cancel')}</Button>
            )}
          </div>
        }
      />

      <Card title={t('crop.landPlot')}>
        <dl className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <div><dt className="text-muted">{t('crop.land')}</dt><dd className="font-medium">{land ? <Link className="text-primary hover:underline" to={`/land/${land.id}`}>{land.name}</Link> : '—'}</dd></div>
          <div><dt className="text-muted">{t('crop.plot')}</dt><dd className="font-medium">{plot?.name || '—'}</dd></div>
          <div><dt className="text-muted">{t('crop.area')}</dt><dd className="font-medium">{area.format(cycle.cultivatedAreaSqm, unit)}</dd></div>
          <div><dt className="text-muted">{t('crop.category')}</dt><dd className="font-medium">{t(`crop.cat.${cycle.category || 'other'}`)}</dd></div>
          <div><dt className="text-muted">{t('crop.plantingDate')}</dt><dd className="font-medium">{fmt.day(cycle.plantingDate)}</dd></div>
          <div><dt className="text-muted">{t('crop.expectedHarvest')}</dt><dd className="font-medium">{fmt.day(cycle.expectedHarvestDate)}</dd></div>
          <div><dt className="text-muted">{t('crop.actualHarvest')}</dt><dd className="font-medium">{fmt.day(cycle.actualHarvestDate)}</dd></div>
          <div><dt className="text-muted">{t('crop.expectedProduction')}</dt><dd className="font-medium">{cycle.expectedProductionKg ?? '—'}</dd></div>
        </dl>
        {cycle.intercrop && <p className="mt-3 text-xs text-muted">{t('crop.intercrop')}</p>}
        {cycle.notes && <p className="mt-3 text-sm">{cycle.notes}</p>}
      </Card>

      <Card title={t('lifecycle.title')}>
        <p className="mb-3 text-sm text-muted">{t('lifecycle.hint')}</p>
        <div className="flex flex-wrap gap-2">
          {LIFECYCLE.map((type, i) => {
            const n = doneCount(type);
            const active = stage === type;
            return (
              <button
                key={type}
                onClick={() => setStage(active ? null : type)}
                aria-pressed={active}
                className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm ${active ? 'border-primary bg-primary/10' : 'border-line hover:bg-surface'}`}
              >
                <span className="text-xs text-muted">{fmt.number(i + 1)}</span>
                {t(`activity.type.${type}`)}
                {n > 0 && <span className="rounded-full bg-primary px-1.5 text-xs text-white">{fmt.number(n)}</span>}
              </button>
            );
          })}
        </div>
      </Card>

      <Card
        title={`${t('activity.title')}${stage ? ` — ${t(`activity.type.${stage}`)}` : ''}`}
        actions={
          <Button size="sm" disabled={locked} title={locked ? t('crop.err.locked') : undefined} onClick={() => setActForm({ open: true, activity: null, type: stage })}>
            <Plus size={14} />{t('activity.add')}
          </Button>
        }
      >
        {shown.length === 0 ? (
          <EmptyState title={t('activity.empty')} />
        ) : (
          <ol className="space-y-3">
            {shown.map((a) => (
              <li key={a.id} className="rounded-lg border border-line p-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-medium">{t(`activity.type.${a.type}`)}</p>
                    <p className="text-xs text-muted">
                      {fmt.day(a.date)}{a.startTime ? ` · ${a.startTime}${a.endTime ? `–${a.endTime}` : ''}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={a.status} kind="activity" />
                    {a.costPaisa > 0 && <span className="text-sm font-medium">{fmt.money(a.costPaisa)}</span>}
                    <Button size="sm" variant="outline" disabled={locked} onClick={() => setActForm({ open: true, activity: a, type: null })}>{t('common.edit')}</Button>
                    <Button size="sm" variant="outline" disabled={locked} onClick={() => setConfirm({ kind: 'deleteActivity', activity: a })}>{t('common.delete')}</Button>
                  </div>
                </div>
                {(a.description || a.notes) && <p className="mt-2 text-sm text-muted">{[a.description, a.notes].filter(Boolean).join(' — ')}</p>}
              </li>
            ))}
          </ol>
        )}
        <p className="mt-4 border-t border-line pt-3 text-sm">
          {t('activity.totalCost')}: <span className="font-semibold">{fmt.money(totalCost)}</span>
        </p>
      </Card>

      <CropFormModal open={editOpen} onClose={() => setEditOpen(false)} cycle={cycle} />
      <ActivityFormModal
        open={actForm.open}
        onClose={() => setActForm({ open: false, activity: null, type: null })}
        cycle={cycle}
        activity={actForm.activity}
        presetType={actForm.type}
      />
      <ConfirmDialog
        open={!!confirm}
        danger={confirm?.kind === 'cancel' || confirm?.kind === 'deleteActivity'}
        message={confirm ? confirmText[confirm.kind] : ''}
        onConfirm={runConfirm}
        onCancel={() => setConfirm(null)}
      />
    </div>
  );
}
