import Papa from 'papaparse'
import { downloadBlob, timestampSuffix } from './exportData'
import { validatePost, validateTimeStreak } from './validation'

/**
 * Sao lưu và khôi phục toàn bộ dữ liệu (mốc thời gian + nhật ký) trong một tệp JSON hoặc CSV.
 *
 * JSON: { app, version, exportedAt, timeStreak, streakPosts }
 * CSV : một dòng `milestone` (nếu có) rồi các dòng `entry`. Tên cột luôn là tiếng Anh
 *       để tệp dùng được ở mọi ngôn ngữ giao diện.
 *
 * Khi nhập, tệp cũ chỉ có nhật ký (mảng JSON hoặc CSV có cột Date/Time/Duration/Description,
 * kể cả tên cột tiếng Việt) vẫn được chấp nhận.
 */

export const IMPORT_ACCEPT = '.json,.csv,application/json,text/csv'

/** Dung lượng tệp tối đa khi nhập (5 MB) để tránh treo trình duyệt. */
const MAX_IMPORT_BYTES = 5 * 1024 * 1024

const CSV_FIELDS = ['type', 'date', 'time', 'duration', 'description', 'title', 'start_at', 'note']

const byNewest = (a, b) => `${b.post_date} ${b.post_time}`.localeCompare(`${a.post_date} ${a.post_time}`)

const plainPost = (row) => ({
  post_date: row.post_date,
  post_time: row.post_time,
  duration: row.duration,
  description: row.description || null,
})

const plainStreak = (streak) =>
  streak ? { title: streak.title, start_at: streak.start_at, note: streak.note || null } : null

/* ------------------------------- Xuất ------------------------------- */

