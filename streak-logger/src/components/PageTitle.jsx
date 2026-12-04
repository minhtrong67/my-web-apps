import { useLocation } from 'react-router-dom'
import { useLang } from '../context/LangContext'
import { NAV_ITEMS } from '../utils/nav'

/** Tên trang đang xem, hiển thị trên app bar mobile. */
export default function PageTitle() {
  const { t } = useLang()
  const { pathname } = useLocation()
  const item = NAV_ITEMS.find((n) => n.to === pathname)
  if (!item) return null

  return (
    <p key={pathname} className="anim-title text-xl font-bold tracking-tight text-[var(--md-on-surface)] truncate">
      {t(`nav.${item.key}`)}
    </p>
  )
}
