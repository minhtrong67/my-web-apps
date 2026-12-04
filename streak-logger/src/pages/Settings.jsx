import { useRef, useState } from 'react'
import { Sun, Moon, Monitor, RotateCcw, Download, Upload, Check, Sparkles, ExternalLink, Palette, Languages, Database, Info, User } from 'lucide-react'
import { useLang } from '../context/LangContext'
import { useTheme } from '../context/ThemeContext'
import { useAppearance, FONT_SIZES, DEFAULT_FONT_SIZE } from '../context/AppearanceContext'
import { useToast } from '../context/ToastContext'
import { usePwaInstall } from '../hooks/usePwaInstall'
import { useStreakPosts } from '../hooks/useStreakPosts'
import { useTimeStreak } from '../hooks/useTimeStreak'
import { IMPORT_ACCEPT, analyzeBackup, exportBackup, readBackupFile } from '../utils/backup'
import { AUTO_COLOR, COLOR_OPTIONS, DEFAULT_COLOR, readDeviceAccent, resolveSeedHex } from '../theme/palette'
import { LANG_PREFS } from '../i18n'
import pkg from '../../package.json'
import PageHeader from '../components/ui/PageHeader'
import Button from '../components/ui/Button'
import ConfirmDialog from '../components/ui/ConfirmDialog'
import Segmented from '../components/ui/Segmented'
import BrandMark from '../components/BrandMark'
import ExportMenu from '../components/ExportMenu'
import UserCard from '../components/UserCard'

const AUTHOR_NAME = 'minhtrong67'
const AUTHOR_GITHUB = 'https://github.com/minhtrong67'

/** Thẻ nhóm cài đặt: biểu tượng + tiêu đề, nội dung bên dưới. */
function SettingsCard({ title, icon: Icon, children, delay = 0, className = '' }) {
  return (
    <section
      className={`stagger-item rounded-[var(--radius-card)] bg-[var(--md-surface-container-low)] p-5 sm:p-6 flex flex-col gap-5 ${className}`}
      style={{ '--stagger-delay': `${delay}ms` }}
    >
      <h2 className="flex items-center gap-3 text-lg font-bold tracking-tight text-[var(--md-on-surface)]">
        <span className="flex items-center justify-center w-10 h-10 rounded-[14px] bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)] shrink-0">
          <Icon size={20} />
        </span>
        {title}
      </h2>
      {children}
    </section>
  )
}

/** Một mục cài đặt: nhãn (và giá trị hiện tại, mô tả ngắn) rồi đến điều khiển. */
function Setting({ label, value, hint, children }) {
  return (
    <div className="flex flex-col gap-3">
      <div className="min-w-0">
        <div className="flex items-baseline justify-between gap-3">
          <p className="text-sm font-semibold text-[var(--md-on-surface)]">{label}</p>
          {value && <p className="text-sm text-[var(--md-on-surface-variant)] truncate">{value}</p>}
        </div>
        {hint && <p className="text-xs text-[var(--md-on-surface-variant)] mt-0.5">{hint}</p>}
      </div>
      {children}
    </div>
  )
}

/** Một hàng hành động: tiêu đề + mô tả bên trái, nút bên phải (xuống dòng trên màn hình hẹp). */
function ActionRow({ title, hint, children }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 justify-between">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-[var(--md-on-surface)]">{title}</p>
        <p className="text-xs text-[var(--md-on-surface-variant)] mt-0.5">{hint}</p>
      </div>
      <div className="shrink-0 sm:w-44">{children}</div>
    </div>
  )
}

/** Ô chọn màu chủ đề: vòng tròn màu seed, "biến hình" thành khối bo góc và hiện dấu tích khi được chọn. */
function ColorSwatch({ hex, active, label, onSelect, icon: Icon }) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={active}
      aria-label={label}
      title={label}
      className="group flex items-center justify-center w-11 h-11 justify-self-center rounded-full"
    >
      <span
        style={{ backgroundColor: hex }}
        className={`flex items-center justify-center w-10 h-10 text-white transition-[border-radius,transform,box-shadow] duration-500 ease-[var(--ease-spring)] group-active:scale-90 ${
          active
            ? 'rounded-[14px] ring-2 ring-offset-2 ring-offset-[var(--md-surface-container-low)] ring-[var(--md-on-surface)]'
            : 'rounded-full group-hover:rounded-[14px]'
        }`}
      >
        {active ? <Check size={20} strokeWidth={3} className="anim-pop drop-shadow" /> : Icon && <Icon size={18} className="drop-shadow" />}
      </span>
    </button>
  )
}

