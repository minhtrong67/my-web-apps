import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { LANG_PREFS, LANG_STORAGE_KEY, readStoredLangPref, resolveLang, setCurrentLang, translate } from '../i18n'

const LangContext = createContext(null)

/**
 * Cung cấp ngôn ngữ đang dùng (`lang`: vi hoặc en), tùy chọn người dùng đã chọn
 * (`pref`: en, vi hoặc system) và hàm `t('khóa.con', { biến: giá trị })`.
 * Tùy chọn được lưu trên thiết bị, đồng bộ với kho ngôn ngữ dùng chung của các
 * hàm tiện ích và cập nhật thuộc tính `lang` của thẻ <html>. Ở chế độ Hệ thống,
 * ứng dụng tự đổi theo khi ngôn ngữ của thiết bị đổi.
 */
export function LangProvider({ children }) {
  const [pref, setPrefState] = useState(readStoredLangPref)
  const [lang, setLangState] = useState(() => resolveLang(readStoredLangPref()))

  useEffect(() => {
    const next = resolveLang(pref)
    setCurrentLang(next)
    setLangState(next)
    document.documentElement.lang = next
  }, [pref])

  useEffect(() => {
    if (pref !== 'system') return undefined
    const onChange = () => {
      const next = resolveLang('system')
      setCurrentLang(next)
      setLangState(next)
      document.documentElement.lang = next
    }
    window.addEventListener('languagechange', onChange)
    return () => window.removeEventListener('languagechange', onChange)
  }, [pref])

  const setPref = useCallback((next) => {
    if (!LANG_PREFS.includes(next)) return
    // Cập nhật kho dùng chung ngay để các hàm thuần JS dùng đúng ngôn ngữ ở lần render tới.
    setCurrentLang(resolveLang(next))
    try {
      localStorage.setItem(LANG_STORAGE_KEY, next)
    } catch {
      /* bỏ qua */
    }
    setPrefState(next)
  }, [])

  // `t` đổi danh tính khi ngôn ngữ đổi để các useMemo phụ thuộc vào `t` tính lại.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const t = useCallback((path, vars) => translate(path, vars), [lang])

  const value = useMemo(() => ({ lang, pref, setPref, t }), [lang, pref, setPref, t])
  return <LangContext.Provider value={value}>{children}</LangContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useLang() {
  const ctx = useContext(LangContext)
  if (!ctx) throw new Error('useLang must be used within LangProvider')
  return ctx
}
