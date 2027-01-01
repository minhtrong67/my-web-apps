import { useCallback, useEffect, useRef, useState } from 'react'
import { CheckCircle2, Info, XCircle } from 'lucide-react'
import { DEMO_TRACKS, generateDemoTrack, type DemoTrackSpec } from './audio/demoSynth'
import { encodeAudioBlob } from './audio/encoder'
import { AudioPlaybackEngine } from './audio/engine'
import { renderEditedAudioBuffer } from './audio/processor'
import { DropZone } from './components/DropZone'
import { Header } from './components/Header'
import { HistoryDrawer } from './components/HistoryDrawer'
import { ShortcutsModal } from './components/ShortcutsModal'
import { ToolsDock } from './components/ToolsDock'
import { TransportBar } from './components/TransportBar'
import { WaveformEditor } from './components/WaveformEditor'
import {
  createDefaultEditSettings,
  type AudioSegment,
  type DockTab,
  type EditSettings,
  type ExportHistoryItem,
  type ExportOptions,
  type TrackMeta,
  type TrimMode,
  type WaveformData,
} from './types/audio'
import { clamp, createId, sanitizeFileName, stripExtension } from './utils/format'
import {
  computePeakLevel,
  detectSilenceBounds,
  extractWaveformData,
  getActiveRanges,
  getOutputDuration,
} from './utils/waveform'

interface ToastMessage {
  id: string
  kind: 'success' | 'info' | 'error'
  text: string
}

const MAX_HISTORY = 40

function triggerBrowserDownload(url: string, fileName: string): void {
  const a = document.createElement('a')
  a.href = url
  a.download = fileName
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
}

function cloneSettings(s: EditSettings): EditSettings {
  return {
    ...s,
    eqGains: [...s.eqGains] as [number, number, number, number, number],
    segments: s.segments.map((seg) => ({ ...seg })),
  }
}

