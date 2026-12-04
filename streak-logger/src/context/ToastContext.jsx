import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { AlertTriangle, X } from 'lucide-react'
import { useLang } from './LangContext'

const ToastContext = createContext(null)
let idCounter = 0

/**
 * Snackbar Material 3: một dòng ngắn, tùy chọn một hành động (ví dụ "Hoàn tác").
 * Chỉ hiện một thông báo tại một thời điểm, thông báo mới thay thế thông báo cũ.
 * Dùng cho lỗi, kết quả không thấy được trên màn hình và hoàn tác; thao tác đã có
 * phản hồi trực quan (lưu, sao chép, đổi giao diện...) không dùng toast.
 * Tạm dừng đếm giờ khi rê chuột hoặc chạm giữ.
 */
const DURATION = { info: 3000, success: 3000, warning: 4500, error: 5000 }
const DURATION_WITH_ACTION = 6000

function ToastItem({ toast, onClose }) {
  const { t } = useLang()
  const [paused, setPaused] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const remaining = useRef(toast.duration)
  const startedAt = useRef(0)
  const timer = useRef(null)

  const close = useCallback(() => {
    setLeaving(true)
    setTimeout(() => onClose(toast.id), 180)
  }, [onClose, toast.id])

  useEffect(() => {
    if (paused) return undefined
    startedAt.current = Date.now()
    timer.current = setTimeout(close, remaining.current)
    return () => {
      clearTimeout(timer.current)
      remaining.current -= Date.now() - startedAt.current
    }
  }, [paused, close])

  const isIssue = toast.type === 'error' || toast.type === 'warning'

  return (
    <div
      role={isIssue ? 'alert' : 'status'}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={() => setPaused(true)}
      onTouchEnd={() => setPaused(false)}
      className={`flex items-center gap-1 min-h-12 rounded-[16px] bg-[var(--md-inverse-surface)] text-[var(--md-inverse-on-surface)] shadow-[var(--shadow-modal)] pl-4 pr-1.5 py-1.5 ${leaving ? 'anim-toast-out' : 'anim-toast-in'}`}
    >
      {isIssue && <AlertTriangle size={18} className="shrink-0 mr-2 text-[var(--md-inverse-primary)]" aria-hidden="true" />}
      <span className="flex-1 min-w-0 py-1.5 text-sm font-medium leading-snug break-words">{toast.message}</span>
      {toast.action && (
        <button
          type="button"
          onClick={() => {
            toast.action.onClick()
            close()
          }}
          className="m3-ripple morph shrink-0 h-10 px-3 rounded-full text-sm font-bold text-[var(--md-inverse-primary)]"
        >
          {toast.action.label}
        </button>
      )}
      <button
        type="button"
        onClick={close}
        aria-label={t('common.close')}
        className="m3-ripple morph shrink-0 w-10 h-10 inline-flex items-center justify-center rounded-full"
      >
        <X size={18} />
      </button>
    </div>
  )
}

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null)

  const remove = useCallback((id) => {
    setToast((current) => (current?.id === id ? null : current))
  }, [])

  /** `options` là số mili giây hoặc { duration, action: { label, onClick } }. */
  const push = useCallback((message, type, options) => {
    const opts = typeof options === 'number' ? { duration: options } : options || {}
    const duration = opts.duration || (opts.action ? DURATION_WITH_ACTION : DURATION[type]) || DURATION.info
    setToast({ id: ++idCounter, message, type, duration, action: opts.action })
  }, [])

  const value = useMemo(
    () => ({
      success: (msg, options) => push(msg, 'success', options),
      error: (msg, options) => push(msg, 'error', options),
      warning: (msg, options) => push(msg, 'warning', options),
      info: (msg, options) => push(msg, 'info', options),
      dismiss: remove,
    }),
    [push, remove],
  )

  return (
    <ToastContext.Provider value={value}>
      {children}
      {/* Nằm trên thanh điều hướng dưới (mobile) và nâng lên khi có FAB, để không che nút. */}
      <div
        aria-live="polite"
        className="fixed inset-x-4 z-[100] flex justify-center pointer-events-none bottom-[calc(5.5rem+var(--fab-offset,0px)+env(safe-area-inset-bottom))] md:bottom-6 md:inset-x-0"
      >
        {toast && (
          <div key={toast.id} className="pointer-events-auto w-full max-w-md md:w-auto md:min-w-[22rem]">
            <ToastItem toast={toast} onClose={remove} />
          </div>
        )}
      </div>
    </ToastContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used within ToastProvider')
  return ctx
}
