import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, Menu, Monitor, Moon, PanelLeft, Sun, UserCircle2, Wifi, WifiOff } from 'lucide-react';
import { useI18n } from '../../i18n/I18nProvider';
import { useTheme } from '../../theme/ThemeProvider';
import { useFarm } from '../../features/farm/FarmProvider';
import { useOnline } from '../../hooks/useOnline';
import { Drawer } from '../ui/Overlay';
import { EmptyState } from '../ui/Misc';

const iconBtn = 'inline-flex h-9 w-9 items-center justify-center rounded-lg text-ink hover:bg-surface';
const MODE_ORDER = ['light', 'dark', 'system'];
const MODE_ICON = { light: Sun, dark: Moon, system: Monitor };

export function Topbar({ onToggleCollapse, onOpenMobile }) {
  const { t, lang, setLang } = useI18n();
  const { mode, setMode } = useTheme();
  const { farm } = useFarm();
  const online = useOnline();
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const ModeIcon = MODE_ICON[mode];
  const nextMode = MODE_ORDER[(MODE_ORDER.indexOf(mode) + 1) % MODE_ORDER.length];

  return (
    <header className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b border-line bg-card px-3">
      <button className={`${iconBtn} lg:hidden`} onClick={onOpenMobile} aria-label={t('common.openMenu')}>
        <Menu size={20} />
      </button>
      <button className={`${iconBtn} hidden lg:inline-flex`} onClick={onToggleCollapse} aria-label={t('common.toggleSidebar')}>
        <PanelLeft size={20} />
      </button>

      <div className="flex-1" />

      <span
        className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-medium ${
          online ? 'bg-primary/15 text-primary' : 'bg-red-500/15 text-red-600'
        }`}
      >
        {online ? <Wifi size={14} /> : <WifiOff size={14} />}
        <span className="hidden sm:inline">{online ? t('status.online') : t('status.offline')}</span>
      </span>

      <button
        className="inline-flex h-9 items-center rounded-lg border border-line px-2 text-xs font-semibold hover:bg-surface"
        onClick={() => setLang(lang === 'bn' ? 'en' : 'bn')}
        aria-label={t('lang.switchTo')}
        title={t('lang.switchTo')}
      >
        {lang === 'bn' ? 'EN' : 'বাং'}
      </button>

      <button className={iconBtn} onClick={() => setMode(nextMode)} aria-label={t('theme.toggle')} title={t(`theme.mode.${mode}`)}>
        <ModeIcon size={18} />
      </button>

      <button className={iconBtn} onClick={() => setNotifOpen(true)} aria-label={t('notifications.title')}>
        <Bell size={18} />
      </button>

      <div className="relative">
        <button className={iconBtn} onClick={() => setProfileOpen((v) => !v)} aria-label={t('profile.menu')}>
          <UserCircle2 size={22} />
        </button>
        {profileOpen && (
          <>
            <div className="fixed inset-0 z-30" onClick={() => setProfileOpen(false)} />
            <div className="absolute right-0 z-40 mt-2 w-60 rounded-xl border border-line bg-card p-3 text-sm">
              <p className="text-xs text-muted">{t('profile.localUser')}</p>
              <p className="mt-2 text-xs text-muted">{t('profile.farm')}</p>
              <p className="font-medium">{farm?.name}</p>
              <Link
                to="/settings/farm"
                onClick={() => setProfileOpen(false)}
                className="mt-3 block rounded-lg px-2 py-2 hover:bg-surface"
              >
                {t('nav.farmSettings')}
              </Link>
            </div>
          </>
        )}
      </div>

      <Drawer open={notifOpen} onClose={() => setNotifOpen(false)} title={t('notifications.title')}>
        <EmptyState icon={Bell} title={t('notifications.empty')} description={t('notifications.emptyNote')} />
      </Drawer>
    </header>
  );
}
