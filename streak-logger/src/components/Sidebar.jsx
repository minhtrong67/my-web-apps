import { NavLink } from 'react-router-dom'
import { PanelLeftClose, PanelLeft } from 'lucide-react'
import { useLang } from '../context/LangContext'
import { useAuth } from '../context/AuthContext'
import BrandMark from './BrandMark'
import { NAV_ITEMS } from '../utils/nav'
import { Avatar } from './UserCard'

function SidebarLink({ to, label, Icon, collapsed }) {
  return (
    <NavLink
      to={to}
      title={collapsed ? label : undefined}
      aria-label={collapsed ? label : undefined}
      className={({ isActive }) =>
        `m3-ripple group flex items-center h-14 rounded-full text-sm font-semibold transition-[background-color,color,padding,gap] duration-300 ease-[var(--ease-emphasized)] ${
          collapsed ? 'justify-center' : 'gap-3 px-5'
        } ${
          isActive
            ? 'bg-[var(--md-secondary-container)] text-[var(--md-on-secondary-container)]'
            : 'text-[var(--md-on-surface-variant)]'
        }`
      }
    >
      {({ isActive }) => (
        <>
          <Icon size={22} strokeWidth={isActive ? 2.4 : 1.9} className="shrink-0" />
          {!collapsed && <span className="truncate">{label}</span>}
        </>
      )}
    </NavLink>
  )
}

/** Navigation drawer (mở rộng) hoặc rail (thu gọn), chỉ hiện từ 768px trở lên. */
export default function Sidebar({ collapsed, canToggle, onToggleCollapse }) {
  const { t } = useLang()
  const { user } = useAuth()

  return (
    <aside
      className={`hidden md:flex sticky top-0 h-dvh shrink-0 flex-col bg-[var(--md-surface)] transition-[width] duration-[350ms] ease-[var(--ease-emphasized)] ${
        collapsed ? 'w-[88px]' : 'w-[280px]'
      }`}
    >
      <div className={`flex items-center h-20 ${collapsed ? 'justify-center' : 'gap-3 px-6'}`}>
        <BrandMark size={40} />
        {!collapsed && (
          <div className="leading-tight min-w-0">
            <p className="font-bold text-lg tracking-tight text-[var(--md-on-surface)] truncate">{t('app.name')}</p>
            <p className="text-xs text-[var(--md-on-surface-variant)] truncate">{t('app.tagline')}</p>
          </div>
        )}
      </div>

      <nav className="flex-1 px-3 pt-2 space-y-1 overflow-y-auto overflow-x-hidden" aria-label={t('common.mainNavigation')}>
        {NAV_ITEMS.map(({ to, key, icon }) => (
          <SidebarLink key={to} to={to} label={t(`nav.${key}`)} Icon={icon} collapsed={collapsed} />
        ))}
      </nav>

      <div className="px-3 pb-4 pt-3 flex flex-col gap-1">
        {canToggle && (
          <button
            type="button"
            onClick={onToggleCollapse}
            className={`m3-ripple flex w-full items-center h-12 rounded-full text-sm font-semibold text-[var(--md-on-surface-variant)] ${
              collapsed ? 'justify-center' : 'gap-3 px-5'
            }`}
            title={collapsed ? t('common.expand') : t('common.collapse')}
            aria-label={collapsed ? t('common.expand') : t('common.collapse')}
          >
            {collapsed ? <PanelLeft size={20} /> : <PanelLeftClose size={20} />}
            {!collapsed && <span>{t('common.collapse')}</span>}
          </button>
        )}
        <div className={`flex items-center gap-3 py-2 ${collapsed ? 'justify-center' : 'px-4'}`}>
          <Avatar user={user} size={36} />
          {!collapsed && (
            <p className="min-w-0 text-sm font-semibold text-[var(--md-on-surface)] truncate">
              {user?.displayName || user?.email}
            </p>
          )}
        </div>
      </div>
    </aside>
  )
}
