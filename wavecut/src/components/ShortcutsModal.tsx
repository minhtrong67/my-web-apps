import { X } from 'lucide-react'

interface ShortcutsModalProps {
  open: boolean
  onClose: () => void
}

const SHORTCUTS: ReadonlyArray<{ keys: string; desc: string }> = [
  { keys: 'Space', desc: 'Phát / Tạm dừng nghe thử' },
  { keys: '← / →', desc: 'Tua lùi / tới 5 giây' },
  { keys: 'I', desc: 'Đặt điểm Bắt đầu tại kim phát' },
  { keys: 'O', desc: 'Đặt điểm Kết thúc tại kim phát' },
  { keys: 'S', desc: 'Tách đoạn tại vị trí kim phát' },
  { keys: 'L', desc: 'Bật / tắt lặp lại vùng chọn' },
  { keys: 'Ctrl + Z', desc: 'Hoàn tác thao tác vừa rồi' },
  { keys: 'Ctrl + Y', desc: 'Làm lại thao tác đã hoàn tác' },
  { keys: 'Ctrl + Cuộn chuột', desc: 'Phóng to / thu nhỏ sóng âm tại con trỏ' },
  { keys: 'Shift + Kéo giữa vùng', desc: 'Trượt nguyên vùng chọn trên trục thời gian' },
  { keys: '?', desc: 'Mở bảng phím tắt này' },
]

export function ShortcutsModal({ open, onClose }: ShortcutsModalProps) {
  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="shortcuts-title"
    >
      <div
        className="studio-panel animate-fade-in-up w-full max-w-md rounded-2xl p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 id="shortcuts-title" className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
            Phím tắt nhanh
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng bảng phím tắt"
            className="flex h-8 w-8 items-center justify-center rounded-lg transition-colors hover:bg-[var(--bg-hover)]"
            style={{ color: 'var(--text-secondary)' }}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
          {SHORTCUTS.map((s) => (
            <div key={s.keys} className="flex items-center justify-between gap-4 py-2.5 text-xs">
              <span style={{ color: 'var(--text-secondary)' }}>{s.desc}</span>
              <kbd
                className="font-mono-num shrink-0 rounded-md border px-2 py-0.5 text-[11px] font-semibold"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text-primary)',
                }}
              >
                {s.keys}
              </kbd>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
