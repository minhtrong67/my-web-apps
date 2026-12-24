import { X } from 'lucide-react'
import { t } from '../constants/i18n'
import { getPaletteById } from '../constants/palettes'
import { WHEEL_PRESETS } from '../constants/presets'
import type { Language, WheelPreset } from '../types/wheel'

interface PresetsModalProps {
  open: boolean
  lang: Language
  onSelect: (preset: WheelPreset) => void
  onClose: () => void
}

export function PresetsModal({ open, lang, onSelect, onClose }: PresetsModalProps) {
  if (!open) return null
  const dict = t(lang)

  return (
    <div
      className="animate-backdrop-in fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[3px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="presets-modal-title"
    >
      <div
        className="animate-modal-in flex max-h-[86vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
          boxShadow: 'var(--shadow-lg)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="flex shrink-0 items-center justify-between border-b px-6 py-4"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div>
            <h2 id="presets-modal-title" className="text-lg font-extrabold tracking-tight" style={{ color: 'var(--text-primary)' }}>
              {dict.presetsTitle}
            </h2>
            <p className="mt-0.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
              {dict.presetsDesc}
            </p>
          </div>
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

        <div className="grid flex-1 grid-cols-1 gap-3 overflow-y-auto p-6 sm:grid-cols-2">
          {WHEEL_PRESETS.map((preset) => {
            const palette = getPaletteById(preset.paletteId)
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onSelect(preset)}
                className="group flex flex-col rounded-2xl border p-4 text-left transition-all hover:border-[var(--accent)] hover:shadow-md"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="text-2xl leading-none">{preset.emoji}</span>
                    <div>
                      <span className="text-[10px] font-bold tracking-wider uppercase" style={{ color: 'var(--text-muted)' }}>
                        {preset.category[lang]}
                      </span>
                      <h3 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                        {preset.title[lang]}
                      </h3>
                    </div>
                  </div>
                  <span
                    className="rounded-md px-2 py-0.5 font-mono text-[10px] font-semibold tabular-nums"
                    style={{
                      backgroundColor: 'var(--bg-surface-muted)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    {preset.entries[lang].length} {dict.entriesLabel}
                  </span>
                </div>

                <p className="mt-2.5 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  {preset.description[lang]}
                </p>

                <div className="mt-3.5 flex h-2.5 w-full overflow-hidden rounded-full">
                  {palette.colors.map((c, idx) => (
                    <span key={idx} className="flex-1" style={{ backgroundColor: c }} />
                  ))}
                </div>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
