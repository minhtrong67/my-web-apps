import type { AudioSegment, EditSettings, FadeCurve, WaveformData } from '../types/audio'
import { clamp } from './format'

/**
 * Extracts high-resolution peak & RMS waveform data for fast canvas rendering at any zoom level.
 */
export function extractWaveformData(buffer: AudioBuffer, targetBuckets = 4096): WaveformData {
  const length = buffer.length
  const buckets = Math.max(1, Math.min(targetBuckets, length))
  const samplesPerBucket = length / buckets

  const ch0 = buffer.getChannelData(0)
  const ch1 = buffer.numberOfChannels > 1 ? buffer.getChannelData(1) : ch0

  const leftMin = new Float32Array(buckets)
  const leftMax = new Float32Array(buckets)
  const rightMin = new Float32Array(buckets)
  const rightMax = new Float32Array(buckets)
  const monoMin = new Float32Array(buckets)
  const monoMax = new Float32Array(buckets)
  const monoRms = new Float32Array(buckets)

  // Downsample stride inside huge buckets so decoding 10-minute files stays instant
  const maxSamplesPerBucketScan = 256

  for (let i = 0; i < buckets; i++) {
    const start = Math.floor(i * samplesPerBucket)
    const end = Math.min(length, Math.max(start + 1, Math.floor((i + 1) * samplesPerBucket)))
    const span = end - start
    const stride = Math.max(1, Math.floor(span / maxSamplesPerBucketScan))

    let lMin = 1
    let lMax = -1
    let rMin = 1
    let rMax = -1
    let mMin = 1
    let mMax = -1
    let sumSq = 0
    let count = 0

    for (let j = start; j < end; j += stride) {
      const l = ch0[j]
      const r = ch1[j]
      const m = (l + r) * 0.5
      if (l < lMin) lMin = l
      if (l > lMax) lMax = l
      if (r < rMin) rMin = r
      if (r > rMax) rMax = r
      if (m < mMin) mMin = m
      if (m > mMax) mMax = m
      sumSq += m * m
      count++
    }

    leftMin[i] = lMin
    leftMax[i] = lMax
    rightMin[i] = rMin
    rightMax[i] = rMax
    monoMin[i] = mMin
    monoMax[i] = mMax
    monoRms[i] = count > 0 ? Math.sqrt(sumSq / count) : 0
  }

  return {
    left: { min: leftMin, max: leftMax },
    right: { min: rightMin, max: rightMax },
    mono: { min: monoMin, max: monoMax, rms: monoRms },
    buckets,
    duration: buffer.duration,
  }
}

/**
 * Evaluates fade multiplier at normalized progress t in [0, 1].
 */
export function evaluateFadeCurve(t: number, curve: FadeCurve): number {
  const x = clamp(t, 0, 1)
  switch (curve) {
    case 'exponential':
      return x * x * x
    case 'scurve':
      return 0.5 - 0.5 * Math.cos(Math.PI * x)
    case 'linear':
    default:
      return x
  }
}

/**
 * Detects leading and trailing silence below thresholdDb (e.g., -38 dB).
 */
export function detectSilenceBounds(
  buffer: AudioBuffer,
  thresholdDb = -38,
  paddingSeconds = 0.08
): { start: number; end: number } {
  const threshold = Math.pow(10, thresholdDb / 20)
  const sr = buffer.sampleRate
  const chCount = buffer.numberOfChannels
  const length = buffer.length
  const windowSize = Math.max(128, Math.floor(sr * 0.015)) // 15ms RMS window

  const channelData: Float32Array[] = []
  for (let c = 0; c < chCount; c++) {
    channelData.push(buffer.getChannelData(c))
  }

  const isLoud = (frameStart: number, frameEnd: number): boolean => {
    let peak = 0
    for (let c = 0; c < chCount; c++) {
      const data = channelData[c]
      for (let i = frameStart; i < frameEnd; i += 4) {
        const v = Math.abs(data[i])
        if (v > peak) {
          peak = v
          if (peak >= threshold) return true
        }
      }
    }
    return false
  }

  let firstLoudSample = 0
  let foundStart = false
  for (let i = 0; i < length; i += windowSize) {
    if (isLoud(i, Math.min(length, i + windowSize))) {
      firstLoudSample = i
      foundStart = true
      break
    }
  }

  if (!foundStart) {
    return { start: 0, end: buffer.duration }
  }

  let lastLoudSample = length
  for (let i = length; i > firstLoudSample; i -= windowSize) {
    if (isLoud(Math.max(0, i - windowSize), i)) {
      lastLoudSample = i
      break
    }
  }

  const start = clamp(firstLoudSample / sr - paddingSeconds, 0, buffer.duration)
  const end = clamp(lastLoudSample / sr + paddingSeconds, start + 0.05, buffer.duration)
  return { start, end }
}

/**
 * Finds the peak absolute amplitude inside the active regions, used for Auto Normalize (-1 dB).
 */
export function computePeakLevel(buffer: AudioBuffer, ranges: Array<{ start: number; end: number }>): number {
  const sr = buffer.sampleRate
  let peak = 0
  const activeRanges = ranges.length > 0 ? ranges : [{ start: 0, end: buffer.duration }]

  for (const r of activeRanges) {
    const s = clamp(Math.floor(r.start * sr), 0, buffer.length)
    const e = clamp(Math.floor(r.end * sr), s, buffer.length)
    for (let c = 0; c < buffer.numberOfChannels; c++) {
      const data = buffer.getChannelData(c)
      for (let i = s; i < e; i += 2) {
        const v = Math.abs(data[i])
        if (v > peak) peak = v
      }
    }
  }
  return peak
}

/**
 * Returns the ordered list of kept time ranges [start, end] on the original timeline.
 */
export function getActiveRanges(
  settings: EditSettings,
  totalDuration: number
): Array<{ start: number; end: number }> {
  const safeTotal = Math.max(0, totalDuration)

  if (settings.useSegments && settings.segments.length > 0) {
    const kept = settings.segments
      .filter((seg: AudioSegment) => !seg.excluded && seg.end - seg.start > 0.01)
      .map((seg) => ({
        start: clamp(seg.start, 0, safeTotal),
        end: clamp(seg.end, 0, safeTotal),
      }))
      .sort((a, b) => a.start - b.start)
    return kept
  }

  const start = clamp(settings.start, 0, safeTotal)
  const end = clamp(settings.end, start, safeTotal)

  if (settings.mode === 'keep') {
    return end - start > 0.01 ? [{ start, end }] : []
  }

  // Cut / remove selected range
  const ranges: Array<{ start: number; end: number }> = []
  if (start > 0.01) ranges.push({ start: 0, end: start })
  if (safeTotal - end > 0.01) ranges.push({ start: end, end: safeTotal })
  return ranges
}

export function getOutputDuration(settings: EditSettings, totalDuration: number): number {
  const ranges = getActiveRanges(settings, totalDuration)
  const rawSeconds = ranges.reduce((sum, r) => sum + Math.max(0, r.end - r.start), 0)
  return rawSeconds / Math.max(0.25, settings.speed)
}
