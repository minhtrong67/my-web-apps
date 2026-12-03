import { useLocation, useNavigate } from 'react-router-dom';
import Icon from '../ui/Icon';
import { MOBILE_NAV_ITEMS } from './navConfig';
import { useT } from '../../i18n';

/** Phone bottom navigation: M3 Expressive navigation bar (@m3e/web) with a morphing active pill. */
export default function MobileNav() {
  const t = useT();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const isActive = (item) => (item.end ? pathname === item.to : pathname === item.to || pathname.startsWith(`${item.to}/`));

  return (
    <nav aria-label={t('nav.menu')} className="fixed inset-x-0 bottom-0 z-30 pb-[env(safe-area-inset-bottom)] min-[600px]:hidden" style={{ background: 'var(--md-surface-container)' }}>
      <m3e-nav-bar class="block w-full" style={{ '--m3e-nav-bar-vertical-item-width': `calc(100vw / ${MOBILE_NAV_ITEMS.length})` }}>
        {MOBILE_NAV_ITEMS.map((item) => {
          const active = isActive(item);
          return (
            <m3e-nav-item key={item.to} selected={active} aria-current={active ? 'page' : undefined} onClick={() => !active && navigate(item.to)}>
              <Icon slot="icon" name={item.icon} size={24} />
              <Icon slot="selected-icon" name={item.icon} size={24} fill />
              {t(item.labelKey)}
            </m3e-nav-item>
          );
        })}
      </m3e-nav-bar>
    </nav>
  );
}
