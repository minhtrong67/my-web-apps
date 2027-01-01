export type TrimMode = 'keep' | 'cut'
export type FadeCurve = 'linear' | 'exponential' | 'scurve'
export type ExportFormat = 'mp3' | 'wav'
export type Mp3Bitrate = 128 | 192 | 256 | 320
export type ExportChannels = 'stereo' | 'mono'
export type ExportSampleRate = 0 | 22050 | 44100 | 48000 // 0 = keep original
export type DockTab = 'effects' | 'speed' | 'eq' | 'segments' | 'export'

export interface AudioSegment {
  id: string
  label: string
  start: number
  end: number
  excluded: boolean
}

export interface EqBand {
  frequency: number
  label: string
  gain: number // dB, -12 to +12
  type: BiquadFilterType
}

export interface EditSettings {
  mode: TrimMode
  start: number
  end: number
  fadeIn: number // seconds
  fadeOut: number // seconds
  fadeInCurve: FadeCurve
  fadeOutCurve: FadeCurve
  gain: number // linear multiplier 0..3 (1 = 0 dB)
  speed: number // 0.25..3
  reverse: boolean
  mono: boolean
  pan: number // -1..1
  vocalReduce: boolean
  eqGains: [number, number, number, number, number]
  segments: AudioSegment[]
  useSegments: boolean
}

export interface Id3Tags {
  title: string
  artist: string
  album: string
  year: string
}

export interface ExportOptions {
  format: ExportFormat
  bitrate: Mp3Bitrate
  sampleRate: ExportSampleRate
  channels: ExportChannels
  fileName: string
  tags: Id3Tags
}

export interface TrackMeta {
  name: string
  originalFileName: string
  originalSize: number
  duration: number
  sampleRate: number
  channels: number
  formatLabel: string
  isDemo?: boolean
}

export interface ExportHistoryItem {
  id: string
  fileName: string
  format: ExportFormat
  bitrate?: Mp3Bitrate
  duration: number
  size: number
  createdAt: number
  url: string
}

export interface WaveformData {
  /** Interleaved min/max peaks per bucket for stereo or mono rendering */
  left: { min: Float32Array; max: Float32Array }
  right: { min: Float32Array; max: Float32Array }
  mono: { min: Float32Array; max: Float32Array; rms: Float32Array }
  buckets: number
  duration: number
}

export interface EqPreset {
  id: string
  name: string
  gains: [number, number, number, number, number]
}

export const EQ_BANDS: ReadonlyArray<Omit<EqBand, 'gain'>> = [
  { frequency: 60, label: '60Hz', type: 'lowshelf' },
  { frequency: 230, label: '230Hz', type: 'peaking' },
  { frequency: 910, label: '910Hz', type: 'peaking' },
  { frequency: 3600, label: '3.6kHz', type: 'peaking' },
  { frequency: 14000, label: '14kHz', type: 'highshelf' },
]

export const EQ_PRESETS: ReadonlyArray<EqPreset> = [
  { id: 'flat', name: 'Mặc định', gains: [0, 0, 0, 0, 0] },
  { id: 'bass', name: 'Tăng Bass', gains: [7, 4, -1, 0, 1] },
  { id: 'podcast', name: 'Giọng nói', gains: [-4, 1, 5, 4, 0] },
  { id: 'vocal', name: 'Sáng rõ', gains: [-2, 0, 3, 5, 3] },
  { id: 'warm', name: 'Ấm áp (Lo-Fi)', gains: [3, 3, 0, -3, -6] },
  { id: 'dance', name: 'Nhạc Dance', gains: [6, 2, -2, 3, 5] },
]

export const QUICK_DURATION_PRESETS: ReadonlyArray<{
  id: string
  label: string
  duration: number
  hint: string
}> = [
  { id: 'ringtone', label: 'Nhạc chuông', duration: 30, hint: '30 giây' },
  { id: 'story', label: 'Story / Reels', duration: 15, hint: '15 giây' },
  { id: 'tiktok', label: 'TikTok / Shorts', duration: 60, hint: '60 giây' },
  { id: 'preview', label: 'Nghe thử', duration: 10, hint: '10 giây' },
]

export const SPEED_PRESETS: ReadonlyArray<number> = [0.5, 0.75, 1, 1.25, 1.5, 2]

export function createDefaultEditSettings(duration: number): EditSettings {
  return {
    mode: 'keep',
    start: 0,
    end: duration,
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
    segments: [],
    useSegments: false,
  }
}
