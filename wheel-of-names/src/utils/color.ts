/**
 * Generates a short collision-resistant ID
 */
export function uid(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`
  }
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`
}

/**
 * Parses a hex color string (#RGB or #RRGGBB) into RGB values.
 */
function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim()
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16)
    const g = parseInt(clean[1] + clean[1], 16)
    const b = parseInt(clean[2] + clean[2], 16)
    return [r || 0, g || 0, b || 0]
  }
  if (clean.length >= 6) {
    const r = parseInt(clean.slice(0, 2), 16)
    const g = parseInt(clean.slice(2, 4), 16)
    const b = parseInt(clean.slice(4, 6), 16)
    return [Number.isNaN(r) ? 0 : r, Number.isNaN(g) ? 0 : g, Number.isNaN(b) ? 0 : b]
  }
  return [24, 24, 27]
}

/**
 * Returns WCAG-aware high-contrast ink color (#18181B or #FFFFFF)
 * for any slice background hex color.
 */
export function getContrastTextColor(bgHex: string): string {
  const [r, g, b] = hexToRgb(bgHex)
  // Relative luminance (sRGB)
  const luminance = [r, g, b].map((v) => {
    const c = v / 255
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
  })
  const L = 0.2126 * luminance[0] + 0.7152 * luminance[1] + 0.0722 * luminance[2]
  return L > 0.44 ? '#18181B' : '#FFFFFF'
}

/**
 * Slightly darkens or lightens a hex color by factor (-1 to 1).
 */
export function shiftColor(hex: string, factor: number): string {
  const [r, g, b] = hexToRgb(hex)
  const adjust = (c: number) => {
    if (factor >= 0) return Math.round(c + (255 - c) * factor)
    return Math.round(c * (1 + factor))
  }
  const toHex = (c: number) => Math.max(0, Math.min(255, c)).toString(16).padStart(2, '0')
  return `#${toHex(adjust(r))}${toHex(adjust(g))}${toHex(adjust(b))}`
}
