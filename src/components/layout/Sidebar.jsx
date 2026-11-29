import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { ChevronDown, Sprout, X } from 'lucide-react';
import { NAV } from '../../app/nav';
import { useI18n } from '../../i18n/I18nProvider';

export function Sidebar({ collapsed, mobileOpen, onCloseMobile }) {
  const { t } = useI18n();
  const [closedGroups, setClosedGroups] = useState({});
  const toggle = (key) => setClosedGroups((s) => ({ ...s, [key]: !s[key] }));
  const hideLabel = collapsed ? 'lg:hidden' : '';

  return (
    <>
      {mobileOpen && <div className="fixed inset-0 z-30 bg-black/50 lg:hidden" onClick={onCloseMobile} />}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-sidebar text-sidebarText transition-transform lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        } ${collapsed ? 'lg:w-16' : 'lg:w-64'}`}
      >
        <div className="flex h-14 shrink-0 items-center justify-between px-4">
          <div className="flex items-center gap-2">
            <Sprout size={22} />
            <span className={`text-lg font-semibold ${hideLabel}`}>{t('app.name')}</span>
          </div>
          <button className="lg:hidden" onClick={onCloseMobile} aria-label={t('common.close')}>
            <X size={20} />
          </button>
        </div>

        <nav className="flex-1 space-y-2 overflow-y-auto px-2 pb-4">
          {NAV.map((group) => {
            const open = !closedGroups[group.key];
            return (
              <div key={group.key}>
                <button
                  onClick={() => toggle(group.key)}
                  className={`flex w-full items-center justify-between px-2 py-1 text-xs uppercase tracking-wide opacity-70 hover:opacity-100 ${hideLabel}`}
                >
                  {t(`nav.group.${group.key}`)}
                  <ChevronDown size={14} className={open ? '' : '-rotate-90'} />
                </button>
                {(open || collapsed) && (
                  <ul className="space-y-0.5">
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      return (
                        <li key={item.path}>
                          <NavLink
                            to={item.path}
                            onClick={onCloseMobile}
                            title={t(`nav.${item.key}`)}
                            className={({ isActive }) =>
                              `flex items-center gap-3 rounded-lg px-3 py-2 text-sm ${
                                isActive ? 'bg-white/20 font-medium' : 'opacity-85 hover:bg-white/10'
                              } ${collapsed ? 'lg:justify-center' : ''}`
                            }
                          >
                            <Icon size={18} className="shrink-0" />
                            <span className={hideLabel}>{t(`nav.${item.key}`)}</span>
                          </NavLink>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            );
          })}
        </nav>
      </aside>
    </>
  );
}
