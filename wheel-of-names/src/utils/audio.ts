import type { TickSoundType, WinSoundType } from '../types/wheel'

class WheelAudioEngine {
  private ctx: AudioContext | null = null
  private lastTickTime = 0

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      if (!AudioCtx) return null
      this.ctx = new AudioCtx()
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {})
    }
    return this.ctx
  }

  public unlock() {
    this.ensureContext()
  }

  /**
   * Plays a crisp tick sound when a wheel slice crosses the pointer.
   * Rate-limited slightly so ultra-fast spins don't clip.
   */
  public playTick(type: TickSoundType, volume: number, speedRatio = 0.5) {
    if (type === 'none' || volume <= 0.001) return
    const ctx = this.ensureContext()
    if (!ctx) return

    const now = ctx.currentTime
    if (now - this.lastTickTime < 0.028) return
    this.lastTickTime = now

    const vol = Math.max(0, Math.min(1, volume)) * 0.36
    const pitchBoost = 1 + Math.min(1, Math.max(0, speedRatio)) * 0.25

    if (type === 'classic') {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(920 * pitchBoost, now)
      osc.frequency.exponentialRampToValueAtTime(280, now + 0.036)

      gain.gain.setValueAtTime(0.0001, now)
      gain.gain.linearRampToValueAtTime(vol, now + 0.003)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.042)

      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now)
      osc.stop(now + 0.045)
      return
    }

    if (type === 'wood') {
      // Filtered short noise burst + warm resonant body
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(430 * pitchBoost, now)
      osc.frequency.exponentialRampToValueAtTime(160, now + 0.045)

      gain.gain.setValueAtTime(0.0001, now)
      gain.gain.linearRampToValueAtTime(vol * 1.15, now + 0.002)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05)

      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now)
      osc.stop(now + 0.055)
      return
    }

    if (type === 'soft') {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(660 * pitchBoost, now)
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.035)

      gain.gain.setValueAtTime(0.0001, now)
      gain.gain.linearRampToValueAtTime(vol * 0.55, now + 0.004)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045)

      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now)
      osc.stop(now + 0.05)
    }
  }

  /**
   * Plays a joyful celebratory sound when a winner is chosen.
   */
  public playWin(type: WinSoundType, volume: number) {
    if (type === 'none' || volume <= 0.001) return
    const ctx = this.ensureContext()
    if (!ctx) return

    const now = ctx.currentTime
    const vol = Math.max(0, Math.min(1, volume)) * 0.34

    if (type === 'fanfare') {
      const notes = [
        { freq: 523.25, t: 0, d: 0.16 }, // C5
        { freq: 659.25, t: 0.11, d: 0.16 }, // E5
        { freq: 783.99, t: 0.22, d: 0.18 }, // G5
        { freq: 1046.5, t: 0.35, d: 0.55 }, // C6
      ]
      for (const n of notes) {
        this.playTone(ctx, 'triangle', n.freq, now + n.t, n.d, vol)
        this.playTone(ctx, 'sine', n.freq * 1.003, now + n.t, n.d * 0.9, vol * 0.4)
      }
      return
    }

    if (type === 'chime') {
      const chord = [659.25, 830.61, 987.77, 1318.51]
      chord.forEach((freq, i) => {
        this.playTone(ctx, 'sine', freq, now + i * 0.075, 0.85, vol * 0.65)
        this.playTone(ctx, 'triangle', freq * 2, now + i * 0.075, 0.35, vol * 0.16)
      })
      return
    }

    if (type === 'bell') {
      const partials = [
        { ratio: 1, gain: 0.75, dur: 1.2 },
        { ratio: 2, gain: 0.35, dur: 0.75 },
        { ratio: 2.76, gain: 0.22, dur: 0.5 },
        { ratio: 4.07, gain: 0.14, dur: 0.35 },
      ]
      const base = 783.99 // G5
      for (const p of partials) {
        this.playTone(ctx, 'sine', base * p.ratio, now, p.dur, vol * p.gain)
      }
      this.playTone(ctx, 'sine', base * 1.334, now + 0.18, 0.9, vol * 0.45)
      return
    }

    if (type === 'applause') {
      // Filtered noise bursts mimicking cheerful clapping
      const bufferSize = ctx.sampleRate * 1.3
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
      const data = buffer.getChannelData(0)
      for (let i = 0; i < bufferSize; i++) {
        const env = Math.sin((i / bufferSize) * Math.PI)
        const clap = Math.random() > 0.985 ? 1 : 0.25
        data[i] = (Math.random() * 2 - 1) * env * clap
      }
      const source = ctx.createBufferSource()
      source.buffer = buffer

      const filter = ctx.createBiquadFilter()
      filter.type = 'bandpass'
      filter.frequency.value = 1400
      filter.Q.value = 0.7

      const gain = ctx.createGain()
      gain.gain.setValueAtTime(0.001, now)
      gain.gain.linearRampToValueAtTime(vol * 0.95, now + 0.12)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.35)

      source.connect(filter)
      filter.connect(gain)
      gain.connect(ctx.destination)
      source.start(now)
    }
  }

  private playTone(
    ctx: AudioContext,
    type: OscillatorType,
    freq: number,
    start: number,
    duration: number,
    peakGain: number
  ) {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(freq, start)

    gain.gain.setValueAtTime(0.0001, start)
    gain.gain.linearRampToValueAtTime(peakGain, start + 0.012)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration)

    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(start)
    osc.stop(start + duration + 0.02)
  }
}

export const wheelAudio = new WheelAudioEngine()
