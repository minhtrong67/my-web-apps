import { useRef, useState } from 'react'
import {
  ImagePlus,
  Monitor,
  Moon,
  Palette,
  Play,
  RotateCcw,
  Sparkles,
  Sun,
  Timer,
  Trash2,
  Volume2,
  X,
} from 'lucide-react'
import { t } from '../constants/i18n'
import { COLOR_PALETTES } from '../constants/palettes'
import type {
  ConfettiLevel,
  FontScale,
  Language,
  LanguageMode,
  PointerPosition,
  SpinSettings,
  ThemeMode,
  TickSoundType,
  WinSoundType,
} from '../types/wheel'
import { wheelAudio } from '../utils/audio'

interface CustomizeModalProps {
  open: boolean
  lang: Language
  langMode: LanguageMode
  theme: ThemeMode
  isDarkActive: boolean
  settings: SpinSettings
  onChange: (patch: Partial<SpinSettings>) => void
  onChangeLangMode: (mode: LanguageMode) => void
  onChangeTheme: (theme: ThemeMode) => void
  onResetDefaults: () => void
  onClose: () => void
  onToast: (msg: string) => void
}

function ToggleRow({
  label,
  checked,
  onChange,
}: {
  label: string
  checked: boolean
  onChange: (next: boolean) => void
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 py-2">
      <span className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
        {label}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className="relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors"
        style={{ backgroundColor: checked ? 'var(--accent)' : 'var(--bg-surface-hover)' }}
      >
        <span
          className={`inline-block h-4.5 w-4.5 rounded-full bg-white shadow-sm transition-transform ${
            checked ? 'translate-x-[22px]' : 'translate-x-[3px]'
          }`}
        />
      </button>
    </label>
  )
}