export default function App() {
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const engineRef = useRef<AudioPlaybackEngine | null>(null)
  const audioBufferRef = useRef<AudioBuffer | null>(null)
  const lastCommittedRef = useRef<EditSettings | null>(null)

  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('wavecut-theme')
      return saved ? saved === 'dark' : true
    } catch {
      return true
    }
  })

  const [isLoading, setIsLoading] = useState(false)
  const [loadingLabel, setLoadingLabel] = useState('')
  const [loadError, setLoadError] = useState<string | null>(null)

  const [trackMeta, setTrackMeta] = useState<TrackMeta | null>(null)
  const [waveform, setWaveform] = useState<WaveformData | null>(null)
  const [settings, setSettings] = useState<EditSettings>(() => createDefaultEditSettings(0))
  const [historyPast, setHistoryPast] = useState<EditSettings[]>([])
  const [historyFuture, setHistoryFuture] = useState<EditSettings[]>([])

  const [currentTime, setCurrentTime] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [loop, setLoop] = useState(false)
  const [auditionFull, setAuditionFull] = useState(false)
  const [masterVolume, setMasterVolume] = useState(0.85)
  const [levels, setLevels] = useState({ left: 0, right: 0 })

  const [activeTab, setActiveTab] = useState<DockTab>('effects')
  const [silenceThresholdDb, setSilenceThresholdDb] = useState(-36)

  const [exportOptions, setExportOptions] = useState<ExportOptions>(() => ({
    format: 'mp3',
    bitrate: 192,
    sampleRate: 0,
    channels: 'stereo',
    fileName: 'wavecut-clip',
    tags: {
      title: '',
      artist: '',
      album: '',
      year: String(new Date().getFullYear()),
    },
  }))

  const [isExporting, setIsExporting] = useState(false)
  const [exportProgress, setExportProgress] = useState(0)
  const [exportStage, setExportStage] = useState('')
  const [exportHistory, setExportHistory] = useState<ExportHistoryItem[]>([])

  const [shortcutsOpen, setShortcutsOpen] = useState(false)
  const [historyOpen, setHistoryOpen] = useState(false)
  const [toasts, setToasts] = useState<ToastMessage[]>([])

  const showToast = useCallback((kind: ToastMessage['kind'], text: string) => {
    const id = createId('toast')
    setToasts((prev) => [...prev.slice(-2), { id, kind, text }])
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, 3400)
  }, [])

  // Theme class sync
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark)
    try {
      localStorage.setItem('wavecut-theme', isDark ? 'dark' : 'light')
    } catch {
      // Ignore storage failures
    }
  }, [isDark])

  // Initialize playback engine once
  useEffect(() => {
    const engine = new AudioPlaybackEngine({
      onTimeUpdate: (time) => setCurrentTime(time),
      onEnded: () => setIsPlaying(false),
      onLevels: (left, right) => setLevels({ left, right }),
    })
    engineRef.current = engine
    return () => {
      engine.dispose()
      engineRef.current = null
    }
  }, [])

  // Keep engine synced with settings and transport states
  useEffect(() => {
    if (trackMeta && engineRef.current) {
      engineRef.current.updateSettings(settings)
    }
  }, [settings, trackMeta])

  useEffect(() => {
    engineRef.current?.setLoop(loop)
  }, [loop])

  useEffect(() => {
    engineRef.current?.setAuditionFullTrack(auditionFull)
  }, [auditionFull])

  useEffect(() => {
    engineRef.current?.setMasterVolume(masterVolume)
  }, [masterVolume])

  // Load decoded AudioBuffer into studio
  const mountAudioBuffer = useCallback((buffer: AudioBuffer, meta: TrackMeta) => {
    audioBufferRef.current = buffer
    const wf = extractWaveformData(buffer, 4096)
    const initialSettings = createDefaultEditSettings(buffer.duration)
    engineRef.current?.setBuffer(buffer)
    setTrackMeta(meta)
    setWaveform(wf)
    setSettings(initialSettings)
    lastCommittedRef.current = cloneSettings(initialSettings)
    setHistoryPast([])
    setHistoryFuture([])
    setCurrentTime(0)
    setIsPlaying(false)
    setLoadError(null)
    setActiveTab('effects')

    const baseName = stripExtension(meta.originalFileName)
    setExportOptions((prev) => ({
      ...prev,
      fileName: `${baseName}-cut`,
      channels: buffer.numberOfChannels > 1 ? 'stereo' : 'mono',
      tags: {
        ...prev.tags,
        title: baseName,
      },
    }))
  }, [])

  const handleFileSelected = useCallback(
    async (file: File) => {
      if (!file) return
      const validType =
        file.type.startsWith('audio/') ||
        /\.(mp3|wav|m4a|ogg|flac|aac|webm|opus)$/i.test(file.name)
      if (!validType) {
        setLoadError('Định dạng file chưa được hỗ trợ. Vui lòng chọn MP3, WAV, M4A, OGG, FLAC hoặc AAC.')
        return
      }

      setIsLoading(true)
      setLoadingLabel(`Đang đọc "${file.name}"...`)
      setLoadError(null)

      try {
        const buffer = await engineRef.current!.decodeFile(file)
        const ext = (file.name.split('.').pop() || 'AUDIO').toUpperCase()
        mountAudioBuffer(buffer, {
          name: stripExtension(file.name),
          originalFileName: file.name,
          originalSize: file.size,
          duration: buffer.duration,
          sampleRate: buffer.sampleRate,
          channels: buffer.numberOfChannels,
          formatLabel: ext,
        })
        showToast('success', `Đã tải "${file.name}"`)
      } catch (err) {
        console.error('Decode error:', err)
        setLoadError('Không thể giải mã file âm thanh này. File có thể bị hỏng hoặc không đúng chuẩn.')
        showToast('error', 'Không thể đọc file âm thanh')
      } finally {
        setIsLoading(false)
      }
    },
    [mountAudioBuffer, showToast]
  )

  const handleLoadDemo = useCallback(
    async (id: DemoTrackSpec['id']) => {
      const spec = DEMO_TRACKS.find((t) => t.id === id) ?? DEMO_TRACKS[0]
      setIsLoading(true)
      setLoadingLabel(`Đang tổng hợp "${spec.title}"...`)
      setLoadError(null)

      try {
        const buffer = await generateDemoTrack(id)
        mountAudioBuffer(buffer, {
          name: spec.title,
          originalFileName: `${spec.title}.mp3`,
          originalSize: 0,
          duration: buffer.duration,
          sampleRate: buffer.sampleRate,
          channels: buffer.numberOfChannels,
          formatLabel: 'DEMO STEREO',
          isDemo: true,
        })
        showToast('info', `Đã nạp bản mẫu "${spec.title}"`)
      } catch (err) {
        console.error('Demo synth error:', err)
        setLoadError('Không thể tạo bản nhạc mẫu trên trình duyệt này.')
      } finally {
        setIsLoading(false)
      }
    },
    [mountAudioBuffer, showToast]
  )

  // Settings update with undo/redo snapshot management
  const updateSettings = useCallback(
    (patch: Partial<EditSettings>, commit = true) => {
      setSettings((prev) => {
        const next = { ...prev, ...patch }
        if (commit && lastCommittedRef.current) {
          const prevSnap = cloneSettings(lastCommittedRef.current)
          if (JSON.stringify(prevSnap) !== JSON.stringify(next)) {
            setHistoryPast((past) => [...past.slice(-(MAX_HISTORY - 1)), prevSnap])
            setHistoryFuture([])
            lastCommittedRef.current = cloneSettings(next)
          }
        }
        return next
      })
    },
    []
  )

  const handleUndo = useCallback(() => {
    setHistoryPast((past) => {
      if (past.length === 0) return past
      const previous = past[past.length - 1]
      setHistoryFuture((future) => [cloneSettings(settings), ...future.slice(0, MAX_HISTORY - 1)])
      setSettings(cloneSettings(previous))
      lastCommittedRef.current = cloneSettings(previous)
      showToast('info', 'Đã hoàn tác')
      return past.slice(0, -1)
    })
  }, [settings, showToast])

  const handleRedo = useCallback(() => {
    setHistoryFuture((future) => {
      if (future.length === 0) return future
      const next = future[0]
      setHistoryPast((past) => [...past.slice(-(MAX_HISTORY - 1)), cloneSettings(settings)])
      setSettings(cloneSettings(next))
      lastCommittedRef.current = cloneSettings(next)
      showToast('info', 'Đã làm lại')
      return future.slice(1)
    })
  }, [settings, showToast])

  const handleChangeRange = useCallback(
    (start: number, end: number, commit = true) => {
      updateSettings({ start, end }, commit)
    },
    [updateSettings]
  )

  const handleChangeMode = useCallback(
    (mode: TrimMode) => {
      updateSettings({ mode, useSegments: false }, true)
    },
    [updateSettings]
  )

  const handleTogglePlay = useCallback(() => {
    const engine = engineRef.current
    if (!engine || !trackMeta) return
    if (engine.isPlaying()) {
      engine.pause()
      setIsPlaying(false)
    } else {
      engine.play(currentTime)
      setIsPlaying(true)
    }
  }, [trackMeta, currentTime])

  const handleSeek = useCallback((time: number) => {
    engineRef.current?.seek(time)
    setCurrentTime(time)
  }, [])

  // Segment helpers
  const handleSplitAtPlayhead = useCallback(() => {
    if (!trackMeta) return
    const dur = trackMeta.duration
    const splitPoint = clamp(currentTime, 0.05, dur - 0.05)

    setSettings((prev) => {
      const baseSegments: AudioSegment[] =
        prev.useSegments && prev.segments.length > 0
          ? prev.segments
          : [{ id: createId('seg'), label: 'Đoạn 1', start: 0, end: dur, excluded: false }]

      const targetIdx = baseSegments.findIndex((s) => splitPoint > s.start + 0.05 && splitPoint < s.end - 0.05)
      if (targetIdx === -1) {
        showToast('info', 'Hãy di chuyển kim phát vào giữa đoạn để tách')
        return prev
      }

      const target = baseSegments[targetIdx]
      const updated = [
        ...baseSegments.slice(0, targetIdx),
        { ...target, end: splitPoint },
        { id: createId('seg'), label: '', start: splitPoint, end: target.end, excluded: target.excluded },
        ...baseSegments.slice(targetIdx + 1),
      ].map((seg, i) => ({ ...seg, label: `Đoạn ${i + 1}` }))

      if (lastCommittedRef.current) {
        setHistoryPast((past) => [...past.slice(-(MAX_HISTORY - 1)), cloneSettings(lastCommittedRef.current!)])
        setHistoryFuture([])
      }
      const next: EditSettings = { ...prev, segments: updated, useSegments: true }
      lastCommittedRef.current = cloneSettings(next)
      showToast('success', `Đã tách thành ${updated.length} đoạn`)
      return next
    })
  }, [trackMeta, currentTime, showToast])

  const handleSplitEqual = useCallback(
    (parts: number) => {
      if (!trackMeta) return
      const n = clamp(Math.floor(parts), 2, 12)
      const partLen = trackMeta.duration / n
      const segs: AudioSegment[] = Array.from({ length: n }, (_, i) => ({
        id: createId('seg'),
        label: `Đoạn ${i + 1}`,
        start: i * partLen,
        end: i === n - 1 ? trackMeta.duration : (i + 1) * partLen,
        excluded: false,
      }))
      updateSettings({ segments: segs, useSegments: true }, true)
      showToast('success', `Đã chia đều thành ${n} đoạn`)
    },
    [trackMeta, updateSettings, showToast]
  )

  const handleToggleSegmentExcluded = useCallback(
    (id: string) => {
      setSettings((prev) => {
        const nextSegs = prev.segments.map((s) => (s.id === id ? { ...s, excluded: !s.excluded } : s))
        if (lastCommittedRef.current) {
          setHistoryPast((past) => [...past.slice(-(MAX_HISTORY - 1)), cloneSettings(lastCommittedRef.current!)])
          setHistoryFuture([])
        }
        const next = { ...prev, segments: nextSegs }
        lastCommittedRef.current = cloneSettings(next)
        return next
      })
    },
    []
  )

  const handleDeleteSegment = useCallback((id: string) => {
    setSettings((prev) => {
      if (prev.segments.length <= 1) {
        const next = { ...prev, segments: [], useSegments: false }
        lastCommittedRef.current = cloneSettings(next)
        return next
      }
      const idx = prev.segments.findIndex((s) => s.id === id)
      if (idx === -1) return prev
      const nextSegs = [...prev.segments]
      if (idx > 0) {
        nextSegs[idx - 1] = { ...nextSegs[idx - 1], end: nextSegs[idx].end }
      } else {
        nextSegs[1] = { ...nextSegs[1], start: nextSegs[0].start }
      }
      nextSegs.splice(idx, 1)
      const relabeled = nextSegs.map((s, i) => ({ ...s, label: `Đoạn ${i + 1}` }))
      if (lastCommittedRef.current) {
        setHistoryPast((past) => [...past.slice(-(MAX_HISTORY - 1)), cloneSettings(lastCommittedRef.current!)])
        setHistoryFuture([])
      }
      const next = { ...prev, segments: relabeled }
      lastCommittedRef.current = cloneSettings(next)
      return next
    })
  }, [])

  const handleClearSegments = useCallback(() => {
    updateSettings({ segments: [], useSegments: false }, true)
  }, [updateSettings])

  const handleApplyDurationPreset = useCallback(
    (seconds: number) => {
      if (!trackMeta) return
      const start = clamp(currentTime, 0, Math.max(0, trackMeta.duration - 1))
      const end = clamp(start + seconds, start + 0.5, trackMeta.duration)
      updateSettings({ mode: 'keep', useSegments: false, start, end }, true)
      showToast('info', `Đã đặt vùng chọn ${(end - start).toFixed(1)} giây`)
    },
    [trackMeta, currentTime, updateSettings, showToast]
  )

  const handleAutoNormalize = useCallback(() => {
    const buf = audioBufferRef.current
    if (!buf) return
    const ranges = getActiveRanges(settings, buf.duration)
    const peak = computePeakLevel(buf, ranges)
    if (peak <= 0.001) {
      showToast('error', 'Đoạn âm thanh quá nhỏ hoặc im lặng')
      return
    }
    const targetPeak = Math.pow(10, -1 / 20) // -1 dB ceiling
    const idealGain = clamp(targetPeak / peak, 0.1, 2.5)
    updateSettings({ gain: Number(idealGain.toFixed(2)) }, true)
    showToast('success', `Đã chuẩn hóa âm lượng về ${Math.round(idealGain * 100)}% (-1 dB)`)
  }, [settings, updateSettings, showToast])

  const handleAutoTrimSilence = useCallback(() => {
    const buf = audioBufferRef.current
    if (!buf) return
    const bounds = detectSilenceBounds(buf, silenceThresholdDb, 0.08)
    updateSettings({ mode: 'keep', useSegments: false, start: bounds.start, end: bounds.end }, true)
    const trimmed = buf.duration - (bounds.end - bounds.start)
    if (trimmed > 0.1) {
      showToast('success', `Đã loại bỏ ${trimmed.toFixed(2)}s khoảng lặng đầu/cuối`)
    } else {
      showToast('info', 'Không phát hiện khoảng lặng đáng kể ở mức ngưỡng này')
    }
  }, [silenceThresholdDb, updateSettings, showToast])

  const handleResetEffects = useCallback(() => {
    if (!trackMeta) return
    updateSettings(
      {
        fadeIn: 0,
        fadeOut: 0,
        fadeInCurve: 'linear',
        fadeOutCurve: 'linear',
        gain: 1,
        speed: 1,
        reverse: false,
        mono: false,
        pan: 0,
        vocalReduce: false,
        eqGains: [0, 0, 0, 0, 0],
      },
      true
    )
    showToast('info', 'Đã đặt lại toàn bộ hiệu ứng về mặc định')
  }, [trackMeta, updateSettings, showToast])

  // Export pipeline
  const runExportJob = useCallback(
    async (customSettings: EditSettings, customFileName: string) => {
      const source = audioBufferRef.current
      if (!source || isExporting) return

      setIsExporting(true)
      setExportProgress(0.05)
      setExportStage('Đang xử lý')

      try {
        const rendered = await renderEditedAudioBuffer(source, customSettings, {
          targetSampleRate: exportOptions.sampleRate || source.sampleRate,
          targetChannels:
            exportOptions.channels === 'mono' || customSettings.mono
              ? 1
              : source.numberOfChannels > 1
                ? 2
                : 1,
        })

        setExportStage(exportOptions.format === 'mp3' ? 'Đang mã hóa MP3' : 'Đang tạo WAV')
        setExportProgress(0.2)

        const blob = await encodeAudioBlob(rendered, {
          format: exportOptions.format,
          bitrate: exportOptions.bitrate,
          tags: exportOptions.tags,
          onProgress: (ratio) => setExportProgress(0.2 + ratio * 0.8),
        })

        const finalName = `${sanitizeFileName(customFileName)}.${exportOptions.format}`
        const url = URL.createObjectURL(blob)
        triggerBrowserDownload(url, finalName)

        const item: ExportHistoryItem = {
          id: createId('exp'),
          fileName: finalName,
          format: exportOptions.format,
          bitrate: exportOptions.format === 'mp3' ? exportOptions.bitrate : undefined,
          duration: rendered.duration,
          size: blob.size,
          createdAt: Date.now(),
          url,
        }
        setExportHistory((prev) => [item, ...prev])
        showToast('success', `Đã xuất "${finalName}" (${getOutputDuration(customSettings, source.duration).toFixed(1)}s)`)
      } catch (err) {
        console.error('Export error:', err)
        showToast('error', err instanceof Error ? err.message : 'Có lỗi khi xuất file âm thanh')
      } finally {
        setIsExporting(false)
        setExportProgress(0)
        setExportStage('')
      }
    },
    [exportOptions, isExporting, showToast]
  )

  const handleExport = useCallback(() => {
    void runExportJob(settings, exportOptions.fileName || 'wavecut-clip')
  }, [runExportJob, settings, exportOptions.fileName])

  const handleExportSegment = useCallback(
    (segment: AudioSegment) => {
      const segSettings: EditSettings = {
        ...settings,
        useSegments: false,
        mode: 'keep',
        start: segment.start,
        end: segment.end,
      }
      const slug = `${exportOptions.fileName || 'clip'}-${segment.label.toLowerCase().replace(/\s+/g, '-')}`
      void runExportJob(segSettings, slug)
    },
    [runExportJob, settings, exportOptions.fileName]
  )

  const handleGoHome = useCallback(() => {
    engineRef.current?.stop(false)
    audioBufferRef.current = null
    setTrackMeta(null)
    setWaveform(null)
    setIsPlaying(false)
    setCurrentTime(0)
    setLoadError(null)
  }, [])

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName
      const isEditingText =
        tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (e.target as HTMLElement)?.isContentEditable

      if (e.key === 'Escape') {
        setShortcutsOpen(false)
        setHistoryOpen(false)
        return
      }
      if (isEditingText) return

      if (e.key === '?') {
        e.preventDefault()
        setShortcutsOpen((v) => !v)
        return
      }
      if (!trackMeta) return

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault()
        handleUndo()
        return
      }
      if (
        (e.ctrlKey || e.metaKey) &&
        (e.key.toLowerCase() === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey))
      ) {
        e.preventDefault()
        handleRedo()
        return
      }

      switch (e.key.toLowerCase()) {
        case ' ':
          e.preventDefault()
          handleTogglePlay()
          break
        case 'arrowleft':
          e.preventDefault()
          handleSeek(Math.max(0, currentTime - (e.shiftKey ? 1 : 5)))
          break
        case 'arrowright':
          e.preventDefault()
          handleSeek(Math.min(trackMeta.duration, currentTime + (e.shiftKey ? 1 : 5)))
          break
        case 'i':
          e.preventDefault()
          handleChangeRange(clamp(currentTime, 0, settings.end - 0.05), settings.end, true)
          showToast('info', 'Đã đặt điểm Bắt đầu tại kim phát')
          break
        case 'o':
          e.preventDefault()
          handleChangeRange(settings.start, clamp(currentTime, settings.start + 0.05, trackMeta.duration), true)
          showToast('info', 'Đã đặt điểm Kết thúc tại kim phát')
          break
        case 's':
          e.preventDefault()
          handleSplitAtPlayhead()
          break
        case 'l':
          e.preventDefault()
          setLoop((v) => !v)
          break
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [
    trackMeta,
    currentTime,
    settings.start,
    settings.end,
    handleTogglePlay,
    handleSeek,
    handleChangeRange,
    handleSplitAtPlayhead,
    handleUndo,
    handleRedo,
    showToast,
  ])

  const openFilePicker = () => {
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
      fileInputRef.current.click()
    }
  }

  return (
    <div className="flex min-h-dvh flex-col" style={{ backgroundColor: 'var(--bg-canvas)' }}>
      {/* Shared hidden file picker */}
      <input
        ref={fileInputRef}
        type="file"
        accept="audio/*,.mp3,.wav,.m4a,.ogg,.flac,.aac,.webm"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) void handleFileSelected(f)
        }}
      />

      <Header
        hasTrack={Boolean(trackMeta)}
        isDark={isDark}
        canUndo={historyPast.length > 0}
        canRedo={historyFuture.length > 0}
        historyCount={exportHistory.length}
        onToggleTheme={() => setIsDark((d) => !d)}
        onOpenFile={openFilePicker}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onOpenShortcuts={() => setShortcutsOpen(true)}
        onOpenHistory={() => setHistoryOpen(true)}
        onGoHome={handleGoHome}
      />

      {!trackMeta || !waveform ? (
        <DropZone
          isLoading={isLoading}
          loadingLabel={loadingLabel}
          error={loadError}
          onFileSelected={(file) => void handleFileSelected(file)}
          onLoadDemo={(id) => void handleLoadDemo(id)}
          onTriggerFilePicker={openFilePicker}
        />
      ) : (
        <main
          className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-3.5 px-3 py-4 sm:gap-4 sm:px-5 sm:py-5"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault()
            const file = e.dataTransfer.files?.[0]
            if (file) void handleFileSelected(file)
          }}
        >
          <WaveformEditor
            key={`${trackMeta.originalFileName}-${trackMeta.duration}`}
            waveform={waveform}
            trackMeta={trackMeta}
            settings={settings}
            currentTime={currentTime}
            isPlaying={isPlaying}
            isDark={isDark}
            onSeek={handleSeek}
            onChangeRange={handleChangeRange}
            onChangeMode={handleChangeMode}
            onSplitAtPlayhead={handleSplitAtPlayhead}
            onToggleSegmentExcluded={handleToggleSegmentExcluded}
            onExitSegmentMode={() => updateSettings({ useSegments: false }, true)}
          />

          <TransportBar
            settings={settings}
            duration={trackMeta.duration}
            currentTime={currentTime}
            isPlaying={isPlaying}
            loop={loop}
            auditionFull={auditionFull}
            masterVolume={masterVolume}
            levels={levels}
            onTogglePlay={handleTogglePlay}
            onSeek={handleSeek}
            onToggleLoop={() => setLoop((v) => !v)}
            onToggleAuditionFull={() => setAuditionFull((v) => !v)}
            onVolumeChange={setMasterVolume}
            onChangeRange={handleChangeRange}
          />

          <ToolsDock
            activeTab={activeTab}
            onTabChange={setActiveTab}
            settings={settings}
            trackMeta={trackMeta}
            exportOptions={exportOptions}
            isExporting={isExporting}
            exportProgress={exportProgress}
            exportStage={exportStage}
            silenceThresholdDb={silenceThresholdDb}
            onSilenceThresholdChange={setSilenceThresholdDb}
            onUpdateSettings={updateSettings}
            onResetEffects={handleResetEffects}
            onAutoNormalize={handleAutoNormalize}
            onAutoTrimSilence={handleAutoTrimSilence}
            onUpdateExportOptions={(patch) => setExportOptions((prev) => ({ ...prev, ...patch }))}
            onExport={handleExport}
            onExportSegment={handleExportSegment}
            onSplitAtPlayhead={handleSplitAtPlayhead}
            onSplitEqual={handleSplitEqual}
            onToggleSegmentExcluded={handleToggleSegmentExcluded}
            onDeleteSegment={handleDeleteSegment}
            onClearSegments={handleClearSegments}
            onApplyDurationPreset={handleApplyDurationPreset}
            onSeek={handleSeek}
          />
        </main>
      )}

      <footer
        className="border-t px-4 py-2.5 text-center text-[11px]"
        style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}
      >
        WaveCut Studio · Xử lý âm thanh trực tiếp bằng Web Audio API & LAME MP3 encoder ngay trên trình duyệt của bạn.
      </footer>

      <ShortcutsModal open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />

      <HistoryDrawer
        open={historyOpen}
        items={exportHistory}
        onClose={() => setHistoryOpen(false)}
        onDownloadAgain={(item) => triggerBrowserDownload(item.url, item.fileName)}
        onClearHistory={() => {
          exportHistory.forEach((item) => URL.revokeObjectURL(item.url))
          setExportHistory([])
        }}
      />

      {/* Toast stack */}
      <div className="pointer-events-none fixed right-4 bottom-4 z-50 flex flex-col gap-2" aria-live="polite">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="studio-panel animate-fade-in-up pointer-events-auto flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-medium shadow-lg"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor:
                t.kind === 'error'
                  ? 'rgba(239,68,68,0.4)'
                  : t.kind === 'success'
                    ? 'rgba(16,185,129,0.4)'
                    : 'var(--border-strong)',
              color: 'var(--text-primary)',
            }}
          >
            {t.kind === 'success' && <CheckCircle2 className="h-4 w-4 shrink-0" style={{ color: 'var(--signal-ok)' }} />}
            {t.kind === 'error' && <XCircle className="h-4 w-4 shrink-0" style={{ color: 'var(--signal-danger)' }} />}
            {t.kind === 'info' && <Info className="h-4 w-4 shrink-0" style={{ color: 'var(--accent)' }} />}
            <span>{t.text}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
