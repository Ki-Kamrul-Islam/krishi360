import { useLocation } from 'react-router-dom';
import { Hammer } from 'lucide-react';
import { Card, EmptyState } from '../../components/ui';
import { findNav } from '../../app/nav';
import { useI18n } from '../../i18n/I18nProvider';

// Honest placeholder for modules that are planned but not built yet.
export default function ModulePlaceholder() {
  const { pathname } = useLocation();
  const { t } = useI18n();
  const item = findNav(pathname);
  if (!item) return null;
  const name = t(`nav.${item.key}`);
  return (
    <Card>
      <EmptyState
        icon={Hammer}
        title={t('placeholder.title', { phase: item.phase })}
        description={t('placeholder.body', { name, phase: item.phase })}
      />
    </Card>
  );
}
