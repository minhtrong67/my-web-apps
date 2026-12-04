import vi from './vi'
import en from './en'

/**
 * Kho ngôn ngữ dùng chung cho cả React (qua LangContext) lẫn các hàm tiện ích
 * thuần JS (validation, ngày giờ, xuất tệp...). Nhờ vậy mọi chuỗi đều đi qua
 * một nơi duy nhất và không phải truyền `t` qua từng hàm.
 *
 * Người dùng chọn một "tùy chọn" (LANG_PREFS): English, Tiếng Việt hoặc Hệ thống.
 * Tùy chọn Hệ thống được quy về một ngôn ngữ thật (LANGUAGES) theo ngôn ngữ của thiết bị.
 */
export const LANGUAGES = ['vi', 'en']
export const LANG_PREFS = ['en', 'vi', 'system']
export const DEFAULT_LANG_PREF = 'system'
export const LANG_STORAGE_KEY = 'streak-logger:lang'

const dictionaries = { vi, en }

/** Ngôn ngữ của thiết bị: tiếng Việt nếu có trong danh sách ưu tiên của trình duyệt, ngược lại là English. */
export function detectSystemLang() {
  const list = typeof navigator !== 'undefined' ? navigator.languages || [navigator.language] : []
  return list.some((l) => String(l || '').toLowerCase().startsWith('vi')) ? 'vi' : 'en'
}

export const resolveLang = (pref) => (LANGUAGES.includes(pref) ? pref : detectSystemLang())

export function readStoredLangPref() {
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY)
    return LANG_PREFS.includes(saved) ? saved : DEFAULT_LANG_PREF
  } catch {
    return DEFAULT_LANG_PREF
  }
}

let current = resolveLang(readStoredLangPref())

export const getLang = () => current

export function setCurrentLang(lang) {
  if (LANGUAGES.includes(lang)) current = lang
}

function getByPath(obj, path) {
  return path.split('.').reduce((acc, key) => (acc == null ? undefined : acc[key]), obj)
}

/** Tra chuỗi theo khóa `a.b.c` và thay thế các biến dạng {tên}. Thiếu bản dịch thì dùng English rồi tới chính khóa. */
export function translate(path, vars) {
  let str = getByPath(dictionaries[current], path) ?? getByPath(dictionaries.en, path) ?? path
  if (vars && typeof str === 'string') {
    Object.entries(vars).forEach(([k, v]) => {
      str = str.replaceAll(`{${k}}`, v)
    })
  }
  return str
}

/** Mã locale dùng cho so sánh chuỗi và định dạng số. */
export const getLocale = () => (current === 'vi' ? 'vi' : 'en')
