import { Link, useLocation } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { findNav } from '../../app/nav';
import { useI18n } from '../../i18n/I18nProvider';

export function Breadcrumb() {
  const { pathname } = useLocation();
  const { t } = useI18n();
  const item = findNav(pathname);
  if (!item) return null;
  return (
    <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-1 text-sm text-muted">
      <Link to="/dashboard" className="hover:text-ink">
        {t('nav.home')}
      </Link>
      <ChevronRight size={14} />
      <span>{t(`nav.group.${item.group}`)}</span>
      <ChevronRight size={14} />
      <span className="text-ink">{t(`nav.${item.key}`)}</span>
    </nav>
  );
}
