import { EQ_BANDS, type EditSettings } from '../types/audio'
import { clamp } from '../utils/format'
import { evaluateFadeCurve, getActiveRanges } from '../utils/waveform'

export interface RenderOptions {
  targetSampleRate?: number
  targetChannels?: 1 | 2
}

/**
 * Renders an edited AudioBuffer according to trim ranges, cut mode, segments,
 * reverse, mono, vocal reduce, pan, speed, 5-band EQ, gain, and fade curves.
 */
export async function renderEditedAudioBuffer(
  source: AudioBuffer,
  settings: EditSettings,
  options: RenderOptions = {}
): Promise<AudioBuffer> {
  const ranges = getActiveRanges(settings, source.duration)
  if (ranges.length === 0) {
    throw new Error('Không có đoạn âm thanh nào để xuất. Hãy chọn ít nhất một đoạn.')
  }

  const srcRate = source.sampleRate
  const srcChannels = Math.min(2, source.numberOfChannels)
  const outChannels: 1 | 2 = options.targetChannels ?? (settings.mono ? 1 : srcChannels === 1 ? 1 : 2)
  const outRate = options.targetSampleRate && options.targetSampleRate > 0 ? options.targetSampleRate : srcRate

  // 1. Splice kept ranges into a contiguous raw buffer
  const segmentBounds = ranges.map((r) => {
    const s = clamp(Math.floor(r.start * srcRate), 0, source.length)
    const e = clamp(Math.floor(r.end * srcRate), s, source.length)
    return { s, e, len: e - s }
  })

  const totalRawSamples = segmentBounds.reduce((acc, seg) => acc + seg.len, 0)
  if (totalRawSamples <= 0) {
    throw new Error('Vùng âm thanh được chọn quá ngắn.')
  }

  const workChannels: 1 | 2 = settings.mono ? 1 : outChannels === 2 || srcChannels === 2 ? 2 : 1
  const spliced = new AudioBuffer({
    numberOfChannels: workChannels,
    length: totalRawSamples,
    sampleRate: srcRate,
  })

  const srcL = source.getChannelData(0)
  const srcR = source.numberOfChannels > 1 ? source.getChannelData(1) : srcL

  const dstL = spliced.getChannelData(0)
  const dstR = workChannels === 2 ? spliced.getChannelData(1) : null

  let writeOffset = 0
  // Tiny 3ms crossfade across spliced seams to avoid audible clicks in Cut / multi-segment mode
  const seamFade = Math.min(Math.floor(srcRate * 0.003), 128)

  for (let rIdx = 0; rIdx < segmentBounds.length; rIdx++) {
    const { s, len } = segmentBounds[rIdx]
    const applyHeadFade = rIdx > 0 && len > seamFade * 2
    const applyTailFade = rIdx < segmentBounds.length - 1 && len > seamFade * 2

    for (let i = 0; i < len; i++) {
      let l = srcL[s + i]
      let r = srcR[s + i]

      if (settings.vocalReduce && srcChannels >= 2) {
        // Simple center-channel cancellation (preserves stereo side information)
        const side = (l - r) * 0.72
        l = side
        r = -side
      }

      if (settings.pan !== 0 && workChannels === 2) {
        const panNorm = clamp(settings.pan, -1, 1)
        const lGain = panNorm <= 0 ? 1 : 1 - panNorm
        const rGain = panNorm >= 0 ? 1 : 1 + panNorm
        l *= lGain
        r *= rGain
      }

      if (applyHeadFade && i < seamFade) {
        const w = i / seamFade
        l *= w
        r *= w
      } else if (applyTailFade && i >= len - seamFade) {
        const w = (len - 1 - i) / seamFade
        l *= w
        r *= w
      }

      if (dstR) {
        dstL[writeOffset + i] = l
        dstR[writeOffset + i] = r
      } else {
        dstL[writeOffset + i] = (l + r) * 0.5
      }
    }
    writeOffset += len
  }

  // 2. Reverse if enabled
  if (settings.reverse) {
    dstL.reverse()
    if (dstR) dstR.reverse()
  }

  // 3. Apply Gain + Fade In / Fade Out curves in raw timeline space before speed scaling
  const rawDuration = totalRawSamples / srcRate
  const fadeInSec = clamp(settings.fadeIn, 0, rawDuration)
  const fadeOutSec = clamp(settings.fadeOut, 0, rawDuration)
  const fadeInSamples = Math.floor(fadeInSec * srcRate)
  const fadeOutSamples = Math.floor(fadeOutSec * srcRate)
  const baseGain = clamp(settings.gain, 0, 3)

  for (let i = 0; i < totalRawSamples; i++) {
    let mult = baseGain
    if (fadeInSamples > 0 && i < fadeInSamples) {
      mult *= evaluateFadeCurve(i / fadeInSamples, settings.fadeInCurve)
    }
    if (fadeOutSamples > 0 && i >= totalRawSamples - fadeOutSamples) {
      const rem = totalRawSamples - 1 - i
      mult *= evaluateFadeCurve(rem / fadeOutSamples, settings.fadeOutCurve)
    }
    dstL[i] = clamp(dstL[i] * mult, -1, 1)
    if (dstR) {
      dstR[i] = clamp(dstR[i] * mult, -1, 1)
    }
  }

  // 4. Pass through OfflineAudioContext for 5-band EQ, speed resampling, sample rate & channel conversion
  const speed = clamp(settings.speed, 0.25, 3)
  const hasEq = settings.eqGains.some((g) => Math.abs(g) > 0.05)
  const needsOffline =
    hasEq ||
    Math.abs(speed - 1) > 0.001 ||
    outRate !== srcRate ||
    outChannels !== workChannels

  if (!needsOffline) {
    return spliced
  }

  const outLength = Math.max(1, Math.ceil((totalRawSamples / speed) * (outRate / srcRate)))
  const offline = new OfflineAudioContext(outChannels, outLength, outRate)
  const srcNode = offline.createBufferSource()
  srcNode.buffer = spliced
  srcNode.playbackRate.value = speed

  let currentNode: AudioNode = srcNode
  EQ_BANDS.forEach((band, idx) => {
    const filter = offline.createBiquadFilter()
    filter.type = band.type
    filter.frequency.value = band.frequency
    filter.Q.value = band.type === 'peaking' ? 1.15 : 0.707
    filter.gain.value = clamp(settings.eqGains[idx], -12, 12)
    currentNode.connect(filter)
    currentNode = filter
  })

  // Gentle soft limiter gain safeguard when EQ boosts are high
  const maxEqBoost = Math.max(0, ...settings.eqGains)
  if (maxEqBoost > 3) {
    const comp = offline.createDynamicsCompressor()
    comp.threshold.value = -1.5
    comp.knee.value = 6
    comp.ratio.value = 8
    comp.attack.value = 0.003
    comp.release.value = 0.1
    currentNode.connect(comp)
    currentNode = comp
  }

  currentNode.connect(offline.destination)
  srcNode.start(0)
  return offline.startRendering()
}
