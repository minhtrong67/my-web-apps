import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Sun, Moon, Monitor, Smartphone, Download, Upload, LogOut, ChevronRight, Sparkles, Loader2 } from '../components/icons'
import SegmentedButton from '../components/SegmentedButton'
import TextField from '../components/TextField'
import LogoutConfirm from '../components/LogoutConfirm'
import ThemeColorPicker from '../components/ThemeColorPicker'
import { todayISO } from '../lib/dateUtils'
import { START_PAGES, getStartPage, setStartPage } from '../lib/startPage'
import {
  FORMATS,
  IMPORT_EXTS,
  buildExportBlob,
  downloadBlob,
  entriesToRows,
  activitiesToRows,
  moodsToRows,
  parseImportFile,
  normalizeEntries,
  normalizeActivities,
  normalizeMoods,
} from '../lib/dataTransfer'
import { DEFAULT_ACTIVITIES } from '../lib/moodConfig'
import { useToast } from '../context/ToastContext'
import { useSessionState } from '../hooks/useSessionState'
import { useActivities } from '../hooks/useActivities'
import { useMoods } from '../hooks/useMoods'
import { useAuth } from '../context/AuthContext'
import { useMoodEntries } from '../hooks/useMoodEntries'
import { useInstallPrompt } from '../hooks/useInstallPrompt'
import { useI18n } from '../i18n'
import { getStoredTheme, getStoredFontScale, setTheme, setFontScale } from '../lib/theme'

const FONT_SIZES = ['0.9', '1', '1.15']

