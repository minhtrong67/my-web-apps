import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import Icon from '../ui/Icon';
import Logo from '../ui/Logo';
import ConfirmDialog from '../ui/ConfirmDialog';
import IconButton from '../ui/IconButton';
import { NAV_ITEMS } from './navConfig';
import { useAuth } from '../../contexts/AuthContext';
import { useT } from '../../i18n';

export default function Sidebar({ open, onClose }) {
  const t = useT();
  const { user, logout } = useAuth();
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const navigate = useNavigate();

  return (
    <>
      {/* Dims + blurs the page behind the drawer (phones / tablets). Always mounted so it can fade out with the drawer;
          above the bottom nav and the floating buttons (z-40) but below the drawer itself. */}
      <div
        className={`fixed inset-0 z-[45] bg-scrim/50 backdrop-blur-sm transition-[opacity,visibility] duration-[420ms] ease-smooth lg:hidden ${open ? 'visible opacity-100' : 'invisible pointer-events-none opacity-0'}`}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        aria-label={t('nav.menu')}
        className={`fixed inset-y-0 left-0 z-[46] flex w-[16.5rem] max-w-[85vw] flex-col rounded-r-2xl bg-surface-container-low transition-transform duration-[420ms] ease-decelerate lg:rounded-none ${
          open ? 'translate-x-0 shadow-elev-3 lg:shadow-none' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between px-6 pb-3 pt-5">
          <div className="flex items-center gap-2.5">
            <Logo size={34} />
            <p className="text-headline-sm font-bold tracking-tight text-primary">Expenser</p>
          </div>
          <IconButton icon="close" label={t('common.close')} onClick={onClose} className="-mr-3 lg:hidden" />
        </div>

        <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 pb-3">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => window.innerWidth < 1024 && onClose?.()}
              className={({ isActive }) =>
                `state-layer flex h-12 items-center gap-3 rounded-full px-4 text-label-lg transition-[background-color,color] duration-300 ease-spatial ${
                  isActive ? 'bg-secondary-container font-semibold text-on-secondary-container' : 'text-on-surface-variant'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon name={item.icon} size={24} fill={isActive} />
                  {t(item.labelKey)}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="p-3">
          <div className="flex items-center gap-3 px-2 py-1">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary-container text-title-md font-bold text-on-primary-container">
              {user?.photoURL ? (
                <img src={user.photoURL} alt="" className="h-full w-full object-cover" referrerPolicy="no-referrer" />
              ) : (
                (user?.displayName || user?.email || '?')[0]?.toUpperCase()
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="wrap-any text-title-sm text-on-surface">{user?.displayName || t('common.user')}</p>
              <p className="wrap-any text-body-sm text-on-surface-variant">{user?.email}</p>
            </div>
            <IconButton icon="logout" label={t('common.logout')} variant="danger" onClick={() => setLogoutOpen(true)} />
          </div>
        </div>
      </aside>
      <ConfirmDialog
        open={logoutOpen}
        onClose={() => setLogoutOpen(false)}
        onConfirm={async () => {
          setLoggingOut(true);
          try {
            navigate('/login', { replace: true });
            await logout();
          } finally {
            setLoggingOut(false);
            setLogoutOpen(false);
          }
        }}
        loading={loggingOut}
        confirmText={t('common.logout')}
        confirmIcon="logout"
        message={t('settings.logoutConfirm')}
      />
    </>
  );
}