export function CustomizeModal({
  open,
  lang,
  langMode,
  theme,
  isDarkActive,
  settings,
  onChange,
  onChangeLangMode,
  onChangeTheme,
  onResetDefaults,
  onClose,
  onToast,
}: CustomizeModalProps) {
  const dict = t(lang)
  const [tab, setTab] = useState<'during' | 'after' | 'appearance'>('during')
  const fileRef = useRef<HTMLInputElement | null>(null)

  if (!open) return null

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 2 * 1024 * 1024) {
      onToast(dict.toastImageError)
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onChange({ centerImage: reader.result })
        onToast(dict.toastLogoUpdated)
      }
    }
    reader.readAsDataURL(file)
    e.target.value = ''
  }

  const updateCustomColor = (idx: number, hex: string) => {
    const next = [...settings.customColors]
    next[idx] = hex
    onChange({ paletteId: 'custom', customColors: next })
  }

  const addCustomColor = () => {
    const extras = ['#E14D2A', '#F59E0B', '#0D9488', '#2563EB', '#E11D48', '#15803D', '#0EA5E9', '#D97706']
    const next = [...settings.customColors, extras[settings.customColors.length % extras.length]]
    onChange({ paletteId: 'custom', customColors: next })
  }

  const removeCustomColor = (idx: number) => {
    if (settings.customColors.length <= 2) return
    const next = settings.customColors.filter((_, i) => i !== idx)
    onChange({ paletteId: 'custom', customColors: next })
  }

  return (
    <div
      className="animate-backdrop-in fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[3px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="customize-modal-title"
    >
      <div
        className="animate-modal-in flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
          boxShadow: 'var(--shadow-lg)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="flex shrink-0 items-center justify-between border-b px-6 py-4"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <h2 id="customize-modal-title" className="text-lg font-extrabold tracking-tight" style={{ color: 'var(--text-primary)' }}>
            {dict.customizeTitle}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full transition-colors hover:bg-[var(--bg-surface-muted)]"
            style={{ color: 'var(--text-secondary)' }}
            aria-label={dict.close}
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        {/* Tabs */}
        <div
          className="flex shrink-0 gap-1 border-b px-6 py-2"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          {[
            { id: 'during' as const, label: dict.tabDuringSpin, icon: Timer },
            { id: 'after' as const, label: dict.tabAfterSpin, icon: Sparkles },
            { id: 'appearance' as const, label: dict.tabAppearance, icon: Palette },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-colors"
              style={{
                backgroundColor: tab === id ? 'var(--bg-surface-muted)' : 'transparent',
                color: tab === id ? 'var(--text-primary)' : 'var(--text-secondary)',
              }}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {tab === 'during' && (
            <div className="space-y-6">
              {/* Spin Duration */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                    {dict.spinDuration}
                  </label>
                  <span
                    className="rounded-lg px-2 py-0.5 font-mono text-xs font-bold tabular-nums"
                    style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-ink)' }}
                  >
                    {settings.spinDuration} {dict.seconds}
                  </span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={20}
                  step={1}
                  value={settings.spinDuration}
                  onChange={(e) => onChange({ spinDuration: Number(e.target.value) })}
                  className="studio-slider w-full"
                />
                <div className="mt-1 flex justify-between font-mono text-[10px]" style={{ color: 'var(--text-muted)' }}>
                  <span>2s</span>
                  <span>10s</span>
                  <span>20s</span>
                </div>
              </div>

              {/* Tick Sound */}
              <div>
                <label className="mb-2 block text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                  {dict.tickSound}
                </label>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {(
                    [
                      ['classic', dict.tickClassic],
                      ['wood', dict.tickWood],
                      ['soft', dict.tickSoft],
                      ['none', dict.tickNone],
                    ] as Array<[TickSoundType, string]>
                  ).map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => {
                        onChange({ tickSound: value })
                        if (value !== 'none') wheelAudio.playTick(value, Math.max(0.4, settings.volume), 0.6)
                      }}
                      className="flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-semibold transition-all"
                      style={{
                        borderColor: settings.tickSound === value ? 'var(--accent)' : 'var(--border-subtle)',
                        backgroundColor: settings.tickSound === value ? 'var(--accent-soft)' : 'var(--bg-canvas)',
                        color: settings.tickSound === value ? 'var(--accent-ink)' : 'var(--text-primary)',
                      }}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Volume */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label className="flex items-center gap-1.5 text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                    <Volume2 className="h-4 w-4" style={{ color: 'var(--text-secondary)' }} />
                    {dict.volume}
                  </label>
                  <span className="font-mono text-xs font-semibold tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                    {Math.round(settings.volume * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings.volume}
                  onChange={(e) => onChange({ volume: Number(e.target.value) })}
                  className="studio-slider w-full"
                />
              </div>

              {/* Pointer Position */}
              <div>
                <label className="mb-2 block text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                  {dict.pointerPosition}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      ['right', dict.pointerRight],
                      ['top', dict.pointerTop],
                    ] as Array<[PointerPosition, string]>
                  ).map(([pos, label]) => (
                    <button
                      key={pos}
                      type="button"
                      onClick={() => onChange({ pointerPosition: pos })}
                      className="rounded-xl border px-3 py-2.5 text-xs font-semibold transition-all"
                      style={{
                        borderColor: settings.pointerPosition === pos ? 'var(--accent)' : 'var(--border-subtle)',
                        backgroundColor: settings.pointerPosition === pos ? 'var(--accent-soft)' : 'var(--bg-canvas)',
                        color: settings.pointerPosition === pos ? 'var(--accent-ink)' : 'var(--text-primary)',
                      }}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Toggles */}
              <div className="divide-y border-t pt-2" style={{ borderColor: 'var(--border-subtle)' }}>
                <ToggleRow
                  label={dict.slowSpinIdle}
                  checked={settings.slowSpinWhenIdle}
                  onChange={(v) => onChange({ slowSpinWhenIdle: v })}
                />
                <ToggleRow
                  label={dict.pointerBounce}
                  checked={settings.pointerBounce}
                  onChange={(v) => onChange({ pointerBounce: v })}
                />
                <ToggleRow
                  label={dict.showProbabilities}
                  checked={settings.showProbabilities}
                  onChange={(v) => onChange({ showProbabilities: v })}
                />
              </div>
            </div>
          )}

          {tab === 'after' && (
            <div className="space-y-6">
              {/* Win Sound */}
              <div>
                <label className="mb-2 block text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                  {dict.winSound}
                </label>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {(
                    [
                      ['fanfare', dict.winFanfare],
                      ['chime', dict.winChime],
                      ['bell', dict.winBell],
                      ['applause', dict.winApplause],
                      ['none', dict.winNone],
                    ] as Array<[WinSoundType, string]>
                  ).map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => {
                        onChange({ winSound: value })
                        if (value !== 'none') wheelAudio.playWin(value, Math.max(0.45, settings.volume))
                      }}
                      className="flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-semibold transition-all"
                      style={{
                        borderColor: settings.winSound === value ? 'var(--accent)' : 'var(--border-subtle)',
                        backgroundColor: settings.winSound === value ? 'var(--accent-soft)' : 'var(--bg-canvas)',
                        color: settings.winSound === value ? 'var(--accent-ink)' : 'var(--text-primary)',
                      }}
                    >
                      {value !== 'none' && <Play className="h-3 w-3 shrink-0" />}
                      <span>{label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Confetti Level */}
              <div>
                <label className="mb-2 block text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                  {dict.confettiLevel}
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      ['none', dict.confettiNone],
                      ['light', dict.confettiLight],
                      ['festive', dict.confettiFestive],
                    ] as Array<[ConfettiLevel, string]>
                  ).map(([lvl, label]) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => onChange({ confetti: lvl })}
                      className="rounded-xl border px-3 py-2.5 text-xs font-semibold transition-all"
                      style={{
                        borderColor: settings.confetti === lvl ? 'var(--accent)' : 'var(--border-subtle)',
                        backgroundColor: settings.confetti === lvl ? 'var(--accent-soft)' : 'var(--bg-canvas)',
                        color: settings.confetti === lvl ? 'var(--accent-ink)' : 'var(--text-primary)',
                      }}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Winner Message */}
              <div>
                <label className="mb-2 block text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                  {dict.winnerMessage}
                </label>
                <input
                  type="text"
                  value={settings.winnerMessage}
                  onChange={(e) => onChange({ winnerMessage: e.target.value })}
                  placeholder={dict.winnerDefaultTitle}
                  className="w-full rounded-xl border px-3.5 py-2.5 text-sm focus:border-[var(--accent)] focus:outline-none"
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>

              {/* Toggles */}
              <div className="divide-y border-t pt-2" style={{ borderColor: 'var(--border-subtle)' }}>
                <ToggleRow
                  label={dict.showWinnerModal}
                  checked={settings.showWinnerModal}
                  onChange={(v) => onChange({ showWinnerModal: v })}
                />
                <ToggleRow
                  label={dict.autoRemoveWinner}
                  checked={settings.autoRemoveWinner}
                  onChange={(v) =>
                    onChange({
                      autoRemoveWinner: v,
                      ...(v ? { autoHideWinner: false } : {}),
                    })
                  }
                />
                <ToggleRow
                  label={dict.autoHideWinner}
                  checked={settings.autoHideWinner}
                  onChange={(v) =>
                    onChange({
                      autoHideWinner: v,
                      ...(v ? { autoRemoveWinner: false } : {}),
                    })
                  }
                />
              </div>
            </div>
          )}

          {tab === 'appearance' && (
            <div className="space-y-6">
              {/* Theme & Language */}
              <div className="space-y-4">
                <div>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <label className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                      {dict.themeTitle}
                    </label>
                    {theme === 'system' && (
                      <span className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>
                        {dict.usingSystemPrefix}: {isDarkActive ? dict.themeDark : dict.themeLight}
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        ['light', dict.themeLight, Sun],
                        ['dark', dict.themeDark, Moon],
                        ['system', dict.themeSystem, Monitor],
                      ] as Array<[ThemeMode, string, typeof Sun]>
                    ).map(([value, label, Icon]) => {
                      const active = theme === value
                      return (
                        <button
                          key={value}
                          id={`btn-customize-theme-${value}`}
                          type="button"
                          onClick={() => onChangeTheme(value)}
                          className="flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-semibold transition-all"
                          style={{
                            borderColor: active ? 'var(--accent)' : 'var(--border-subtle)',
                            backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-canvas)',
                            color: active ? 'var(--accent-ink)' : 'var(--text-primary)',
                          }}
                        >
                          <Icon className="h-3.5 w-3.5 shrink-0" />
                          <span>{label}</span>
                        </button>
                      )
                    })}
                  </div>
                </div>

                <div>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <label className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                      {dict.languageTitle}
                    </label>
                    {langMode === 'system' && (
                      <span className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>
                        {dict.usingSystemPrefix}: {lang === 'vi' ? dict.langVi : dict.langEn}
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        ['vi', dict.langVi],
                        ['en', dict.langEn],
                        ['system', dict.langSystem],
                      ] as Array<[LanguageMode, string]>
                    ).map(([value, label]) => {
                      const active = langMode === value
                      return (
                        <button
                          key={value}
                          id={`btn-customize-lang-${value}`}
                          type="button"
                          onClick={() => onChangeLangMode(value)}
                          className="flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-semibold transition-all"
                          style={{
                            borderColor: active ? 'var(--accent)' : 'var(--border-subtle)',
                            backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-canvas)',
                            color: active ? 'var(--accent-ink)' : 'var(--text-primary)',
                          }}
                        >
                          {value === 'system' ? (
                            <Monitor className="h-3.5 w-3.5 shrink-0" />
                          ) : (
                            <span className="font-mono text-[10px] font-bold uppercase opacity-70">
                              {value}
                            </span>
                          )}
                          <span>{label}</span>
                        </button>
                      )
                    })}
                  </div>
                </div>
              </div>

              {/* Curated Color Palettes */}
              <div>
                <label className="mb-2.5 block text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                  {dict.paletteTitle}
                </label>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {COLOR_PALETTES.map((pal) => {
                    const active = settings.paletteId === pal.id
                    return (
                      <button
                        key={pal.id}
                        type="button"
                        onClick={() => onChange({ paletteId: pal.id })}
                        className="flex flex-col gap-2 rounded-2xl border p-3 text-left transition-all"
                        style={{
                          borderColor: active ? 'var(--accent)' : 'var(--border-subtle)',
                          backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-canvas)',
                        }}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
                            {pal.name[lang]}
                          </span>
                          {active && (
                            <span
                              className="h-2 w-2 rounded-full"
                              style={{ backgroundColor: 'var(--accent)' }}
                            />
                          )}
                        </div>
                        <div className="flex h-5 w-full overflow-hidden rounded-lg">
                          {pal.colors.map((hex, i) => (
                            <span key={i} className="flex-1" style={{ backgroundColor: hex }} />
                          ))}
                        </div>
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Custom Palette */}
              <div
                className="rounded-2xl border p-4"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  borderColor: settings.paletteId === 'custom' ? 'var(--accent)' : 'var(--border-subtle)',
                }}
              >
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
                    {dict.customPalette}
                  </span>
                  <button
                    type="button"
                    onClick={addCustomColor}
                    className="rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors hover:bg-[var(--bg-surface-hover)]"
                    style={{
                      backgroundColor: 'var(--bg-surface-muted)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    + {dict.addColor}
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {settings.customColors.map((hex, idx) => (
                    <div key={idx} className="group relative">
                      <label
                        className="flex h-9 w-9 cursor-pointer rounded-xl border border-black/15 shadow-xs"
                        style={{ backgroundColor: hex }}
                      >
                        <input
                          type="color"
                          value={hex}
                          onChange={(e) => updateCustomColor(idx, e.target.value)}
                          className="sr-only"
                        />
                      </label>
                      {settings.customColors.length > 2 && (
                        <button
                          type="button"
                          onClick={() => removeCustomColor(idx)}
                          className="absolute -top-1.5 -right-1.5 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-zinc-900 text-white opacity-0 transition-opacity group-hover:opacity-100"
                          aria-label={dict.remove}
                        >
                          <X className="h-2.5 w-2.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Center Hub Label & Logo */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                    {dict.centerText}
                  </label>
                  <input
                    type="text"
                    maxLength={10}
                    value={settings.centerText}
                    onChange={(e) => onChange({ centerText: e.target.value })}
                    className="w-full rounded-xl border px-3.5 py-2 text-sm font-bold focus:border-[var(--accent)] focus:outline-none"
                    style={{
                      backgroundColor: 'var(--bg-canvas)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                    {dict.centerImage}
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => fileRef.current?.click()}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors hover:bg-[var(--bg-surface-muted)]"
                      style={{
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--text-primary)',
                      }}
                    >
                      <ImagePlus className="h-3.5 w-3.5" />
                      {dict.uploadLogo}
                    </button>
                    {settings.centerImage && (
                      <button
                        type="button"
                        onClick={() => onChange({ centerImage: null })}
                        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-red-500/25 bg-red-500/10 text-red-500 hover:bg-red-500/20"
                        title={dict.removeLogo}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                    <input
                      ref={fileRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/svg+xml"
                      className="hidden"
                      onChange={handleImageUpload}
                    />
                  </div>
                </div>
              </div>

              {/* Font Scale & Border Thickness */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                    {dict.fontScale}
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        ['compact', dict.fontCompact],
                        ['auto', dict.fontAuto],
                        ['large', dict.fontLarge],
                      ] as Array<[FontScale, string]>
                    ).map(([fs, label]) => (
                      <button
                        key={fs}
                        type="button"
                        onClick={() => onChange({ fontScale: fs })}
                        className="rounded-xl border px-2 py-2 text-xs font-semibold transition-all"
                        style={{
                          borderColor: settings.fontScale === fs ? 'var(--accent)' : 'var(--border-subtle)',
                          backgroundColor: settings.fontScale === fs ? 'var(--accent-soft)' : 'var(--bg-canvas)',
                          color: settings.fontScale === fs ? 'var(--accent-ink)' : 'var(--text-primary)',
                        }}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <label className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                      {dict.borderThickness}
                    </label>
                    <span className="font-mono text-xs tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                      {settings.borderThickness}px
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={14}
                    step={1}
                    value={settings.borderThickness}
                    onChange={(e) => onChange({ borderThickness: Number(e.target.value) })}
                    className="studio-slider mt-2 w-full"
                  />
                </div>
              </div>

              {/* Visual Toggles */}
              <div className="divide-y border-t pt-2" style={{ borderColor: 'var(--border-subtle)' }}>
                <ToggleRow
                  label={dict.showDividerLines}
                  checked={settings.showDividerLines}
                  onChange={(v) => onChange({ showDividerLines: v })}
                />
                <ToggleRow
                  label={dict.showRimPegs}
                  checked={settings.showRimPegs}
                  onChange={(v) => onChange({ showRimPegs: v })}
                />
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div
          className="flex shrink-0 items-center justify-between border-t px-6 py-3.5"
          style={{
            borderColor: 'var(--border-subtle)',
            backgroundColor: 'var(--bg-canvas)',
          }}
        >
          <button
            type="button"
            onClick={onResetDefaults}
            className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-colors hover:bg-[var(--bg-surface-hover)]"
            style={{ color: 'var(--text-secondary)' }}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {dict.resetDefaults}
          </button>

          <button
            type="button"
            onClick={onClose}
            className="rounded-xl px-5 py-2 text-xs font-bold text-white transition-opacity hover:opacity-92"
            style={{ backgroundColor: 'var(--accent)' }}
          >
            {dict.close}
          </button>
        </div>
      </div>
    </div>
  )
}
