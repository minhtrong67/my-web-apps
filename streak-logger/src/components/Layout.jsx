import { useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { Search } from 'lucide-react'
import Sidebar from './Sidebar'
import BottomNav from './BottomNav'
import PageTitle from './PageTitle'
import ThemeSwitcher from './ThemeSwitcher'
import OfflineBanner from './OfflineBanner'
import CommandPalette from './CommandPalette'
import ScrollToTopButton from './ui/ScrollToTopButton'
import { useLang } from '../context/LangContext'
import { useMediaQuery } from '../hooks/useMediaQuery'
import { useScrolledPast } from '../hooks/useScrollPosition'

const COLLAPSE_KEY = 'streak-logger:sidebarCollapsed'

/**
 * Khung giao diện chính, thích ứng theo độ rộng cửa sổ:
 * - dưới 768px: thanh điều hướng dưới + app bar có tên trang;
 * - 768-1023px: navigation rail (chỉ biểu tượng);
 * - từ 1024px: navigation drawer đầy đủ nhãn, thu gọn được thành rail.
 */
export default function Layout() {
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(COLLAPSE_KEY) === 'true')
  const [paletteOpen, setPaletteOpen] = useState(false)
  const { pathname } = useLocation()
  const { t } = useLang()
  const scrolled = useScrolledPast(4)
  const isWide = useMediaQuery('(min-width: 1024px)')

  // Phím tắt Ctrl+K / Cmd+K mở tìm nhanh.
  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPaletteOpen((v) => !v)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const toggleCollapse = () => {
    setCollapsed((prev) => {
      const next = !prev
      localStorage.setItem(COLLAPSE_KEY, String(next))
      return next
    })
  }

  // App bar đổi sang nền tonal khi nội dung cuộn dưới nó.
  const barBg = scrolled ? 'bg-[var(--md-surface-container)]' : 'bg-[var(--md-surface)]'

  return (
    <div className="flex min-h-dvh bg-[var(--md-surface)]">
      <Sidebar collapsed={!isWide || collapsed} canToggle={isWide} onToggleCollapse={toggleCollapse} />
      <div className="flex-1 min-w-0 flex flex-col">
        <OfflineBanner />

        {/* App bar mobile: tên trang đang xem. */}
        <header
          className={`md:hidden sticky top-0 z-30 flex items-center justify-between gap-2 h-16 pl-5 pr-3 pt-[env(safe-area-inset-top)] box-content transition-colors duration-300 ${barBg}`}
        >
          <PageTitle />
          <ThemeSwitcher iconOnly />
        </header>

        {/* Thanh công cụ desktop: tìm nhanh và giao diện. */}
        <header
          className={`hidden md:flex sticky top-0 z-30 items-center justify-end gap-2 h-16 px-8 transition-colors duration-300 ${barBg}`}
        >
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            title={t('common.openCommandPalette')}
            className="m3-ripple morph inline-flex items-center gap-2 h-10 px-4 rounded-[20px] active:rounded-[10px] bg-[var(--md-surface-container-highest)] text-sm font-semibold text-[var(--md-on-surface-variant)]"
          >
            <Search size={16} />
            <span>{t('common.quickSearch')}</span>
            <kbd className="hidden lg:inline text-[10px] font-bold rounded-md px-1.5 py-0.5 bg-[var(--md-surface)]">Ctrl K</kbd>
          </button>
          <ThemeSwitcher />
        </header>

        <main
          key={pathname}
          className="page-enter flex-1 w-full max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 pt-2 md:pt-0 pb-28 md:pb-12"
        >
          <Outlet />
        </main>
      </div>
      <BottomNav />
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
      <ScrollToTopButton />
    </div>
  )
}
