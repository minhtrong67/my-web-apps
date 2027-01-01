import { EQ_BANDS, type EditSettings } from '../types/audio'
import { clamp } from '../utils/format'
import { evaluateFadeCurve, getActiveRanges } from '../utils/waveform'

export interface PlaybackCallbacks {
  onTimeUpdate: (time: number) => void
  onEnded: () => void
  onLevels?: (left: number, right: number) => void
}

/**
 * Real-time Web Audio playback engine supporting:
 * - Live 5-band BiquadFilter EQ
 * - Stereo panner, Gain boost, Master volume
 * - Optional Reverse preview (cached reversed AudioBuffer)
 * - Optional Vocal Reduce / Mono preview (cached processed buffer)
 * - Smart playback skipping for Cut mode & multi-segment editing
 * - Loop region & Fade In/Out real-time envelope
 * - Live stereo L/R VU level metering via AnalyserNode
 */
export class AudioPlaybackEngine {
  private ctx: AudioContext | null = null
  private sourceBuffer: AudioBuffer | null = null
  private reversedBuffer: AudioBuffer | null = null
  private vocalCutBuffer: AudioBuffer | null = null
  private vocalCutReversedBuffer: AudioBuffer | null = null

  private activeSource: AudioBufferSourceNode | null = null
  private eqFilters: BiquadFilterNode[] = []
  private pannerNode: StereoPannerNode | null = null
  private effectGainNode: GainNode | null = null
  private masterGainNode: GainNode | null = null
  private splitterNode: ChannelSplitterNode | null = null
  private analyserL: AnalyserNode | null = null
  private analyserR: AnalyserNode | null = null
  private levelBufL = new Uint8Array(256)
  private levelBufR = new Uint8Array(256)

  private settings: EditSettings | null = null
  private masterVolume = 0.85
  private loop = false
  private auditionFullTrack = false

  private isPlayingState = false
  private currentRangeIdx = 0
  private activeRanges: Array<{ start: number; end: number }> = []
  private startCtxTime = 0
  private startOffsetInRange = 0 // seconds from source start (mapped)
  private lastLogicalTime = 0
  private rafId: number | null = null
  private callbacks: PlaybackCallbacks

  constructor(callbacks: PlaybackCallbacks) {
    this.callbacks = callbacks
  }

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      this.ctx = new AudioContext()
      this.eqFilters = EQ_BANDS.map((band) => {
        const f = this.ctx!.createBiquadFilter()
        f.type = band.type
        f.frequency.value = band.frequency
        f.Q.value = band.type === 'peaking' ? 1.15 : 0.707
        f.gain.value = 0
        return f
      })

      this.pannerNode = this.ctx.createStereoPanner()
      this.effectGainNode = this.ctx.createGain()
      this.masterGainNode = this.ctx.createGain()
      this.masterGainNode.gain.value = this.masterVolume

      this.splitterNode = this.ctx.createChannelSplitter(2)
      this.analyserL = this.ctx.createAnalyser()
      this.analyserR = this.ctx.createAnalyser()
      this.analyserL.fftSize = 256
      this.analyserR.fftSize = 256
      this.analyserL.smoothingTimeConstant = 0.65
      this.analyserR.smoothingTimeConstant = 0.65

      // Chain: eq[0..4] -> panner -> effectGain -> masterGain -> destination
      let node: AudioNode = this.eqFilters[0]
      for (let i = 1; i < this.eqFilters.length; i++) {
        node.connect(this.eqFilters[i])
        node = this.eqFilters[i]
      }
      node.connect(this.pannerNode)
      this.pannerNode.connect(this.effectGainNode)
      this.effectGainNode.connect(this.masterGainNode)
      this.masterGainNode.connect(this.ctx.destination)