export default function Settings() {
  const { user } = useAuth()
  const [logoutOpen, setLogoutOpen] = useState(false)
  const { entries, importEntries } = useMoodEntries()
  const { activities, importActivities } = useActivities()
  const { moods, importMoods } = useMoods()
  const { showToast } = useToast()
  const { canInstall, installed, promptInstall } = useInstallPrompt()
  const { t, langPref, setLang } = useI18n()
  const [theme, setThemeState] = useState(getStoredTheme())
  const [fontScale, setFontScaleState] = useState(getStoredFontScale())
  const [startPage, setStartPageState] = useState(getStartPage())
  const [format, setFormat] = useSessionState('settings.format', 'json')
  const [busy, setBusy] = useState(null) // 'export' | 'import'
  const fileRef = useRef(null)

  const activityById = Object.fromEntries(activities.map((a) => [a.id, a]))

  async function exportAll() {
    if (!entries.length && !activities.length) return showToast(t('settings.exportEmpty'), { type: 'info' })
    setBusy('export')
    try {
      const all = { entries: entriesToRows(entries, activityById), activities: activitiesToRows(activities), moods: moodsToRows(moods) }
      const { blob, ext } = buildExportBlob(format, all)
      downloadBlob(blob, `moody-${todayISO()}.${ext}`)
      showToast(t('settings.exported'), { type: 'success' })
    } catch {
      showToast(t('settings.exportFailed'), { type: 'error' })
    } finally {
      setBusy(null)
    }
  }

  // Nhập theo thứ tự hoạt động → tâm trạng → check-in (check-in tham chiếu hoạt động nên nhập sau cùng).
  async function importParsed(parsed) {
    // Số liệu báo cho người dùng tính theo check-in (nếu file có); hoạt động / tâm trạng chỉ được gộp lặng lẽ.
    const total = { added: 0, updated: 0, skipped: 0 }
    const merge = (r, skipped, count = true) => {
      if (count) {
        total.added += r?.added ?? 0
        total.updated += r?.updated ?? 0
      }
      total.skipped += skipped
    }
    const countOthers = !parsed.entries
    let knownActivities = activities
    if (parsed.activities) {
      const n = normalizeActivities(parsed.activities, DEFAULT_ACTIVITIES.map((a) => a.id))
      if (n.items.length) {
        merge(await importActivities(n.items), n.skipped, countOthers)
        const extra = n.items
          .filter((i) => i.id && !activities.some((a) => a.id === i.id))
          .map((i) => ({ id: i.id, label: i.label, emoji: i.emoji }))
        knownActivities = [...activities, ...extra]
      } else total.skipped += n.skipped
    }
    if (parsed.moods) {
      const n = normalizeMoods(parsed.moods, moods.map((m) => m.key))
      if (n.items.length) merge(await importMoods(n.items), n.skipped, countOthers)
      else total.skipped += n.skipped
    }
    if (parsed.entries) {
      const n = normalizeEntries(parsed.entries, { moods, activities: knownActivities })
      if (n.items.length) merge(await importEntries(n.items), n.skipped)
      else total.skipped += n.skipped
    }
    return total
  }

  async function onFileChosen(e) {
    const file = e.target.files?.[0]
    e.target.value = '' // cho phép chọn lại cùng một file
    if (!file) return
    setBusy('import')
    try {
      const parsed = await parseImportFile(file)
      let total
      try {
        total = await importParsed(parsed)
      } catch {
        return showToast(t('settings.importErr.write'), { type: 'error' })
      }
      if (total.added + total.updated === 0) return showToast(t('settings.importNothing'), { type: 'info' })
      showToast(t(total.skipped ? 'settings.importDoneSkipped' : 'settings.importDone', { n: total.added + total.updated, skipped: total.skipped }), { type: total.skipped ? 'warning' : 'success' })
    } catch (err) {
      const known = ['format', 'size', 'invalid'].includes(err?.message) ? err.message : 'read'
      showToast(t(`settings.importErr.${known}`), { type: 'error' })
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="page page-narrow page-enter pt-2 pb-4">
      <h1 className="sr-only">{t('settings.title')}</h1>
      <LogoutConfirm open={logoutOpen} onClose={() => setLogoutOpen(false)} />

      {user && (
        <Group>
          <div className="flex items-center gap-4 p-4">
            {user.photoURL && (
              <img src={user.photoURL} alt="" width="48" height="48" className="w-12 h-12 rounded-full shrink-0" referrerPolicy="no-referrer" />
            )}
            <div className="flex-1 min-w-0">
              <p className="t-title-medium truncate">{user.displayName}</p>
              <p className="t-body-medium text-on-surface-variant truncate">{user.email}</p>
            </div>
            <button onClick={() => setLogoutOpen(true)} className="btn btn-text-error state shrink-0">
              <LogOut size={18} /> {t('common.logout')}
            </button>
          </div>
        </Group>
      )}

      {canInstall && !installed && (
        <div className="mb-6 bg-primary-container text-on-primary-container rounded-xl p-4 flex items-center gap-4">
          <span className="w-12 h-12 rounded-full bg-surface/60 flex items-center justify-center shrink-0">
            <Smartphone size={24} />
          </span>
          <div className="flex-1 min-w-0">
            <p className="t-title-medium">{t('settings.install')}</p>
            <p className="t-body-medium opacity-80">{t('settings.installText')}</p>
          </div>
          <button onClick={promptInstall} className="btn btn-filled state shrink-0">
            {t('settings.installBtn')}
          </button>
        </div>
      )}

      <Group title={t('settings.appearance')}>
        <Row title={t('settings.mode')}>
          <SegmentedButton
            value={theme}
            onChange={(v) => {
              setThemeState(v)
              setTheme(v)
            }}
            options={[
              { key: 'light', label: t('theme.lightShort'), icon: Sun },
              { key: 'dark', label: t('theme.darkShort'), icon: Moon },
              { key: 'system', label: t('theme.systemShort'), icon: Monitor },
            ]}
          />
        </Row>
        <ThemeColorPicker />
        <Row title={t('settings.fontSize')}>
          <SegmentedButton
            value={fontScale}
            onChange={(v) => {
              setFontScaleState(v)
              setFontScale(v)
            }}
            options={FONT_SIZES.map((k) => ({ key: k, label: t(`settings.font.${k}`) }))}
          />
        </Row>
      </Group>

      <Group title={t('settings.general')}>
        <Row title={t('settings.language')}>
          <SegmentedButton
            value={langPref}
            onChange={setLang}
            options={[
              { key: 'en', label: 'English' },
              { key: 'vi', label: 'Tiếng Việt' },
              { key: 'auto', label: t('theme.systemShort') },
            ]}
          />
        </Row>
        <Row title={t('settings.startPage')}>
          <TextField
            as="select"
            label={t('settings.startPage')}
            hideLabel
            value={startPage}
            onChange={(e) => {
              setStartPageState(e.target.value)
              setStartPage(e.target.value)
            }}
          >
            {START_PAGES.map((p) => (
              <option key={p.path} value={p.path}>{t(p.key)}</option>
            ))}
          </TextField>
        </Row>
      </Group>

      <Group title={t('settings.data')}>
        <input ref={fileRef} type="file" accept={IMPORT_EXTS.map((x) => `.${x}`).join(',')} onChange={onFileChosen} className="hidden" />
        <Row title={t('settings.export')} text={t('settings.exportText')}>
          <div className="flex items-center gap-3">
            <SegmentedButton className="flex-1" value={format} onChange={setFormat} options={FORMATS.map((f) => ({ key: f, label: `.${f}` }))} />
            <button onClick={exportAll} disabled={!!busy} className="btn btn-filled state shrink-0">
              {busy === 'export' ? <Loader2 size={18} /> : <Download size={18} />}
              {t('settings.exportBtn')}
            </button>
          </div>
        </Row>
        <Row title={t('settings.import')} text={t('settings.importText')}>
          <button onClick={() => fileRef.current?.click()} disabled={!!busy} className="btn btn-tonal btn-block state">
            {busy === 'import' ? <Loader2 size={18} /> : <Upload size={18} />}
            {t('settings.importBtn')}
          </button>
        </Row>
      </Group>

      <Group title={t('settings.about')}>
        <Link to="/welcome" className="state flex items-center gap-4 px-4 min-h-16 py-2">
          <span className="w-10 h-10 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center shrink-0">
            <Sparkles size={20} />
          </span>
          <span className="flex-1 min-w-0">
            <span className="block t-body-large">{t('settings.intro')}</span>
            <span className="block t-body-medium text-on-surface-variant">{t('settings.introText')}</span>
          </span>
          <ChevronRight size={24} className="text-on-surface-variant shrink-0" />
        </Link>
        <p className="px-4 py-3 t-body-medium text-on-surface-variant">
          <Credit text={t('settings.credit', { author: '\u0001author\u0001', ai: '\u0001ai\u0001' })} />
        </p>
      </Group>
    </div>
  )
}

// Làm nổi bật tên tác giả (link GitHub) và AI hỗ trợ trong dòng ghi công.
const chip = 'px-1.5 py-0.5 rounded-md bg-secondary-container text-on-secondary-container font-semibold whitespace-nowrap'
function Credit({ text }) {
  return text.split(/(\u0001author\u0001|\u0001ai\u0001)/).map((part, i) => {
    if (part === '\u0001author\u0001')
      return (
        <a key={i} href="https://github.com/minhtrong67" target="_blank" rel="noopener noreferrer" className={`${chip} hover:underline`}>
          minhtrong67
        </a>
      )
    if (part === '\u0001ai\u0001') return <span key={i} className={chip}>Claude Sonnet 5.5</span>
    return part
  })
}

// Nhóm cài đặt: tiêu đề nhỏ + một khối chứa các dòng, ngăn cách bằng đường mảnh.
function Group({ title, children }) {
  return (
    <section className="mb-6">
      {title && <h2 className="t-title-small text-brand mb-2 px-4">{title}</h2>}
      <div className="card-filled overflow-hidden divide-y divide-outline-variant/60">{children}</div>
    </section>
  )
}

// Một dòng cài đặt: tiêu đề (+ mô tả ngắn) và điều khiển nằm bên dưới.
function Row({ title, text, children }) {
  return (
    <div className="px-4 py-3.5">
      <p className="t-body-large">{title}</p>
      {text && <p className="t-body-medium text-on-surface-variant">{text}</p>}
      <div className="mt-3">{children}</div>
    </div>
  )
}
