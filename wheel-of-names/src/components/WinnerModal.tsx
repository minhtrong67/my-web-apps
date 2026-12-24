import { EyeOff, RotateCw, Trash2, Trophy, X } from 'lucide-react'
import { t } from '../constants/i18n'
import type { Language, SpinResult } from '../types/wheel'
import { getContrastTextColor } from '../utils/color'

interface WinnerModalProps {
  result: SpinResult | null
  title: string
  lang: Language
  autoRemoved: boolean
  autoHidden: boolean
  canRemove: boolean
  onClose: () => void
  onRemoveWinner: (result: SpinResult) => void
  onHideWinner: (result: SpinResult) => void
  onSpinAgain: () => void
}

export function WinnerModal({
  result,
  title,
  lang,
  autoRemoved,
  autoHidden,
  canRemove,
  onClose,
  onRemoveWinner,
  onHideWinner,
  onSpinAgain,
}: WinnerModalProps) {
  if (!result) return null
  const dict = t(lang)
  const headerInk = getContrastTextColor(result.color)

  return (
    <>
      <div
        className="animate-backdrop-in fixed inset-0 z-40 bg-black/50 backdrop-blur-[3px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none fixed inset-0 z-[45] flex items-center justify-center p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="winner-modal-title"
      >
        <div
          className="animate-winner-pop pointer-events-auto relative w-full max-w-md overflow-hidden rounded-3xl border"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
            boxShadow: 'var(--shadow-lg)',
          }}
          onClick={(e) => e.stopPropagation()}
        >
        {/* Colored celebratory header banner */}
        <div
          className="relative flex items-center justify-between px-6 py-4"
          style={{ backgroundColor: result.color, color: headerInk }}
        >
          <div className="flex items-center gap-2.5">
            <Trophy className="h-5 w-5 shrink-0" />
            <h2 id="winner-modal-title" className="text-base font-extrabold tracking-tight">
              {title.trim() || dict.winnerDefaultTitle}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-black/10 transition-colors hover:bg-black/20"
            style={{ color: headerInk }}
            aria-label={dict.close}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Winner Content */}
        <div className="px-6 pt-8 pb-6 text-center">
          <p className="text-xs font-semibold tracking-wider uppercase" style={{ color: 'var(--text-muted)' }}>
            {dict.winnerSubtitle}
          </p>

          <p
            className="mt-3 text-3xl font-extrabold leading-tight tracking-tight break-words sm:text-4xl"
            style={{ color: 'var(--text-primary)' }}
          >
            {result.text}
          </p>

          <div className="mt-5 flex items-center justify-center gap-2.5">
            <span
              className="rounded-lg px-2.5 py-1 font-mono text-xs font-semibold tabular-nums"
              style={{
                backgroundColor: 'var(--bg-surface-muted)',
                color: 'var(--text-secondary)',
              }}
            >
              {dict.round} #{result.round}
            </span>
            <span
              className="rounded-lg px-2.5 py-1 font-mono text-xs font-semibold tabular-nums"
              style={{
                backgroundColor: 'var(--bg-surface-muted)',
                color: 'var(--text-secondary)',
              }}
            >
              {dict.chance}: {(result.probability * 100).toFixed(1)}%
            </span>
          </div>

          {(autoRemoved || autoHidden) && (
            <p className="mt-3 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
              {autoRemoved ? dict.autoRemovedNote : dict.autoHiddenNote}
            </p>
          )}

          {/* Actions */}
          <div className="mt-7 flex flex-wrap items-center justify-center gap-2">
            <button
              id="btn-winner-close"
              type="button"
              onClick={onClose}
              className="inline-flex items-center justify-center rounded-xl border px-4 py-2.5 text-xs font-bold transition-colors hover:bg-[var(--bg-surface-muted)]"
              style={{
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            >
              {dict.close}
            </button>

            {canRemove && !autoRemoved && !autoHidden && (
              <>
                <button
                  id="btn-winner-hide"
                  type="button"
                  onClick={() => onHideWinner(result)}
                  className="inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-xs font-bold transition-colors hover:bg-[var(--bg-surface-muted)]"
                  style={{
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  <EyeOff className="h-3.5 w-3.5" />
                  {dict.hideWinner}
                </button>
                <button
                  id="btn-winner-remove"
                  type="button"
                  onClick={() => onRemoveWinner(result)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/25 bg-red-500/10 px-3.5 py-2.5 text-xs font-bold text-red-600 transition-colors hover:bg-red-500/20 dark:text-red-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {dict.removeWinner}
                </button>
              </>
            )}

            <button
              id="btn-winner-spin-again"
              type="button"
              onClick={onSpinAgain}
              className="inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-xs font-bold text-white shadow-sm transition-all hover:opacity-92 active:scale-[0.98]"
              style={{ backgroundColor: 'var(--accent)' }}
            >
              <RotateCw className="h-3.5 w-3.5" />
              {dict.spinAgain}
            </button>
          </div>
        </div>
      </div>
      </div>
    </>
  )
}
