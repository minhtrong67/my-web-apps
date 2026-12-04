import { PALETTES } from './palettes'
import { withThemeTransition } from './transition'
import { readDeviceAccent, makePalette } from './dynamicColor'

// Quản lý giao diện: chế độ sáng/tối/hệ thống, màu chủ đề (Material 3) và cỡ chữ.
// Bảng màu Material 3 Expressive (seed teal) nằm trong src/styles/theme.css; chế độ tối bật bằng class `.dark` trên <html>.
const THEME_KEY = 'theme'
const FONT_KEY = 'fontScale'
const COLOR_KEY = 'themeColor'
export const DEFAULT_THEME_COLOR = 'teal'
export const AUTO_THEME_COLOR = 'auto'
const AUTO_KEY = 'themeAutoPalette'

const VALID_THEMES = ['light', 'dark', 'system']


function read(key) {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}
function write(key, value) {
  try {
    if (value == null || value === '') localStorage.removeItem(key)
    else localStorage.setItem(key, value)
  } catch {
    /* localStorage bị chặn — bỏ qua */
  }
}

// Chỉ chấp nhận giá trị hợp lệ — localStorage có thể chứa giá trị lạ (app khác cùng origin ghi đè,
// dữ liệu cũ…), khi đó quay về mặc định thay vì làm vỡ giao diện.
export function getStoredTheme() {
  const v = read(THEME_KEY)
  return VALID_THEMES.includes(v) ? v : 'system'
}

// Id cũ (bản trước có 10 màu) → id mới tương ứng trong bộ 19 màu Material.
const LEGACY_COLOR_IDS = { violet: 'deep-purple' }

export function getStoredThemeColor() {
  const raw = read(COLOR_KEY)
  const v = LEGACY_COLOR_IDS[raw] || raw
  if (v === AUTO_THEME_COLOR) return v
  return PALETTES.some((p) => p.id === v) ? v : DEFAULT_THEME_COLOR
}

// Bảng màu "Tự động" đã tính ở lần trước (để lần mở sau áp ngay, không bị nháy màu mặc định).
export function getAutoPalette() {
  try {
    const p = JSON.parse(read(AUTO_KEY) || 'null')
    return p?.light?.primary && p?.dark?.primary ? p : null
  } catch {
    return null
  }
}

export function getStoredFontScale() {
  const v = read(FONT_KEY)
  return ['0.9', '1', '1.15'].includes(v) ? v : '1'
}

export function isDarkNow() {
  return document.documentElement.classList.contains('dark')
}

// Đọc một "vai trò màu" đang áp dụng (vd 'primary', 'on-surface') thành #hex — dùng cho biểu đồ SVG.
// Màu trong theme là biến CSS/color-mix nên cho trình duyệt tự quy đổi qua canvas thay vì tự tính.
let probe
let ctx
export function readRole(name) {
  try {
    if (!probe) {
      probe = document.createElement('span')
      probe.style.display = 'none'
      document.body.appendChild(probe)
      ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
    }
    probe.style.color = `var(--c-${name})`
    const resolved = getComputedStyle(probe).color
    ctx.clearRect(0, 0, 1, 1)
    ctx.fillStyle = '#000'
    ctx.fillStyle = resolved
    ctx.fillRect(0, 0, 1, 1)
    const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data
    return '#' + [r, g, b].map((n) => n.toString(16).padStart(2, '0')).join('')
  } catch {
    return '#000000'
  }
}

// Màu thanh trạng thái / thanh địa chỉ của trình duyệt di động = màu nền (--md-surface) của chế độ đang dùng.
// Không dùng media (prefers-color-scheme) trong thẻ meta vì người dùng có thể chọn giao diện khác với hệ điều hành
// → thanh trên cùng bị trắng khi app đang tối.
const THEME_COLOR = { light: '#f4fbf8', dark: '#0e1513' }

function syncThemeColor(isDark) {
  // Ưu tiên màu nền thật đang áp dụng (đổi theo màu chủ đề); dự phòng bằng hằng số nếu chưa đọc được.
  const surface = getComputedStyle(document.documentElement).getPropertyValue('--md-surface').trim()
  let meta = document.querySelector('meta[name="theme-color"]')
  if (!meta) {
    meta = document.createElement('meta')
    meta.name = 'theme-color'
    document.head.appendChild(meta)
  }
  meta.removeAttribute('media')
  meta.content = surface || (isDark ? THEME_COLOR.dark : THEME_COLOR.light)
}

