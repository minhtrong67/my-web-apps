import { useEffect, useRef } from 'react'
import type { ConfettiLevel } from '../types/wheel'

interface ConfettiOverlayProps {
  trigger: number
  level: ConfettiLevel
  paletteColors: string[]
}

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  color: string
  rotation: number
  vRot: number
  shape: 'rect' | 'circle' | 'ribbon'
  opacity: number
  drag: number
  gravity: number
  tiltAngle: number
  tiltSpeed: number
}

export function ConfettiOverlay({ trigger, level, paletteColors }: ConfettiOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const particlesRef = useRef<Particle[]>([])
  const rafRef = useRef<number | null>(null)

  useEffect(() => {
    if (trigger === 0 || level === 'none') return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const resize = () => {
      canvas.width = window.innerWidth * window.devicePixelRatio
      canvas.height = window.innerHeight * window.devicePixelRatio
      canvas.style.width = `${window.innerWidth}px`
      canvas.style.height = `${window.innerHeight}px`
      ctx.setTransform(window.devicePixelRatio, 0, 0, window.devicePixelRatio, 0, 0)
    }
    resize()

    const w = window.innerWidth
    const h = window.innerHeight
    const count = level === 'festive' ? 170 : 75
    const colors =
      paletteColors.length >= 2
        ? paletteColors
        : ['#E14D2A', '#F59E0B', '#0D9488', '#2563EB', '#E11D48', '#10B981']

    const spawnBurst = (originX: number, originY: number, angleCenter: number, spread: number, n: number) => {
      for (let i = 0; i < n; i++) {
        const angle = angleCenter + (Math.random() - 0.5) * spread
        const speed = 7 + Math.random() * 14
        const shapes: Particle['shape'][] = ['rect', 'ribbon', 'circle']
        particlesRef.current.push({
          x: originX,
          y: originY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - (Math.random() * 3),
          size: 5 + Math.random() * 7,
          color: colors[Math.floor(Math.random() * colors.length)],
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.25,
          shape: shapes[Math.floor(Math.random() * shapes.length)],
          opacity: 1,
          drag: 0.982,
          gravity: 0.26 + Math.random() * 0.14,
          tiltAngle: Math.random() * Math.PI * 2,
          tiltSpeed: 0.08 + Math.random() * 0.14,
        })
      }
    }

    // Two side cannons + center burst
    spawnBurst(w * 0.12, h * 0.72, -Math.PI * 0.32, 0.75, Math.floor(count * 0.38))
    spawnBurst(w * 0.88, h * 0.72, -Math.PI * 0.68, 0.75, Math.floor(count * 0.38))
    spawnBurst(w * 0.5, h * 0.42, -Math.PI * 0.5, Math.PI * 1.4, Math.floor(count * 0.24))

    const animate = () => {
      const cw = window.innerWidth
      const ch = window.innerHeight
      ctx.clearRect(0, 0, cw, ch)

      const alive: Particle[] = []
      for (const p of particlesRef.current) {
        p.vx *= p.drag
        p.vy = p.vy * p.drag + p.gravity
        p.x += p.vx
        p.y += p.vy
        p.rotation += p.vRot
        p.tiltAngle += p.tiltSpeed
        if (p.y > ch * 0.75) {
          p.opacity -= 0.018
        }

        if (p.opacity > 0.02 && p.y < ch + 60) {
          alive.push(p)
          ctx.save()
          ctx.translate(p.x, p.y)
          ctx.rotate(p.rotation)
          ctx.scale(1, Math.cos(p.tiltAngle))
          ctx.globalAlpha = Math.max(0, p.opacity)
          ctx.fillStyle = p.color

          if (p.shape === 'circle') {
            ctx.beginPath()
            ctx.arc(0, 0, p.size * 0.5, 0, Math.PI * 2)
            ctx.fill()
          } else if (p.shape === 'ribbon') {
            ctx.fillRect(-p.size * 0.9, -p.size * 0.28, p.size * 1.8, p.size * 0.56)
          } else {
            ctx.fillRect(-p.size * 0.5, -p.size * 0.38, p.size, p.size * 0.76)
          }
          ctx.restore()
        }
      }

      particlesRef.current = alive
      if (alive.length > 0) {
        rafRef.current = requestAnimationFrame(animate)
      } else {
        ctx.clearRect(0, 0, cw, ch)
        rafRef.current = null
      }
    }

    if (!rafRef.current) {
      rafRef.current = requestAnimationFrame(animate)
    }

    const onResize = () => resize()
    window.addEventListener('resize', onResize)
    return () => {
      window.removeEventListener('resize', onResize)
    }
  }, [trigger, level, paletteColors])

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[42]"
    />
  )
}
