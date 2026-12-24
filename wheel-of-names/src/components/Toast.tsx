import { Check } from 'lucide-react'

interface ToastProps {
  message: string | null
}

export function Toast({ message }: ToastProps) {
  if (!message) return null
  return (
    <div
      role="status"
      aria-live="polite"
      className="animate-toast-in pointer-events-none fixed bottom-6 left-1/2 z-[60] flex -translate-x-1/2 items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold shadow-lg"
      style={{
        backgroundColor: 'var(--text-primary)',
        borderColor: 'transparent',
        color: 'var(--bg-canvas)',
      }}
    >
      <Check className="h-3.5 w-3.5 shrink-0" />
      <span className="whitespace-nowrap">{message}</span>
    </div>
  )
}
