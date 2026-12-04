// Màu tự động: lấy màu nhấn (accent) của thiết bị rồi sinh bảng màu Material 3 (TonalSpot) từ đó.
// Trình duyệt không cho web đọc màu hình nền Material You; từ khoá CSS `AccentColor` là cách duy nhất
// để lấy màu nhấn của hệ điều hành (Windows, macOS, Linux, một số trình duyệt di động).
// Thư viện sinh màu (~100 KB) chỉ được tải khi người dùng chọn "Tự động".

const ROLE_KEYS = [
  'primary', 'on-primary', 'primary-container', 'on-primary-container',
  'secondary', 'on-secondary', 'secondary-container', 'on-secondary-container',
  'tertiary', 'on-tertiary', 'tertiary-container', 'on-tertiary-container',
  'error', 'on-error', 'error-container', 'on-error-container',
  'surface', 'surface-dim', 'surface-container-lowest', 'surface-container-low', 'surface-container',
  'surface-container-high', 'surface-container-highest', 'on-surface', 'on-surface-variant',
  'outline', 'outline-variant', 'inverse-surface', 'inverse-on-surface', 'inverse-primary'
]

const hex2 = (n) => n.toString(16).padStart(2, '0')

// CSS color → #rrggbb (qua canvas để trình duyệt tự quy đổi mọi cú pháp màu).
function cssToHex(css) {
  const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
  ctx.fillStyle = '#000'
  ctx.fillStyle = css
  ctx.fillRect(0, 0, 1, 1)
  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data
  return { hex: '#' + [r, g, b].map(hex2).join(''), spread: Math.max(r, g, b) - Math.min(r, g, b) }
}

// Màu nhấn của thiết bị, hoặc null nếu trình duyệt không hỗ trợ / màu quá xám để làm màu chủ đề.
export function readDeviceAccent() {
  try {
    if (!window.CSS?.supports?.('color', 'AccentColor')) return null
    const probe = document.createElement('span')
    probe.style.cssText = 'position:absolute;visibility:hidden;color:AccentColor'
    document.body.appendChild(probe)
    const resolved = getComputedStyle(probe).color
    probe.remove()
    const { hex, spread } = cssToHex(resolved)
    return spread < 16 ? null : hex
  } catch {
    return null
  }
}

// Bảng màu sáng + tối cho một màu hạt giống, cùng cấu trúc với src/lib/palettes.js.
export async function makePalette(seedHex) {
  const { argbFromHex, hexFromArgb, Hct, SchemeTonalSpot, MaterialDynamicColors: M } = await import('@material/material-color-utilities')
  const camel = (k) => k.replace(/-([a-z])/g, (_, c) => c.toUpperCase())
  const make = (dark) => {
    const scheme = new SchemeTonalSpot(Hct.fromInt(argbFromHex(seedHex)), dark, 0)
    return Object.fromEntries(ROLE_KEYS.map((k) => [k, hexFromArgb(M[camel(k)].getArgb(scheme)).toLowerCase()]))
  }
  return { seed: seedHex, light: make(false), dark: make(true) }
}
