import { Mp3Encoder } from '@breezystack/lamejs'
import type { ExportFormat, Id3Tags, Mp3Bitrate } from '../types/audio'
import { buildId3v23Header } from '../utils/id3'

function floatToInt16(input: Float32Array): Int16Array {
  const output = new Int16Array(input.length)
  for (let i = 0; i < input.length; i++) {
    const s = Math.max(-1, Math.min(1, input[i]))
    output[i] = s < 0 ? s * 0x8000 : s * 0x7fff
  }
  return output
}

function yieldToMainThread(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0))
}

export function encodeWavBlob(buffer: AudioBuffer): Blob {
  const numChannels = Math.min(2, buffer.numberOfChannels)
  const sampleRate = buffer.sampleRate
  const length = buffer.length
  const bytesPerSample = 2
  const blockAlign = numChannels * bytesPerSample
  const dataSize = length * blockAlign
  const arrayBuffer = new ArrayBuffer(44 + dataSize)
  const view = new DataView(arrayBuffer)

  const writeString = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i))
    }
  }

  writeString(0, 'RIFF')
  view.setUint32(4, 36 + dataSize, true)
  writeString(8, 'WAVE')
  writeString(12, 'fmt ')
  view.setUint32(16, 16, true) // PCM chunk size
  view.setUint16(20, 1, true) // Audio format = PCM
  view.setUint16(22, numChannels, true)
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * blockAlign, true)
  view.setUint16(32, blockAlign, true)
  view.setUint16(34, 16, true) // Bits per sample
  writeString(36, 'data')
  view.setUint32(40, dataSize, true)

  const ch0 = buffer.getChannelData(0)
  const ch1 = numChannels > 1 ? buffer.getChannelData(1) : ch0
  let offset = 44
  for (let i = 0; i < length; i++) {
    const s0 = Math.max(-1, Math.min(1, ch0[i]))
    view.setInt16(offset, s0 < 0 ? s0 * 0x8000 : s0 * 0x7fff, true)
    offset += 2
    if (numChannels > 1) {
      const s1 = Math.max(-1, Math.min(1, ch1[i]))
      view.setInt16(offset, s1 < 0 ? s1 * 0x8000 : s1 * 0x7fff, true)
      offset += 2
    }
  }

  return new Blob([arrayBuffer], { type: 'audio/wav' })
}

export async function encodeMp3Blob(
  buffer: AudioBuffer,
  bitrate: Mp3Bitrate,
  tags: Id3Tags,
  onProgress?: (ratio: number) => void
): Promise<Blob> {
  const channels = Math.min(2, buffer.numberOfChannels)
  const sampleRate = buffer.sampleRate
  const encoder = new Mp3Encoder(channels, sampleRate, bitrate)

  const left = floatToInt16(buffer.getChannelData(0))
  const right = channels > 1 ? floatToInt16(buffer.getChannelData(1)) : undefined

  const chunks: Uint8Array[] = []
  const id3 = buildId3v23Header(tags)
  if (id3) {
    chunks.push(id3)
  }

  const blockSize = 1152
  const totalSamples = left.length
  let processed = 0
  let blocksSinceYield = 0

  for (let i = 0; i < totalSamples; i += blockSize) {
    const leftChunk = left.subarray(i, i + blockSize)
    const rightChunk = right ? right.subarray(i, i + blockSize) : undefined
    const mp3buf = channels === 2 ? encoder.encodeBuffer(leftChunk, rightChunk) : encoder.encodeBuffer(leftChunk)
    if (mp3buf.length > 0) {
      chunks.push(new Uint8Array(mp3buf))
    }
    processed = Math.min(totalSamples, i + blockSize)
    blocksSinceYield++
    if (blocksSinceYield >= 32) {
      blocksSinceYield = 0
      onProgress?.(processed / totalSamples)
      await yieldToMainThread()
    }
  }

  const end = encoder.flush()
  if (end.length > 0) {
    chunks.push(new Uint8Array(end))
  }
  onProgress?.(1)

  return new Blob(chunks as BlobPart[], { type: 'audio/mpeg' })
}

export async function encodeAudioBlob(
  buffer: AudioBuffer,
  params: {
    format: ExportFormat
    bitrate: Mp3Bitrate
    tags: Id3Tags
    onProgress?: (ratio: number) => void
  }
): Promise<Blob> {
  if (params.format === 'wav') {
    params.onProgress?.(0.5)
    const blob = encodeWavBlob(buffer)
    params.onProgress?.(1)
    return blob
  }
  return encodeMp3Blob(buffer, params.bitrate, params.tags, params.onProgress)
}
