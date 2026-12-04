import { useEffect, useRef, useState } from 'react'
import { Copy, Check } from 'lucide-react'
import { useLang } from '../../context/LangContext'

/** Nút sao chép: đổi sang dấu tích có hiệu ứng nảy trong giây lát, không cần toast. */
/** `withLabel` hiện thêm chữ bên cạnh biểu tượng (dạng nút viên thuốc) cho những nơi cần rõ nghĩa. */
export default function CopyButton({ text, label, withLabel = false, className = '' }) {
  const { t } = useLang()
  const [copied, setCopied] = useState(false)
  const timer = useRef(null)

  useEffect(() => () => clearTimeout(timer.current), [])

  const handleCopy = async (e) => {
    e.stopPropagation()
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      const el = document.createElement('textarea')
      el.value = text
      el.style.position = 'fixed'
      el.style.opacity = '0'
      document.body.appendChild(el)
      el.select()
      document.execCommand('copy')
      document.body.removeChild(el)
    }
    setCopied(true)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setCopied(false), 1600)
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={copied ? t('common.copied') : label || t('common.copy')}
      title={copied ? t('common.copied') : label || t('common.copy')}
      className={`m3-ripple morph inline-flex items-center justify-center gap-2 h-10 rounded-full active:rounded-[12px] text-sm font-semibold ${withLabel ? 'px-4' : 'w-10'} ${
        copied
          ? 'bg-[var(--md-success-container)] text-[var(--md-on-success-container)]'
          : 'text-[var(--md-on-surface-variant)]'
      } ${className}`}
    >
      {copied ? <Check key="ok" size={18} className="anim-pop" /> : <Copy size={18} />}
      {withLabel && <span>{copied ? t('common.copied') : t('common.copy')}</span>}
      <span className="sr-only" aria-live="polite">{copied ? t('common.copied') : ''}</span>
    </button>
  )
}