export default function Settings() {
  const { t, pref, setPref } = useLang()
  const toast = useToast()
  const { theme, setTheme, colorKey, setColor } = useTheme()
  const { fontSize, setFontSize } = useAppearance()
  const { installed, canPrompt, promptInstall } = usePwaInstall()
  const { items: posts, bulkCreate } = useStreakPosts()
  const { streak, save: saveStreak } = useTimeStreak()
  const [pendingImport, setPendingImport] = useState(null)
  const [reading, setReading] = useState(false)
  const [deviceAccent] = useState(readDeviceAccent)
  const fileRef = useRef(null)


  const modeOptions = [
    { value: 'light', icon: Sun, label: t('theme.light') },
    { value: 'dark', icon: Moon, label: t('theme.dark') },
    { value: 'system', icon: Monitor, label: t('theme.system') },
  ]
  const sizeOptions = Object.keys(FONT_SIZES).map((key) => ({
    value: key,
    label: t(`settings.fontSizeLabels.${key}`),
  }))
  const languageOptions = LANG_PREFS.map((code) => ({ value: code, label: t(`lang.${code}`) }))

  const colorName =
    colorKey === AUTO_COLOR ? t('settings.colorLabels.auto') : t(`settings.colorLabels.${colorKey}`)

  /** Đặt lại giao diện về mặc định. Thay đổi hiện ngay trên màn hình nên không cần toast. */
  const handleReset = () => {
    setTheme('system')
    setColor(DEFAULT_COLOR)
    setFontSize(DEFAULT_FONT_SIZE)
  }

  const handleInstall = () => promptInstall()

  const handleExport = async (format) => {
    if (!posts.length && !streak) {
      toast.warning(t('backup.exportEmpty'))
      return
    }
    try {
      exportBackup(format, { posts, streak })
    } catch {
      toast.error(t('backup.exportError'))
    }
  }

  /** Đọc và kiểm tra tệp trước, rồi hỏi xác nhận kèm số liệu cụ thể. */
  const handleFileChosen = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = '' // cho phép chọn lại cùng một tệp
    if (!file) return
    setReading(true)
    try {
      const analyzed = analyzeBackup(await readBackupFile(file))
      if (!analyzed.posts.length && !analyzed.milestone) {
        toast.error(t('backup.importEmpty'))
        return
      }
      setPendingImport(analyzed)
    } catch {
      toast.error(t('backup.importError'))
    } finally {
      setReading(false)
    }
  }

  const handleImport = async () => {
    const { posts: rows, milestone, invalid } = pendingImport
    try {
      let count = 0
      if (rows.length) {
        const { inserted, updated } = await bulkCreate(rows)
        count = inserted + updated
      }
      if (milestone) await saveStreak(milestone)
      if (invalid > 0) toast.warning(t('backup.importPartial', { count, failed: invalid }))
      else toast.success(rows.length ? t('backup.importSuccess', { count }) : t('backup.importMilestoneOnly'))
    } catch (err) {
      toast.error(t('toast.error'))
      throw err
    }
  }

  const importBody = pendingImport
    ? pendingImport.posts.length && pendingImport.milestone
      ? t('backup.importBodyBoth', { entries: pendingImport.posts.length })
      : pendingImport.posts.length
        ? t('backup.importBodyEntries', { entries: pendingImport.posts.length })
        : t('backup.importBodyMilestone')
    : ''

  return (
    <div>
      <PageHeader title={t('settings.title')} subtitle={t('settings.subtitle')} />

      <div className="grid gap-4 lg:grid-cols-2">
        <SettingsCard title={t('auth.account')} icon={User} delay={0}>
          <UserCard />
        </SettingsCard>

        <SettingsCard title={t('settings.appearance')} icon={Palette} delay={40} className="lg:row-span-2">
          <Setting label={t('settings.mode')}>
            <Segmented ariaLabel={t('settings.mode')} value={theme} onChange={setTheme} options={modeOptions} />
          </Setting>

          <Setting
            label={t('settings.colorTheme')}
            value={colorName}
            hint={colorKey === AUTO_COLOR ? t('settings.colorAutoHint') : undefined}
          >
            <div className="grid grid-cols-[repeat(auto-fill,minmax(2.75rem,1fr))] gap-y-1">
              <ColorSwatch
                icon={Sparkles}
                hex={deviceAccent || resolveSeedHex(DEFAULT_COLOR)}
                label={t('settings.colorLabels.auto')}
                active={colorKey === AUTO_COLOR}
                onSelect={() => setColor(AUTO_COLOR)}
              />
              {COLOR_OPTIONS.map((option) => (
                <ColorSwatch
                  key={option.key}
                  hex={option.hex}
                  label={t(`settings.colorLabels.${option.key}`)}
                  active={colorKey === option.key}
                  onSelect={() => setColor(option.key)}
                />
              ))}
            </div>
          </Setting>

          <Setting label={t('settings.fontSize')}>
            <Segmented ariaLabel={t('settings.fontSize')} value={fontSize} onChange={setFontSize} options={sizeOptions} />
          </Setting>

          <div>
            <Button variant="ghost" size="sm" icon={RotateCcw} onClick={handleReset}>
              {t('settings.restoreDefaults')}
            </Button>
          </div>
        </SettingsCard>

        <SettingsCard title={t('settings.language')} icon={Languages} delay={80}>
          <Segmented ariaLabel={t('settings.language')} value={pref} onChange={setPref} options={languageOptions} />
        </SettingsCard>

        {!installed && (
          <SettingsCard title={t('settings.install')} icon={Download} delay={110}>
            {canPrompt ? (
              <ActionRow title={t('settings.installHint')} hint="">
                <Button icon={Download} onClick={handleInstall} className="w-full">
                  {t('settings.installNow')}
                </Button>
              </ActionRow>
            ) : (
              <p className="text-sm text-[var(--md-on-surface-variant)]">
                {t('settings.installHint')} {t('settings.installManual')}
              </p>
            )}
          </SettingsCard>
        )}

        <SettingsCard title={t('settings.data')} icon={Database} delay={140}>
          <p className="-mt-2 text-sm text-[var(--md-on-surface-variant)]">{t('settings.dataHint')}</p>
          <ActionRow title={t('settings.exportAll')} hint={t('settings.exportAllHint')}>
            <ExportMenu variant="primary" label={t('common.export')} formats={['json', 'csv']} onExport={handleExport} />
          </ActionRow>
          <div className="h-px bg-[var(--md-outline-variant)]" />
          <ActionRow title={t('settings.importData')} hint={t('settings.importHint')}>
            <Button variant="tonal" icon={Upload} loading={reading} onClick={() => fileRef.current?.click()} className="w-full">
              {reading ? t('common.importing') : t('backup.importConfirm')}
            </Button>
            <input ref={fileRef} type="file" accept={IMPORT_ACCEPT} className="hidden" onChange={handleFileChosen} />
          </ActionRow>
        </SettingsCard>

        <SettingsCard title={t('settings.about')} icon={Info} delay={170}>
          <div className="flex items-center gap-4">
            <BrandMark size={56} />
            <div className="min-w-0">
              <p className="text-lg font-bold tracking-tight text-[var(--md-on-surface)]">{t('app.name')}</p>
              <p className="text-sm text-[var(--md-on-surface-variant)]">
                {t('settings.version')} {pkg.version}
              </p>
            </div>
          </div>
          <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2.5 text-sm">
            <dt className="text-[var(--md-on-surface-variant)]">{t('settings.builtBy')}</dt>
            <dd className="font-semibold text-[var(--md-on-surface)] text-right truncate">{AUTHOR_NAME}</dd>
            <dt className="text-[var(--md-on-surface-variant)]">{t('settings.aiAssistant')}</dt>
            <dd className="font-semibold text-[var(--md-on-surface)] text-right truncate">{t('settings.aiName')}</dd>
          </dl>
          <Button as="a" href={AUTHOR_GITHUB} target="_blank" rel="noopener noreferrer" variant="tonal" icon={ExternalLink} className="w-full sm:w-fit">
            {t('settings.github')}
          </Button>
        </SettingsCard>
      </div>

      <ConfirmDialog
        open={!!pendingImport}
        onClose={() => setPendingImport(null)}
        onConfirm={handleImport}
        title={t('backup.importTitle')}
        body={importBody}
        confirmLabel={t('backup.importConfirm')}
        confirmIcon={Upload}
        tone="primary"
      />
    </div>
  )
}
