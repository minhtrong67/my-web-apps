export type Language = 'vi' | 'en'
export type LanguageMode = Language | 'system'
export type ThemeMode = 'light' | 'dark' | 'system'
export type TickSoundType = 'classic' | 'wood' | 'soft' | 'none'
export type WinSoundType = 'fanfare' | 'chime' | 'bell' | 'applause' | 'none'
export type PointerPosition = 'right' | 'top'
export type FontScale = 'auto' | 'compact' | 'large'
export type ConfettiLevel = 'none' | 'light' | 'festive'

export interface WheelEntry {
  id: string
  text: string
  weight: number
  enabled: boolean
  color?: string
}

export interface SpinSettings {
  // During spin
  spinDuration: number // seconds (2 - 20)
  tickSound: TickSoundType
  volume: number // 0 - 1
  slowSpinWhenIdle: boolean
  pointerPosition: PointerPosition
  pointerBounce: boolean
  showProbabilities: boolean
  fontScale: FontScale
  borderThickness: number // 0 - 14
  maxVisibleSliceLabels: number // 4 - 120

  // After spin
  winSound: WinSoundType
  confetti: ConfettiLevel
  showWinnerModal: boolean
  winnerMessage: string
  autoRemoveWinner: boolean
  autoHideWinner: boolean

  // Appearance
  paletteId: string
  customColors: string[]
  centerText: string
  centerImage: string | null // base64 data URL
  showDividerLines: boolean
  showRimPegs: boolean
}

export interface SpinResult {
  id: string
  entryId: string
  text: string
  color: string
  probability: number
  round: number
  timestamp: number
  removed?: boolean
}

export interface SavedWheel {
  id: string
  title: string
  entries: WheelEntry[]
  settings: SpinSettings
  results: SpinResult[]
  updatedAt: number
}

export interface ColorPalette {
  id: string
  name: Record<Language, string>
  description: Record<Language, string>
  colors: string[]
  rimColor: string
  hubBg: string
  hubText: string
}

export interface WheelPreset {
  id: string
  emoji: string
  category: Record<Language, string>
  title: Record<Language, string>
  description: Record<Language, string>
  paletteId: string
  entries: Record<Language, string[]>
}

export interface SharePayload {
  v: 1
  t: string
  p: string
  c?: string[]
  e: Array<[string, number?, string?]> // [text, weight?, color?]
  ct?: string
  d?: number
  wm?: string
}
