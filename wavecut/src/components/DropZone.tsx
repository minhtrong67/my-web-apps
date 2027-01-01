import { useState } from 'react'
import {
  FileAudio,
  Lock,
  Music2,
  Scissors,
  SlidersHorizontal,
  Sparkles,
  Upload,
} from 'lucide-react'
import { DEMO_TRACKS, type DemoTrackSpec } from '../audio/demoSynth'

interface DropZoneProps {
  isLoading: boolean
  loadingLabel: string
  error: string | null
  onFileSelected: (file: File) => void
  onLoadDemo: (id: DemoTrackSpec['id']) => void
  onTriggerFilePicker: () => void
}

const ACCEPTED_FORMATS = ['MP3', 'WAV', 'M4A', 'OGG', 'FLAC', 'AAC', 'WEBM']

export function DropZone({
  isLoading,
  loadingLabel,
  error,
  onFileSelected,
  onLoadDemo,
  onTriggerFilePicker,
}: DropZoneProps) {
  const [isDragging, setIsDragging] = useState(false)

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    if (!isDragging) setIsDragging(true)
  }

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault()
    if (e.currentTarget.contains(e.relatedTarget as Node)) return
    setIsDragging(false)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    const file = e.dataTransfer.files?.[0]
    if (file) {
      onFileSelected(file)
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col justify-center px-4 py-8 sm:px-6 sm:py-12">
      {/* Intro heading */}
      <div className="mb-7 text-center">
        <h1
          className="text-3xl font-bold tracking-tight sm:text-4xl"
          style={{ color: 'var(--text-primary)', letterSpacing: '-0.025em' }}
        >
          Cắt và chỉnh sửa nhạc MP3 trực quan
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed sm:text-[15px]" style={{ color: 'var(--text-secondary)' }}>
          Kéo thả bài hát để cắt đoạn, tách nhiều phần, tạo Fade In/Out, chỉnh EQ 5 băng tần, đổi tốc độ và xuất MP3/WAV chất lượng cao — xử lý hoàn toàn trên thiết bị của bạn.
        </p>
      </div>

      {/* Drop Area */}
      <div
        id="audio-dropzone"
        role="button"
        tabIndex={0}
        onClick={() => !isLoading && onTriggerFilePicker()}
        onKeyDown={(e) => {
          if ((e.key === 'Enter' || e.key === ' ') && !isLoading) {
            e.preventDefault()
            onTriggerFilePicker()
          }
        }}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className="studio-panel group relative cursor-pointer overflow-hidden rounded-2xl p-8 text-center transition-all duration-200 sm:p-12"
        style={{
          borderStyle: 'dashed',
          borderWidth: '1.5px',
          borderColor: isDragging ? 'var(--accent)' : 'var(--border-strong)',
          backgroundColor: isDragging ? 'var(--accent-soft)' : 'var(--bg-surface)',
          transform: isDragging ? 'scale(1.01)' : 'scale(1)',
        }}
      >
        {/* Subtle decorative waveform lines at bottom of dropzone */}
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 flex h-12 items-end justify-center gap-1 opacity-15"
          aria-hidden="true"
        >
          {[18, 28, 14, 42, 65, 36, 78, 52, 92, 60, 44, 70, 32, 58, 86, 48, 24, 64, 38, 20, 46, 72, 30, 18].map(
            (h, i) => (
              <span
                key={i}
                className="w-1 rounded-t-full transition-all duration-300 group-hover:scale-y-110"
                style={{
                  height: `${h}%`,
                  backgroundColor: 'var(--accent)',
                  transformOrigin: 'bottom',
                }}
              />
            )
          )}
        </div>

        <div className="relative z-10 flex flex-col items-center">
          <div
            className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl transition-transform duration-200 group-hover:-translate-y-0.5"
            style={{
              backgroundColor: 'var(--accent-soft)',
              color: 'var(--accent)',
            }}
          >
            {isLoading ? (
              <div className="h-7 w-7 animate-spin rounded-full border-2 border-current border-t-transparent" />
            ) : (
              <Upload className="h-7 w-7" strokeWidth={2} />
            )}
          </div>

          <p className="text-base font-semibold sm:text-lg" style={{ color: 'var(--text-primary)' }}>
            {isLoading ? loadingLabel : isDragging ? 'Thả file nhạc vào đây' : 'Chọn hoặc kéo thả file âm thanh'}
          </p>
          <p className="mt-1.5 text-xs sm:text-sm" style={{ color: 'var(--text-secondary)' }}>
            {isLoading ? 'Đang giải mã sóng âm độ nét cao...' : 'Nhấn để duyệt file từ máy tính hoặc điện thoại'}
          </p>

          <button
            id="upload-file-cta"
            type="button"
            disabled={isLoading}
            onClick={(e) => {
              e.stopPropagation()
              onTriggerFilePicker()
            }}
            className="mt-5 inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold shadow-sm transition-all hover:brightness-110 active:scale-[0.98] disabled:opacity-50"
            style={{
              backgroundColor: 'var(--accent)',
              color: 'var(--accent-text)',
            }}
          >
            <FileAudio className="h-4 w-4" />
            Tải file nhạc lên
          </button>

          {/* Supported format chips */}
          <div className="mt-5 flex flex-wrap items-center justify-center gap-1.5">
            {ACCEPTED_FORMATS.map((fmt) => (
              <span
                key={fmt}
                className="font-mono-num rounded-md border px-2 py-0.5 text-[10px] font-medium"
                style={{
                  borderColor: 'var(--border-subtle)',
                  backgroundColor: 'var(--bg-elevated)',
                  color: 'var(--text-secondary)',
                }}
              >
                {fmt}
              </span>
            ))}
          </div>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-4 rounded-xl border px-4 py-3 text-sm font-medium"
          style={{
            borderColor: 'rgba(239, 68, 68, 0.35)',
            backgroundColor: 'var(--signal-danger-soft)',
            color: 'var(--signal-danger)',
          }}
        >
          {error}
        </div>
      )}

      {/* Demo tracks strip */}
      <section className="mt-7">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs font-semibold tracking-wide uppercase" style={{ color: 'var(--text-secondary)' }}>
            <Sparkles className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
            <span>Hoặc dùng thử ngay với nhạc mẫu</span>
          </div>
          <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
            Tạo trực tiếp bằng Web Audio
          </span>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          {DEMO_TRACKS.map((track) => (
            <button
              key={track.id}
              id={`demo-track-${track.id}`}
              type="button"
              disabled={isLoading}
              onClick={() => onLoadDemo(track.id)}
              className="studio-panel group flex items-center gap-3 rounded-xl px-3.5 py-3 text-left transition-all hover:bg-[var(--bg-elevated)] disabled:opacity-50"
            >
              <span
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors"
                style={{
                  backgroundColor: 'var(--accent-soft)',
                  color: 'var(--accent)',
                }}
              >
                <Music2 className="h-4 w-4" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                  {track.title}
                </span>
                <span className="mt-0.5 block truncate text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                  {track.subtitle}
                </span>
              </span>
              <span className="font-mono-num shrink-0 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                0:{String(track.duration).padStart(2, '0')}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Subtle capability row */}
      <div className="mt-8 grid grid-cols-1 gap-3 border-t pt-6 sm:grid-cols-3" style={{ borderColor: 'var(--border-subtle)' }}>
        <div className="flex items-start gap-2.5">
          <Scissors className="mt-0.5 h-4 w-4 shrink-0" style={{ color: 'var(--accent)' }} />
          <div>
            <p className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
              Cắt chuẩn từng mili-giây
            </p>
            <p className="mt-0.5 text-[11px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              Phóng to sóng âm, giữ hoặc cắt bỏ nhiều đoạn, tự động lọc khoảng lặng.
            </p>
          </div>
        </div>
        <div className="flex items-start gap-2.5">
          <SlidersHorizontal className="mt-0.5 h-4 w-4 shrink-0" style={{ color: 'var(--accent)' }} />
          <div>
            <p className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
              Hiệu ứng & EQ 5 băng tần
            </p>
            <p className="mt-0.5 text-[11px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              Fade In/Out theo đường cong, tăng âm lượng, chuẩn hóa -1dB, đảo ngược, đổi tốc độ.
            </p>
          </div>
        </div>
        <div className="flex items-start gap-2.5">
          <Lock className="mt-0.5 h-4 w-4 shrink-0" style={{ color: 'var(--signal-ok)' }} />
          <div>
            <p className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
              Riêng tư 100% cục bộ
            </p>
            <p className="mt-0.5 text-[11px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              Mã hóa MP3 & gắn thẻ ID3 ngay trong trình duyệt. Không gửi file lên máy chủ.
            </p>
          </div>
        </div>
      </div>
    </main>
  )
}
