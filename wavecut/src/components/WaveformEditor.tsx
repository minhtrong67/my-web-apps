import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Columns2,
  Maximize2,
  Minus,
  Plus,
  Scissors,
  Sliders,
  SplitSquareHorizontal,
  Trash2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'
import type { EditSettings, TrackMeta, TrimMode, WaveformData } from '../types/audio'
import { clamp, formatFileSize, formatRulerTime, formatTime } from '../utils/format'
import { evaluateFadeCurve, getActiveRanges } from '../utils/waveform'

interface WaveformEditorProps {
  waveform: WaveformData
  trackMeta: TrackMeta
  settings: EditSettings
  currentTime: number
  isPlaying: boolean
  isDark: boolean
  onSeek: (time: number) => void
  onChangeRange: (start: number, end: number, commit?: boolean) => void
  onChangeMode: (mode: TrimMode) => void
  onSplitAtPlayhead: () => void
  onToggleSegmentExcluded: (segmentId: string) => void
  onExitSegmentMode: () => void
}

type DragTarget =
  | { type: 'start' }
  | { type: 'end' }
  | { type: 'region'; initialOffset: number; length: number }
  | { type: 'playhead' }
  | { type: 'minimap'; startViewOffset: number; clientXStart: number }
  | null

const RULER_HEIGHT = 26
const HANDLE_HIT_PX = 12

function pickTickStep(visibleSeconds: number, widthPx: number): number {
  const candidates = [0.1, 0.2, 0.5, 1, 2, 5, 10, 15, 30, 60, 120, 300]
  const minPxBetweenLabels = 76
  for (const step of candidates) {
    const pxPerStep = (step / visibleSeconds) * widthPx
    if (pxPerStep >= minPxBetweenLabels) return step
  }
  return 600
}

