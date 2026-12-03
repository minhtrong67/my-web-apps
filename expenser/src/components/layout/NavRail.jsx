import { useLocation, useNavigate } from 'react-router-dom';
import Icon from '../ui/Icon';
import Logo from '../ui/Logo';
import { NAV_ITEMS } from './navConfig';
import { useT } from '../../i18n';

/**
 * Navigation rail for medium windows (600-1023px, e.g. tablets in portrait): every destination, in the same order
 * as the drawer. It scrolls when the window is too short to show them all (landscape).
 */
export default function NavRail() {
  const t = useT();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const isActive = (item) => (item.end ? pathname === item.to : pathname === item.to || pathname.startsWith(`${item.to}/`));

  return (
    <nav aria-label={t('nav.menu')} className="fixed inset-y-0 left-0 z-30 hidden w-[5.5rem] flex-col items-center gap-1 bg-surface-container-low pb-3 pt-4 min-[600px]:flex lg:hidden">
      <Logo size={40} className="mb-1 mt-1 shrink-0" />
      <div className="no-scrollbar min-h-0 w-full flex-1 overflow-y-auto">
      <m3e-nav-rail class="block w-full" style={{ '--m3e-nav-rail-container-color': 'transparent' }}>
        {NAV_ITEMS.map((item) => {
          const active = isActive(item);
          return (
            <m3e-nav-item key={item.to} selected={active} aria-current={active ? 'page' : undefined} onClick={() => !active && navigate(item.to)}>
              <Icon slot="icon" name={item.icon} size={24} />
              <Icon slot="selected-icon" name={item.icon} size={24} fill />
              {t(item.labelKey)}
            </m3e-nav-item>
          );
        })}
      </m3e-nav-rail>
      </div>
    </nav>
  );
}
