import {
  FolderOpen,
  LayoutGrid,
  Maximize2,
  Moon,
  Plus,
  Share2,
  SlidersHorizontal,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { t } from '../constants/i18n'
import type { Language, ThemeMode } from '../types/wheel'

interface HeaderProps {
  lang: Language
  theme: ThemeMode
  isMuted: boolean
  wheelTitle: string
  savedCount: number
  onTitleChange: (title: string) => void
  onNewWheel: () => void
  onOpenPresets: () => void
  onOpenSaved: () => void
  onOpenCustomize: () => void
  onOpenShare: () => void
  onToggleFullscreen: () => void
  onToggleMute: () => void
  onToggleLang: () => void
  onToggleTheme: () => void
}

function BrandMark() {
  return (
    <svg viewBox="0 0 32 32" className="h-7 w-7 shrink-0" aria-hidden="true">
      <circle cx="16" cy="16" r="15" fill="#18181B" />
      <path d="M16 16 L16 2 A14 14 0 0 1 28.1 9 Z" fill="#E14D2A" />
      <path d="M16 16 L28.1 9 A14 14 0 0 1 28.1 23 Z" fill="#F59E0B" />
      <path d="M16 16 L28.1 23 A14 14 0 0 1 16 30 Z" fill="#0D9488" />
      <path d="M16 16 L16 30 A14 14 0 0 1 3.9 23 Z" fill="#2563EB" />
      <path d="M16 16 L3.9 23 A14 14 0 0 1 3.9 9 Z" fill="#E11D48" />
      <path d="M16 16 L3.9 9 A14 14 0 0 1 16 2 Z" fill="#15803D" />
      <circle cx="16" cy="16" r="4.8" fill="#FAF8F4" stroke="#18181B" strokeWidth="1.5" />
      <circle cx="16" cy="16" r="1.8" fill="#E14D2A" />
    </svg>
  )
}

export function Header({
  lang,
  theme,
  isMuted,
  wheelTitle,
  savedCount,
  onTitleChange,
  onNewWheel,
  onOpenPresets,
  onOpenSaved,
  onOpenCustomize,
  onOpenShare,
  onToggleFullscreen,
  onToggleMute,
  onToggleLang,
  onToggleTheme,
}: HeaderProps) {
  const dict = t(lang)
  const isDarkActive =
    theme === 'dark' ||
    (theme === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches)

  return (
    <header
      className="sticky top-0 z-30 border-b backdrop-blur-md"
      style={{
        backgroundColor: 'color-mix(in srgb, var(--bg-canvas) 88%, transparent)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      <div className="mx-auto flex h-15 max-w-[1440px] items-center justify-between gap-3 px-4 lg:px-6">
        {/* Left: Brand & Editable Wheel Title */}
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex shrink-0 items-center gap-2.5">
            <BrandMark />
            <span
              className="hidden text-[15px] font-extrabold tracking-tight sm:inline"
              style={{ color: 'var(--text-primary)' }}
            >
              {dict.brand}
            </span>
          </div>

          <span
            className="hidden h-5 w-px shrink-0 sm:inline-block"
            style={{ backgroundColor: 'var(--border-strong)' }}
          />

          <input
            id="input-wheel-title"
            type="text"
            value={wheelTitle}
            onChange={(e) => onTitleChange(e.target.value)}
            placeholder={dict.wheelTitlePlaceholder}
            aria-label={dict.wheelTitlePlaceholder}
            className="min-w-0 max-w-[200px] truncate rounded-lg border border-transparent bg-transparent px-2 py-1 text-sm font-semibold transition-colors hover:border-[var(--border-subtle)] hover:bg-[var(--bg-surface)] focus:border-[var(--border-strong)] focus:bg-[var(--bg-surface)] focus:outline-none sm:max-w-[240px]"
            style={{ color: 'var(--text-primary)' }}
          />
        </div>

        {/* Right: Primary Navigation & Utility Actions */}
        <nav className="flex shrink-0 items-center gap-1" aria-label="Primary actions">
          <button
            id="btn-new-wheel"
            type="button"
            onClick={onNewWheel}
            className="hidden items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors hover:bg-[var(--bg-surface-hover)] md:inline-flex"
            style={{ color: 'var(--text-secondary)' }}
            title={dict.newWheel}
          >
            <Plus className="h-4 w-4 shrink-0" />
            <span>{dict.newWheel}</span>
          </button>

          <button
            id="btn-open-presets"
            type="button"
            onClick={onOpenPresets}
            className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors hover:bg-[var(--bg-surface-hover)]"
            style={{ color: 'var(--text-secondary)' }}
            title={dict.presets}
          >
            <LayoutGrid className="h-4 w-4 shrink-0" />
            <span className="hidden lg:inline">{dict.presets}</span>
          </button>

          <button
            id="btn-open-saved"
            type="button"
            onClick={onOpenSaved}
            className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors hover:bg-[var(--bg-surface-hover)]"
            style={{ color: 'var(--text-secondary)' }}
            title={dict.savedWheels}
          >
            <FolderOpen className="h-4 w-4 shrink-0" />
            <span className="hidden lg:inline">{dict.savedWheels}</span>
            {savedCount > 1 && (
              <span
                className="hidden rounded-md px-1.5 py-0.5 font-mono text-[10px] font-semibold lg:inline"
                style={{
                  backgroundColor: 'var(--bg-surface-muted)',
                  color: 'var(--text-secondary)',
                }}
              >
                {savedCount}
              </span>
            )}
          </button>

          <button
            id="btn-open-customize"
            type="button"
            onClick={onOpenCustomize}
            className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors hover:bg-[var(--bg-surface-hover)]"
            style={{ color: 'var(--text-secondary)' }}
            title={dict.customize}
          >
            <SlidersHorizontal className="h-4 w-4 shrink-0" />
            <span className="hidden sm:inline">{dict.customize}</span>
          </button>

          <button
            id="btn-open-share"
            type="button"
            onClick={onOpenShare}
            className="ml-0.5 inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-white shadow-sm transition-all hover:opacity-92 active:scale-[0.98]"
            style={{ backgroundColor: 'var(--accent)' }}
            title={dict.share}
          >
            <Share2 className="h-3.5 w-3.5 shrink-0" />
            <span className="hidden sm:inline">{dict.share}</span>
          </button>

          <span
            className="mx-1 hidden h-5 w-px sm:inline-block"
            style={{ backgroundColor: 'var(--border-subtle)' }}
          />

          <button
            id="btn-toggle-fullscreen"
            type="button"
            onClick={onToggleFullscreen}
            className="hidden h-8 w-8 items-center justify-center rounded-xl transition-colors hover:bg-[var(--bg-surface-hover)] sm:inline-flex"
            style={{ color: 'var(--text-secondary)' }}
            title={`${dict.fullscreen} (F)`}
            aria-label={dict.fullscreen}
          >
            <Maximize2 className="h-4 w-4" />
          </button>

          <button
            id="btn-toggle-mute"
            type="button"
            onClick={onToggleMute}
            className="inline-flex h-8 w-8 items-center justify-center rounded-xl transition-colors hover:bg-[var(--bg-surface-hover)]"
            style={{ color: isMuted ? 'var(--accent)' : 'var(--text-secondary)' }}
            title={isMuted ? `${dict.unmute} (M)` : `${dict.mute} (M)`}
            aria-label={isMuted ? dict.unmute : dict.mute}
          >
            {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>

          <button
            id="btn-toggle-lang"
            type="button"
            onClick={onToggleLang}
            className="inline-flex h-8 items-center justify-center rounded-xl px-2 font-mono text-[11px] font-bold tracking-wider uppercase transition-colors hover:bg-[var(--bg-surface-hover)]"
            style={{ color: 'var(--text-secondary)' }}
            title={lang === 'vi' ? 'Switch to English' : 'Chuyển sang Tiếng Việt'}
          >
            {lang === 'vi' ? 'VI' : 'EN'}
          </button>

          <button
            id="btn-toggle-theme"
            type="button"
            onClick={onToggleTheme}
            className="inline-flex h-8 w-8 items-center justify-center rounded-xl transition-colors hover:bg-[var(--bg-surface-hover)]"
            style={{ color: 'var(--text-secondary)' }}
            title={isDarkActive ? dict.themeLight : dict.themeDark}
            aria-label={isDarkActive ? dict.themeLight : dict.themeDark}
          >
            {isDarkActive ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </nav>
      </div>
    </header>
  )
}
