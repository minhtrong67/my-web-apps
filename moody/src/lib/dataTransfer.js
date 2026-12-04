// Xuất / nhập toàn bộ dữ liệu (check-in, hoạt động, tâm trạng) trong MỘT file .json hoặc .csv.
//  • JSON: { app, version, exportedAt, data: { entries, activities, moods } }
//  • CSV : một bảng duy nhất, cột `type` (entry | activity | mood) cho biết dòng thuộc loại nào.
// File cũ (JSON/CSV của từng mục riêng lẻ) vẫn nhập được.

export const FORMATS = ['json', 'csv']
export const IMPORT_EXTS = ['json', 'csv']
export const MAX_IMPORT_BYTES = 10 * 1024 * 1024

const LIST_SEP = ';'
const NAMES = ['entries', 'activities', 'moods']
const TYPE_OF = { entries: 'entry', activities: 'activity', moods: 'mood' }
const NAME_OF = { entry: 'entries', activity: 'activities', mood: 'moods' }

// Cột của file CSV gộp (mỗi loại dùng một phần các cột).
const CSV_HEADERS = ['type', 'id', 'date', 'time', 'mood', 'score', 'note', 'activities', 'key', 'emoji', 'label', 'color', 'custom']

// ---------- Dữ liệu app → các dòng phẳng ----------

export function entriesToRows(entries, activityById) {
  return entries.map((e) => {
    const ids = e.activities || []
    return {
      id: e.id,
      date: e.date,
      time: e.time || '',
      mood: e.mood,
      score: e.score,
      note: e.note || '',
      activities: ids.join(LIST_SEP),
      activity_labels: ids.map((id) => activityById[id]?.label || id).join(LIST_SEP),
    }
  })
}

export const activitiesToRows = (activities) =>
  activities.map((a) => ({ id: a.id, emoji: a.emoji || '', label: a.label || '', custom: !!a.custom }))

export const moodsToRows = (moods) =>
  moods.map((m) => ({ key: m.key, emoji: m.emoji, label: m.label, score: m.score, color: m.color }))

// ---------- Chống "CSV/Excel injection": ô bắt đầu bằng = + - @ bị Excel hiểu là công thức ----------

const FORMULA_START = /^[=+\-@\t\r]/
const escapeCell = (v) => (typeof v === 'string' && FORMULA_START.test(v) ? `'${v}` : v)
const unescapeCell = (v) => (typeof v === 'string' && /^'[=+\-@\t\r]/.test(v) ? v.slice(1) : v)

// ---------- CSV ----------

function toCsv(headers, rows) {
  const q = (v) => {
    const s = v === null || v === undefined ? '' : String(escapeCell(v))
    return /[",\r\n;]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s
  }
  const lines = [headers.join(','), ...rows.map((r) => headers.map((h) => q(r[h])).join(','))]
  return '\ufeff' + lines.join('\r\n') // BOM để Excel đọc đúng tiếng Việt / emoji
}

function parseCsv(text) {
  const src = text.replace(/^\ufeff/, '')
  const firstLine = src.split(/\r?\n/, 1)[0] || ''
  const delim = !firstLine.includes(',') && firstLine.includes(';') ? ';' : ','
  const rows = []
  let row = []
  let cell = ''
  let inQuotes = false
  for (let i = 0; i < src.length; i++) {
    const c = src[i]
    if (inQuotes) {
      if (c === '"') {
        if (src[i + 1] === '"') {
          cell += '"'
          i++
        } else inQuotes = false
      } else cell += c
    } else if (c === '"') inQuotes = true
    else if (c === delim) {
      row.push(cell)
      cell = ''
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && src[i + 1] === '\n') i++
      row.push(cell)
      rows.push(row)
      row = []
      cell = ''
    } else cell += c
  }
  if (cell !== '' || row.length) {
    row.push(cell)
    rows.push(row)
  }
  return rows
}

// Bảng (dòng đầu là tiêu đề) → mảng object, khóa tiêu đề viết thường.
function tableToObjects(table) {
  const nonEmpty = table.filter((r) => r.some((c) => String(c ?? '').trim() !== ''))
  if (nonEmpty.length < 2) return []
  const headers = nonEmpty[0].map((h) => String(h ?? '').trim().toLowerCase())
  return nonEmpty.slice(1).map((r) => {
    const o = {}
    headers.forEach((h, i) => {
      if (h) o[h] = unescapeCell(r[i] ?? '')
    })
    return o
  })
}

// ---------- Xuất ----------

// all = { entries, activities, moods } (mỗi mục là mảng dòng phẳng). Trả { blob, ext }.
export function buildExportBlob(format, all) {
  if (format === 'json') {
    const payload = { app: 'moody', dataset: 'all', version: 1, exportedAt: new Date().toISOString(), data: all }
    return { blob: new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }), ext: 'json' }
  }
  const rows = NAMES.flatMap((name) => (all[name] || []).map((r) => ({ ...r, type: TYPE_OF[name] })))
  return { blob: new Blob([toCsv(CSV_HEADERS, rows)], { type: 'text/csv;charset=utf-8' }), ext: 'csv' }
}

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

// ---------- Nhập ----------