export function WaveformEditor({
  waveform,
  trackMeta,
  settings,
  currentTime,
  isPlaying,
  isDark,
  onSeek,
  onChangeRange,
  onChangeMode,
  onSplitAtPlayhead,
  onToggleSegmentExcluded,
  onExitSegmentMode,
}: WaveformEditorProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const minimapRef = useRef<HTMLCanvasElement | null>(null)

  const [size, setSize] = useState({ width: 900, height: 260 })
  const [zoom, setZoom] = useState(1) // 1 = fit all
  const [viewStart, setViewStart] = useState(0)
  const [stereoView, setStereoView] = useState(true)
  const [hoverTime, setHoverTime] = useState<number | null>(null)
  const [hoverX, setHoverX] = useState<number | null>(null)
  const [dragTarget, setDragTarget] = useState<DragTarget>(null)

  const duration = waveform.duration
  const visibleDuration = duration / zoom
  // Compute effective viewport start with gentle playhead auto-follow when zoomed in
  const clampedViewStart = useMemo(() => {
    const maxStart = Math.max(0, duration - visibleDuration)
    const base = clamp(viewStart, 0, maxStart)
    if (!isPlaying || zoom <= 1.02 || dragTarget) return base
    if (currentTime > base + visibleDuration * 0.92) {
      return clamp(currentTime - visibleDuration * 0.15, 0, maxStart)
    }
    if (currentTime < base) {
      return clamp(currentTime - visibleDuration * 0.1, 0, maxStart)
    }
    return base
  }, [viewStart, duration, visibleDuration, isPlaying, zoom, dragTarget, currentTime])
  const viewEnd = clampedViewStart + visibleDuration

  // Observe container resize
  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const ro = new ResizeObserver((entries) => {
      const entry = entries[0]
      if (!entry) return
      const nextW = Math.max(260, Math.floor(entry.contentRect.width))
      const nextH = nextW < 640 ? 210 : 264
      setSize({ width: nextW, height: nextH })
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const timeToX = useCallback(
    (t: number) => ((t - clampedViewStart) / visibleDuration) * size.width,
    [clampedViewStart, visibleDuration, size.width]
  )

  const xToTime = useCallback(
    (x: number) => clamp(clampedViewStart + (x / size.width) * visibleDuration, 0, duration),
    [clampedViewStart, visibleDuration, size.width, duration]
  )

  const applyZoom = useCallback(
    (nextZoomRaw: number, anchorTime?: number) => {
      const maxZoom = Math.max(1, Math.min(48, duration / 0.5))
      const nextZoom = clamp(nextZoomRaw, 1, maxZoom)
      const nextVisible = duration / nextZoom
      const anchor = anchorTime ?? clamp(currentTime, clampedViewStart, viewEnd)
      const anchorRatio = clamp((anchor - clampedViewStart) / visibleDuration, 0, 1)
      const nextStart = clamp(anchor - anchorRatio * nextVisible, 0, Math.max(0, duration - nextVisible))
      setZoom(nextZoom)
      setViewStart(nextStart)
    },
    [duration, currentTime, clampedViewStart, viewEnd, visibleDuration]
  )

  const activeRanges = useMemo(() => getActiveRanges(settings, duration), [settings, duration])

  // Render main high-DPI waveform canvas
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = Math.floor(size.width * dpr)
    canvas.height = Math.floor(size.height * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    const w = size.width
    const h = size.height
    const waveTop = RULER_HEIGHT
    const waveH = h - RULER_HEIGHT

    // Palette
    const bgRuler = isDark ? '#111419' : '#f1eee8'
    const bgWave = isDark ? '#0d1014' : '#faf9f6'
    const gridColor = isDark ? 'rgba(255,255,255,0.05)' : 'rgba(24,24,27,0.06)'
    const axisColor = isDark ? 'rgba(255,255,255,0.09)' : 'rgba(24,24,27,0.1)'
    const textMuted = isDark ? '#8b929d' : '#71717a'
    const waveInactive = isDark ? 'rgba(161,161,170,0.34)' : 'rgba(113,113,122,0.32)'
    const waveActive = isDark ? '#f59e0b' : '#ea580c'
    const waveRms = isDark ? '#fde68a' : '#fdba74'
    const waveClip = '#ef4444'
    const accent = isDark ? '#f59e0b' : '#ea580c'
    const danger = '#ef4444'
    const playheadColor = isDark ? '#ffffff' : '#18181b'

    // Clear backgrounds
    ctx.fillStyle = bgWave
    ctx.fillRect(0, waveTop, w, waveH)
    ctx.fillStyle = bgRuler
    ctx.fillRect(0, 0, w, RULER_HEIGHT)
    ctx.fillStyle = axisColor
    ctx.fillRect(0, RULER_HEIGHT - 1, w, 1)

    // Ruler ticks & vertical gridlines
    const tickStep = pickTickStep(visibleDuration, w)
    const firstTick = Math.ceil(clampedViewStart / tickStep) * tickStep
    ctx.font = '500 10px "JetBrains Mono", monospace'
    ctx.textBaseline = 'middle'

    for (let t = firstTick; t <= viewEnd + 0.001; t += tickStep) {
      const x = Math.round(timeToX(t)) + 0.5
      // Vertical grid line
      ctx.strokeStyle = gridColor
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(x, waveTop)
      ctx.lineTo(x, h)
      ctx.stroke()

      // Major tick
      ctx.strokeStyle = axisColor
      ctx.beginPath()
      ctx.moveTo(x, RULER_HEIGHT - 8)
      ctx.lineTo(x, RULER_HEIGHT)
      ctx.stroke()

      // Label
      ctx.fillStyle = textMuted
      const label = formatRulerTime(t, tickStep)
      ctx.fillText(label, x + 4, RULER_HEIGHT / 2 - 1)
    }

    // Sub-ticks
    const subStep = tickStep / 5
    if ((subStep / visibleDuration) * w >= 10) {
      const firstSub = Math.ceil(clampedViewStart / subStep) * subStep
      ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(24,24,27,0.08)'
      for (let t = firstSub; t <= viewEnd; t += subStep) {
        const x = Math.round(timeToX(t)) + 0.5
        ctx.beginPath()
        ctx.moveTo(x, RULER_HEIGHT - 4)
        ctx.lineTo(x, RULER_HEIGHT)
        ctx.stroke()
      }
    }

    // Helper: is timestamp inside kept output region
    const isTimeActive = (t: number) => {
      if (settings.useSegments && settings.segments.length > 0) {
        const seg = settings.segments.find((s) => t >= s.start && t <= s.end)
        return seg ? !seg.excluded : false
      }
      if (settings.mode === 'keep') {
        return t >= settings.start && t <= settings.end
      }
      return t < settings.start || t > settings.end
    }

    // Draw background region fills BEFORE waveform bars
    const drawHatchedOverlay = (x1: number, x2: number) => {
      const cw = Math.max(0, x2 - x1)
      if (cw <= 0) return
      ctx.save()
      ctx.beginPath()
      ctx.rect(x1, waveTop, cw, waveH)
      ctx.clip()
      ctx.fillStyle = isDark ? 'rgba(239, 68, 68, 0.14)' : 'rgba(220, 38, 38, 0.11)'
      ctx.fillRect(x1, waveTop, cw, waveH)
      ctx.strokeStyle = isDark ? 'rgba(239, 68, 68, 0.18)' : 'rgba(220, 38, 38, 0.16)'
      ctx.lineWidth = 1.25
      for (let sx = x1 - waveH; sx < x2 + waveH; sx += 14) {
        ctx.beginPath()
        ctx.moveTo(sx, waveTop + waveH)
        ctx.lineTo(sx + waveH, waveTop)
        ctx.stroke()
      }
      ctx.restore()
    }

    if (settings.useSegments && settings.segments.length > 0) {
      settings.segments.forEach((seg) => {
        const sx = timeToX(seg.start)
        const ex = timeToX(seg.end)
        if (seg.excluded) {
          drawHatchedOverlay(sx, ex)
        } else {
          ctx.fillStyle = isDark ? 'rgba(245, 158, 11, 0.08)' : 'rgba(234, 88, 12, 0.07)'
          ctx.fillRect(sx, waveTop, Math.max(0, ex - sx), waveH)
        }
      })
    } else if (settings.mode === 'keep') {
      const sx = timeToX(settings.start)
      const ex = timeToX(settings.end)
      ctx.fillStyle = isDark ? 'rgba(245, 158, 11, 0.09)' : 'rgba(234, 88, 12, 0.08)'
      ctx.fillRect(sx, waveTop, Math.max(0, ex - sx), waveH)
    } else {
      const sx = timeToX(settings.start)
      const ex = timeToX(settings.end)
      drawHatchedOverlay(sx, ex)
    }

    // Center axis lines
    const isStereo = stereoView && trackMeta.channels > 1
    ctx.strokeStyle = axisColor
    ctx.lineWidth = 1
    if (isStereo) {
      const midL = waveTop + waveH * 0.25
      const midR = waveTop + waveH * 0.75
      const divider = waveTop + waveH * 0.5
      ctx.beginPath()
      ctx.moveTo(0, midL + 0.5)
      ctx.lineTo(w, midL + 0.5)
      ctx.moveTo(0, midR + 0.5)
      ctx.lineTo(w, midR + 0.5)
      ctx.stroke()

      ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.045)' : 'rgba(24,24,27,0.06)'
      ctx.beginPath()
      ctx.moveTo(0, divider + 0.5)
      ctx.lineTo(w, divider + 0.5)
      ctx.stroke()

      // L / R lane tags
      ctx.font = '600 9px "JetBrains Mono", monospace'
      ctx.fillStyle = textMuted
      ctx.fillText('L', 8, waveTop + 11)
      ctx.fillText('R', 8, divider + 11)
    } else {
      const mid = waveTop + waveH * 0.5
      ctx.beginPath()
      ctx.moveTo(0, mid + 0.5)
      ctx.lineTo(w, mid + 0.5)
      ctx.stroke()
    }

    // Draw waveform bars (2px pitch for crisp studio density)
    const barStep = 3
    const barWidth = 2
    const gainScale = settings.gain
    const totalActiveDur = activeRanges.reduce((sum, r) => sum + (r.end - r.start), 0)

    const sampleRangeEnvelope = (t: number): number => {
      if (totalActiveDur <= 0) return gainScale
      let pos = 0
      let found = false
      for (const r of activeRanges) {
        if (t >= r.start && t <= r.end) {
          pos += t - r.start
          found = true
          break
        }
        if (t > r.end) {
          pos += r.end - r.start
        }
      }
      if (!found) return 1
      let mult = gainScale
      if (settings.fadeIn > 0 && pos < settings.fadeIn) {
        mult *= evaluateFadeCurve(pos / Math.min(settings.fadeIn, totalActiveDur), settings.fadeInCurve)
      }
      if (settings.fadeOut > 0 && totalActiveDur - pos < settings.fadeOut) {
        mult *= evaluateFadeCurve(
          (totalActiveDur - pos) / Math.min(settings.fadeOut, totalActiveDur),
          settings.fadeOutCurve
        )
      }
      return mult
    }

    const drawChannelBars = (
      minArr: Float32Array,
      maxArr: Float32Array,
      rmsArr: Float32Array | null,
      centerY: number,
      halfHeight: number
    ) => {
      for (let x = 0; x < w; x += barStep) {
        const t0 = clampedViewStart + (x / w) * visibleDuration
        const t1 = clampedViewStart + ((x + barStep) / w) * visibleDuration
        const b0 = clamp(Math.floor((t0 / duration) * waveform.buckets), 0, waveform.buckets - 1)
        const b1 = clamp(Math.ceil((t1 / duration) * waveform.buckets), b0 + 1, waveform.buckets)

        let mn = 1
        let mx = -1
        let rmsSum = 0
        let count = 0
        for (let b = b0; b < b1; b++) {
          if (minArr[b] < mn) mn = minArr[b]
          if (maxArr[b] > mx) mx = maxArr[b]
          if (rmsArr) rmsSum += rmsArr[b]
          count++
        }

        const tMid = (t0 + t1) * 0.5
        const active = isTimeActive(tMid)
        const env = active ? sampleRangeEnvelope(tMid) : 1
        const peakRaw = Math.max(Math.abs(mn), Math.abs(mx))
        const isClipping = active && peakRaw * env > 0.995

        const scaledMin = clamp(mn * env, -1, 1)
        const scaledMax = clamp(mx * env, -1, 1)
        const yTop = centerY - Math.max(0.015, Math.abs(scaledMax)) * halfHeight
        const yBot = centerY + Math.max(0.015, Math.abs(scaledMin)) * halfHeight
        const barH = Math.max(1.5, yBot - yTop)

        ctx.fillStyle = active ? (isClipping ? waveClip : waveActive) : waveInactive
        ctx.fillRect(x, yTop, barWidth, barH)

        if (rmsArr && active && !isClipping) {
          const avgRms = clamp((rmsSum / Math.max(1, count)) * env, 0, 1)
          const rH = Math.max(1, avgRms * halfHeight * 1.45)
          ctx.fillStyle = waveRms
          ctx.globalAlpha = isDark ? 0.55 : 0.45
          ctx.fillRect(x, centerY - rH * 0.5, barWidth, rH)
          ctx.globalAlpha = 1
        }
      }
    }

    if (isStereo) {
      drawChannelBars(waveform.left.min, waveform.left.max, null, waveTop + waveH * 0.25, waveH * 0.21)
      drawChannelBars(waveform.right.min, waveform.right.max, null, waveTop + waveH * 0.75, waveH * 0.21)
    } else {
      drawChannelBars(
        waveform.mono.min,
        waveform.mono.max,
        waveform.mono.rms,
        waveTop + waveH * 0.5,
        waveH * 0.43
      )
    }

    // Draw Fade In / Fade Out curve visual overlays
    if (activeRanges.length > 0 && (settings.fadeIn > 0.05 || settings.fadeOut > 0.05)) {
      const firstRange = activeRanges[0]
      const lastRange = activeRanges[activeRanges.length - 1]
      const effectiveIn = Math.min(settings.fadeIn, firstRange.end - firstRange.start)
      const effectiveOut = Math.min(settings.fadeOut, lastRange.end - lastRange.start)

      ctx.save()
      ctx.lineWidth = 2
      ctx.strokeStyle = isDark ? '#34d399' : '#059669'

      if (effectiveIn > 0.05) {
        const xStart = timeToX(firstRange.start)
        const xEnd = timeToX(firstRange.start + effectiveIn)
        const steps = 28
        ctx.beginPath()
        ctx.moveTo(xStart, h)
        for (let i = 0; i <= steps; i++) {
          const p = i / steps
          const curveVal = evaluateFadeCurve(p, settings.fadeInCurve)
          const px = xStart + (xEnd - xStart) * p
          const py = h - curveVal * (waveH * 0.88)
          ctx.lineTo(px, py)
        }
        ctx.stroke()

        // Soft shaded wedge above fade curve
        ctx.lineTo(xStart, waveTop)
        ctx.lineTo(xStart, h)
        ctx.closePath()
        ctx.fillStyle = isDark ? 'rgba(16, 185, 129, 0.09)' : 'rgba(5, 150, 105, 0.09)'
        ctx.fill()
      }

      if (effectiveOut > 0.05) {
        const xStart = timeToX(lastRange.end - effectiveOut)
        const xEnd = timeToX(lastRange.end)
        const steps = 28
        ctx.beginPath()
        for (let i = 0; i <= steps; i++) {
          const p = i / steps
          const curveVal = evaluateFadeCurve(1 - p, settings.fadeOutCurve)
          const px = xStart + (xEnd - xStart) * p
          const py = h - curveVal * (waveH * 0.88)
          if (i === 0) ctx.moveTo(px, py)
          else ctx.lineTo(px, py)
        }
        ctx.stroke()

        ctx.lineTo(xEnd, waveTop)
        ctx.lineTo(xStart, waveTop)
        ctx.closePath()
        ctx.fillStyle = isDark ? 'rgba(16, 185, 129, 0.09)' : 'rgba(5, 150, 105, 0.09)'
        ctx.fill()
      }
      ctx.restore()
    }

    // Draw segment dividers & badges OR draggable start/end handles
    if (settings.useSegments && settings.segments.length > 0) {
      settings.segments.forEach((seg, idx) => {
        const sx = timeToX(seg.start)
        const ex = timeToX(seg.end)
        const segW = ex - sx

        // Divider line
        if (idx > 0 && sx >= -2 && sx <= w + 2) {
          ctx.fillStyle = isDark ? 'rgba(255,255,255,0.45)' : 'rgba(24,24,27,0.4)'
          ctx.fillRect(sx - 1, waveTop, 2, waveH)
        }

        // Badge label inside segment
        if (segW > 54) {
          const bx = Math.max(4, sx + 6)
          const badgeText = seg.excluded ? `Bỏ · ${seg.label}` : seg.label
          ctx.font = '600 10px "Be Vietnam Pro", sans-serif'
          const tw = ctx.measureText(badgeText).width + 12
          if (bx + tw < ex - 2) {
            ctx.fillStyle = seg.excluded
              ? isDark
                ? 'rgba(239, 68, 68, 0.85)'
                : 'rgba(220, 38, 38, 0.9)'
              : isDark
                ? 'rgba(20, 23, 28, 0.86)'
                : 'rgba(255, 255, 255, 0.92)'
            ctx.beginPath()
            ctx.roundRect(bx, waveTop + 6, tw, 19, 5)
            ctx.fill()
            ctx.fillStyle = seg.excluded ? '#ffffff' : isDark ? '#f59e0b' : '#ea580c'
            ctx.fillText(badgeText, bx + 6, waveTop + 15.5)
          }
        }
      })
    } else {
      const handleColor = settings.mode === 'keep' ? accent : danger
      const sx = timeToX(settings.start)
      const ex = timeToX(settings.end)

      // Top & bottom region framing lines
      ctx.fillStyle = handleColor
      ctx.globalAlpha = 0.7
      const lineX = Math.max(0, sx)
      const lineW = Math.max(0, Math.min(w, ex) - lineX)
      if (lineW > 0) {
        ctx.fillRect(lineX, waveTop, lineW, 2)
        ctx.fillRect(lineX, h - 2, lineW, 2)
      }
      ctx.globalAlpha = 1

      // Left & Right draggable handles
      const drawHandle = (x: number, side: 'left' | 'right') => {
        if (x < -14 || x > w + 14) return
        // Main vertical line
        ctx.fillStyle = handleColor
        ctx.fillRect(x - 1, waveTop, 2.5, waveH)

        // Tactile grip pill in middle
        const pillW = 11
        const pillH = 38
        const pillX = side === 'left' ? x - 1 : x - pillW + 1
        const pillY = waveTop + waveH * 0.5 - pillH * 0.5
        ctx.fillStyle = handleColor
        ctx.beginPath()
        ctx.roundRect(pillX, pillY, pillW, pillH, 4)
        ctx.fill()

        // Grip grooves
        ctx.fillStyle = 'rgba(0,0,0,0.45)'
        for (let i = -1; i <= 1; i++) {
          ctx.fillRect(pillX + 3.5, pillY + pillH / 2 + i * 5 - 0.75, 4, 1.5)
        }

        // Handle top cap flag
        const flagW = 8
        ctx.fillStyle = handleColor
        ctx.beginPath()
        if (side === 'left') {
          ctx.moveTo(x - 1, waveTop)
          ctx.lineTo(x + flagW, waveTop)
          ctx.lineTo(x - 1, waveTop + flagW + 2)
        } else {
          ctx.moveTo(x + 1, waveTop)
          ctx.lineTo(x - flagW, waveTop)
          ctx.lineTo(x + 1, waveTop + flagW + 2)
        }
        ctx.closePath()
        ctx.fill()
      }

      drawHandle(sx, 'left')
      drawHandle(ex, 'right')
    }

    // Hover guide line
    if (hoverX !== null && !dragTarget) {
      ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.2)' : 'rgba(24,24,27,0.2)'
      ctx.setLineDash([3, 3])
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(hoverX + 0.5, waveTop)
      ctx.lineTo(hoverX + 0.5, h)
      ctx.stroke()
      ctx.setLineDash([])
    }

    // Live Playhead
    const px = timeToX(currentTime)
    if (px >= -4 && px <= w + 4) {
      ctx.fillStyle = playheadColor
      ctx.fillRect(px - 1, RULER_HEIGHT - 6, 2, waveH + 6)
      ctx.beginPath()
      ctx.moveTo(px - 6, RULER_HEIGHT - 12)
      ctx.lineTo(px + 6, RULER_HEIGHT - 12)
      ctx.lineTo(px, RULER_HEIGHT - 3)
      ctx.closePath()
      ctx.fill()
    }
  }, [
    waveform,
    size,
    clampedViewStart,
    visibleDuration,
    viewEnd,
    duration,
    settings,
    currentTime,
    isDark,
    stereoView,
    trackMeta.channels,
    hoverX,
    dragTarget,
    timeToX,
    activeRanges,
  ])

  // Render Minimap overview canvas when zoomed
  useEffect(() => {
    const canvas = minimapRef.current
    if (!canvas || zoom <= 1.02) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const w = size.width
    const h = 34
    canvas.width = Math.floor(w * dpr)
    canvas.height = Math.floor(h * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    ctx.fillStyle = isDark ? '#101318' : '#ece8e1'
    ctx.fillRect(0, 0, w, h)

    // Draw mini waveform
    const step = 2
    for (let x = 0; x < w; x += step) {
      const b = clamp(Math.floor((x / w) * waveform.buckets), 0, waveform.buckets - 1)
      const peak = Math.max(Math.abs(waveform.mono.min[b]), Math.abs(waveform.mono.max[b]))
      const bh = Math.max(2, peak * (h - 8))
      ctx.fillStyle = isDark ? 'rgba(245, 158, 11, 0.45)' : 'rgba(234, 88, 12, 0.45)'
      ctx.fillRect(x, h / 2 - bh / 2, 1.5, bh)
    }

    // Playhead indicator
    const px = (currentTime / duration) * w
    ctx.fillStyle = isDark ? '#ffffff' : '#18181b'
    ctx.fillRect(px - 0.75, 0, 1.5, h)

    // Viewport rectangle
    const vx = (clampedViewStart / duration) * w
    const vw = Math.max(16, (visibleDuration / duration) * w)
    ctx.fillStyle = isDark ? 'rgba(255,255,255,0.1)' : 'rgba(24,24,27,0.08)'
    ctx.fillRect(vx, 0, vw, h)
    ctx.strokeStyle = isDark ? '#f59e0b' : '#ea580c'
    ctx.lineWidth = 1.5
    ctx.strokeRect(vx + 0.75, 0.75, vw - 1.5, h - 1.5)
  }, [waveform, zoom, size.width, clampedViewStart, visibleDuration, duration, currentTime, isDark])

  // Pointer interactions on main waveform
  const getPointerLocal = (clientX: number, clientY: number) => {
    const rect = canvasRef.current?.getBoundingClientRect()
    if (!rect) return { x: 0, y: 0 }
    return { x: clientX - rect.left, y: clientY - rect.top }
  }

  const getCursorStyle = (x: number, y: number): string => {
    if (dragTarget) {
      return dragTarget.type === 'region' || dragTarget.type === 'minimap' ? 'grabbing' : 'ew-resize'
    }
    if (y < RULER_HEIGHT) return 'pointer'
    if (!settings.useSegments) {
      const sx = timeToX(settings.start)
      const ex = timeToX(settings.end)
      if (Math.abs(x - sx) <= HANDLE_HIT_PX || Math.abs(x - ex) <= HANDLE_HIT_PX) {
        return 'ew-resize'
      }
    }
    return 'crosshair'
  }

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const { x, y } = getPointerLocal(e.clientX, e.clientY)
    const clickedTime = xToTime(x)

    // Ruler click always seeks playhead
    if (y < RULER_HEIGHT) {
      setDragTarget({ type: 'playhead' })
      onSeek(clickedTime)
      e.currentTarget.setPointerCapture(e.pointerId)
      return
    }

    if (settings.useSegments && settings.segments.length > 0) {
      setDragTarget({ type: 'playhead' })
      onSeek(clickedTime)
      e.currentTarget.setPointerCapture(e.pointerId)
      return
    }

    const sx = timeToX(settings.start)
    const ex = timeToX(settings.end)

    if (Math.abs(x - sx) <= HANDLE_HIT_PX) {
      setDragTarget({ type: 'start' })
      e.currentTarget.setPointerCapture(e.pointerId)
    } else if (Math.abs(x - ex) <= HANDLE_HIT_PX) {
      setDragTarget({ type: 'end' })
      e.currentTarget.setPointerCapture(e.pointerId)
    } else if (e.shiftKey && x > sx && x < ex) {
      setDragTarget({
        type: 'region',
        initialOffset: clickedTime - settings.start,
        length: settings.end - settings.start,
      })
      e.currentTarget.setPointerCapture(e.pointerId)
    } else {
      setDragTarget({ type: 'playhead' })
      onSeek(clickedTime)
      e.currentTarget.setPointerCapture(e.pointerId)
    }
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const { x, y } = getPointerLocal(e.clientX, e.clientY)
    const t = xToTime(x)
    setHoverX(x)
    setHoverTime(t)
    e.currentTarget.style.cursor = getCursorStyle(x, y)

    if (!dragTarget) return
    const minGap = 0.05

    if (dragTarget.type === 'start') {
      onChangeRange(clamp(t, 0, settings.end - minGap), settings.end, false)
    } else if (dragTarget.type === 'end') {
      onChangeRange(settings.start, clamp(t, settings.start + minGap, duration), false)
    } else if (dragTarget.type === 'region') {
      const nextStart = clamp(t - dragTarget.initialOffset, 0, duration - dragTarget.length)
      onChangeRange(nextStart, nextStart + dragTarget.length, false)
    } else if (dragTarget.type === 'playhead') {
      onSeek(t)
    }
  }

  const handlePointerUp = () => {
    if (dragTarget && (dragTarget.type === 'start' || dragTarget.type === 'end' || dragTarget.type === 'region')) {
      onChangeRange(settings.start, settings.end, true)
    }
    setDragTarget(null)
  }

  const handleDoubleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const { x, y } = getPointerLocal(e.clientX, e.clientY)
    if (y < RULER_HEIGHT) return
    if (settings.useSegments && settings.segments.length > 0) {
      const t = xToTime(x)
      const seg = settings.segments.find((s) => t >= s.start && t <= s.end)
      if (seg) onToggleSegmentExcluded(seg.id)
    }
  }

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault()
      const { x } = getPointerLocal(e.clientX, e.clientY)
      const factor = e.deltaY < 0 ? 1.25 : 0.8
      applyZoom(zoom * factor, xToTime(x))
    } else if (zoom > 1.02 && Math.abs(e.deltaX) + Math.abs(e.deltaY) > 0) {
      e.preventDefault()
      const deltaPx = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY
      const deltaTime = (deltaPx / size.width) * visibleDuration * 0.8
      setViewStart(clamp(clampedViewStart + deltaTime, 0, Math.max(0, duration - visibleDuration)))
    }
  }

  const handleMinimapPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const x = e.clientX - rect.left
    const targetCenter = (x / rect.width) * duration
    setViewStart(clamp(targetCenter - visibleDuration / 2, 0, Math.max(0, duration - visibleDuration)))
    setDragTarget({ type: 'minimap', startViewOffset: viewStart, clientXStart: e.clientX })
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  const handleMinimapPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragTarget || dragTarget.type !== 'minimap') return
    const rect = e.currentTarget.getBoundingClientRect()
    const x = e.clientX - rect.left
    const targetCenter = (x / rect.width) * duration
    setViewStart(clamp(targetCenter - visibleDuration / 2, 0, Math.max(0, duration - visibleDuration)))
  }

  const clipWarning = settings.gain > 1.01

  return (
    <section className="studio-panel overflow-hidden rounded-2xl">
      {/* Top toolbar inside Waveform Studio */}
      <div
        className="flex flex-wrap items-center justify-between gap-2 border-b px-3 py-2 sm:px-4"
        style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}
      >
        {/* Track meta info */}
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="min-w-0">
            <h1 className="truncate text-sm font-semibold sm:text-[15px]" style={{ color: 'var(--text-primary)' }}>
              {trackMeta.name}
            </h1>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px]" style={{ color: 'var(--text-muted)' }}>
              <span className="font-mono-num">{trackMeta.formatLabel}</span>
              <span>•</span>
              <span className="font-mono-num">{(trackMeta.sampleRate / 1000).toFixed(1)} kHz</span>
              <span>•</span>
              <span>{trackMeta.channels > 1 ? 'Stereo' : 'Mono'}</span>
              <span>•</span>
              <span className="font-mono-num">{formatTime(trackMeta.duration, true)}</span>
              {trackMeta.originalSize > 0 && (
                <>
                  <span className="hidden sm:inline">•</span>
                  <span className="font-mono-num hidden sm:inline">{formatFileSize(trackMeta.originalSize)}</span>
                </>
              )}
              {clipWarning && (
                <span
                  className="ml-1 inline-flex items-center rounded px-1.5 py-0 text-[10px] font-semibold"
                  style={{ backgroundColor: 'var(--signal-danger-soft)', color: 'var(--signal-danger)' }}
                >
                  Cảnh báo rè (Gain cao)
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Mode & view controls */}
        <div className="flex flex-wrap items-center gap-1.5">
          {!settings.useSegments ? (
            <div
              className="flex items-center rounded-lg border p-0.5"
              style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-elevated)' }}
            >
              <button
                id="mode-keep-btn"
                type="button"
                onClick={() => onChangeMode('keep')}
                className="flex h-7 items-center gap-1 rounded-md px-2.5 text-xs font-medium transition-all"
                style={{
                  backgroundColor: settings.mode === 'keep' ? 'var(--accent)' : 'transparent',
                  color: settings.mode === 'keep' ? 'var(--accent-text)' : 'var(--text-secondary)',
                }}
              >
                <Scissors className="h-3 w-3" />
                <span>Giữ đoạn</span>
              </button>
              <button
                id="mode-cut-btn"
                type="button"
                onClick={() => onChangeMode('cut')}
                className="flex h-7 items-center gap-1 rounded-md px-2.5 text-xs font-medium transition-all"
                style={{
                  backgroundColor: settings.mode === 'cut' ? 'var(--signal-danger)' : 'transparent',
                  color: settings.mode === 'cut' ? '#ffffff' : 'var(--text-secondary)',
                }}
              >
                <Trash2 className="h-3 w-3" />
                <span>Cắt bỏ</span>
              </button>
            </div>
          ) : (
            <button
              id="exit-segments-btn"
              type="button"
              onClick={onExitSegmentMode}
              className="flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors hover:bg-[var(--bg-hover)]"
              style={{
                borderColor: 'var(--accent)',
                backgroundColor: 'var(--accent-soft)',
                color: 'var(--accent)',
              }}
            >
              <Sliders className="h-3 w-3" />
              <span>Chế độ nhiều đoạn ({settings.segments.length}) · Thoát</span>
            </button>
          )}

          <button
            id="split-playhead-btn"
            type="button"
            onClick={onSplitAtPlayhead}
            title="Tách đoạn tại vị trí kim phát (S)"
            className="flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors hover:bg-[var(--bg-hover)]"
            style={{
              borderColor: 'var(--border-subtle)',
              backgroundColor: 'var(--bg-elevated)',
              color: 'var(--text-primary)',
            }}
          >
            <SplitSquareHorizontal className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
            <span className="hidden md:inline">Tách</span>
          </button>

          {trackMeta.channels > 1 && (
            <button
              id="stereo-toggle-btn"
              type="button"
              onClick={() => setStereoView((v) => !v)}
              title={stereoView ? 'Hiển thị dạng sóng gộp (Mono)' : 'Hiển thị dạng sóng 2 kênh (L/R)'}
              className="flex h-8 items-center gap-1 rounded-lg border px-2 text-xs font-medium transition-colors hover:bg-[var(--bg-hover)]"
              style={{
                borderColor: 'var(--border-subtle)',
                backgroundColor: stereoView ? 'var(--bg-elevated)' : 'var(--bg-surface)',
                color: stereoView ? 'var(--text-primary)' : 'var(--text-secondary)',
              }}
            >
              <Columns2 className="h-3.5 w-3.5" />
              <span className="hidden lg:inline">{stereoView ? 'L/R' : 'Gộp'}</span>
            </button>
          )}

          {/* Zoom cluster */}
          <div
            className="flex items-center rounded-lg border p-0.5"
            style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-elevated)' }}
          >
            <button
              id="zoom-out-btn"
              type="button"
              onClick={() => applyZoom(zoom / 1.4)}
              disabled={zoom <= 1.01}
              title="Thu nhỏ"
              aria-label="Thu nhỏ"
              className="flex h-7 w-7 items-center justify-center rounded-md transition-colors hover:bg-[var(--bg-hover)] disabled:opacity-35"
              style={{ color: 'var(--text-primary)' }}
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <span className="font-mono-num min-w-[42px] text-center text-[11px] font-medium" style={{ color: 'var(--text-secondary)' }}>
              {zoom.toFixed(1)}x
            </span>
            <button
              id="zoom-in-btn"
              type="button"
              onClick={() => applyZoom(zoom * 1.4)}
              title="Phóng to"
              aria-label="Phóng to"
              className="flex h-7 w-7 items-center justify-center rounded-md transition-colors hover:bg-[var(--bg-hover)]"
              style={{ color: 'var(--text-primary)' }}
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
            {zoom > 1.02 && (
              <button
                id="zoom-fit-btn"
                type="button"
                onClick={() => applyZoom(1)}
                title="Vừa toàn bài"
                aria-label="Vừa toàn bài"
                className="flex h-7 w-7 items-center justify-center rounded-md transition-colors hover:bg-[var(--bg-hover)]"
                style={{ color: 'var(--text-primary)' }}
              >
                <Maximize2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Canvas Stage */}
      <div ref={containerRef} className="relative select-none">
        <canvas
          id="waveform-canvas"
          ref={canvasRef}
          style={{ width: `${size.width}px`, height: `${size.height}px`, display: 'block', touchAction: 'none' }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onPointerLeave={() => {
            setHoverX(null)
            setHoverTime(null)
          }}
          onDoubleClick={handleDoubleClick}
          onWheel={handleWheel}
        />

        {/* Floating hover time tooltip */}
        {hoverX !== null && hoverTime !== null && (
          <div
            className="font-mono-num pointer-events-none absolute top-1 z-10 -translate-x-1/2 rounded border px-1.5 py-0.5 text-[10px] font-medium shadow-sm"
            style={{
              left: `${clamp(hoverX, 34, size.width - 34)}px`,
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-strong)',
              color: 'var(--text-primary)',
            }}
          >
            {formatTime(hoverTime, true)}
          </div>
        )}
      </div>

      {/* Minimap Overview when zoomed */}
      {zoom > 1.02 && (
        <div className="border-t" style={{ borderColor: 'var(--border-subtle)' }}>
          <canvas
            ref={minimapRef}
            style={{ width: `${size.width}px`, height: '34px', display: 'block', cursor: 'grab', touchAction: 'none' }}
            onPointerDown={handleMinimapPointerDown}
            onPointerMove={handleMinimapPointerMove}
            onPointerUp={() => setDragTarget(null)}
          />
        </div>
      )}

      {/* Subtle hint strip */}
      <div
        className="flex flex-wrap items-center justify-between gap-2 border-t px-3 py-1.5 text-[11px] sm:px-4"
        style={{
          borderColor: 'var(--border-subtle)',
          backgroundColor: 'var(--bg-input)',
          color: 'var(--text-muted)',
        }}
      >
        <span className="flex items-center gap-1.5">
          {settings.useSegments ? (
            <>Nhấn đúp vào một đoạn để bỏ/giữ · Kéo thước thời gian để tua</>
          ) : (
            <>Kéo hai tay nắm để chỉnh vùng cắt · Giữ Shift + kéo giữa để trượt cả đoạn · Ctrl + cuộn chuột để zoom</>
          )}
        </span>
        <span className="flex items-center gap-3">
          {(settings.fadeIn > 0.05 || settings.fadeOut > 0.05) && (
            <span className="flex items-center gap-1" style={{ color: 'var(--signal-ok)' }}>
              <span className="inline-block h-1.5 w-3 rounded-full" style={{ backgroundColor: 'var(--signal-ok)' }} />
              Đường cong Fade
            </span>
          )}
          <span className="font-mono-num flex items-center gap-1">
            <Minus className="h-3 w-3 opacity-50" />
            <Plus className="h-3 w-3 opacity-50" />
            <span>{settings.speed}x</span>
          </span>
        </span>
      </div>
    </section>
  )
}
