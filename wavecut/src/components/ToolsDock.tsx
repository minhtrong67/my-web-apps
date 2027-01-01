import { useMemo, useState } from 'react'
import {
  ArrowLeftRight,
  Download,
  Equal,
  Eye,
  EyeOff,
  Gauge,
  Loader2,
  MicOff,
  RotateCcw,
  Scissors,
  SlidersHorizontal,
  Sparkles,
  SplitSquareHorizontal,
  Tag,
  Trash2,
  Volume2,
  Wand2,
} from 'lucide-react'
import {
  EQ_BANDS,
  EQ_PRESETS,
  QUICK_DURATION_PRESETS,
  SPEED_PRESETS,
  type AudioSegment,
  type DockTab,
  type EditSettings,
  type ExportChannels,
  type ExportFormat,
  type ExportOptions,
  type ExportSampleRate,
  type FadeCurve,
  type Mp3Bitrate,
  type TrackMeta,
} from '../types/audio'
import {
  clamp,
  estimateOutputSizeBytes,
  formatFileSize,
  formatTime,
  linearToDb,
} from '../utils/format'
import { getActiveRanges, getOutputDuration } from '../utils/waveform'

interface ToolsDockProps {
  activeTab: DockTab
  onTabChange: (tab: DockTab) => void
  settings: EditSettings
  trackMeta: TrackMeta
  exportOptions: ExportOptions
  isExporting: boolean
  exportProgress: number
  exportStage: string
  silenceThresholdDb: number
  onSilenceThresholdChange: (db: number) => void
  onUpdateSettings: (patch: Partial<EditSettings>, commit?: boolean) => void
  onResetEffects: () => void
  onAutoNormalize: () => void
  onAutoTrimSilence: () => void
  onUpdateExportOptions: (patch: Partial<ExportOptions>) => void
  onExport: () => void
  onExportSegment: (segment: AudioSegment) => void
  onSplitAtPlayhead: () => void
  onSplitEqual: (parts: number) => void
  onToggleSegmentExcluded: (id: string) => void
  onDeleteSegment: (id: string) => void
  onClearSegments: () => void
  onApplyDurationPreset: (seconds: number) => void
  onSeek: (time: number) => void
}

const FADE_CURVES: ReadonlyArray<{ id: FadeCurve; label: string }> = [
  { id: 'linear', label: 'Tuyến tính' },
  { id: 'exponential', label: 'Mượt (Exp)' },
  { id: 'scurve', label: 'S-Curve' },
]

const TABS: ReadonlyArray<{ id: DockTab; label: string; icon: typeof SlidersHorizontal }> = [
  { id: 'effects', label: 'Fade & Âm lượng', icon: Volume2 },
  { id: 'speed', label: 'Tốc độ & Hiệu ứng', icon: Gauge },
  { id: 'eq', label: 'EQ 5 băng tần', icon: SlidersHorizontal },
  { id: 'segments', label: 'Tách đoạn & Mẫu', icon: SplitSquareHorizontal },
  { id: 'export', label: 'Xuất file', icon: Download },
]

function EqCurvePreview({ gains }: { gains: [number, number, number, number, number] }) {
  const pathData = useMemo(() => {
    const w = 320
    const h = 76
    const midY = h / 2
    const points = gains.map((g, i) => ({
      x: 18 + (i / (gains.length - 1)) * (w - 36),
      y: midY - (clamp(g, -12, 12) / 12) * (h * 0.39),
    }))
    let d = `M ${points[0].x} ${points[0].y}`
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[i]
      const p1 = points[i + 1]
      const cpX = (p0.x + p1.x) / 2
      d += ` C ${cpX} ${p0.y}, ${cpX} ${p1.y}, ${p1.x} ${p1.y}`
    }
    const fill = `${d} L ${points[points.length - 1].x} ${midY} L ${points[0].x} ${midY} Z`
    return { d, fill, points, midY, w, h }
  }, [gains])

  return (
    <svg
      viewBox={`0 0 ${pathData.w} ${pathData.h}`}
      className="h-[76px] w-full rounded-xl border"
      style={{ backgroundColor: 'var(--bg-input)', borderColor: 'var(--border-subtle)' }}
      aria-label="Biểu đồ đáp tuyến EQ"
    >
      <line x1="0" y1={pathData.midY} x2={pathData.w} y2={pathData.midY} stroke="var(--border-strong)" strokeDasharray="3 3" />
      <path d={pathData.fill} fill="var(--accent-soft)" />
      <path d={pathData.d} fill="none" stroke="var(--accent)" strokeWidth="2.2" strokeLinecap="round" />
      {pathData.points.map((pt, i) => (
        <circle key={i} cx={pt.x} cy={pt.y} r="3.5" fill="var(--bg-surface)" stroke="var(--accent)" strokeWidth="2" />
      ))}
    </svg>
  )
}