export function formatOfFile(file) {
  const ext = file.name.split('.').pop().toLowerCase()
  return IMPORT_EXTS.includes(ext) ? ext : null
}

const isObj = (x) => x && typeof x === 'object' && !Array.isArray(x)
const cleanList = (l) => (Array.isArray(l) ? l.filter(isObj) : null)

// Đoán một bảng CSV cũ (không có cột `type`) thuộc mục nào dựa vào tên cột.
function guessDataset(row) {
  if ('mood' in row && 'date' in row) return 'entries'
  if ('key' in row) return 'moods'
  if ('label' in row) return 'activities'
  return null
}

// Đọc file → { entries?, activities?, moods? } (mảng object thô, chưa kiểm tra nội dung).
// Lỗi: 'format' (sai định dạng / quá lớn xử lý riêng 'size'), 'invalid' (không có dữ liệu hợp lệ), 'read' (không đọc được).
export async function parseImportFile(file) {
  const format = formatOfFile(file)
  if (!format) throw new Error('format')
  if (file.size > MAX_IMPORT_BYTES) throw new Error('size')
  const out = {}
  try {
    const text = await file.text()
    if (format === 'json') {
      const json = JSON.parse(text)
      if (Array.isArray(json)) out.entries = cleanList(json)
      else if (isObj(json?.data) && !Array.isArray(json.data)) {
        for (const n of NAMES) if (cleanList(json.data[n])) out[n] = cleanList(json.data[n])
      } else if (NAMES.includes(json?.dataset)) out[json.dataset] = cleanList(json.data)
    } else {
      const rows = tableToObjects(parseCsv(text))
      for (const r of rows) {
        const name = NAME_OF[String(r.type || '').toLowerCase()] || (rows[0] && !('type' in rows[0]) ? guessDataset(rows[0]) : null)
        if (name) (out[name] ||= []).push(r)
      }
    }
  } catch {
    throw new Error('read')
  }
  const found = NAMES.filter((n) => Array.isArray(out[n]) && out[n].length)
  if (found.length === 0) throw new Error('invalid')
  return Object.fromEntries(found.map((n) => [n, out[n]]))
}

const str = (v) => (v === null || v === undefined ? '' : String(v).trim())

function splitList(v) {
  if (Array.isArray(v)) return v.map(str).filter(Boolean)
  return str(v)
    .split(/[;|]/)
    .map((s) => s.trim())
    .filter(Boolean)
}

function toIsoDate(v) {
  const s = str(v)
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (!m) return null
  const d = new Date(`${m[1]}-${m[2]}-${m[3]}T00:00:00`)
  return Number.isNaN(d.getTime()) || d.getMonth() + 1 !== Number(m[2]) ? null : `${m[1]}-${m[2]}-${m[3]}`
}

function toIsoTime(v, date) {
  const raw = str(v)
  const d = raw ? new Date(raw) : null
  if (d && !Number.isNaN(d.getTime())) return d.toISOString()
  return new Date(`${date}T12:00:00`).toISOString()
}

// Kiểm tra + chuẩn hóa bản ghi check-in. Trả { items, skipped }.
export function normalizeEntries(raw, { moods, activities }) {
  const moodByKey = Object.fromEntries(moods.map((m) => [m.key, m]))
  const actById = Object.fromEntries(activities.map((a) => [a.id, a]))
  const actByLabel = Object.fromEntries(activities.map((a) => [a.label.toLowerCase(), a]))
  const items = []
  let skipped = 0
  for (const r of raw) {
    const mood = str(r.mood).toLowerCase()
    const date = toIsoDate(r.date) || toIsoDate(r.time)
    if (!moodByKey[mood] || !date) {
      skipped++
      continue
    }
    const refs = splitList(r.activities).length ? splitList(r.activities) : splitList(r.activity_labels)
    const ids = []
    for (const ref of refs) {
      const a = actById[ref] || actByLabel[ref.toLowerCase()]
      if (a && !ids.includes(a.id)) ids.push(a.id)
    }
    items.push({
      id: str(r.id) || null,
      entry: {
        date,
        time: toIsoTime(r.time, date),
        mood,
        score: moodByKey[mood].score,
        activities: ids,
        note: str(r.note).slice(0, 2000),
      },
    })
  }
  return { items, skipped }
}

export function normalizeActivities(raw, defaultIds) {
  const items = []
  let skipped = 0
  for (const r of raw) {
    const label = str(r.label)
    if (!label) {
      skipped++
      continue
    }
    const id = str(r.id)
    items.push({
      id: id || null,
      isDefault: defaultIds.includes(id),
      emoji: str(r.emoji) || '🙂',
      label: label.slice(0, 60),
    })
  }
  return { items, skipped }
}

export function normalizeMoods(raw, moodKeys) {
  const items = []
  let skipped = 0
  for (const r of raw) {
    const key = str(r.key).toLowerCase()
    const label = str(r.label)
    const emoji = str(r.emoji)
    if (!moodKeys.includes(key) || (!label && !emoji)) {
      skipped++
      continue
    }
    const patch = {}
    if (emoji) patch.emoji = emoji
    if (label) patch.label = label.slice(0, 60)
    items.push({ key, patch })
  }
  return { items, skipped }
}
