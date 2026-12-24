import { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react'
import { Sparkles } from 'lucide-react'
import { getPaletteById } from '../constants/palettes'
import { t } from '../constants/i18n'
import type { Language, SpinSettings, WheelEntry } from '../types/wheel'
import { wheelAudio } from '../utils/audio'
import { getContrastTextColor, shiftColor } from '../utils/color'

export interface ComputedSlice {
  entry: WheelEntry
  startAngle: number
  endAngle: number
  midAngle: number
  spanAngle: number
  color: string
  textColor: string
  probability: number
}

export interface WheelCanvasHandle {
  spin: () => void
  isSpinning: () => boolean
}

interface WheelCanvasProps {
  entries: WheelEntry[]
  settings: SpinSettings
  lang: Language
  isFullscreen?: boolean
  onSpinStart?: () => void
  onSpinEnd: (winner: ComputedSlice) => void
  onRequestPresets?: () => void
}

function normalizeAngle(rad: number): number {
  const twoPi = Math.PI * 2
  return ((rad % twoPi) + twoPi) % twoPi
}

function easeOutQuintic(x: number): number {
  return 1 - Math.pow(1 - x, 4.6)
}

export const WheelCanvas = forwardRef<WheelCanvasHandle, WheelCanvasProps>(
  function WheelCanvas(
    { entries, settings, lang, isFullscreen = false, onSpinStart, onSpinEnd, onRequestPresets },
    ref
  ) {
    const dict = t(lang)
    const wrapperRef = useRef<HTMLDivElement | null>(null)
    const canvasRef = useRef<HTMLCanvasElement | null>(null)
    const [canvasSize, setCanvasSize] = useState(520)
    const [spinning, setSpinning] = useState(false)
    const [hoveredSlice, setHoveredSlice] = useState<{
      slice: ComputedSlice
      x: number
      y: number
    } | null>(null)

    const rotationRef = useRef(0)
    const flapperAngleRef = useRef(0)
    const isSpinningRef = useRef(false)
    const isHoveredRef = useRef(false)
    const lastSliceIdxRef = useRef(-1)
    const spinStateRef = useRef<{
      startTime: number
      durationMs: number
      startRotation: number
      targetRotation: number
    } | null>(null)
    const rafRef = useRef<number | null>(null)
    const lastIdleTimeRef = useRef<number | null>(null)

    const activeEntries = useMemo(() => entries.filter((e) => e.enabled && e.text.trim().length > 0), [entries])
    const palette = useMemo(() => getPaletteById(settings.paletteId), [settings.paletteId])

    const activeColors = useMemo(() => {
      if (settings.paletteId === 'custom' && settings.customColors.length > 0) {
        return settings.customColors
      }
      return palette.colors
    }, [settings.paletteId, settings.customColors, palette.colors])

    const slices = useMemo<ComputedSlice[]>(() => {
      if (activeEntries.length === 0) return []
      const totalWeight = activeEntries.reduce((sum, e) => sum + Math.max(0.1, e.weight || 1), 0)
      const twoPi = Math.PI * 2
      let cursor = 0

      return activeEntries.map((entry, idx) => {
        const w = Math.max(0.1, entry.weight || 1)
        const prob = w / totalWeight
        const span = prob * twoPi
        const startAngle = cursor
        const endAngle = cursor + span
        const midAngle = startAngle + span / 2
        cursor = endAngle

        let color = entry.color || activeColors[idx % activeColors.length]
        // Avoid identical color wrap-around between last and first slice when using palette
        if (
          !entry.color &&
          activeColors.length > 1 &&
          activeEntries.length > 1 &&
          idx === activeEntries.length - 1 &&
          color === activeColors[0]
        ) {
          color = activeColors[1 % activeColors.length]
        }

        return {
          entry,
          startAngle,
          endAngle,
          midAngle,
          spanAngle: span,
          color,
          textColor: getContrastTextColor(color),
          probability: prob,
        }
      })
    }, [activeEntries, activeColors])

    const slicesRef = useRef<ComputedSlice[]>(slices)
    slicesRef.current = slices
    const settingsRef = useRef(settings)
    settingsRef.current = settings

    const getPointerAngle = useCallback(() => {
      return settingsRef.current.pointerPosition === 'top' ? -Math.PI / 2 : 0
    }, [])

    const getSliceIndexAtPointer = useCallback(
      (rotation: number, currentSlices: ComputedSlice[]): number => {
        if (currentSlices.length === 0) return -1
        const pointerAngle = getPointerAngle()
        const localAngle = normalizeAngle(pointerAngle - rotation)
        for (let i = 0; i < currentSlices.length; i++) {
          if (localAngle >= currentSlices[i].startAngle && localAngle < currentSlices[i].endAngle) {
            return i
          }
        }
        return currentSlices.length - 1
      },
      [getPointerAngle]
    )

    // Measure responsive square container
    useEffect(() => {
      const el = wrapperRef.current
      if (!el) return
      const update = () => {
        const rect = el.getBoundingClientRect()
        const size = Math.max(260, Math.min(rect.width, rect.height, isFullscreen ? 760 : 600))
        setCanvasSize(Math.floor(size))
      }
      update()
      const ro = new ResizeObserver(update)
      ro.observe(el)
      return () => ro.disconnect()
    }, [isFullscreen])

    // Canvas drawing routine
    const draw = useCallback(() => {
      const canvas = canvasRef.current
      if (!canvas) return
      const ctx = canvas.getContext('2d')
      if (!ctx) return

      const dpr = window.devicePixelRatio || 1
      const size = canvasSize
      if (canvas.width !== Math.round(size * dpr) || canvas.height !== Math.round(size * dpr)) {
        canvas.width = Math.round(size * dpr)
        canvas.height = Math.round(size * dpr)
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, size, size)

      const s = settingsRef.current
      const curSlices = slicesRef.current
      const cx = size / 2
      const cy = size / 2
      const pointerMargin = Math.max(22, size * 0.052)
      const rimThickness = s.borderThickness
      const outerRadius = size / 2 - pointerMargin
      const wheelRadius = Math.max(40, outerRadius - rimThickness)

      const isDark = document.documentElement.classList.contains('dark')
      const activePalette = getPaletteById(s.paletteId)
      const rimFill = isDark && s.paletteId === 'monochrome' ? '#E4E4E7' : activePalette.rimColor

      // Ambient shadow beneath the wheel
      ctx.save()
      ctx.beginPath()
      ctx.arc(cx, cy + size * 0.014, outerRadius * 0.985, 0, Math.PI * 2)
      ctx.shadowColor = isDark ? 'rgba(0, 0, 0, 0.55)' : 'rgba(24, 24, 27, 0.16)'
      ctx.shadowBlur = size * 0.065
      ctx.shadowOffsetY = size * 0.018
      ctx.fillStyle = rimFill
      ctx.fill()
      ctx.restore()

      // Outer rim ring
      if (rimThickness > 0) {
        ctx.save()
        ctx.beginPath()
        ctx.arc(cx, cy, outerRadius, 0, Math.PI * 2)
        ctx.fillStyle = rimFill
        ctx.fill()
        if (isDark) {
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)'
          ctx.lineWidth = 1.5
          ctx.stroke()
        }
        ctx.restore()
      }

      // Inner wheel disc
      ctx.save()
      ctx.translate(cx, cy)
      ctx.rotate(rotationRef.current)

      if (curSlices.length === 0) {
        ctx.beginPath()
        ctx.arc(0, 0, wheelRadius, 0, Math.PI * 2)
        ctx.fillStyle = isDark ? '#242429' : '#ECE8E0'
        ctx.fill()
      } else {
        const showLabels = curSlices.length <= s.maxVisibleSliceLabels
        const baseScaleFactor = s.fontScale === 'compact' ? 0.8 : s.fontScale === 'large' ? 1.2 : 1

        for (let i = 0; i < curSlices.length; i++) {
          const sl = curSlices[i]

          // Draw slice fill
          ctx.beginPath()
          ctx.moveTo(0, 0)
          ctx.arc(0, 0, wheelRadius, sl.startAngle, sl.endAngle)
          ctx.closePath()

          // Subtle radial depth gradient for tactile studio feel
          const grad = ctx.createRadialGradient(0, 0, wheelRadius * 0.15, 0, 0, wheelRadius)
          grad.addColorStop(0, shiftColor(sl.color, 0.06))
          grad.addColorStop(0.75, sl.color)
          grad.addColorStop(1, shiftColor(sl.color, -0.07))
          ctx.fillStyle = grad
          ctx.fill()

          // Crisp divider lines
          if (s.showDividerLines && curSlices.length > 1) {
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.52)'
            ctx.lineWidth = Math.max(1, Math.min(2.5, 16 / Math.sqrt(curSlices.length)))
            ctx.stroke()
          }

          // Slice text label
          if (showLabels && sl.spanAngle > 0.055) {
            ctx.save()
            ctx.rotate(sl.midAngle)
            ctx.fillStyle = sl.textColor
            ctx.textAlign = 'right'
            ctx.textBaseline = 'middle'

            const hubRadius = Math.max(28, size * 0.095)
            const availableWidth = wheelRadius - hubRadius - size * 0.048
            const arcThickness = Math.sin(Math.min(sl.spanAngle, Math.PI * 0.6) / 2) * 2 * (wheelRadius * 0.68)
            const autoSize = Math.min(arcThickness * 0.56, wheelRadius * 0.092, 30)
            const fontSize = Math.max(9.5, Math.min(34, autoSize * baseScaleFactor))

            ctx.font = `700 ${fontSize.toFixed(1)}px "Be Vietnam Pro", system-ui, sans-serif`

            let label = sl.entry.text
            const maxCharsWidth = availableWidth
            if (ctx.measureText(label).width > maxCharsWidth) {
              while (label.length > 1 && ctx.measureText(`${label}…`).width > maxCharsWidth) {
                label = label.slice(0, -1)
              }
              label = `${label}…`
            }

            // Subtle text legibility shadow only for light ink on bright colors
            if (sl.textColor === '#FFFFFF') {
              ctx.shadowColor = 'rgba(0, 0, 0, 0.22)'
              ctx.shadowBlur = 3
              ctx.shadowOffsetY = 1
            }

            ctx.fillText(label, wheelRadius - size * 0.036, 0)
            ctx.restore()
          }
        }

        // Outer rim brass/ivory pegs at slice boundaries
        if (s.showRimPegs && curSlices.length <= 48 && rimThickness >= 3) {
          const pegRadius = Math.max(2, Math.min(3.5, rimThickness * 0.36))
          const pegOrbit = wheelRadius + rimThickness / 2
          for (let i = 0; i < curSlices.length; i++) {
            const ang = curSlices[i].startAngle
            ctx.beginPath()
            ctx.arc(Math.cos(ang) * pegOrbit, Math.sin(ang) * pegOrbit, pegRadius, 0, Math.PI * 2)
            ctx.fillStyle = isDark ? 'rgba(255,255,255,0.88)' : 'rgba(255,255,255,0.92)'
            ctx.fill()
          }
        }
      }

      // Soft inner specular ring around the rim edge
      ctx.beginPath()
      ctx.arc(0, 0, wheelRadius, 0, Math.PI * 2)
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.12)'
      ctx.lineWidth = 1.5
      ctx.stroke()

      ctx.restore()

      // Subtle hub base collar (HTML button sits right over this)
      const hubRadius = Math.max(30, size * 0.095)
      ctx.save()
      ctx.beginPath()
      ctx.arc(cx, cy, hubRadius + 5, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(24, 24, 27, 0.18)'
      ctx.fill()
      ctx.restore()

      // Tactile Flapper Pointer
      const pointerPos = s.pointerPosition
      const currentIdx = getSliceIndexAtPointer(rotationRef.current, curSlices)
      const pointerColor =
        currentIdx >= 0 && curSlices[currentIdx]
          ? shiftColor(curSlices[currentIdx].color, -0.05)
          : isDark
            ? '#F4F4F5'
            : '#E14D2A'

      ctx.save()
      if (pointerPos === 'right') {
        const px = cx + outerRadius + pointerMargin * 0.36
        const py = cy
        ctx.translate(px, py)
        ctx.rotate(flapperAngleRef.current)
      } else {
        const px = cx
        const py = cy - outerRadius - pointerMargin * 0.36
        ctx.translate(px, py)
        ctx.rotate(Math.PI / 2 + flapperAngleRef.current)
      }

      const pw = Math.max(26, size * 0.068)
      const ph = Math.max(16, size * 0.042)

      ctx.shadowColor = 'rgba(0, 0, 0, 0.28)'
      ctx.shadowBlur = 8
      ctx.shadowOffsetY = 2

      // Rounded pointer teardrop shape pointing left toward wheel center
      ctx.beginPath()
      ctx.moveTo(-pw * 0.72, 0)
      ctx.quadraticCurveTo(-pw * 0.08, -ph * 0.52, pw * 0.16, -ph * 0.48)
      ctx.arc(pw * 0.16, 0, ph * 0.48, -Math.PI / 2, Math.PI / 2)
      ctx.quadraticCurveTo(-pw * 0.08, ph * 0.52, -pw * 0.72, 0)
      ctx.closePath()
      ctx.fillStyle = '#FAF8F4'
      ctx.fill()
      ctx.lineWidth = 2.5
      ctx.strokeStyle = isDark ? '#09090B' : '#18181B'
      ctx.stroke()

      // Inner colored accent rivet
      ctx.shadowColor = 'transparent'
      ctx.beginPath()
      ctx.arc(pw * 0.14, 0, Math.max(4.5, ph * 0.24), 0, Math.PI * 2)
      ctx.fillStyle = pointerColor
      ctx.fill()
      ctx.restore()
    }, [canvasSize, getSliceIndexAtPointer])

    // Main animation loop (handles both active spin & gentle idle drift)
    useEffect(() => {
      const tick = (now: number) => {
        const s = settingsRef.current
        const curSlices = slicesRef.current

        if (isSpinningRef.current && spinStateRef.current) {
          const st = spinStateRef.current
          const elapsed = now - st.startTime
          const progress = Math.min(1, elapsed / st.durationMs)
          const eased = easeOutQuintic(progress)

          const prevRot = rotationRef.current
          rotationRef.current = st.startRotation + (st.targetRotation - st.startRotation) * eased

          // Estimate instantaneous speed for tick pitch feel
          const speedRatio = Math.min(1, Math.abs(rotationRef.current - prevRot) / 0.28)

          const sliceIdx = getSliceIndexAtPointer(rotationRef.current, curSlices)
          if (sliceIdx !== lastSliceIdxRef.current && sliceIdx !== -1 && curSlices.length > 1) {
            if (lastSliceIdxRef.current !== -1) {
              wheelAudio.playTick(s.tickSound, s.volume, speedRatio)
              if (s.pointerBounce) {
                flapperAngleRef.current = -0.34 - speedRatio * 0.2
              }
            }
            lastSliceIdxRef.current = sliceIdx
          }

          // Spring flapper smoothly back to resting angle
          flapperAngleRef.current *= 0.8

          draw()

          if (progress >= 1) {
            isSpinningRef.current = false
            spinStateRef.current = null
            flapperAngleRef.current = 0
            setSpinning(false)
            draw()

            const finalIdx = getSliceIndexAtPointer(rotationRef.current, curSlices)
            if (finalIdx >= 0 && curSlices[finalIdx]) {
              onSpinEnd(curSlices[finalIdx])
            }
            lastIdleTimeRef.current = now
          }
        } else {
          // Decay flapper
          if (Math.abs(flapperAngleRef.current) > 0.002) {
            flapperAngleRef.current *= 0.82
          } else {
            flapperAngleRef.current = 0
          }

          // Gentle ambient drift when idle
          if (s.slowSpinWhenIdle && curSlices.length > 0 && !isHoveredRef.current) {
            if (lastIdleTimeRef.current === null) lastIdleTimeRef.current = now
            const dt = Math.min(0.05, (now - lastIdleTimeRef.current) / 1000)
            lastIdleTimeRef.current = now
            rotationRef.current = normalizeAngle(rotationRef.current + dt * 0.12)
          } else {
            lastIdleTimeRef.current = now
          }

          draw()
        }

        rafRef.current = requestAnimationFrame(tick)
      }

      rafRef.current = requestAnimationFrame(tick)
      return () => {
        if (rafRef.current) cancelAnimationFrame(rafRef.current)
      }
    }, [draw, getSliceIndexAtPointer, onSpinEnd])

    // Redraw whenever slices/settings/theme changes
    useEffect(() => {
      draw()
    }, [slices, settings, canvasSize, draw])

    const spin = useCallback(() => {
      if (isSpinningRef.current || slicesRef.current.length === 0) return
      wheelAudio.unlock()
      setHoveredSlice(null)

      const s = settingsRef.current
      const durationMs = Math.max(2, Math.min(20, s.spinDuration)) * 1000
      const baseTurns = Math.max(5, Math.round(s.spinDuration * 1.45))
      const extraRandom = Math.random() * Math.PI * 2
      const startRotation = rotationRef.current
      const targetRotation = startRotation + baseTurns * Math.PI * 2 + extraRandom

      isSpinningRef.current = true
      lastSliceIdxRef.current = getSliceIndexAtPointer(startRotation, slicesRef.current)
      spinStateRef.current = {
        startTime: performance.now(),
        durationMs,
        startRotation,
        targetRotation,
      }
      setSpinning(true)
      onSpinStart?.()
    }, [getSliceIndexAtPointer, onSpinStart])

    useImperativeHandle(
      ref,
      () => ({
        spin,
        isSpinning: () => isSpinningRef.current,
      }),
      [spin]
    )

    const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
      isHoveredRef.current = true
      if (isSpinningRef.current || !settings.showProbabilities || slices.length === 0) {
        if (hoveredSlice) setHoveredSlice(null)
        return
      }
      const rect = e.currentTarget.getBoundingClientRect()
      const mx = e.clientX - rect.left
      const my = e.clientY - rect.top
      const cx = rect.width / 2
      const cy = rect.height / 2
      const dx = mx - cx
      const dy = my - cy
      const dist = Math.hypot(dx, dy)
      const pointerMargin = Math.max(22, canvasSize * 0.052)
      const wheelRadius = canvasSize / 2 - pointerMargin - settings.borderThickness
      const hubRadius = Math.max(30, canvasSize * 0.095)

      if (dist > hubRadius && dist < wheelRadius) {
        const angle = normalizeAngle(Math.atan2(dy, dx) - rotationRef.current)
        const found = slices.find((sl) => angle >= sl.startAngle && angle < sl.endAngle)
        if (found) {
          setHoveredSlice({ slice: found, x: mx, y: my })
          return
        }
      }
      setHoveredSlice(null)
    }

    const handleMouseLeave = () => {
      isHoveredRef.current = false
      setHoveredSlice(null)
    }

    const hubDiameter = Math.max(60, Math.round(canvasSize * 0.19))

    return (
      <div
        ref={wrapperRef}
        className="relative flex h-full w-full flex-col items-center justify-center select-none"
      >
        <div
          className="relative flex items-center justify-center"
          style={{ width: canvasSize, height: canvasSize }}
        >
          <canvas
            ref={canvasRef}
            onClick={() => {
              if (activeEntries.length > 0) spin()
            }}
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
            style={{ width: canvasSize, height: canvasSize }}
            className={`block transition-transform duration-150 ${
              activeEntries.length > 0 && !spinning ? 'cursor-pointer' : 'cursor-default'
            }`}
            aria-label={dict.clickToSpin}
          />

          {/* Tactile Center Spin Hub Button */}
          {activeEntries.length > 0 ? (
            <button
              id="btn-center-spin"
              type="button"
              onClick={spin}
              disabled={spinning}
              style={{
                width: hubDiameter,
                height: hubDiameter,
                backgroundColor: palette.hubBg,
                color: palette.hubText,
              }}
              className={`absolute top-1/2 left-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center justify-center overflow-hidden rounded-full border-[3px] border-[#18181B]/90 shadow-[0_6px_20px_rgba(0,0,0,0.22)] transition-all duration-150 dark:border-zinc-900 ${
                spinning
                  ? 'scale-95 opacity-95'
                  : 'hover:scale-105 hover:shadow-[0_10px_28px_rgba(0,0,0,0.28)] active:scale-95'
              }`}
              title={dict.clickToSpin}
            >
              {settings.centerImage ? (
                <img
                  src={settings.centerImage}
                  alt={settings.centerText || dict.spin}
                  className="h-full w-full object-cover"
                  draggable={false}
                />
              ) : (
                <span
                  className="px-2 text-center font-extrabold tracking-[0.06em] uppercase"
                  style={{ fontSize: Math.max(12, Math.round(hubDiameter * 0.21)) }}
                >
                  {settings.centerText.trim() || dict.spin}
                </span>
              )}
            </button>
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center px-8 text-center">
              <div
                className="flex max-w-[260px] flex-col items-center rounded-2xl border p-6 shadow-sm"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                <p className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
                  {dict.noEntriesTitle}
                </p>
                <p className="mt-1.5 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  {dict.noEntriesDesc}
                </p>
                {onRequestPresets && (
                  <button
                    type="button"
                    onClick={onRequestPresets}
                    className="mt-4 inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white transition-colors"
                    style={{ backgroundColor: 'var(--accent)' }}
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    {dict.loadPreset}
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Hover slice probability tooltip */}
          {hoveredSlice && !spinning && (
            <div
              className="pointer-events-none absolute z-20 flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-medium shadow-md"
              style={{
                left: Math.min(canvasSize - 160, Math.max(12, hoveredSlice.x + 14)),
                top: Math.max(8, hoveredSlice.y - 42),
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            >
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: hoveredSlice.slice.color }}
              />
              <span className="max-w-[130px] truncate font-semibold">
                {hoveredSlice.slice.entry.text}
              </span>
              <span className="font-mono text-[11px] font-semibold tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                {(hoveredSlice.slice.probability * 100).toFixed(1)}%
              </span>
            </div>
          )}
        </div>
      </div>
    )
  }
)
