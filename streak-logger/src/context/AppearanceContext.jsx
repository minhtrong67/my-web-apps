import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'

const AppearanceContext = createContext(null)

const SIZE_KEY = 'streak-logger:fontSize'

/** 3 mức cỡ chữ, áp dụng lên font-size gốc nên toàn bộ giao diện (đơn vị rem) co giãn theo. */
// eslint-disable-next-line react-refresh/only-export-components
export const FONT_SIZES = {
  sm: { px: '15px' },
  md: { px: '16px' },
  lg: { px: '18px' },
}

export const DEFAULT_FONT_SIZE = 'md'

const readStored = (key) => {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

/** Cỡ chữ của ứng dụng. Phông chữ luôn là phông mặc định của thiết bị. */
export function AppearanceProvider({ children }) {
  const [fontSize, setFontSizeState] = useState(() => {
    const saved = readStored(SIZE_KEY)
    return saved in FONT_SIZES ? saved : DEFAULT_FONT_SIZE
  })

  useEffect(() => {
    document.documentElement.style.fontSize = (FONT_SIZES[fontSize] || FONT_SIZES[DEFAULT_FONT_SIZE]).px
  }, [fontSize])

  const setFontSize = useCallback((value) => {
    try {
      localStorage.setItem(SIZE_KEY, value)
    } catch {
      /* bỏ qua */
    }
    setFontSizeState(value)
  }, [])

  const value = useMemo(() => ({ fontSize, setFontSize }), [fontSize, setFontSize])
  return <AppearanceContext.Provider value={value}>{children}</AppearanceContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAppearance() {
  const ctx = useContext(AppearanceContext)
  if (!ctx) throw new Error('useAppearance must be used within AppearanceProvider')
  return ctx
}
