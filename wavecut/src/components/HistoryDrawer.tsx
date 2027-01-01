import { Download, FileAudio, Trash2, X } from 'lucide-react'
import type { ExportHistoryItem } from '../types/audio'
import { formatFileSize, formatTime } from '../utils/format'

interface HistoryDrawerProps {
  open: boolean
  items: ExportHistoryItem[]
  onClose: () => void
  onDownloadAgain: (item: ExportHistoryItem) => void
  onClearHistory: () => void
}

export function HistoryDrawer({
  open,
  items,
  onClose,
  onDownloadAgain,
  onClearHistory,
}: HistoryDrawerProps) {
  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/55 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="history-drawer-title"
    >
      <div
        className="flex h-full w-full max-w-sm flex-col border-l shadow-2xl"
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="flex items-center justify-between border-b px-4 py-3.5"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div>
            <h2 id="history-drawer-title" className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
              File đã xuất ({items.length})
            </h2>
            <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              Lưu tạm trong phiên làm việc hiện tại
            </p>
          </div>
          <div className="flex items-center gap-1">
            {items.length > 0 && (
              <button
                type="button"
                onClick={onClearHistory}
                title="Xóa lịch sử"
                className="flex h-8 w-8 items-center justify-center rounded-lg transition-colors hover:bg-[var(--signal-danger-soft)] hover:text-[var(--signal-danger)]"
                style={{ color: 'var(--text-muted)' }}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng lịch sử"
              className="flex h-8 w-8 items-center justify-center rounded-lg transition-colors hover:bg-[var(--bg-hover)]"
              style={{ color: 'var(--text-secondary)' }}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3">
          {items.length === 0 ? (
            <div className="flex h-48 flex-col items-center justify-center text-center">
              <FileAudio className="mb-2 h-8 w-8" style={{ color: 'var(--text-muted)' }} />
              <p className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                Chưa có file nào được xuất
              </p>
              <p className="mt-1 max-w-[220px] text-[11px]" style={{ color: 'var(--text-muted)' }}>
                Các file MP3/WAV bạn cắt sẽ xuất hiện ở đây để nghe lại hoặc tải lại nhanh chóng.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border p-3"
                  style={{ backgroundColor: 'var(--bg-input)', borderColor: 'var(--border-subtle)' }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                        {item.fileName}
                      </p>
                      <div className="font-mono-num mt-0.5 flex flex-wrap items-center gap-1.5 text-[10px]" style={{ color: 'var(--text-muted)' }}>
                        <span className="uppercase font-semibold" style={{ color: 'var(--accent)' }}>
                          {item.format}
                        </span>
                        {item.bitrate && <span>{item.bitrate} kbps</span>}
                        <span>•</span>
                        <span>{formatTime(item.duration, true)}</span>
                        <span>•</span>
                        <span>{formatFileSize(item.size)}</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDownloadAgain(item)}
                      className="flex h-7 shrink-0 items-center gap-1 rounded-lg px-2.5 text-[11px] font-semibold transition-colors hover:brightness-110"
                      style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
                    >
                      <Download className="h-3 w-3" />
                      Tải
                    </button>
                  </div>
                  <audio controls src={item.url} className="mt-2.5 h-8 w-full" preload="metadata" />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
