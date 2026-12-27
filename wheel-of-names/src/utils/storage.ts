import { WHEEL_PRESETS } from '../constants/presets'
import type { Language, LanguageMode, SavedWheel, SpinSettings, ThemeMode, WheelEntry } from '../types/wheel'
import { uid } from './color'

const STORAGE_KEY_WHEELS = 'vongquay_wheels_v1'
const STORAGE_KEY_ACTIVE = 'vongquay_active_id_v1'
const STORAGE_KEY_THEME = 'vongquay_theme_v1'
const STORAGE_KEY_LANG = 'vongquay_lang_v1'

export function createDefaultSettings(lang: Language = 'vi'): SpinSettings {
  return {
    spinDuration: 5,
    tickSound: 'classic',
    volume: 0.7,
    slowSpinWhenIdle: true,
    pointerPosition: 'right',
    pointerBounce: true,
    showProbabilities: true,
    fontScale: 'auto',
    borderThickness: 6,
    maxVisibleSliceLabels: 60,

    winSound: 'fanfare',
    confetti: 'festive',
    showWinnerModal: true,
    winnerMessage: lang === 'vi' ? 'Chúc mừng!' : 'We have a winner!',
    autoRemoveWinner: false,
    autoHideWinner: false,

    paletteId: 'editorial',
    customColors: ['#E14D2A', '#F59E0B', '#0D9488', '#2563EB', '#E11D48', '#15803D'],
    centerText: lang === 'vi' ? 'QUAY' : 'SPIN',
    centerImage: null,
    showDividerLines: true,
    showRimPegs: true,
  }
}

export function createEntriesFromStrings(items: string[]): WheelEntry[] {
  return items
    .map((text) => text.trim())
    .filter(Boolean)
    .map((text) => ({
      id: uid('item'),
      text,
      weight: 1,
      enabled: true,
    }))
}

export function createDefaultWheel(lang: Language = 'vi'): SavedWheel {
  const preset = WHEEL_PRESETS[0]
  return {
    id: uid('wheel'),
    title: preset.title[lang],
    entries: createEntriesFromStrings(preset.entries[lang]),
    settings: {
      ...createDefaultSettings(lang),
      paletteId: preset.paletteId,
    },
    results: [],
    updatedAt: Date.now(),
  }
}

export function loadSavedWheels(lang: Language): SavedWheel[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_WHEELS)
    if (!raw) return [createDefaultWheel(lang)]
    const parsed = JSON.parse(raw) as SavedWheel[]
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed.map((w) => ({
        ...w,
        settings: { ...createDefaultSettings(lang), ...w.settings },
        entries: Array.isArray(w.entries) ? w.entries : [],
        results: Array.isArray(w.results) ? w.results : [],
      }))
    }
  } catch {
    // ignore storage errors
  }
  return [createDefaultWheel(lang)]
}

export function persistWheels(wheels: SavedWheel[]) {
  try {
    localStorage.setItem(STORAGE_KEY_WHEELS, JSON.stringify(wheels))
  } catch {
    // Quota exceeded or disabled storage
  }
}

export function loadActiveWheelId(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY_ACTIVE)
  } catch {
    return null
  }
}

export function persistActiveWheelId(id: string) {
  try {
    localStorage.setItem(STORAGE_KEY_ACTIVE, id)
  } catch {
    // ignore
  }
}

export function loadTheme(): ThemeMode {
  try {
    const val = localStorage.getItem(STORAGE_KEY_THEME)
    if (val === 'light' || val === 'dark' || val === 'system') return val
  } catch {
    // ignore
  }
  return 'light'
}

export function persistTheme(theme: ThemeMode) {
  try {
    localStorage.setItem(STORAGE_KEY_THEME, theme)
  } catch {
    // ignore
  }
}

export function resolveSystemLanguage(): Language {
  if (typeof navigator === 'undefined') return 'vi'
  const candidates =
    Array.isArray(navigator.languages) && navigator.languages.length > 0
      ? navigator.languages
      : [navigator.language]
  const first = candidates.find(Boolean)?.toLowerCase() ?? ''
  return first.startsWith('vi') ? 'vi' : 'en'
}

export function resolveLanguage(mode: LanguageMode): Language {
  return mode === 'system' ? resolveSystemLanguage() : mode
}

export function loadLanguageMode(): LanguageMode {
  try {
    const val = localStorage.getItem(STORAGE_KEY_LANG)
    if (val === 'vi' || val === 'en' || val === 'system') return val
  } catch {
    // ignore
  }
  return 'vi'
}

export function persistLanguageMode(mode: LanguageMode) {
  try {
    localStorage.setItem(STORAGE_KEY_LANG, mode)
  } catch {
    // ignore
  }
}
