import { useState } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  Crosshair,
  Headphones,
  Pause,
  Play,
  Repeat,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react'
import type { EditSettings } from '../types/audio'
import { clamp, formatTime, parseTime } from '../utils/format'
import { getOutputDuration } from '../utils/waveform'

interface TransportBarProps {
  settings: EditSettings
  duration: number
  currentTime: number
  isPlaying: boolean
  loop: boolean
  auditionFull: boolean
  masterVolume: number
  levels: { left: number; right: number }
  onTogglePlay: () => void
  onSeek: (time: number) => void
  onToggleLoop: () => void
  onToggleAuditionFull: () => void
  onVolumeChange: (v: number) => void
  onChangeRange: (start: number, end: number, commit?: boolean) => void
}

function TimeInput({
  id,
  label,
  value,
  onCommit,
  onSetPlayhead,
  onNudge,
}: {
  id: string
  label: string
  value: number
  onCommit: (seconds: number) => void
  onSetPlayhead: () => void
  onNudge: (delta: number) => void
}) {
  const [draft, setDraft] = useState('')
  const [focused, setFocused] = useState(false)
  const displayValue = focused ? draft : formatTime(value, true)

  const commitValue = () => {
    setFocused(false)
    const parsed = parseTime(draft)
    if (parsed !== null) {
      onCommit(parsed)
    }
  }

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-[10px] font-semibold tracking-wider uppercase" style={{ color: 'var(--text-muted)' }}>
          {label}
        </label>
        <button
          type="button"
          onClick={onSetPlayhead}
          title={`Đặt ${label.toLowerCase()} theo vị trí kim phát`}
          className="flex items-center gap-0.5 text-[10px] font-medium transition-colors hover:text-[var(--accent)]"
          style={{ color: 'var(--text-secondary)' }}
        >
          <Crosshair className="h-2.5 w-2.5" />
          <span>Kim</span>
        </button>
      </div>
      <div
        className="flex items-center rounded-lg border transition-colors focus-within:border-[var(--accent)]"
        style={{ backgroundColor: 'var(--bg-input)', borderColor: 'var(--border-subtle)' }}
      >
        <button
          type="button"
          onClick={() => onNudge(-0.1)}
          title="Lùi 0.1 giây"
          aria-label={`Lùi ${label} 0.1 giây`}
          className="flex h-8 w-6 items-center justify-center rounded-l-lg transition-colors hover:bg-[var(--bg-hover)]"
          style={{ color: 'var(--text-secondary)' }}
        >
          <ChevronLeft className="h-3.5 w-3.5" />
        </button>
        <input
          id={id}
          type="text"
          value={displayValue}
          onFocus={() => {
            setDraft(formatTime(value, true))
            setFocused(true)
          }}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commitValue}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.currentTarget.blur()
            } else if (e.key === 'ArrowUp') {
              e.preventDefault()
              onNudge(e.shiftKey ? 1 : 0.1)
            } else if (e.key === 'ArrowDown') {
              e.preventDefault()
              onNudge(e.shiftKey ? -1 : -0.1)
            }
          }}
          className="font-mono-num h-8 w-[88px] bg-transparent text-center text-xs font-medium outline-none"
          style={{ color: 'var(--text-primary)' }}
        />
        <button
          type="button"
          onClick={() => onNudge(0.1)}
          title="Tiến 0.1 giây"
          aria-label={`Tiến ${label} 0.1 giây`}
          className="flex h-8 w-6 items-center justify-center rounded-r-lg transition-colors hover:bg-[var(--bg-hover)]"
          style={{ color: 'var(--text-secondary)' }}
        >
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  )
}

