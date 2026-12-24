import { useMemo, useState } from 'react'
import { Check, Copy, Link2, X } from 'lucide-react'
import { t } from '../constants/i18n'
import type { Language, SavedWheel } from '../types/wheel'
import { encodeShareLink } from '../utils/share'

interface ShareModalProps {
  open: boolean
  lang: Language
  wheel: SavedWheel
  onClose: () => void
  onToast: (msg: string) => void
}

export function ShareModal({ open, lang, wheel, onClose, onToast }: ShareModalProps) {
  const [copied, setCopied] = useState(false)
  const dict = t(lang)

  const shareUrl = useMemo(() => {
    if (!open) return ''
    return encodeShareLink({
      v: 1,
      t: wheel.title,
      p: wheel.settings.paletteId,
      c: wheel.settings.paletteId === 'custom' ? wheel.settings.customColors : undefined,
      e: wheel.entries.map((entry) => [
        entry.text,
        entry.weight !== 1 ? entry.weight : undefined,
        entry.color || undefined,
      ]),
      ct: wheel.settings.centerText,
      d: wheel.settings.spinDuration,
      wm: wheel.settings.winnerMessage,
    })
  }, [open, wheel])

  if (!open) return null

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl)
      setCopied(true)
      onToast(dict.toastCopied)
      setTimeout(() => setCopied(false), 2200)
    } catch {
      onToast(dict.toastCopied)
    }
  }

  return (
    <div
      className="animate-backdrop-in fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[3px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-modal-title"
    >
      <div
        className="animate-modal-in w-full max-w-lg overflow-hidden rounded-3xl border"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
          boxShadow: 'var(--shadow-lg)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="flex items-center justify-between border-b px-6 py-4"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div className="flex items-center gap-2">
            <Link2 className="h-4.5 w-4.5" style={{ color: 'var(--accent)' }} />
            <h2 id="share-modal-title" className="text-lg font-extrabold tracking-tight" style={{ color: 'var(--text-primary)' }}>
              {dict.shareTitle}
            </h2>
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

        <div className="space-y-4 px-6 py-5">
          <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            {dict.shareDesc}
          </p>

          <div className="flex items-center gap-2">
            <input
              type="text"
              readOnly
              value={shareUrl}
              onFocus={(e) => e.target.select()}
              className="min-w-0 flex-1 rounded-xl border px-3.5 py-2.5 font-mono text-xs focus:outline-none"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            />
            <button
              id="btn-copy-share-link"
              type="button"
              onClick={handleCopy}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold text-white transition-all hover:opacity-92 active:scale-[0.98]"
              style={{ backgroundColor: copied ? 'var(--success)' : 'var(--accent)' }}
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? dict.copied : dict.copyLink}
            </button>
          </div>

          <p
            className="rounded-xl px-3.5 py-2.5 text-xs leading-relaxed"
            style={{
              backgroundColor: 'var(--bg-surface-muted)',
              color: 'var(--text-muted)',
            }}
          >
            {dict.shareWarning}
          </p>
        </div>
      </div>
    </div>
  )
}
