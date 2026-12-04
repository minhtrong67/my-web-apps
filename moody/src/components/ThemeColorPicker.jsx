import { useEffect, useId, useState } from 'react'
import { Check, ChevronDown, Sparkles } from './icons'
import { PALETTES } from '../lib/palettes'
import { AUTO_THEME_COLOR, getAutoPalette, getStoredThemeColor, setThemeColor } from '../lib/theme'
import { useIsDark } from '../hooks/useIsDark'
import { useI18n } from '../i18n'

// Chọn màu chủ đề (Material 3 Expressive). Dạng accordion: dòng tiêu đề luôn hiện màu đang dùng, bấm để mở lưới màu.
//  • "Tự động": lấy màu nhấn của thiết bị rồi sinh bảng màu từ đó.
//  • 19 màu dựng sẵn: ô đang chọn biến hình từ tròn sang bo vuông và hiện dấu ✓.
function Swatch({ c, className = 'w-10 h-10' }) {
  return (
    <span className={`relative rounded-full overflow-hidden shrink-0 ${className}`}>
      <span className="absolute inset-0" style={{ background: c.primary }} />
      <span className="absolute left-0 right-1/2 top-1/2 bottom-0" style={{ background: c['secondary-container'] }} />
      <span className="absolute left-1/2 right-0 top-1/2 bottom-0" style={{ background: c['tertiary-container'] }} />
    </span>
  )
}

export default function ThemeColorPicker() {
  const { t } = useI18n()
  const isDark = useIsDark()
  const [active, setActive] = useState(getStoredThemeColor)
  const [autoPal, setAutoPal] = useState(getAutoPalette)
  const [autoFailed, setAutoFailed] = useState(false)
  const [open, setOpen] = useState(false)
  const panelId = useId()
  const mode = (p) => (isDark ? p.dark : p.light)

  // Màu thiết bị có thể đổi khi app đang mở → cập nhật ô xem trước.
  useEffect(() => {
    const sync = () => setAutoPal(getAutoPalette())
    window.addEventListener('themechange', sync)
    return () => window.removeEventListener('themechange', sync)
  }, [])

  const isAuto = active === AUTO_THEME_COLOR
  const preview = isAuto ? autoPal || PALETTES.find((p) => p.id === 'teal') : PALETTES.find((p) => p.id === active) || PALETTES[0]
  const currentName = isAuto ? t('themeColor.auto') : t(`themeColor.${active}`)

  async function pick(id) {
    setActive(id)
    const { ok } = await setThemeColor(id)
    if (id === AUTO_THEME_COLOR) {
      setAutoFailed(!ok)
      setAutoPal(getAutoPalette())
    }
  }

  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((v) => !v)}
        className="state w-full flex items-center gap-4 px-4 min-h-16 py-2 text-left"
      >
        <Swatch c={mode(preview)} />
        <span className="flex-1 min-w-0">
          <span className="t-body-large block truncate">{t('settings.themeColor')}</span>
          <span className="t-body-medium text-on-surface-variant block truncate">{currentName}</span>
        </span>
        <ChevronDown size={24} className={`text-on-surface-variant shrink-0 transition-transform duration-300 ease-emphasized ${open ? 'rotate-180' : ''}`} />
      </button>

      <div
        id={panelId}
        className="grid transition-[grid-template-rows] duration-300 ease-emphasized"
        style={{ gridTemplateRows: open ? '1fr' : '0fr' }}
        inert={open ? undefined : ''}
      >
        <div className="overflow-hidden min-h-0">
          <div className={`px-4 pb-4 pt-1 transition-opacity duration-200 ${open ? 'opacity-100' : 'opacity-0'}`}>
            <button
              type="button"
              role="radio"
              aria-checked={isAuto}
              onClick={() => pick(AUTO_THEME_COLOR)}
              className={`state w-full flex items-center gap-3 p-3 mb-4 text-left rounded-lg transition-[background-color,border-radius] duration-300 ease-spring-fast ${
                isAuto ? 'bg-secondary-container text-on-secondary-container' : 'bg-surface-container-high'
              }`}
            >
              {autoPal ? (
                <Swatch c={mode(autoPal)} className="w-10 h-10" />
              ) : (
                <span className="w-10 h-10 rounded-full bg-surface-container-highest flex items-center justify-center shrink-0 text-brand">
                  <Sparkles size={20} />
                </span>
              )}
              <span className="flex-1 min-w-0">
                <span className="t-title-small block">{t('themeColor.auto')}</span>
                <span className="t-body-small block opacity-80">
                  {isAuto && autoFailed ? t('settings.themeColorAutoNone') : t('settings.themeColorAutoHint')}
                </span>
              </span>
              {isAuto && <Check size={20} strokeWidth={2.5} className="shrink-0" />}
            </button>

            {/* 19 màu = 5 + 5 + 5 + 4: flex-wrap + justify-center để hàng cuối nằm giữa, lưới luôn cân đối. */}
            <div role="radiogroup" aria-label={t('settings.themeColor')} className="flex flex-wrap justify-center gap-y-4">
              {PALETTES.map((p) => {
                const c = mode(p)
                const selected = active === p.id
                return (
                  <div key={p.id} className="basis-1/5 flex flex-col items-center gap-1.5 min-w-0 px-0.5">
                    <button
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      aria-label={t(`themeColor.${p.id}`)}
                      onClick={() => pick(p.id)}
                      className="relative w-12 h-12 overflow-hidden transition-[border-radius,transform,box-shadow] duration-500 ease-spring-fast active:scale-90"
                      style={{
                        borderRadius: selected ? '32%' : '50%',
                        boxShadow: selected ? `0 0 0 3px var(--c-surface-container), 0 0 0 5px ${c.primary}` : 'none'
                      }}
                    >
                      <span className="absolute inset-0" style={{ background: c.primary }} />
                      <span className="absolute left-0 right-1/2 top-1/2 bottom-0" style={{ background: c['secondary-container'] }} />
                      <span className="absolute left-1/2 right-0 top-1/2 bottom-0" style={{ background: c['tertiary-container'] }} />
                      {selected && (
                        <span className="absolute inset-0 flex items-center justify-center" style={{ color: c['on-primary'] }}>
                          <Check size={22} strokeWidth={3} />
                        </span>
                      )}
                    </button>
                    <span className={`t-label-small text-center leading-tight text-balance ${selected ? 'text-on-surface' : 'text-on-surface-variant'}`}>
                      {t(`themeColor.${p.id}`)}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
