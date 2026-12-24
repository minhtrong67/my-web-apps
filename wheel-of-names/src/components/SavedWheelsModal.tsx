import { useRef } from 'react'
import { Copy, Download, Plus, Trash2, Upload, X } from 'lucide-react'
import { t } from '../constants/i18n'
import { getPaletteById } from '../constants/palettes'
import type { Language, SavedWheel } from '../types/wheel'

interface SavedWheelsModalProps {
  open: boolean
  lang: Language
  wheels: SavedWheel[]
  activeWheelId: string
  onSelect: (id: string) => void
  onCreate: () => void
  onDuplicate: (id: string) => void
  onDelete: (id: string) => void
  onExportJson: () => void
  onImportJson: (file: File) => void
  onClose: () => void
}

export function SavedWheelsModal({
  open,
  lang,
  wheels,
  activeWheelId,
  onSelect,
  onCreate,
  onDuplicate,
  onDelete,
  onExportJson,
  onImportJson,
  onClose,
}: SavedWheelsModalProps) {
  const fileRef = useRef<HTMLInputElement | null>(null)
  if (!open) return null
  const dict = t(lang)

  return (
    <div
      className="animate-backdrop-in fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[3px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="saved-modal-title"
    >
      <div
        className="animate-modal-in flex max-h-[84vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border"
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
          <h2 id="saved-modal-title" className="text-lg font-extrabold tracking-tight" style={{ color: 'var(--text-primary)' }}>
            {dict.savedTitle}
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

        {/* Actions */}
        <div
          className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b px-6 py-3"
          style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}
        >
          <button
            type="button"
            onClick={onCreate}
            className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-white transition-opacity hover:opacity-92"
            style={{ backgroundColor: 'var(--accent)' }}
          >
            <Plus className="h-3.5 w-3.5" />
            {dict.createWheel}
          </button>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors hover:bg-[var(--bg-surface-muted)]"
              style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
            >
              <Upload className="h-3.5 w-3.5" />
              {dict.importJson}
            </button>
            <button
              type="button"
              onClick={onExportJson}
              className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors hover:bg-[var(--bg-surface-muted)]"
              style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
            >
              <Download className="h-3.5 w-3.5" />
              {dict.exportJson}
            </button>
            <input
              ref={fileRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) onImportJson(file)
                e.target.value = ''
              }}
            />
          </div>
        </div>

        {/* Wheels List */}
        <div className="flex-1 space-y-2.5 overflow-y-auto p-6">
          {wheels.map((w) => {
            const isActive = w.id === activeWheelId
            const pal = getPaletteById(w.settings.paletteId)
            const colors = w.settings.paletteId === 'custom' ? w.settings.customColors : pal.colors
            return (
              <div
                key={w.id}
                className="flex flex-col justify-between gap-3 rounded-2xl border p-4 transition-all sm:flex-row sm:items-center"
                style={{
                  borderColor: isActive ? 'var(--accent)' : 'var(--border-subtle)',
                  backgroundColor: isActive ? 'var(--accent-soft)' : 'var(--bg-canvas)',
                }}
              >
                <button
                  type="button"
                  onClick={() => onSelect(w.id)}
                  className="flex min-w-0 flex-1 items-center gap-3.5 text-left"
                >
                  {/* Mini color wheel preview circle */}
                  <span
                    className="h-10 w-10 shrink-0 rounded-full border-2 border-black/15 shadow-xs"
                    style={{
                      background: `conic-gradient(${colors
                        .slice(0, 6)
                        .map((c, i, arr) => `${c} ${(i * 100) / arr.length}% ${((i + 1) * 100) / arr.length}%`)
                        .join(', ')})`,
                    }}
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                      {w.title || dict.brand}
                    </p>
                    <p className="mt-0.5 font-mono text-[11px] tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                      {w.entries.length} {dict.entriesLabel} · {w.results.length} {dict.spinsLabel} ·{' '}
                      {new Date(w.updatedAt).toLocaleDateString(lang === 'vi' ? 'vi-VN' : 'en-US')}
                    </p>
                  </div>
                </button>

                <div className="flex shrink-0 items-center justify-end gap-1.5">
                  <button
                    type="button"
                    onClick={() => onDuplicate(w.id)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-xl transition-colors hover:bg-[var(--bg-surface-hover)]"
                    style={{ color: 'var(--text-secondary)' }}
                    title={dict.duplicate}
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                  {wheels.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onDelete(w.id)}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-xl transition-colors hover:bg-red-500/10 hover:text-red-500"
                      style={{ color: 'var(--text-secondary)' }}
                      title={dict.remove}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