export function applyTheme(theme) {
  const isDark =
    theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)
  document.documentElement.classList.toggle('dark', isDark)
  syncThemeColor(isDark)
}

export function setTheme(theme) {
  write(THEME_KEY, theme)
  withThemeTransition(() => {
    applyTheme(theme)
    window.dispatchEvent(new CustomEvent('themechange'))
  })
}

// Ghi đè các token --md-* bằng một bảng màu (pal = { light, dark }); pal = null → trả về teal mặc định trong theme.css.
function writeOverride(pal) {
  const old = document.getElementById('md-theme-override')
  if (!pal) {
    old?.remove()
  } else {
    const block = (o) => Object.entries(o).map(([k, v]) => `--md-${k}:${v}`).join(';')
    const el = old || Object.assign(document.createElement('style'), { id: 'md-theme-override' })
    el.textContent = `:root{${block(pal.light)}}.dark{${block(pal.dark)}}`
    if (!old) document.head.appendChild(el)
  }
  syncThemeColor(isDarkNow())
}

// Áp màu chủ đề: bảng dựng sẵn (src/lib/palettes.js) hoặc bảng "Tự động" đã lưu.
export function applyThemeColor(id) {
  if (id === AUTO_THEME_COLOR) return writeOverride(getAutoPalette())
  const pal = PALETTES.find((p) => p.id === id)
  writeOverride(!pal || id === DEFAULT_THEME_COLOR ? null : pal)
}

// Tính lại bảng màu "Tự động" từ màu nhấn hiện tại của thiết bị. Trả về { ok, changed }.
export async function refreshAutoColor() {
  const seed = readDeviceAccent()
  if (!seed) {
    write(AUTO_KEY, '')
    return { ok: false, changed: false }
  }
  const prev = getAutoPalette()
  if (prev?.seed === seed) return { ok: true, changed: false }
  const pal = await makePalette(seed)
  write(AUTO_KEY, JSON.stringify(pal))
  return { ok: true, changed: true }
}

// Trả về { ok } — ok = false khi chọn "Tự động" nhưng thiết bị không cung cấp màu nhấn (app dùng teal mặc định).
export async function setThemeColor(id) {
  let ok = true
  if (id === AUTO_THEME_COLOR) ok = (await refreshAutoColor()).ok
  write(COLOR_KEY, id === DEFAULT_THEME_COLOR ? '' : id)
  withThemeTransition(() => {
    applyThemeColor(id)
    window.dispatchEvent(new CustomEvent('themechange'))
  })
  return { ok }
}

export function applyFontScale(scale) {
  document.documentElement.style.setProperty('--font-scale', scale)
}

export function setFontScale(scale) {
  write(FONT_KEY, scale)
  applyFontScale(scale)
}

export function initTheme() {
  // Dọn khóa của bản cũ (màu chủ đề sinh lúc chạy, nay thay bằng bảng màu M3 dựng sẵn).
  write('themeSeed', '')
  write('themeCss', '')

  applyThemeColor(getStoredThemeColor())
  applyTheme(getStoredTheme())
  // Chế độ "Tự động": cập nhật khi màu nhấn của thiết bị đổi (kiểm tra lại mỗi khi quay lại app).
  const syncAuto = async () => {
    if (getStoredThemeColor() !== AUTO_THEME_COLOR || document.hidden) return
    const { changed } = await refreshAutoColor()
    if (changed) {
      applyThemeColor(AUTO_THEME_COLOR)
      window.dispatchEvent(new CustomEvent('themechange'))
    }
  }
  syncAuto()
  window.addEventListener('focus', syncAuto)
  document.addEventListener('visibilitychange', syncAuto)
  applyFontScale(getStoredFontScale())
  const mq = window.matchMedia('(prefers-color-scheme: dark)')
  mq.addEventListener('change', () => {
    if (getStoredTheme() === 'system') {
      applyTheme('system')
      window.dispatchEvent(new CustomEvent('themechange'))
    }
  })
}