      // Tap VU meter
      this.masterGainNode.connect(this.splitterNode)
      this.splitterNode.connect(this.analyserL, 0)
      this.splitterNode.connect(this.analyserR, 1)
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume()
    }
    return this.ctx
  }

  public async decodeFile(file: File): Promise<AudioBuffer> {
    const ctx = this.ensureContext()
    const arrayBuffer = await file.arrayBuffer()
    return ctx.decodeAudioData(arrayBuffer)
  }

  public setBuffer(buffer: AudioBuffer | null): void {
    this.stop(false)
    this.sourceBuffer = buffer
    this.reversedBuffer = null
    this.vocalCutBuffer = null
    this.vocalCutReversedBuffer = null
    this.lastLogicalTime = 0
    this.callbacks.onTimeUpdate(0)
  }

  public updateSettings(settings: EditSettings): void {
    const prevReverse = this.settings?.reverse
    const prevVocal = this.settings?.vocalReduce
    const prevMono = this.settings?.mono
    const prevSpeed = this.settings?.speed
    this.settings = settings

    if (this.ctx) {
      this.applyRealtimeNodes(settings)
      if (this.activeSource && prevSpeed !== settings.speed) {
        this.activeSource.playbackRate.setTargetAtTime(clamp(settings.speed, 0.25, 3), this.ctx.currentTime, 0.02)
      }
    }

    if (
      this.isPlayingState &&
      (prevReverse !== settings.reverse || prevVocal !== settings.vocalReduce || prevMono !== settings.mono)
    ) {
      const pos = this.lastLogicalTime
      this.play(pos)
    }
  }

  public setMasterVolume(volume: number): void {
    this.masterVolume = clamp(volume, 0, 1.5)
    if (this.masterGainNode && this.ctx) {
      this.masterGainNode.gain.setTargetAtTime(this.masterVolume, this.ctx.currentTime, 0.015)
    }
  }

  public setLoop(loop: boolean): void {
    this.loop = loop
  }

  public setAuditionFullTrack(full: boolean): void {
    this.auditionFullTrack = full
  }

  private applyRealtimeNodes(settings: EditSettings): void {
    if (!this.ctx) return
    const now = this.ctx.currentTime
    this.eqFilters.forEach((filter, idx) => {
      filter.gain.setTargetAtTime(clamp(settings.eqGains[idx], -12, 12), now, 0.02)
    })
    if (this.pannerNode) {
      this.pannerNode.pan.setTargetAtTime(settings.mono ? 0 : clamp(settings.pan, -1, 1), now, 0.02)
    }
  }

  private getPlaybackBuffer(): AudioBuffer | null {
    if (!this.sourceBuffer || !this.settings) return this.sourceBuffer
    const needReverse = this.settings.reverse
    const needVocal = this.settings.vocalReduce && this.sourceBuffer.numberOfChannels >= 2

    if (!needReverse && !needVocal) return this.sourceBuffer

    if (needReverse && !needVocal) {
      if (!this.reversedBuffer) {
        this.reversedBuffer = this.cloneReversed(this.sourceBuffer)
      }
      return this.reversedBuffer
    }

    if (!needReverse && needVocal) {
      if (!this.vocalCutBuffer) {
        this.vocalCutBuffer = this.cloneVocalCut(this.sourceBuffer)
      }
      return this.vocalCutBuffer
    }

    if (!this.vocalCutReversedBuffer) {
      const base = this.vocalCutBuffer ?? (this.vocalCutBuffer = this.cloneVocalCut(this.sourceBuffer))
      this.vocalCutReversedBuffer = this.cloneReversed(base)
    }
    return this.vocalCutReversedBuffer
  }

  private cloneReversed(src: AudioBuffer): AudioBuffer {
    const out = new AudioBuffer({
      numberOfChannels: src.numberOfChannels,
      length: src.length,
      sampleRate: src.sampleRate,
    })
    for (let c = 0; c < src.numberOfChannels; c++) {
      const s = src.getChannelData(c)
      const d = out.getChannelData(c)
      for (let i = 0, n = s.length; i < n; i++) {
        d[i] = s[n - 1 - i]
      }
    }
    return out
  }

  private cloneVocalCut(src: AudioBuffer): AudioBuffer {
    const out = new AudioBuffer({
      numberOfChannels: 2,
      length: src.length,
      sampleRate: src.sampleRate,
    })
    const l = src.getChannelData(0)
    const r = src.numberOfChannels > 1 ? src.getChannelData(1) : l
    const dl = out.getChannelData(0)
    const dr = out.getChannelData(1)
    for (let i = 0; i < src.length; i++) {
      const side = (l[i] - r[i]) * 0.72
      dl[i] = side
      dr[i] = -side
    }
    return out
  }

  public play(fromLogicalTime?: number): void {
    if (!this.sourceBuffer || !this.settings) return
    const ctx = this.ensureContext()
    this.stopSourceOnly()

    const total = this.sourceBuffer.duration
    this.activeRanges = this.auditionFullTrack
      ? [{ start: 0, end: total }]
      : getActiveRanges(this.settings, total)

    if (this.activeRanges.length === 0) return

    let targetTime = fromLogicalTime ?? this.lastLogicalTime
    if (targetTime < 0 || targetTime >= total - 0.02) {
      targetTime = this.activeRanges[0].start
    }

    // Find the range containing targetTime or the next range after targetTime
    let rangeIdx = this.activeRanges.findIndex((r) => targetTime >= r.start - 0.01 && targetTime < r.end - 0.01)
    if (rangeIdx === -1) {
      const nextIdx = this.activeRanges.findIndex((r) => r.start > targetTime)
      rangeIdx = nextIdx !== -1 ? nextIdx : 0
      targetTime = this.activeRanges[rangeIdx].start
    }

    this.currentRangeIdx = rangeIdx
    this.startRangePlayback(rangeIdx, targetTime, ctx)
  }

  private startRangePlayback(rangeIdx: number, logicalPos: number, ctx: AudioContext): void {
    if (!this.sourceBuffer || !this.settings) return
    const buf = this.getPlaybackBuffer()
    if (!buf) return

    this.stopSourceOnly()

    const range = this.activeRanges[rangeIdx]
    const total = this.sourceBuffer.duration
    const clampedPos = clamp(logicalPos, range.start, Math.max(range.start, range.end - 0.01))
    const speed = clamp(this.settings.speed, 0.25, 3)

    const srcNode = ctx.createBufferSource()
    srcNode.buffer = buf
    srcNode.playbackRate.value = speed
    // Handle mono downmix cleanly using channelCountMode on first EQ filter
    this.eqFilters[0].channelCount = this.settings.mono ? 1 : 2
    this.eqFilters[0].channelCountMode = this.settings.mono ? 'explicit' : 'max'
    srcNode.connect(this.eqFilters[0])

    this.applyRealtimeNodes(this.settings)

    const durInRange = Math.max(0.01, range.end - clampedPos)
    const offsetInBuf = this.settings.reverse
      ? clamp(total - range.end, 0, total - 0.01)
      : clampedPos

    // When reversed, startOffset is mapped so playback walks backward inside the selected range
    const startOffset = this.settings.reverse
      ? clamp(total - range.end + (clampedPos - range.start), 0, total - 0.01)
      : clampedPos

    this.activeSource = srcNode
    this.startCtxTime = ctx.currentTime
    this.startOffsetInRange = clampedPos
    this.lastLogicalTime = clampedPos
    this.isPlayingState = true

    srcNode.onended = () => {
      if (this.activeSource !== srcNode) return
      // Advance to next range or loop / stop
      if (this.currentRangeIdx + 1 < this.activeRanges.length) {
        this.currentRangeIdx++
        this.startRangePlayback(this.currentRangeIdx, this.activeRanges[this.currentRangeIdx].start, ctx)
      } else if (this.loop) {
        this.currentRangeIdx = 0
        this.startRangePlayback(0, this.activeRanges[0].start, ctx)
      } else {
        this.stop(true)
        this.lastLogicalTime = this.activeRanges[0].start
        this.callbacks.onTimeUpdate(this.lastLogicalTime)
        this.callbacks.onEnded()
      }
    }

    // Keep unused var lint clean
    void offsetInBuf
    srcNode.start(0, startOffset, durInRange)
    this.startTickLoop()
  }

  public pause(): void {
    if (!this.isPlayingState) return
    this.stop(false)
  }

  public stop(resetToStart = false): void {
    this.stopSourceOnly()
    this.isPlayingState = false
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId)
      this.rafId = null
    }
    this.callbacks.onLevels?.(0, 0)
    if (resetToStart) {
      const start = this.activeRanges[0]?.start ?? this.settings?.start ?? 0
      this.lastLogicalTime = start
      this.callbacks.onTimeUpdate(start)
    }
  }

  private stopSourceOnly(): void {
    if (this.activeSource) {
      try {
        this.activeSource.onended = null
        this.activeSource.stop()
        this.activeSource.disconnect()
      } catch {
        // Ignore already-stopped source
      }
      this.activeSource = null
    }
  }

  public seek(logicalTime: number): void {
    if (!this.sourceBuffer) return
    const clamped = clamp(logicalTime, 0, this.sourceBuffer.duration)
    this.lastLogicalTime = clamped
    this.callbacks.onTimeUpdate(clamped)
    if (this.isPlayingState) {
      this.play(clamped)
    }
  }

  public isPlaying(): boolean {
    return this.isPlayingState
  }

  private startTickLoop(): void {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId)

    const tick = () => {
      if (!this.isPlayingState || !this.ctx || !this.settings) return
      const range = this.activeRanges[this.currentRangeIdx]
      if (!range) return

      const speed = clamp(this.settings.speed, 0.25, 3)
      const elapsed = (this.ctx.currentTime - this.startCtxTime) * speed
      const logicalPos = clamp(this.startOffsetInRange + elapsed, range.start, range.end)
      this.lastLogicalTime = logicalPos
      this.callbacks.onTimeUpdate(logicalPos)

      // Apply live fade in/out + gain preview envelope
      if (this.effectGainNode) {
        const totalActiveDur = this.activeRanges.reduce((s, r) => s + (r.end - r.start), 0)
        let posInActive = 0
        for (let i = 0; i < this.currentRangeIdx; i++) {
          posInActive += this.activeRanges[i].end - this.activeRanges[i].start
        }
        posInActive += logicalPos - range.start

        let gainMult = clamp(this.settings.gain, 0, 3)
        if (!this.auditionFullTrack) {
          const fadeIn = clamp(this.settings.fadeIn, 0, totalActiveDur)
          const fadeOut = clamp(this.settings.fadeOut, 0, totalActiveDur)
          if (fadeIn > 0 && posInActive < fadeIn) {
            gainMult *= evaluateFadeCurve(posInActive / fadeIn, this.settings.fadeInCurve)
          }
          if (fadeOut > 0 && totalActiveDur - posInActive < fadeOut) {
            gainMult *= evaluateFadeCurve((totalActiveDur - posInActive) / fadeOut, this.settings.fadeOutCurve)
          }
        }
        this.effectGainNode.gain.setTargetAtTime(gainMult, this.ctx.currentTime, 0.015)
      }

      // Compute L/R peak levels for VU meter
      if (this.analyserL && this.analyserR && this.callbacks.onLevels) {
        this.analyserL.getByteTimeDomainData(this.levelBufL)
        this.analyserR.getByteTimeDomainData(this.levelBufR)
        let peakL = 0
        let peakR = 0
        for (let i = 0; i < this.levelBufL.length; i++) {
          const vL = Math.abs(this.levelBufL[i] - 128) / 128
          const vR = Math.abs(this.levelBufR[i] - 128) / 128
          if (vL > peakL) peakL = vL
          if (vR > peakR) peakR = vR
        }
        this.callbacks.onLevels(Math.min(1, peakL * 1.15), Math.min(1, peakR * 1.15))
      }

      this.rafId = requestAnimationFrame(tick)
    }

    this.rafId = requestAnimationFrame(tick)
  }

  public dispose(): void {
    this.stop(false)
    if (this.ctx) {
      void this.ctx.close()
      this.ctx = null
    }
  }
}
