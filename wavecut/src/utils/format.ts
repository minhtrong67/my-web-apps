export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

/**
 * Format seconds into MM:SS.mmm (or HH:MM:SS.mmm if >= 1 hour).
 */
export function formatTime(seconds: number, showMillis = true): string {
  const safe = Number.isFinite(seconds) && seconds > 0 ? seconds : 0
  const hours = Math.floor(safe / 3600)
  const mins = Math.floor((safe % 3600) / 60)
  const secs = Math.floor(safe % 60)
  const millis = Math.floor((safe - Math.floor(safe)) * 1000)

  const mm = String(mins).padStart(2, '0')
  const ss = String(secs).padStart(2, '0')
  const mmm = String(millis).padStart(3, '0')

  if (hours > 0) {
    return showMillis ? `${hours}:${mm}:${ss}.${mmm}` : `${hours}:${mm}:${ss}`
  }
  return showMillis ? `${mm}:${ss}.${mmm}` : `${mm}:${ss}`
}

/**
 * Short ruler label like 0:05, 1:20, 0:02.5
 */
export function formatRulerTime(seconds: number, step: number): string {
  const safe = Math.max(0, seconds)
  const mins = Math.floor(safe / 60)
  const secs = safe % 60
  if (step < 1) {
    const rounded = Math.round(secs * 10) / 10
    const sStr = rounded < 10 ? `0${rounded.toFixed(1)}` : rounded.toFixed(1)
    return `${mins}:${sStr}`
  }
  const sInt = Math.floor(secs + 0.0001)
  return `${mins}:${String(sInt).padStart(2, '0')}`
}

/**
 * Parse user-entered time strings like "1:23.5", "00:45", "12.34", "1:02:03.250"
 */
export function parseTime(input: string): number | null {
  const cleaned = input.trim().replace(',', '.')
  if (!cleaned) return null
  if (/^\d+(\.\d+)?$/.test(cleaned)) {
    const num = Number(cleaned)
    return Number.isFinite(num) ? num : null
  }
  const parts = cleaned.split(':')
  if (parts.length < 2 || parts.length > 3) return null
  const nums = parts.map((p) => Number(p))
  if (nums.some((n) => !Number.isFinite(n) || n < 0)) return null
  if (parts.length === 2) {
    return nums[0] * 60 + nums[1]
  }
  return nums[0] * 3600 + nums[1] * 60 + nums[2]
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB']
  const exp = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1)
  const value = bytes / Math.pow(1024, exp)
  return `${value >= 10 || exp === 0 ? value.toFixed(0) : value.toFixed(1)} ${units[exp]}`
}

export function linearToDb(gain: number): string {
  if (gain <= 0.0001) return '-∞ dB'
  const db = 20 * Math.log10(gain)
  return `${db > 0 ? '+' : ''}${db.toFixed(1)} dB`
}

export function stripExtension(fileName: string): string {
  return fileName.replace(/\.[^/.]+$/, '').trim() || 'wavecut-audio'
}

export function sanitizeFileName(name: string): string {
  const cleaned = Array.from(name)
    .filter((ch) => ch.charCodeAt(0) >= 32 && !'<>:"/\\|?*'.includes(ch))
    .join('')
    .trim()
  return cleaned.slice(0, 120) || 'wavecut-export'
}

export function estimateOutputSizeBytes(params: {
  durationSeconds: number
  format: 'mp3' | 'wav'
  bitrate: number
  sampleRate: number
  channels: number
}): number {
  const safeDur = Math.max(0.1, params.durationSeconds)
  if (params.format === 'mp3') {
    return Math.round((params.bitrate * 1000 * safeDur) / 8)
  }
  // 16-bit PCM WAV + 44-byte header
  return Math.round(safeDur * params.sampleRate * params.channels * 2) + 44
}

export function createId(prefix = 'seg'): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`
}
