export interface DemoTrackSpec {
  id: 'lofi' | 'synthwave' | 'acoustic'
  title: string
  subtitle: string
  duration: number
  bpm: number
}

export const DEMO_TRACKS: ReadonlyArray<DemoTrackSpec> = [
  {
    id: 'lofi',
    title: 'Lo-Fi Mưa Đêm',
    subtitle: 'Rhodes & trống mềm',
    duration: 24,
    bpm: 80,
  },
  {
    id: 'synthwave',
    title: 'Neon Hoàng Hôn',
    subtitle: 'Bass Arp & pad synth',
    duration: 20,
    bpm: 112,
  },
  {
    id: 'acoustic',
    title: 'Sáng Chủ Nhật',
    subtitle: 'Hợp âm gảy ấm áp',
    duration: 22,
    bpm: 96,
  },
]

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12)
}

function createNoiseBuffer(ctx: BaseAudioContext, seconds: number): AudioBuffer {
  const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate)
  const data = buf.getChannelData(0)
  for (let i = 0; i < data.length; i++) {
    data[i] = Math.random() * 2 - 1
  }
  return buf
}

function scheduleKick(ctx: OfflineAudioContext, dest: AudioNode, time: number, gainPeak = 0.55): void {
  const osc = ctx.createOscillator()
  const g = ctx.createGain()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(145, time)
  osc.frequency.exponentialRampToValueAtTime(42, time + 0.14)
  g.gain.setValueAtTime(gainPeak, time)
  g.gain.exponentialRampToValueAtTime(0.001, time + 0.28)
  osc.connect(g).connect(dest)
  osc.start(time)
  osc.stop(time + 0.3)
}

function scheduleSnare(
  ctx: OfflineAudioContext,
  dest: AudioNode,
  noiseBuf: AudioBuffer,
  time: number,
  gainPeak = 0.24
): void {
  const noise = ctx.createBufferSource()
  noise.buffer = noiseBuf
  const filter = ctx.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.value = 1800
  filter.Q.value = 0.9
  const g = ctx.createGain()
  g.gain.setValueAtTime(gainPeak, time)
  g.gain.exponentialRampToValueAtTime(0.001, time + 0.16)
  noise.connect(filter).connect(g).connect(dest)
  noise.start(time)
  noise.stop(time + 0.18)
}

function scheduleHat(
  ctx: OfflineAudioContext,
  dest: AudioNode,
  noiseBuf: AudioBuffer,
  time: number,
  gainPeak = 0.08
): void {
  const noise = ctx.createBufferSource()
  noise.buffer = noiseBuf
  const filter = ctx.createBiquadFilter()
  filter.type = 'highpass'
  filter.frequency.value = 6800
  const g = ctx.createGain()
  g.gain.setValueAtTime(gainPeak, time)
  g.gain.exponentialRampToValueAtTime(0.001, time + 0.05)
  noise.connect(filter).connect(g).connect(dest)
  noise.start(time)
  noise.stop(time + 0.06)
}

/**
 * Generates a rich stereo musical AudioBuffer using OfflineAudioContext.
 * Includes ~0.6s gentle silence head/tail so Auto Silence Trim can also be demonstrated.
 */