/** Xuất toàn bộ dữ liệu. `format` là 'json' hoặc 'csv'. */
export function exportBackup(format, { posts, streak }) {
  const entries = [...posts].sort(byNewest).map(plainPost)
  const milestone = plainStreak(streak)
  const name = `streak-logger-backup-${timestampSuffix()}`

  if (format === 'json') {
    const json = JSON.stringify(
      { app: 'streak-logger', version: 2, exportedAt: new Date().toISOString(), timeStreak: milestone, streakPosts: entries },
      null,
      2,
    )
    downloadBlob(new Blob([json], { type: 'application/json;charset=utf-8;' }), `${name}.json`)
    return
  }

  const data = []
  if (milestone) {
    data.push(['milestone', '', '', '', '', milestone.title, milestone.start_at, milestone.note || ''])
  }
  entries.forEach((e) => {
    data.push(['entry', e.post_date, e.post_time, e.duration, e.description || '', '', '', ''])
  })
  const csv = Papa.unparse({ fields: CSV_FIELDS, data })
  // BOM giúp Excel mở đúng tiếng Việt có dấu.
  downloadBlob(new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' }), `${name}.csv`)
}

/* ------------------------------- Nhập ------------------------------- */

/** Bỏ dấu, viết thường, chỉ giữ chữ và số để so khớp tên cột linh hoạt. */
function normalizeKey(key) {
  return String(key)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
}

const FIELD_ALIASES = {
  type: ['type', 'loai'],
  date: ['date', 'postdate', 'ngay'],
  time: ['time', 'posttime', 'gio'],
  duration: ['duration', 'thoiluong'],
  description: ['description', 'mota'],
  title: ['title', 'tieude'],
  start: ['startat', 'start', 'milestone', 'moc'],
  note: ['note', 'ghichu'],
}

function pickField(record, aliases) {
  for (const [key, value] of Object.entries(record)) {
    if (aliases.includes(normalizeKey(key))) return value
  }
  return ''
}

const pad = (n) => String(n).padStart(2, '0')

/** Nhận YYYY-MM-DD, D/M/YYYY, D-M-YYYY, D.M.YYYY hoặc Date. Trả về '' nếu không hiểu. */
export function normalizeDate(value) {
  if (value instanceof Date) return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`
  const str = String(value ?? '').trim()
  let m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:[T\s].*)?$/.exec(str)
  if (m) return `${m[1]}-${pad(m[2])}-${pad(m[3])}`
  // Quy ước Việt Nam: ngày/tháng/năm
  m = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/.exec(str)
  if (m) return `${m[3]}-${pad(m[2])}-${pad(m[1])}`
  return ''
}

/** Nhận H:mm, HH:mm:ss hoặc 14h30. Rỗng thì mặc định 00:00, sai định dạng trả null. */
export function normalizeTime(value) {
  const str = String(value ?? '').trim()
  if (!str) return '00:00'
  const m = /^(\d{1,2})\s*[:h.]\s*(\d{2})(?::\d{2})?$/i.exec(str)
  return m ? `${pad(m[1])}:${m[2]}` : null
}

function parseCsvFile(file) {
  return new Promise((resolve, reject) => {
    Papa.parse(file, {
      header: true,
      skipEmptyLines: 'greedy',
      transformHeader: (h) => h.trim(),
      complete: (results) => resolve(results.data),
      error: (err) => reject(err),
    })
  })
}

const isRecord = (r) => r && typeof r === 'object' && !Array.isArray(r)

/** Đọc tệp JSON/CSV thành { posts: bản ghi thô[], milestone: bản ghi thô | null }. */
export async function readBackupFile(file) {
  if (file.size > MAX_IMPORT_BYTES) throw new Error('File too large (max 5 MB)')
  const name = (file.name || '').toLowerCase()

  if (name.endsWith('.json')) {
    const parsed = JSON.parse(await file.text())
    if (Array.isArray(parsed)) return { posts: parsed.filter(isRecord), milestone: null }
    if (!isRecord(parsed)) throw new Error('Invalid JSON structure')
    const posts = Array.isArray(parsed.streakPosts) ? parsed.streakPosts.filter(isRecord) : []
    const milestone = isRecord(parsed.timeStreak) ? parsed.timeStreak : null
    if (!posts.length && !milestone) throw new Error('Invalid JSON structure')
    return { posts, milestone }
  }

  if (name.endsWith('.csv')) {
    const rows = (await parseCsvFile(file)).filter(isRecord)
    const posts = []
    let milestone = null
    rows.forEach((row) => {
      const type = normalizeKey(pickField(row, FIELD_ALIASES.type))
      if (type === 'milestone') milestone = row
      else posts.push(row)
    })
    return { posts, milestone }
  }

  throw new Error('Unsupported file format')
}

/** Chuyển bản ghi thô thành nhật ký hợp lệ. Trả về các mục hợp lệ và số mục bị bỏ qua. */
function mapRecordsToPosts(records) {
  const valid = []
  let invalid = 0
  records.forEach((record) => {
    const time = normalizeTime(pickField(record, FIELD_ALIASES.time) || record.post_time)
    const { values, errors } = validatePost({
      duration: pickField(record, FIELD_ALIASES.duration),
      post_date: normalizeDate(pickField(record, FIELD_ALIASES.date) || record.post_date),
      post_time: time ?? '',
      description: pickField(record, FIELD_ALIASES.description),
    })
    if (Object.keys(errors).length) invalid += 1
    else valid.push(values)
  })
  return { valid, invalid }
}

function mapMilestone(record) {
  const start = record.start_at ?? pickField(record, FIELD_ALIASES.start)
  const { values, errors } = validateTimeStreak({
    title: record.title ?? pickField(record, FIELD_ALIASES.title),
    startAtLocal: String(start || '').trim(),
    note: record.note ?? pickField(record, FIELD_ALIASES.note),
  })
  return Object.keys(errors).length ? null : values
}

/**
 * Kiểm tra toàn bộ nội dung tệp.
 * @returns {{ posts: object[], milestone: object|null, invalid: number }}
 */
export function analyzeBackup({ posts, milestone }) {
  const { valid, invalid } = mapRecordsToPosts(posts)
  const mapped = milestone ? mapMilestone(milestone) : null
  return { posts: valid, milestone: mapped, invalid: invalid + (milestone && !mapped ? 1 : 0) }
}