export function TransportBar({
  settings,
  duration,
  currentTime,
  isPlaying,
  loop,
  auditionFull,
  masterVolume,
  levels,
  onTogglePlay,
  onSeek,
  onToggleLoop,
  onToggleAuditionFull,
  onVolumeChange,
  onChangeRange,
}: TransportBarProps) {
  const [prevVol, setPrevVol] = useState(0.85)
  const outputDuration = getOutputDuration(settings, duration)

  const handleMuteToggle = () => {
    if (masterVolume > 0.01) {
      setPrevVol(masterVolume)
      onVolumeChange(0)
    } else {
      onVolumeChange(prevVol || 0.85)
    }
  }

  return (
    <section className="studio-panel rounded-2xl px-3 py-3 sm:px-5 sm:py-3.5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        {/* Precision Start / End / Output Duration */}
        <div className="flex flex-wrap items-end justify-center gap-2.5 lg:justify-start">
          <TimeInput
            id="time-start-input"
            label="Bắt đầu"
            value={settings.start}
            onCommit={(sec) => onChangeRange(clamp(sec, 0, settings.end - 0.05), settings.end, true)}
            onSetPlayhead={() => onChangeRange(clamp(currentTime, 0, settings.end - 0.05), settings.end, true)}
            onNudge={(d) => onChangeRange(clamp(settings.start + d, 0, settings.end - 0.05), settings.end, true)}
          />
          <TimeInput
            id="time-end-input"
            label="Kết thúc"
            value={settings.end}
            onCommit={(sec) => onChangeRange(settings.start, clamp(sec, settings.start + 0.05, duration), true)}
            onSetPlayhead={() => onChangeRange(settings.start, clamp(currentTime, settings.start + 0.05, duration), true)}
            onNudge={(d) => onChangeRange(settings.start, clamp(settings.end + d, settings.start + 0.05, duration), true)}
          />
          <div className="flex flex-col gap-1">
            <span className="text-[10px] font-semibold tracking-wider uppercase" style={{ color: 'var(--text-muted)' }}>
              Đầu ra
            </span>
            <div
              className="font-mono-num flex h-8 items-center rounded-lg border px-2.5 text-xs font-semibold"
              style={{
                backgroundColor: 'var(--accent-soft)',
                borderColor: 'color-mix(in srgb, var(--accent) 30%, transparent)',
                color: 'var(--accent)',
              }}
            >
              {formatTime(outputDuration, true)}
            </div>
          </div>
        </div>

        {/* Center Transport Controls */}
        <div className="flex items-center justify-center gap-1.5 sm:gap-2">
          <button
            id="transport-loop-btn"
            type="button"
            onClick={onToggleLoop}
            title="Lặp lại đoạn chọn (L)"
            aria-label="Lặp lại"
            aria-pressed={loop}
            className="flex h-9 w-9 items-center justify-center rounded-xl border transition-colors hover:bg-[var(--bg-hover)]"
            style={{
              borderColor: loop ? 'var(--accent)' : 'var(--border-subtle)',
              backgroundColor: loop ? 'var(--accent-soft)' : 'var(--bg-elevated)',
              color: loop ? 'var(--accent)' : 'var(--text-secondary)',
            }}
          >
            <Repeat className="h-4 w-4" />
          </button>

          <button
            id="transport-back-btn"
            type="button"
            onClick={() => onSeek(Math.max(0, currentTime - 5))}
            title="Tua lùi 5 giây (←)"
            aria-label="Tua lùi 5 giây"
            className="flex h-9 w-9 items-center justify-center rounded-xl border transition-colors hover:bg-[var(--bg-hover)]"
            style={{
              borderColor: 'var(--border-subtle)',
              backgroundColor: 'var(--bg-elevated)',
              color: 'var(--text-primary)',
            }}
          >
            <SkipBack className="h-4 w-4" />
          </button>

          <button
            id="transport-play-btn"
            type="button"
            onClick={onTogglePlay}
            title={isPlaying ? 'Tạm dừng (Space)' : 'Phát thử (Space)'}
            aria-label={isPlaying ? 'Tạm dừng' : 'Phát'}
            className="flex h-12 w-12 items-center justify-center rounded-full shadow-md transition-all hover:scale-105 hover:brightness-110 active:scale-95"
            style={{
              backgroundColor: 'var(--accent)',
              color: 'var(--accent-text)',
            }}
          >
            {isPlaying ? <Pause className="h-5 w-5 fill-current" /> : <Play className="ml-0.5 h-5 w-5 fill-current" />}
          </button>

          <button
            id="transport-forward-btn"
            type="button"
            onClick={() => onSeek(Math.min(duration, currentTime + 5))}
            title="Tua tới 5 giây (→)"
            aria-label="Tua tới 5 giây"
            className="flex h-9 w-9 items-center justify-center rounded-xl border transition-colors hover:bg-[var(--bg-hover)]"
            style={{
              borderColor: 'var(--border-subtle)',
              backgroundColor: 'var(--bg-elevated)',
              color: 'var(--text-primary)',
            }}
          >
            <SkipForward className="h-4 w-4" />
          </button>

          <button
            id="transport-audition-btn"
            type="button"
            onClick={onToggleAuditionFull}
            title={auditionFull ? 'Đang nghe bản gốc đầy đủ' : 'Đang nghe kết quả sau khi cắt'}
            aria-label="Chuyển đổi nghe bản gốc / bản cắt"
            aria-pressed={auditionFull}
            className="flex h-9 items-center gap-1.5 rounded-xl border px-2.5 text-[11px] font-medium transition-colors hover:bg-[var(--bg-hover)]"
            style={{
              borderColor: auditionFull ? 'var(--border-strong)' : 'var(--border-subtle)',
              backgroundColor: auditionFull ? 'var(--bg-hover)' : 'var(--bg-elevated)',
              color: auditionFull ? 'var(--text-primary)' : 'var(--text-secondary)',
            }}
          >
            <Headphones className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{auditionFull ? 'Gốc' : 'Bản cắt'}</span>
          </button>
        </div>

        {/* Live VU Meter + Playhead Time + Volume */}
        <div className="flex items-center justify-center gap-3.5 lg:justify-end">
          {/* Playhead digital readout */}
          <div className="text-right">
            <div className="font-mono-num text-sm font-semibold leading-none" style={{ color: 'var(--text-primary)' }}>
              {formatTime(currentTime, true)}
            </div>
            <div className="font-mono-num mt-1 text-[10px] leading-none" style={{ color: 'var(--text-muted)' }}>
              / {formatTime(duration, false)}
            </div>
          </div>

          {/* Stereo VU Meter */}
          <div
            className="hidden flex-col gap-1 rounded-lg border p-1.5 sm:flex"
            style={{ backgroundColor: 'var(--bg-input)', borderColor: 'var(--border-subtle)' }}
            title="Mức tín hiệu L/R trực tiếp"
          >
            {[levels.left, levels.right].map((lvl, idx) => {
              const pct = Math.round(clamp(lvl, 0, 1) * 100)
              return (
                <div key={idx} className="flex items-center gap-1">
                  <span className="font-mono-num text-[8px] leading-none" style={{ color: 'var(--text-muted)' }}>
                    {idx === 0 ? 'L' : 'R'}
                  </span>
                  <div className="h-1.5 w-14 overflow-hidden rounded-full" style={{ backgroundColor: 'var(--bg-hover)' }}>
                    <div
                      className="h-full rounded-full transition-[width] duration-75"
                      style={{
                        width: `${pct}%`,
                        background:
                          pct > 92
                            ? 'var(--signal-danger)'
                            : pct > 72
                              ? 'var(--accent)'
                              : 'var(--signal-ok)',
                      }}
                    />
                  </div>
                </div>
              )
            })}
          </div>

          {/* Volume Slider */}
          <div className="flex items-center gap-1.5">
            <button
              id="volume-mute-btn"
              type="button"
              onClick={handleMuteToggle}
              aria-label={masterVolume <= 0.01 ? 'Bật tiếng' : 'Tắt tiếng'}
              className="flex h-7 w-7 items-center justify-center rounded-lg transition-colors hover:bg-[var(--bg-hover)]"
              style={{ color: 'var(--text-secondary)' }}
            >
              {masterVolume <= 0.01 ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
            <input
              id="master-volume-slider"
              type="range"
              min={0}
              max={1.2}
              step={0.01}
              value={masterVolume}
              onChange={(e) => onVolumeChange(Number(e.target.value))}
              className="studio-slider w-20"
              aria-label="Âm lượng nghe thử"
            />
          </div>
        </div>
      </div>
    </section>
  )
}