export async function generateDemoTrack(id: DemoTrackSpec['id']): Promise<AudioBuffer> {
  const spec = DEMO_TRACKS.find((t) => t.id === id) ?? DEMO_TRACKS[0]
  const sampleRate = 44100
  const ctx = new OfflineAudioContext(2, Math.floor(sampleRate * spec.duration), sampleRate)
  const master = ctx.createGain()
  master.gain.value = 0.8
  master.connect(ctx.destination)

  const noiseBuf = createNoiseBuffer(ctx, 0.35)
  const beat = 60 / spec.bpm
  const leadIn = 0.65
  const playableEnd = spec.duration - 0.85

  if (id === 'lofi') {
    const chords = [
      [57, 60, 64, 67, 71], // Am9
      [53, 57, 60, 64, 67], // Fmaj9
      [55, 59, 62, 65, 69], // G9
      [52, 55, 59, 62, 67], // Em7
    ]
    const bar = beat * 4
    let t = leadIn
    let chordIdx = 0
    while (t < playableEnd) {
      const chord = chords[chordIdx % chords.length]
      // Rhodes chord
      chord.forEach((midi, i) => {
        const osc = ctx.createOscillator()
        const g = ctx.createGain()
        const pan = ctx.createStereoPanner()
        const lp = ctx.createBiquadFilter()
        osc.type = i === 0 ? 'triangle' : 'sine'
        osc.frequency.value = midiToFreq(midi)
        lp.type = 'lowpass'
        lp.frequency.value = 1400
        pan.pan.value = (i - 2) * 0.28
        const start = t + i * 0.025
        const dur = Math.min(bar * 0.96, playableEnd - start)
        if (dur <= 0.1) return
        g.gain.setValueAtTime(0.001, start)
        g.gain.linearRampToValueAtTime(0.09, start + 0.06)
        g.gain.exponentialRampToValueAtTime(0.001, start + dur)
        osc.connect(lp).connect(g).connect(pan).connect(master)
        osc.start(start)
        osc.stop(start + dur + 0.05)
      })
      // Sub bass
      const bass = ctx.createOscillator()
      const bg = ctx.createGain()
      bass.type = 'sine'
      bass.frequency.value = midiToFreq(chord[0] - 12)
      const bDur = Math.min(bar * 0.9, playableEnd - t)
      bg.gain.setValueAtTime(0.001, t)
      bg.gain.linearRampToValueAtTime(0.24, t + 0.05)
      bg.gain.exponentialRampToValueAtTime(0.001, t + bDur)
      bass.connect(bg).connect(master)
      bass.start(t)
      bass.stop(t + bDur + 0.05)

      // Drum groove
      for (let step = 0; step < 8; step++) {
        const st = t + step * (beat / 2)
        if (st >= playableEnd) break
        if (step === 0 || step === 5) scheduleKick(ctx, master, st, 0.42)
        if (step === 2 || step === 6) scheduleSnare(ctx, master, noiseBuf, st, 0.17)
        scheduleHat(ctx, master, noiseBuf, st + (step % 2 === 1 ? 0.025 : 0), step % 2 === 0 ? 0.055 : 0.032)
      }

      t += bar
      chordIdx++
    }
  } else if (id === 'synthwave') {
    const roots = [45, 41, 36, 43] // A, F, C, G
    const arpPattern = [0, 7, 12, 7, 15, 12, 7, 3]
    const bar = beat * 4
    let t = leadIn
    let chordIdx = 0
    while (t < playableEnd) {
      const root = roots[chordIdx % roots.length]
      // Driving 8th-note bassline
      for (let step = 0; step < 8; step++) {
        const st = t + step * (beat / 2)
        if (st >= playableEnd) break
        const osc = ctx.createOscillator()
        const lp = ctx.createBiquadFilter()
        const g = ctx.createGain()
        osc.type = 'sawtooth'
        osc.frequency.value = midiToFreq(root + (step === 7 ? 7 : 0))
        lp.type = 'lowpass'
        lp.frequency.setValueAtTime(920, st)
        lp.frequency.exponentialRampToValueAtTime(220, st + 0.22)
        g.gain.setValueAtTime(0.18, st)
        g.gain.exponentialRampToValueAtTime(0.001, st + beat * 0.46)
        osc.connect(lp).connect(g).connect(master)
        osc.start(st)
        osc.stop(st + beat * 0.5)

        // Arpeggio lead
        const arpOsc = ctx.createOscillator()
        const ag = ctx.createGain()
        const pan = ctx.createStereoPanner()
        arpOsc.type = 'triangle'
        arpOsc.frequency.value = midiToFreq(root + 24 + arpPattern[step])
        pan.pan.value = Math.sin(step * 0.9) * 0.55
        ag.gain.setValueAtTime(0.001, st)
        ag.gain.linearRampToValueAtTime(0.11, st + 0.015)
        ag.gain.exponentialRampToValueAtTime(0.001, st + beat * 0.48)
        arpOsc.connect(ag).connect(pan).connect(master)
        arpOsc.start(st)
        arpOsc.stop(st + beat * 0.5)

        if (step % 2 === 0) scheduleKick(ctx, master, st, 0.48)
        if (step === 2 || step === 6) scheduleSnare(ctx, master, noiseBuf, st, 0.26)
        if (step % 2 === 1) scheduleHat(ctx, master, noiseBuf, st, 0.08)
      }
      t += bar
      chordIdx++
    }
  } else {
    // Acoustic arpeggio
    const chords = [
      [48, 55, 60, 64, 67, 72], // C
      [43, 50, 55, 59, 62, 67], // G
      [45, 52, 57, 60, 64, 69], // Am
      [41, 48, 53, 57, 60, 65], // F
    ]
    const bar = beat * 4
    let t = leadIn
    let chordIdx = 0
    while (t < playableEnd) {
      const chord = chords[chordIdx % chords.length]
      const pattern = [0, 2, 3, 5, 4, 3, 2, 1]
      pattern.forEach((noteIdx, step) => {
        const st = t + step * (beat / 2)
        if (st >= playableEnd) return
        const osc = ctx.createOscillator()
        const overtone = ctx.createOscillator()
        const lp = ctx.createBiquadFilter()
        const g = ctx.createGain()
        const pan = ctx.createStereoPanner()
        const freq = midiToFreq(chord[noteIdx])
        osc.type = 'triangle'
        osc.frequency.value = freq
        overtone.type = 'sine'
        overtone.frequency.value = freq * 2
        lp.type = 'lowpass'
        lp.frequency.setValueAtTime(3200, st)
        lp.frequency.exponentialRampToValueAtTime(650, st + 0.9)
        pan.pan.value = (noteIdx / 5 - 0.5) * 0.7
        const og = ctx.createGain()
        og.gain.value = 0.25
        g.gain.setValueAtTime(0.001, st)
        g.gain.linearRampToValueAtTime(step === 0 ? 0.22 : 0.14, st + 0.01)
        g.gain.exponentialRampToValueAtTime(0.001, st + 1.15)
        osc.connect(lp)
        overtone.connect(og).connect(lp)
        lp.connect(g).connect(pan).connect(master)
        osc.start(st)
        overtone.start(st)
        osc.stop(st + 1.2)
        overtone.stop(st + 1.2)
      })
      t += bar
      chordIdx++
    }
  }

  return ctx.startRendering()
}
