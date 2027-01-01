import {
  FolderOpen,
  History,
  Keyboard,
  Moon,
  Redo2,
  Sun,
  Undo2,
} from 'lucide-react'

interface HeaderProps {
  hasTrack: boolean
  isDark: boolean
  canUndo: boolean
  canRedo: boolean
  historyCount: number
  onToggleTheme: () => void
  onOpenFile: () => void
  onUndo: () => void
  onRedo: () => void
  onOpenShortcuts: () => void
  onOpenHistory: () => void
  onGoHome: () => void
}

export function Header({
  hasTrack,
  isDark,
  canUndo,
  canRedo,
  historyCount,
  onToggleTheme,
  onOpenFile,
  onUndo,
  onRedo,
  onOpenShortcuts,
  onOpenHistory,
  onGoHome,
}: HeaderProps) {
  return (
    <header
      className="sticky top-0 z-30 border-b backdrop-blur-md"
      style={{
        backgroundColor: 'color-mix(in srgb, var(--bg-surface) 88%, transparent)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-3 px-3 sm:px-5">
        {/* Brand */}
        <button
          id="brand-home-btn"
          type="button"
          onClick={onGoHome}
          className="group flex items-center gap-2.5 rounded-lg py-1 pr-2 text-left transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
          title="Về trang bắt đầu"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#15181C] ring-1 ring-white/10">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true">
              <rect x="3" y="9.5" width="2.2" height="5" rx="1.1" fill="#F59E0B" opacity="0.65" />
              <rect x="7" y="6" width="2.2" height="12" rx="1.1" fill="#F59E0B" opacity="0.88" />
              <rect x="11" y="3" width="2.2" height="18" rx="1.1" fill="#FF6B35" />
              <rect x="15" y="7" width="2.2" height="10" rx="1.1" fill="#F59E0B" opacity="0.9" />
              <rect x="19" y="10" width="2.2" height="4" rx="1.1" fill="#F59E0B" opacity="0.6" />
            </svg>
          </span>
          <div className="flex flex-col leading-none">
            <span className="text-[15px] font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
              WaveCut
            </span>
            <span className="mt-0.5 hidden text-[10px] font-medium sm:block" style={{ color: 'var(--text-muted)' }}>
              Audio Studio
            </span>
          </div>
        </button>

        {/* Actions */}
        <div className="flex items-center gap-1 sm:gap-1.5">
          {hasTrack && (
            <>
              <div
                className="mr-1 flex items-center rounded-lg border p-0.5"
                style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-elevated)' }}
              >
                <button
                  id="undo-btn"
                  type="button"
                  onClick={onUndo}
                  disabled={!canUndo}
                  title="Hoàn tác (Ctrl+Z)"
                  aria-label="Hoàn tác"
                  className="flex h-7 w-7 items-center justify-center rounded-md transition-colors hover:bg-[var(--bg-hover)] disabled:cursor-not-allowed disabled:opacity-35"
                  style={{ color: 'var(--text-primary)' }}
                >
                  <Undo2 className="h-3.5 w-3.5" />
                </button>
                <button
                  id="redo-btn"
                  type="button"
                  onClick={onRedo}
                  disabled={!canRedo}
                  title="Làm lại (Ctrl+Y)"
                  aria-label="Làm lại"
                  className="flex h-7 w-7 items-center justify-center rounded-md transition-colors hover:bg-[var(--bg-hover)] disabled:cursor-not-allowed disabled:opacity-35"
                  style={{ color: 'var(--text-primary)' }}
                >
                  <Redo2 className="h-3.5 w-3.5" />
                </button>
              </div>

              <button
                id="open-another-file-btn"
                type="button"
                onClick={onOpenFile}
                className="flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors hover:bg-[var(--bg-hover)]"
                style={{
                  borderColor: 'var(--border-subtle)',
                  backgroundColor: 'var(--bg-elevated)',
                  color: 'var(--text-primary)',
                }}
              >
                <FolderOpen className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
                <span className="hidden sm:inline">Đổi file</span>
              </button>
            </>
          )}

          <button
            id="export-history-btn"
            type="button"
            onClick={onOpenHistory}
            title="Lịch sử file đã xuất"
            aria-label="Lịch sử file đã xuất"
            className="relative flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors hover:bg-[var(--bg-hover)]"
            style={{
              borderColor: 'var(--border-subtle)',
              backgroundColor: 'var(--bg-elevated)',
              color: 'var(--text-primary)',
            }}
          >
            <History className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Đã xuất</span>
            {historyCount > 0 && (
              <span
                className="font-mono-num flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-semibold"
                style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
              >
                {historyCount}
              </span>
            )}
          </button>

          <button
            id="shortcuts-btn"
            type="button"
            onClick={onOpenShortcuts}
            title="Phím tắt (?)"
            aria-label="Xem phím tắt"
            className="flex h-8 w-8 items-center justify-center rounded-lg border transition-colors hover:bg-[var(--bg-hover)]"
            style={{
              borderColor: 'var(--border-subtle)',
              backgroundColor: 'var(--bg-elevated)',
              color: 'var(--text-secondary)',
            }}
          >
            <Keyboard className="h-3.5 w-3.5" />
          </button>

          <button
            id="theme-toggle-btn"
            type="button"
            onClick={onToggleTheme}
            title={isDark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
            aria-label={isDark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
            className="flex h-8 w-8 items-center justify-center rounded-lg border transition-colors hover:bg-[var(--bg-hover)]"
            style={{
              borderColor: 'var(--border-subtle)',
              backgroundColor: 'var(--bg-elevated)',
              color: 'var(--text-secondary)',
            }}
          >
            {isDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>
    </header>
  )
}
