import { useI18n } from '../../i18n/I18nProvider';

const STYLE = {
  planned: 'bg-blue-500/15 text-blue-600',
  active: 'bg-primary/15 text-primary',
  completed: 'bg-muted/20 text-muted',
  cancelled: 'bg-red-500/15 text-red-600',
  done: 'bg-primary/15 text-primary',
  skipped: 'bg-muted/20 text-muted',
};

/** kind = 'crop' | 'activity' (they use different labels for "planned"/"done"). */
export default function StatusBadge({ status, kind = 'crop' }) {
  const { t } = useI18n();
  return (
    <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${STYLE[status] || ''}`}>
      {t(`${kind === 'crop' ? 'crop.status' : 'activity.status'}.${status}`)}
    </span>
  );
}