export function ToolsDock({
  activeTab,
  onTabChange,
  settings,
  trackMeta,
  exportOptions,
  isExporting,
  exportProgress,
  exportStage,
  silenceThresholdDb,
  onSilenceThresholdChange,
  onUpdateSettings,
  onResetEffects,
  onAutoNormalize,
  onAutoTrimSilence,
  onUpdateExportOptions,
  onExport,
  onExportSegment,
  onSplitAtPlayhead,
  onSplitEqual,
  onToggleSegmentExcluded,
  onDeleteSegment,
  onClearSegments,
  onApplyDurationPreset,
  onSeek,
}: ToolsDockProps) {
  const [splitParts, setSplitParts] = useState(3)

  const outputDuration = getOutputDuration(settings, trackMeta.duration)
  const activeRanges = getActiveRanges(settings, trackMeta.duration)
  const effectiveChannels = exportOptions.channels === 'mono' || settings.mono ? 1 : Math.min(2, trackMeta.channels)
  const effectiveRate = exportOptions.sampleRate || trackMeta.sampleRate
  const estimatedSize = estimateOutputSizeBytes({
    durationSeconds: outputDuration,
    format: exportOptions.format,
    bitrate: exportOptions.bitrate,
    sampleRate: effectiveRate,
    channels: effectiveChannels,
  })

  const hasActiveEq = settings.eqGains.some((g) => Math.abs(g) > 0.05)
  const baseMaxFade = Math.max(2, Math.min(15, Math.floor(Math.max(1, outputDuration * settings.speed) * 0.6)))
  const maxFade = Math.max(baseMaxFade, Math.ceil(settings.fadeIn), Math.ceil(settings.fadeOut))

  return (
    <section className="studio-panel overflow-hidden rounded-2xl">
      {/* Tab Bar */}
      <div
        className="flex items-center justify-between gap-2 overflow-x-auto border-b px-2 pt-2 sm:px-3"
        style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}
      >
        <nav className="flex items-center gap-1" role="tablist" aria-label="Công cụ chỉnh sửa">
          {TABS.map((tab) => {
            const Icon = tab.icon
            const active = activeTab === tab.id
            const showDot =
              (tab.id === 'effects' && (settings.fadeIn > 0 || settings.fadeOut > 0 || Math.abs(settings.gain - 1) > 0.02)) ||
              (tab.id === 'speed' && (settings.speed !== 1 || settings.reverse || settings.mono || settings.vocalReduce || settings.pan !== 0)) ||
              (tab.id === 'eq' && hasActiveEq) ||
              (tab.id === 'segments' && settings.segments.length > 0)

            return (
              <button
                key={tab.id}
                id={`tab-${tab.id}`}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => onTabChange(tab.id)}
                className="relative flex shrink-0 items-center gap-1.5 rounded-t-lg px-3 py-2.5 text-xs font-semibold transition-colors sm:px-3.5"
                style={{
                  color: active ? 'var(--accent)' : 'var(--text-secondary)',
                  backgroundColor: active ? 'var(--bg-input)' : 'transparent',
                }}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
                {showDot && (
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: tab.id === 'export' ? 'var(--signal-ok)' : 'var(--accent)' }}
                  />
                )}
                {active && (
                  <span
                    className="absolute inset-x-0 bottom-0 h-[2px]"
                    style={{ backgroundColor: 'var(--accent)' }}
                  />
                )}
              </button>
            )
          })}
        </nav>

        <button
          id="reset-effects-btn"
          type="button"
          onClick={onResetEffects}
          title="Đặt lại toàn bộ hiệu ứng về mặc định"
          className="mb-1.5 hidden shrink-0 items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-medium transition-colors hover:bg-[var(--bg-hover)] sm:flex"
          style={{ color: 'var(--text-muted)' }}
        >
          <RotateCcw className="h-3 w-3" />
          <span>Đặt lại hiệu ứng</span>
        </button>
      </div>

      {/* Tab Content */}
      <div className="p-4 sm:p-5" style={{ backgroundColor: 'var(--bg-input)' }}>
        {/* TAB 1: Fade & Gain */}
        {activeTab === 'effects' && (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {/* Fade In */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                  Fade In (Tăng dần)
                </span>
                <span className="font-mono-num text-xs font-semibold" style={{ color: 'var(--signal-ok)' }}>
                  {settings.fadeIn.toFixed(1)}s
                </span>
              </div>
              <input
                id="fade-in-slider"
                type="range"
                min={0}
                max={maxFade}
                step={0.1}
                value={settings.fadeIn}
                onChange={(e) => onUpdateSettings({ fadeIn: Number(e.target.value) }, false)}
                onMouseUp={() => onUpdateSettings({}, true)}
                onTouchEnd={() => onUpdateSettings({}, true)}
                className="studio-slider w-full"
              />
              <div className="flex flex-wrap gap-1.5">
                {FADE_CURVES.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => onUpdateSettings({ fadeInCurve: c.id }, true)}
                    className="rounded-md border px-2 py-1 text-[11px] font-medium transition-colors"
                    style={{
                      borderColor: settings.fadeInCurve === c.id ? 'var(--signal-ok)' : 'var(--border-subtle)',
                      backgroundColor: settings.fadeInCurve === c.id ? 'rgba(16,185,129,0.14)' : 'var(--bg-surface)',
                      color: settings.fadeInCurve === c.id ? 'var(--signal-ok)' : 'var(--text-secondary)',
                    }}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Fade Out */}
            <div className="space-y-2.5 md:border-l md:pl-5" style={{ borderColor: 'var(--border-subtle)' }}>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                  Fade Out (Nhỏ dần)
                </span>
                <span className="font-mono-num text-xs font-semibold" style={{ color: 'var(--signal-ok)' }}>
                  {settings.fadeOut.toFixed(1)}s
                </span>
              </div>
              <input
                id="fade-out-slider"
                type="range"
                min={0}
                max={maxFade}
                step={0.1}
                value={settings.fadeOut}
                onChange={(e) => onUpdateSettings({ fadeOut: Number(e.target.value) }, false)}
                onMouseUp={() => onUpdateSettings({}, true)}
                onTouchEnd={() => onUpdateSettings({}, true)}
                className="studio-slider w-full"
              />
              <div className="flex flex-wrap gap-1.5">
                {FADE_CURVES.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => onUpdateSettings({ fadeOutCurve: c.id }, true)}
                    className="rounded-md border px-2 py-1 text-[11px] font-medium transition-colors"
                    style={{
                      borderColor: settings.fadeOutCurve === c.id ? 'var(--signal-ok)' : 'var(--border-subtle)',
                      backgroundColor: settings.fadeOutCurve === c.id ? 'rgba(16,185,129,0.14)' : 'var(--bg-surface)',
                      color: settings.fadeOutCurve === c.id ? 'var(--signal-ok)' : 'var(--text-secondary)',
                    }}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Volume Gain + Auto Normalize + Silence Trim */}
            <div className="space-y-3 md:border-l md:pl-5" style={{ borderColor: 'var(--border-subtle)' }}>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                    Khuếch đại âm lượng
                  </span>
                  <span
                    className="font-mono-num text-xs font-semibold"
                    style={{ color: settings.gain > 1.35 ? 'var(--signal-danger)' : 'var(--accent)' }}
                  >
                    {Math.round(settings.gain * 100)}% ({linearToDb(settings.gain)})
                  </span>
                </div>
                <input
                  id="gain-slider"
                  type="range"
                  min={0}
                  max={2.5}
                  step={0.01}
                  value={settings.gain}
                  onChange={(e) => onUpdateSettings({ gain: Number(e.target.value) }, false)}
                  onMouseUp={() => onUpdateSettings({}, true)}
                  onTouchEnd={() => onUpdateSettings({}, true)}
                  className="studio-slider w-full"
                />
                <div className="flex flex-wrap gap-1.5">
                  <button
                    id="auto-normalize-btn"
                    type="button"
                    onClick={onAutoNormalize}
                    className="inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors hover:bg-[var(--bg-hover)]"
                    style={{
                      borderColor: 'var(--border-strong)',
                      backgroundColor: 'var(--bg-surface)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <Wand2 className="h-3 w-3" style={{ color: 'var(--accent)' }} />
                    Chuẩn hóa (-1 dB)
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateSettings({ gain: 1 }, true)}
                    className="rounded-md border px-2 py-1 text-[11px] font-medium transition-colors hover:bg-[var(--bg-hover)]"
                    style={{
                      borderColor: 'var(--border-subtle)',
                      backgroundColor: 'var(--bg-surface)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    100%
                  </button>
                </div>
              </div>

              <div className="border-t pt-2.5" style={{ borderColor: 'var(--border-subtle)' }}>
                <div className="mb-1.5 flex items-center justify-between text-[11px]">
                  <span style={{ color: 'var(--text-secondary)' }}>Ngưỡng lọc khoảng lặng</span>
                  <span className="font-mono-num" style={{ color: 'var(--text-primary)' }}>
                    {silenceThresholdDb} dB
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    id="silence-threshold-slider"
                    type="range"
                    min={-60}
                    max={-18}
                    step={1}
                    value={silenceThresholdDb}
                    onChange={(e) => onSilenceThresholdChange(Number(e.target.value))}
                    className="studio-slider flex-1"
                  />
                  <button
                    id="auto-trim-silence-btn"
                    type="button"
                    onClick={onAutoTrimSilence}
                    className="inline-flex shrink-0 items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors hover:brightness-110"
                    style={{
                      borderColor: 'var(--accent)',
                      backgroundColor: 'var(--accent-soft)',
                      color: 'var(--accent)',
                    }}
                  >
                    <Sparkles className="h-3 w-3" />
                    Cắt lặng
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: Speed & Audio Transforms */}
        {activeTab === 'speed' && (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {/* Speed */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                  Tốc độ phát (Pitch/Vinyl)
                </span>
                <span className="font-mono-num text-xs font-semibold" style={{ color: 'var(--accent)' }}>
                  {settings.speed.toFixed(2)}x
                </span>
              </div>
              <input
                id="speed-slider"
                type="range"
                min={0.25}
                max={3}
                step={0.05}
                value={settings.speed}
                onChange={(e) => onUpdateSettings({ speed: Number(e.target.value) }, false)}
                onMouseUp={() => onUpdateSettings({}, true)}
                onTouchEnd={() => onUpdateSettings({}, true)}
                className="studio-slider w-full"
              />
              <div className="flex flex-wrap gap-1.5">
                {SPEED_PRESETS.map((sp) => (
                  <button
                    key={sp}
                    type="button"
                    onClick={() => onUpdateSettings({ speed: sp }, true)}
                    className="font-mono-num rounded-md border px-2 py-1 text-[11px] font-medium transition-colors"
                    style={{
                      borderColor: Math.abs(settings.speed - sp) < 0.01 ? 'var(--accent)' : 'var(--border-subtle)',
                      backgroundColor: Math.abs(settings.speed - sp) < 0.01 ? 'var(--accent-soft)' : 'var(--bg-surface)',
                      color: Math.abs(settings.speed - sp) < 0.01 ? 'var(--accent)' : 'var(--text-secondary)',
                    }}
                  >
                    {sp}x
                  </button>
                ))}
              </div>
              <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                Thời lượng sau đổi tốc độ: <strong className="font-mono-num" style={{ color: 'var(--text-primary)' }}>{formatTime(outputDuration, true)}</strong>
              </p>
            </div>

            {/* Stereo Pan */}
            <div className="space-y-2.5 md:border-l md:pl-5" style={{ borderColor: 'var(--border-subtle)' }}>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                  Cân bằng kênh (L / R Pan)
                </span>
                <span className="font-mono-num text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                  {settings.pan === 0
                    ? 'Giữa'
                    : settings.pan < 0
                      ? `L ${Math.round(Math.abs(settings.pan) * 100)}%`
                      : `R ${Math.round(settings.pan * 100)}%`}
                </span>
              </div>
              <input
                id="pan-slider"
                type="range"
                min={-1}
                max={1}
                step={0.05}
                value={settings.pan}
                disabled={settings.mono}
                onChange={(e) => onUpdateSettings({ pan: Number(e.target.value) }, false)}
                onMouseUp={() => onUpdateSettings({}, true)}
                className="studio-slider w-full disabled:opacity-40"
              />
              <div className="flex justify-between text-[10px]" style={{ color: 'var(--text-muted)' }}>
                <button type="button" onClick={() => onUpdateSettings({ pan: -1 }, true)} className="hover:text-[var(--accent)]">
                  Trái (L)
                </button>
                <button type="button" onClick={() => onUpdateSettings({ pan: 0 }, true)} className="hover:text-[var(--accent)]">
                  Giữa (C)
                </button>
                <button type="button" onClick={() => onUpdateSettings({ pan: 1 }, true)} className="hover:text-[var(--accent)]">
                  Phải (R)
                </button>
              </div>
            </div>

            {/* Toggle Transforms */}
            <div className="space-y-2 md:border-l md:pl-5" style={{ borderColor: 'var(--border-subtle)' }}>
              <span className="block text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                Biến đổi âm thanh
              </span>
              <div className="grid grid-cols-1 gap-1.5">
                {[
                  {
                    id: 'toggle-reverse',
                    active: settings.reverse,
                    label: 'Đảo ngược âm thanh (Reverse)',
                    icon: ArrowLeftRight,
                    onClick: () => onUpdateSettings({ reverse: !settings.reverse }, true),
                    disabled: false,
                  },
                  {
                    id: 'toggle-mono',
                    active: settings.mono,
                    label: 'Gộp về 1 kênh (Mono)',
                    icon: Equal,
                    onClick: () => onUpdateSettings({ mono: !settings.mono }, true),
                    disabled: false,
                  },
                  {
                    id: 'toggle-vocal-reduce',
                    active: settings.vocalReduce,
                    label: 'Tách / giảm giọng hát (Karaoke)',
                    icon: MicOff,
                    onClick: () => onUpdateSettings({ vocalReduce: !settings.vocalReduce }, true),
                    disabled: trackMeta.channels < 2,
                  },
                ].map((item) => {
                  const Icon = item.icon
                  return (
                    <button
                      key={item.id}
                      id={item.id}
                      type="button"
                      disabled={item.disabled}
                      onClick={item.onClick}
                      className="flex items-center justify-between rounded-lg border px-3 py-2 text-xs font-medium transition-colors disabled:opacity-40"
                      style={{
                        borderColor: item.active ? 'var(--accent)' : 'var(--border-subtle)',
                        backgroundColor: item.active ? 'var(--accent-soft)' : 'var(--bg-surface)',
                        color: item.active ? 'var(--accent)' : 'var(--text-primary)',
                      }}
                    >
                      <span className="flex items-center gap-2">
                        <Icon className="h-3.5 w-3.5" />
                        {item.label}
                      </span>
                      <span className="text-[10px] font-semibold uppercase">{item.active ? 'Bật' : 'Tắt'}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: 5-Band EQ */}
        {activeTab === 'eq' && (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Presets + live frequency curve */}
            <div className="flex flex-col justify-between gap-3 lg:col-span-5">
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                    Mẫu EQ cài sẵn
                  </span>
                  <button
                    type="button"
                    onClick={() => onUpdateSettings({ eqGains: [0, 0, 0, 0, 0] }, true)}
                    className="text-[11px] font-medium transition-colors hover:text-[var(--accent)]"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Đưa về 0 dB
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {EQ_PRESETS.map((preset) => {
                    const isMatch = preset.gains.every((v, idx) => Math.abs(v - settings.eqGains[idx]) < 0.1)
                    return (
                      <button
                        key={preset.id}
                        id={`eq-preset-${preset.id}`}
                        type="button"
                        onClick={() => onUpdateSettings({ eqGains: [...preset.gains] as [number, number, number, number, number] }, true)}
                        className="rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors"
                        style={{
                          borderColor: isMatch ? 'var(--accent)' : 'var(--border-subtle)',
                          backgroundColor: isMatch ? 'var(--accent-soft)' : 'var(--bg-surface)',
                          color: isMatch ? 'var(--accent)' : 'var(--text-secondary)',
                        }}
                      >
                        {preset.name}
                      </button>
                    )
                  })}
                </div>
              </div>
              <EqCurvePreview gains={settings.eqGains} />
            </div>

            {/* 5 Vertical Sliders */}
            <div
              className="grid grid-cols-5 gap-2 rounded-xl border p-3 lg:col-span-7"
              style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
            >
              {EQ_BANDS.map((band, idx) => {
                const val = settings.eqGains[idx]
                return (
                  <div key={band.frequency} className="flex flex-col items-center gap-1.5">
                    <span
                      className="font-mono-num text-[11px] font-semibold"
                      style={{ color: Math.abs(val) > 0.1 ? 'var(--accent)' : 'var(--text-muted)' }}
                    >
                      {val > 0 ? `+${val}` : val}
                    </span>
                    <input
                      id={`eq-band-${idx}`}
                      type="range"
                      min={-12}
                      max={12}
                      step={0.5}
                      value={val}
                      onChange={(e) => {
                        const next = [...settings.eqGains] as [number, number, number, number, number]
                        next[idx] = Number(e.target.value)
                        onUpdateSettings({ eqGains: next }, false)
                      }}
                      onMouseUp={() => onUpdateSettings({}, true)}
                      onTouchEnd={() => onUpdateSettings({}, true)}
                      className="eq-fader"
                      aria-label={`EQ ${band.label}`}
                    />
                    <span className="font-mono-num text-[10px] font-medium" style={{ color: 'var(--text-secondary)' }}>
                      {band.label}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* TAB 4: Segments & Presets */}
        {activeTab === 'segments' && (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Quick presets + Split controls */}
            <div className="space-y-4 lg:col-span-5">
              <div>
                <span className="mb-2 block text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                  Mẫu độ dài nhanh
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {QUICK_DURATION_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      id={`preset-${p.id}`}
                      type="button"
                      onClick={() => onApplyDurationPreset(p.duration)}
                      className="flex flex-col items-start rounded-lg border px-3 py-2 text-left transition-colors hover:border-[var(--accent)] hover:bg-[var(--bg-hover)]"
                      style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
                    >
                      <span className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                        {p.label}
                      </span>
                      <span className="font-mono-num text-[10px]" style={{ color: 'var(--text-muted)' }}>
                        {p.hint} từ kim phát
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="border-t pt-3.5" style={{ borderColor: 'var(--border-subtle)' }}>
                <span className="mb-2 block text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                  Tách nhiều đoạn tự động
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={onSplitAtPlayhead}
                    className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors hover:brightness-110"
                    style={{
                      borderColor: 'var(--accent)',
                      backgroundColor: 'var(--accent-soft)',
                      color: 'var(--accent)',
                    }}
                  >
                    <Scissors className="h-3.5 w-3.5" />
                    Tách tại kim phát
                  </button>

                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                      Chia đều:
                    </span>
                    <input
                      type="number"
                      min={2}
                      max={12}
                      value={splitParts}
                      onChange={(e) => setSplitParts(clamp(Number(e.target.value) || 2, 2, 12))}
                      className="font-mono-num h-7 w-12 rounded-md border text-center text-xs outline-none focus:border-[var(--accent)]"
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--text-primary)',
                      }}
                    />
                    <button
                      id="split-equal-btn"
                      type="button"
                      onClick={() => onSplitEqual(splitParts)}
                      className="h-7 rounded-md border px-2.5 text-xs font-medium transition-colors hover:bg-[var(--bg-hover)]"
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--text-primary)',
                      }}
                    >
                      Áp dụng
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Segment list */}
            <div className="lg:col-span-7 lg:border-l lg:pl-5" style={{ borderColor: 'var(--border-subtle)' }}>
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                  Danh sách đoạn ({settings.segments.length})
                </span>
                {settings.segments.length > 0 && (
                  <button
                    type="button"
                    onClick={onClearSegments}
                    className="text-[11px] font-medium transition-colors hover:text-[var(--signal-danger)]"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Xóa tất cả
                  </button>
                )}
              </div>

              {settings.segments.length === 0 ? (
                <div
                  className="flex h-[132px] flex-col items-center justify-center rounded-xl border border-dashed px-4 text-center"
                  style={{ borderColor: 'var(--border-strong)', backgroundColor: 'var(--bg-surface)' }}
                >
                  <SplitSquareHorizontal className="mb-1.5 h-5 w-5" style={{ color: 'var(--text-muted)' }} />
                  <p className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                    Chưa có đoạn tách nào
                  </p>
                  <p className="mt-0.5 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    Nhấn phím <kbd className="font-mono-num rounded border px-1">S</kbd> hoặc nút "Tách tại kim phát" để chia bài hát thành nhiều đoạn nhỏ.
                  </p>
                </div>
              ) : (
                <div className="max-h-[168px] space-y-1.5 overflow-y-auto pr-1">
                  {settings.segments.map((seg) => (
                    <div
                      key={seg.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs transition-opacity"
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        borderColor: seg.excluded ? 'rgba(239,68,68,0.35)' : 'var(--border-subtle)',
                        opacity: seg.excluded ? 0.65 : 1,
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => onSeek(seg.start)}
                        className="flex items-center gap-2 text-left hover:text-[var(--accent)]"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        <span
                          className={`font-semibold ${seg.excluded ? 'line-through' : ''}`}
                        >
                          {seg.label}
                        </span>
                        <span className="font-mono-num text-[11px]" style={{ color: 'var(--text-muted)' }}>
                          {formatTime(seg.start, true)} → {formatTime(seg.end, true)} ({(seg.end - seg.start).toFixed(1)}s)
                        </span>
                      </button>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onExportSegment(seg)}
                          disabled={isExporting}
                          title="Xuất riêng đoạn này"
                          className="flex h-7 items-center gap-1 rounded-md border px-2 text-[11px] font-medium transition-colors hover:bg-[var(--bg-hover)] disabled:opacity-40"
                          style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
                        >
                          <Download className="h-3 w-3" />
                          <span>Tải</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleSegmentExcluded(seg.id)}
                          title={seg.excluded ? 'Giữ lại đoạn này' : 'Bỏ đoạn này khi xuất'}
                          className="flex h-7 w-7 items-center justify-center rounded-md border transition-colors hover:bg-[var(--bg-hover)]"
                          style={{
                            borderColor: 'var(--border-subtle)',
                            color: seg.excluded ? 'var(--signal-danger)' : 'var(--signal-ok)',
                          }}
                        >
                          {seg.excluded ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteSegment(seg.id)}
                          title="Gộp / xóa ranh giới đoạn"
                          className="flex h-7 w-7 items-center justify-center rounded-md border transition-colors hover:bg-[var(--signal-danger-soft)] hover:text-[var(--signal-danger)]"
                          style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 5: Export MP3/WAV + ID3 Tags */}
        {activeTab === 'export' && (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Format & Audio Options */}
            <div className="space-y-3.5 lg:col-span-5">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="mb-1.5 block text-[11px] font-semibold" style={{ color: 'var(--text-secondary)' }}>
                    Định dạng
                  </label>
                  <div
                    className="grid grid-cols-2 gap-1 rounded-lg border p-0.5"
                    style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
                  >
                    {(['mp3', 'wav'] as ExportFormat[]).map((fmt) => (
                      <button
                        key={fmt}
                        id={`export-format-${fmt}`}
                        type="button"
                        onClick={() => onUpdateExportOptions({ format: fmt })}
                        className="h-8 rounded-md text-xs font-semibold uppercase transition-colors"
                        style={{
                          backgroundColor: exportOptions.format === fmt ? 'var(--accent)' : 'transparent',
                          color: exportOptions.format === fmt ? 'var(--accent-text)' : 'var(--text-secondary)',
                        }}
                      >
                        {fmt}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-[11px] font-semibold" style={{ color: 'var(--text-secondary)' }}>
                    Chất lượng {exportOptions.format === 'mp3' ? '(Bitrate)' : '(PCM)'}
                  </label>
                  {exportOptions.format === 'mp3' ? (
                    <select
                      id="export-bitrate-select"
                      value={exportOptions.bitrate}
                      onChange={(e) => onUpdateExportOptions({ bitrate: Number(e.target.value) as Mp3Bitrate })}
                      className="font-mono-num h-9 w-full rounded-lg border px-2.5 text-xs outline-none focus:border-[var(--accent)]"
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--text-primary)',
                      }}
                    >
                      <option value={128}>128 kbps (Nhẹ)</option>
                      <option value={192}>192 kbps (Chuẩn)</option>
                      <option value={256}>256 kbps (Cao)</option>
                      <option value={320}>320 kbps (Tốt nhất)</option>
                    </select>
                  ) : (
                    <div
                      className="font-mono-num flex h-9 items-center rounded-lg border px-2.5 text-xs"
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      16-bit Lossless
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="mb-1.5 block text-[11px] font-semibold" style={{ color: 'var(--text-secondary)' }}>
                    Tần số lấy mẫu
                  </label>
                  <select
                    id="export-samplerate-select"
                    value={exportOptions.sampleRate}
                    onChange={(e) => onUpdateExportOptions({ sampleRate: Number(e.target.value) as ExportSampleRate })}
                    className="font-mono-num h-9 w-full rounded-lg border px-2.5 text-xs outline-none focus:border-[var(--accent)]"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <option value={0}>Giữ nguyên ({(trackMeta.sampleRate / 1000).toFixed(1)} kHz)</option>
                    <option value={44100}>44.1 kHz (CD)</option>
                    <option value={48000}>48.0 kHz (Video)</option>
                    <option value={22050}>22.05 kHz (Nhẹ)</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-[11px] font-semibold" style={{ color: 'var(--text-secondary)' }}>
                    Kênh âm thanh
                  </label>
                  <select
                    id="export-channels-select"
                    value={settings.mono ? 'mono' : exportOptions.channels}
                    disabled={settings.mono}
                    onChange={(e) => onUpdateExportOptions({ channels: e.target.value as ExportChannels })}
                    className="h-9 w-full rounded-lg border px-2.5 text-xs outline-none focus:border-[var(--accent)] disabled:opacity-55"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <option value="stereo">Stereo (2 kênh)</option>
                    <option value="mono">Mono (1 kênh)</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="export-filename-input" className="mb-1.5 block text-[11px] font-semibold" style={{ color: 'var(--text-secondary)' }}>
                  Tên file xuất
                </label>
                <div
                  className="flex items-center overflow-hidden rounded-lg border focus-within:border-[var(--accent)]"
                  style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
                >
                  <input
                    id="export-filename-input"
                    type="text"
                    value={exportOptions.fileName}
                    onChange={(e) => onUpdateExportOptions({ fileName: e.target.value })}
                    className="h-9 flex-1 bg-transparent px-3 text-xs outline-none"
                    style={{ color: 'var(--text-primary)' }}
                  />
                  <span
                    className="font-mono-num border-l px-2.5 text-[11px] font-semibold uppercase"
                    style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}
                  >
                    .{exportOptions.format}
                  </span>
                </div>
              </div>
            </div>

            {/* ID3 Tags + Summary & Export CTA */}
            <div className="flex flex-col justify-between gap-4 lg:col-span-7 lg:border-l lg:pl-5" style={{ borderColor: 'var(--border-subtle)' }}>
              <div>
                <div className="mb-2 flex items-center gap-1.5">
                  <Tag className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
                  <span className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                    Thẻ thông tin ID3v2.3 {exportOptions.format === 'wav' && <span className="font-normal text-[var(--text-muted)]">(Chỉ áp dụng khi xuất MP3)</span>}
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <input
                    id="id3-title-input"
                    type="text"
                    placeholder="Tên bài hát (Title)"
                    disabled={exportOptions.format === 'wav'}
                    value={exportOptions.tags.title}
                    onChange={(e) => onUpdateExportOptions({ tags: { ...exportOptions.tags, title: e.target.value } })}
                    className="h-9 rounded-lg border px-3 text-xs outline-none focus:border-[var(--accent)] disabled:opacity-45"
                    style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
                  />
                  <input
                    id="id3-artist-input"
                    type="text"
                    placeholder="Nghệ sĩ (Artist)"
                    disabled={exportOptions.format === 'wav'}
                    value={exportOptions.tags.artist}
                    onChange={(e) => onUpdateExportOptions({ tags: { ...exportOptions.tags, artist: e.target.value } })}
                    className="h-9 rounded-lg border px-3 text-xs outline-none focus:border-[var(--accent)] disabled:opacity-45"
                    style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
                  />
                  <input
                    id="id3-album-input"
                    type="text"
                    placeholder="Album"
                    disabled={exportOptions.format === 'wav'}
                    value={exportOptions.tags.album}
                    onChange={(e) => onUpdateExportOptions({ tags: { ...exportOptions.tags, album: e.target.value } })}
                    className="h-9 rounded-lg border px-3 text-xs outline-none focus:border-[var(--accent)] disabled:opacity-45"
                    style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
                  />
                  <input
                    id="id3-year-input"
                    type="text"
                    maxLength={4}
                    placeholder="Năm (VD: 2027)"
                    disabled={exportOptions.format === 'wav'}
                    value={exportOptions.tags.year}
                    onChange={(e) => onUpdateExportOptions({ tags: { ...exportOptions.tags, year: e.target.value } })}
                    className="font-mono-num h-9 rounded-lg border px-3 text-xs outline-none focus:border-[var(--accent)] disabled:opacity-45"
                    style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
                  />
                </div>
              </div>

              {/* Export action bar */}
              <div
                className="flex flex-col gap-3 rounded-xl border p-3.5 sm:flex-row sm:items-center sm:justify-between"
                style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
              >
                <div className="space-y-0.5 text-xs">
                  <div className="flex items-center gap-2">
                    <span style={{ color: 'var(--text-secondary)' }}>Độ dài đầu ra:</span>
                    <strong className="font-mono-num" style={{ color: 'var(--text-primary)' }}>
                      {formatTime(outputDuration, true)}
                    </strong>
                    <span style={{ color: 'var(--text-muted)' }}>·</span>
                    <span style={{ color: 'var(--text-secondary)' }}>Ước tính:</span>
                    <strong className="font-mono-num" style={{ color: 'var(--accent)' }}>
                      ~{formatFileSize(estimatedSize)}
                    </strong>
                  </div>
                  <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    {activeRanges.length === 0
                      ? 'Cảnh báo: Không có đoạn nào được giữ lại.'
                      : `Sẽ xuất ${activeRanges.length} đoạn ghép liền mạch kèm toàn bộ Fade, EQ & hiệu ứng.`}
                  </p>
                </div>

                <button
                  id="export-primary-btn"
                  type="button"
                  disabled={isExporting || activeRanges.length === 0}
                  onClick={onExport}
                  className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl px-5 text-xs font-bold shadow-sm transition-all hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                  style={{
                    backgroundColor: 'var(--accent)',
                    color: 'var(--accent-text)',
                  }}
                >
                  {isExporting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>
                        {exportStage} {Math.round(exportProgress * 100)}%
                      </span>
                    </>
                  ) : (
                    <>
                      <Download className="h-4 w-4" />
                      <span>Xuất {exportOptions.format.toUpperCase()}</span>
                    </>
                  )}
                </button>
              </div>

              {isExporting && (
                <div className="h-1.5 w-full overflow-hidden rounded-full" style={{ backgroundColor: 'var(--bg-hover)' }}>
                  <div
                    className="h-full rounded-full transition-[width] duration-150"
                    style={{
                      width: `${Math.max(4, Math.round(exportProgress * 100))}%`,
                      backgroundColor: 'var(--accent)',
                    }}
                  />
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
