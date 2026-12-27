import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Maximize2, Minimize2, RotateCw, Volume2, VolumeX, X } from 'lucide-react'
import { ConfettiOverlay } from './components/ConfettiOverlay'
import { CustomizeModal } from './components/CustomizeModal'
import { EntryPanel } from './components/EntryPanel'
import { Header } from './components/Header'
import { PresetsModal } from './components/PresetsModal'
import { SavedWheelsModal } from './components/SavedWheelsModal'
import { ShareModal } from './components/ShareModal'
import { Toast } from './components/Toast'
import { WheelCanvas, type ComputedSlice, type WheelCanvasHandle } from './components/WheelCanvas'
import { WinnerModal } from './components/WinnerModal'
import { t } from './constants/i18n'
import { getPaletteById } from './constants/palettes'
import type {
  Language,
  LanguageMode,
  SavedWheel,
  SpinResult,
  SpinSettings,
  ThemeMode,
  WheelEntry,
  WheelPreset,
} from './types/wheel'
import { wheelAudio } from './utils/audio'
import { uid } from './utils/color'
import { decodeShareFromHash, downloadTextFile, exportResultsCsv } from './utils/share'
import {
  createDefaultSettings,
  createDefaultWheel,
  createEntriesFromStrings,
  loadActiveWheelId,
  loadLanguageMode,
  loadSavedWheels,
  loadTheme,
  persistActiveWheelId,
  persistLanguageMode,
  persistTheme,
  persistWheels,
  resolveLanguage,
  resolveSystemLanguage,
} from './utils/storage'

export default function App() {
  const [langMode, setLangMode] = useState<LanguageMode>(() => loadLanguageMode())
  const [systemLang, setSystemLang] = useState<Language>(() => resolveSystemLanguage())
  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme())
  const [systemDark, setSystemDark] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.matchMedia('(prefers-color-scheme: dark)').matches : false
  )
  const lang: Language = langMode === 'system' ? systemLang : langMode
  const isDarkActive = theme === 'dark' || (theme === 'system' && systemDark)
  const dict = t(lang)

  // Load saved wheels & check URL hash share link once at boot
  const [wheels, setWheels] = useState<SavedWheel[]>(() => {
    const bootLang = resolveLanguage(loadLanguageMode())
    const existing = loadSavedWheels(bootLang)
    const shared = decodeShareFromHash()
    if (shared) {
      const sharedWheel: SavedWheel = {
        id: uid('wheel'),
        title: shared.t || t(bootLang).brand,
        entries: shared.e.map(([text, weight, color]) => ({
          id: uid('item'),
          text,
          weight: typeof weight === 'number' && weight > 0 ? weight : 1,
          enabled: true,
          color: color || undefined,
        })),
        settings: {
          ...createDefaultSettings(bootLang),
          paletteId: shared.p || 'editorial',
          ...(shared.c && shared.c.length >= 2 ? { customColors: shared.c } : {}),
          ...(shared.ct ? { centerText: shared.ct } : {}),
          ...(typeof shared.d === 'number' ? { spinDuration: Math.max(2, Math.min(20, shared.d)) } : {}),
          ...(shared.wm ? { winnerMessage: shared.wm } : {}),
        },
        results: [],
        updatedAt: Date.now(),
      }
      return [sharedWheel, ...existing]
    }
    return existing
  })

  const [activeWheelId, setActiveWheelId] = useState<string>(() => {
    const hasShare = Boolean(decodeShareFromHash())
    if (hasShare) return wheels[0].id
    const stored = loadActiveWheelId()
    if (stored && wheels.some((w) => w.id === stored)) return stored
    return wheels[0].id
  })

  const activeWheel = useMemo(
    () => wheels.find((w) => w.id === activeWheelId) ?? wheels[0],
    [wheels, activeWheelId]
  )

  // Undo / Redo stacks scoped to active wheel entries
  const [pastEntries, setPastEntries] = useState<WheelEntry[][]>([])
  const [futureEntries, setFutureEntries] = useState<WheelEntry[][]>([])

  // Modals & UI states
  const [isSpinning, setIsSpinning] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [showCustomize, setShowCustomize] = useState(false)
  const [showSaved, setShowSaved] = useState(false)
  const [showShare, setShowShare] = useState(false)
  const [showPresets, setShowPresets] = useState(false)
  const [showClearConfirm, setShowClearConfirm] = useState(false)
  const [winnerState, setWinnerState] = useState<{
    result: SpinResult
    autoRemoved: boolean
    autoHidden: boolean
  } | null>(null)
  const [confettiTrigger, setConfettiTrigger] = useState(0)
  const [toastMessage, setToastMessage] = useState<string | null>(() =>
    decodeShareFromHash() ? t(resolveLanguage(loadLanguageMode())).toastSharedLoaded : null
  )

  const wheelRef = useRef<WheelCanvasHandle | null>(null)
  const toastTimerRef = useRef<number | null>(null)
  const lastVolumeRef = useRef<number>(activeWheel.settings.volume || 0.7)

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg)
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    toastTimerRef.current = window.setTimeout(() => setToastMessage(null), 2400)
  }, [])

  // Clear share hash cleanly after boot and auto-hide initial toast
  useEffect(() => {
    if (decodeShareFromHash()) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search)
      const timer = window.setTimeout(() => setToastMessage(null), 2600)
      return () => window.clearTimeout(timer)
    }
  }, [])

  // Listen for OS theme changes
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  // Listen for browser language changes
  useEffect(() => {
    const onLangChange = () => setSystemLang(resolveSystemLanguage())
    window.addEventListener('languagechange', onLangChange)
    return () => window.removeEventListener('languagechange', onLangChange)
  }, [])

  // Sync resolved theme to documentElement & persist preference
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDarkActive)
    persistTheme(theme)
  }, [theme, isDarkActive])

  // Persist wheels, active id, and language mode
  useEffect(() => {
    persistWheels(wheels)
  }, [wheels])

  useEffect(() => {
    persistActiveWheelId(activeWheelId)
  }, [activeWheelId])

  useEffect(() => {
    persistLanguageMode(langMode)
    document.documentElement.lang = lang
  }, [langMode, lang])

  // Helper to update the active wheel
  const updateActiveWheel = useCallback(
    (updater: (w: SavedWheel) => SavedWheel) => {
      setWheels((prev) =>
        prev.map((w) => (w.id === activeWheelId ? { ...updater(w), updatedAt: Date.now() } : w))
      )
    },
    [activeWheelId]
  )

  // Entries mutation with Undo/Redo snapshot
  const setEntriesWithUndo = useCallback(
    (next: WheelEntry[]) => {
      setPastEntries((p) => [...p.slice(-29), activeWheel.entries])
      setFutureEntries([])
      updateActiveWheel((w) => ({ ...w, entries: next }))
    },
    [activeWheel.entries, updateActiveWheel]
  )

  const handleUndo = useCallback(() => {
    if (pastEntries.length === 0) return
    const previous = pastEntries[pastEntries.length - 1]
    setPastEntries((p) => p.slice(0, -1))
    setFutureEntries((f) => [activeWheel.entries, ...f.slice(0, 29)])
    updateActiveWheel((w) => ({ ...w, entries: previous }))
  }, [pastEntries, activeWheel.entries, updateActiveWheel])

  const handleRedo = useCallback(() => {
    if (futureEntries.length === 0) return
    const next = futureEntries[0]
    setFutureEntries((f) => f.slice(1))
    setPastEntries((p) => [...p.slice(-29), activeWheel.entries])
    updateActiveWheel((w) => ({ ...w, entries: next }))
  }, [futureEntries, activeWheel.entries, updateActiveWheel])

  const updateSettings = useCallback(
    (patch: Partial<SpinSettings>) => {
      updateActiveWheel((w) => ({
        ...w,
        settings: { ...w.settings, ...patch },
      }))
    },
    [updateActiveWheel]
  )

  // Quick Entry Toolbar Operations
  const handleShuffle = useCallback(() => {
    const arr = [...activeWheel.entries]
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[arr[i], arr[j]] = [arr[j], arr[i]]
    }
    setEntriesWithUndo(arr)
    showToast(dict.toastShuffled)
  }, [activeWheel.entries, setEntriesWithUndo, showToast, dict.toastShuffled])

  const handleSortAsc = useCallback(() => {
    const arr = [...activeWheel.entries].sort((a, b) =>
      a.text.localeCompare(b.text, lang === 'vi' ? 'vi' : 'en', { numeric: true })
    )
    setEntriesWithUndo(arr)
    showToast(dict.toastSortedAsc)
  }, [activeWheel.entries, lang, setEntriesWithUndo, showToast, dict.toastSortedAsc])

  const handleSortDesc = useCallback(() => {
    const arr = [...activeWheel.entries].sort((a, b) =>
      b.text.localeCompare(a.text, lang === 'vi' ? 'vi' : 'en', { numeric: true })
    )
    setEntriesWithUndo(arr)
    showToast(dict.toastSortedDesc)
  }, [activeWheel.entries, lang, setEntriesWithUndo, showToast, dict.toastSortedDesc])

  const handleDedupe = useCallback(() => {
    const seen = new Set<string>()
    const kept: WheelEntry[] = []
    for (const e of activeWheel.entries) {
      const key = e.text.trim().toLowerCase()
      if (!seen.has(key)) {
        seen.add(key)
        kept.push(e)
      }
    }
    const removedCount = activeWheel.entries.length - kept.length
    if (removedCount > 0) setEntriesWithUndo(kept)
    showToast(dict.toastDeduped(removedCount))
  }, [activeWheel.entries, setEntriesWithUndo, showToast, dict])

  const handleClearConfirm = () => {
    setEntriesWithUndo([])
    setShowClearConfirm(false)
    showToast(dict.toastCleared)
  }

  const handleImportLines = (lines: string[]) => {
    const newEntries = createEntriesFromStrings(lines)
    setEntriesWithUndo([...activeWheel.entries, ...newEntries])
    showToast(dict.toastImported(newEntries.length))
  }

  // Spin End handler
  const handleSpinEnd = useCallback(
    (winner: ComputedSlice) => {
      setIsSpinning(false)
      const s = activeWheel.settings
      const roundNum = activeWheel.results.length + 1
      const autoRemoved = Boolean(s.autoRemoveWinner && activeWheel.entries.length > 0)
      const autoHidden = Boolean(!autoRemoved && s.autoHideWinner && activeWheel.entries.length > 0)

      const result: SpinResult = {
        id: uid('res'),
        entryId: winner.entry.id,
        text: winner.entry.text,
        color: winner.color,
        probability: winner.probability,
        round: roundNum,
        timestamp: Date.now(),
        removed: autoRemoved || autoHidden,
      }

      updateActiveWheel((w) => {
        let nextEntries = w.entries
        if (autoRemoved) {
          nextEntries = w.entries.filter((e) => e.id !== winner.entry.id)
        } else if (autoHidden) {
          nextEntries = w.entries.map((e) => (e.id === winner.entry.id ? { ...e, enabled: false } : e))
        }
        return {
          ...w,
          entries: nextEntries,
          results: [result, ...w.results],
        }
      })

      if (s.volume > 0 && s.winSound !== 'none') {
        wheelAudio.playWin(s.winSound, s.volume)
      }
      if (s.confetti !== 'none') {
        setConfettiTrigger((c) => c + 1)
      }
      if (s.showWinnerModal) {
        setWinnerState({ result, autoRemoved, autoHidden })
      } else {
        showToast(`${dict.winnerDefaultTitle} ${winner.entry.text}`)
      }
    },
    [activeWheel, updateActiveWheel, showToast, dict.winnerDefaultTitle]
  )

  const handleRemoveWinner = (res: SpinResult) => {
    setEntriesWithUndo(activeWheel.entries.filter((e) => e.id !== res.entryId))
    updateActiveWheel((w) => ({
      ...w,
      results: w.results.map((r) => (r.id === res.id ? { ...r, removed: true } : r)),
    }))
    setWinnerState(null)
  }

  const handleHideWinner = (res: SpinResult) => {
    setEntriesWithUndo(activeWheel.entries.map((e) => (e.id === res.entryId ? { ...e, enabled: false } : e)))
    updateActiveWheel((w) => ({
      ...w,
      results: w.results.map((r) => (r.id === res.id ? { ...r, removed: true } : r)),
    }))
    setWinnerState(null)
  }

  const handleRestoreResult = (res: SpinResult) => {
    const exists = activeWheel.entries.find((e) => e.id === res.entryId)
    if (exists) {
      updateActiveWheel((w) => ({
        ...w,
        entries: w.entries.map((e) => (e.id === res.entryId ? { ...e, enabled: true } : e)),
        results: w.results.map((r) => (r.id === res.id ? { ...r, removed: false } : r)),
      }))
    } else {
      updateActiveWheel((w) => ({
        ...w,
        entries: [...w.entries, { id: res.entryId, text: res.text, weight: 1, enabled: true }],
        results: w.results.map((r) => (r.id === res.id ? { ...r, removed: false } : r)),
      }))
    }
    showToast(dict.toastRestored)
  }

  const handleSpinAgain = () => {
    setWinnerState(null)
    window.setTimeout(() => {
      wheelRef.current?.spin()
    }, 120)
  }

  // Results utilities
  const handleCopyResults = async () => {
    const text = activeWheel.results
      .map((r) => `#${r.round} — ${r.text} (${(r.probability * 100).toFixed(1)}%)`)
      .join('\n')
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      // ignore
    }
    showToast(dict.toastCopied)
  }

  const handleExportCsv = () => {
    const csv = exportResultsCsv(activeWheel.results, lang)
    const slug = activeWheel.title.toLowerCase().replace(/\s+/g, '-') || 'vong-quay'
    downloadTextFile(`${slug}-results.csv`, csv, 'text/csv;charset=utf-8')
    showToast(dict.toastExported)
  }

  // Multi-wheel management
  const handleNewWheel = () => {
    const w = createDefaultWheel(lang)
    w.title = `${dict.brand} ${wheels.length + 1}`
    w.results = []
    setWheels((prev) => [w, ...prev])
    setActiveWheelId(w.id)
    setPastEntries([])
    setFutureEntries([])
    showToast(dict.toastSavedNew)
  }

  const handleSelectPreset = (preset: WheelPreset) => {
    setEntriesWithUndo(createEntriesFromStrings(preset.entries[lang]))
    updateActiveWheel((w) => ({
      ...w,
      title: preset.title[lang],
      settings: {
        ...w.settings,
        paletteId: preset.paletteId,
      },
    }))
    setShowPresets(false)
  }

  const handleDuplicateWheel = (id: string) => {
    const target = wheels.find((w) => w.id === id)
    if (!target) return
    const copy: SavedWheel = {
      ...target,
      id: uid('wheel'),
      title: `${target.title} (${dict.duplicate})`,
      results: [],
      updatedAt: Date.now(),
    }
    setWheels((prev) => [copy, ...prev])
    setActiveWheelId(copy.id)
    showToast(dict.toastDuplicated)
  }

  const handleDeleteWheel = (id: string) => {
    if (wheels.length <= 1) return
    const next = wheels.filter((w) => w.id !== id)
    setWheels(next)
    if (activeWheelId === id) {
      setActiveWheelId(next[0].id)
      setPastEntries([])
      setFutureEntries([])
    }
    showToast(dict.toastWheelDeleted)
  }

  const handleExportJson = () => {
    downloadTextFile('vong-quay-backup.json', JSON.stringify(wheels, null, 2), 'application/json')
    showToast(dict.toastExported)
  }

  const handleImportJson = (file: File) => {
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result))
        const arr = Array.isArray(parsed) ? parsed : [parsed]
        const valid = arr.filter((item) => item && Array.isArray(item.entries))
        if (valid.length === 0) throw new Error('invalid')
        const imported: SavedWheel[] = valid.map((w) => ({
          id: uid('wheel'),
          title: w.title || dict.brand,
          entries: w.entries,
          settings: { ...createDefaultSettings(lang), ...(w.settings || {}) },
          results: Array.isArray(w.results) ? w.results : [],
          updatedAt: Date.now(),
        }))
        setWheels((prev) => [...imported, ...prev])
        setActiveWheelId(imported[0].id)
        showToast(dict.toastImported(imported.length))
      } catch {
        showToast(dict.toastInvalidFile)
      }
    }
    reader.readAsText(file)
  }

  const isMuted = activeWheel.settings.volume <= 0.001

  const handleToggleMute = useCallback(() => {
    if (activeWheel.settings.volume > 0.001) {
      lastVolumeRef.current = activeWheel.settings.volume
      updateSettings({ volume: 0 })
    } else {
      updateSettings({ volume: lastVolumeRef.current || 0.7 })
    }
  }, [activeWheel.settings.volume, updateSettings])

  const handleChangeLangMode = (nextMode: LanguageMode) => {
    const nextResolved: Language = nextMode === 'system' ? systemLang : nextMode
    setLangMode(nextMode)
    // Translate default center button text automatically if unchanged
    if (
      (nextResolved === 'en' && activeWheel.settings.centerText === 'QUAY') ||
      (nextResolved === 'vi' && activeWheel.settings.centerText === 'SPIN')
    ) {
      updateSettings({ centerText: nextResolved === 'en' ? 'SPIN' : 'QUAY' })
    }
  }

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      const isTyping =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.isContentEditable

      if (e.key === 'Escape') {
        if (winnerState) setWinnerState(null)
        else if (showClearConfirm) setShowClearConfirm(false)
        else if (showCustomize) setShowCustomize(false)
        else if (showSaved) setShowSaved(false)
        else if (showShare) setShowShare(false)
        else if (showPresets) setShowPresets(false)
        else if (isFullscreen) setIsFullscreen(false)
        return
      }

      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault()
        wheelRef.current?.spin()
        return
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !isTyping) {
        e.preventDefault()
        if (e.shiftKey) handleRedo()
        else handleUndo()
        return
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y' && !isTyping) {
        e.preventDefault()
        handleRedo()
        return
      }

      if (isTyping || showCustomize || showSaved || showShare || showPresets || showClearConfirm) return

      if (e.code === 'Space') {
        e.preventDefault()
        if (winnerState) {
          handleSpinAgain()
        } else {
          wheelRef.current?.spin()
        }
      } else if (e.key.toLowerCase() === 'f') {
        setIsFullscreen((p) => !p)
      } else if (e.key.toLowerCase() === 'm') {
        handleToggleMute()
      } else if (e.key.toLowerCase() === 's') {
        handleShuffle()
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [
    winnerState,
    showClearConfirm,
    showCustomize,
    showSaved,
    showShare,
    showPresets,
    isFullscreen,
    handleUndo,
    handleRedo,
    handleToggleMute,
    handleShuffle,
  ])

  const paletteColors = useMemo(() => {
    const pal = getPaletteById(activeWheel.settings.paletteId)
    return activeWheel.settings.paletteId === 'custom'
      ? activeWheel.settings.customColors
      : pal.colors
  }, [activeWheel.settings.paletteId, activeWheel.settings.customColors])

  const activeCount = useMemo(
    () => activeWheel.entries.filter((e) => e.enabled && e.text.trim()).length,
    [activeWheel.entries]
  )

  return (
    <div className="relative flex min-h-screen flex-col">
      {/* Confetti celebratory canvas */}
      <ConfettiOverlay
        trigger={confettiTrigger}
        level={activeWheel.settings.confetti}
        paletteColors={paletteColors}
      />

      {/* Normal Mode Header */}
      {!isFullscreen && (
        <Header
          lang={lang}
          langMode={langMode}
          systemLang={systemLang}
          theme={theme}
          isDarkActive={isDarkActive}
          isMuted={isMuted}
          wheelTitle={activeWheel.title}
          savedCount={wheels.length}
          onTitleChange={(title) => updateActiveWheel((w) => ({ ...w, title }))}
          onNewWheel={handleNewWheel}
          onOpenPresets={() => setShowPresets(true)}
          onOpenSaved={() => setShowSaved(true)}
          onOpenCustomize={() => setShowCustomize(true)}
          onOpenShare={() => setShowShare(true)}
          onToggleFullscreen={() => setIsFullscreen(true)}
          onToggleMute={handleToggleMute}
          onChangeLangMode={handleChangeLangMode}
          onChangeTheme={setTheme}
        />
      )}

      {/* Main Content Stage */}
      <main
        className={`relative z-10 mx-auto flex w-full flex-1 flex-col ${
          isFullscreen
            ? 'h-screen max-w-none items-center justify-center p-4 sm:p-8'
            : 'max-w-[1440px] gap-6 px-4 py-5 lg:grid lg:grid-cols-[minmax(0,1fr)_390px] lg:items-center lg:gap-8 lg:px-6 lg:py-6 xl:grid-cols-[minmax(0,1fr)_420px]'
        }`}
      >
        {/* Fullscreen floating bar */}
        {isFullscreen && (
          <div
            className="fixed top-4 right-4 left-4 z-30 flex items-center justify-between gap-3"
          >
            <h1
              className="rounded-2xl border px-4 py-2 text-sm font-extrabold tracking-tight shadow-sm backdrop-blur-md sm:text-base"
              style={{
                backgroundColor: 'color-mix(in srgb, var(--bg-surface) 88%, transparent)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            >
              {activeWheel.title || dict.brand}
            </h1>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleToggleMute}
                className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border shadow-sm backdrop-blur-md transition-colors hover:bg-[var(--bg-surface-hover)]"
                style={{
                  backgroundColor: 'color-mix(in srgb, var(--bg-surface) 88%, transparent)',
                  borderColor: 'var(--border-subtle)',
                  color: isMuted ? 'var(--accent)' : 'var(--text-primary)',
                }}
                title={isMuted ? dict.unmute : dict.mute}
              >
                {isMuted ? <VolumeX className="h-4.5 w-4.5" /> : <Volume2 className="h-4.5 w-4.5" />}
              </button>
              <button
                type="button"
                onClick={() => setIsFullscreen(false)}
                className="inline-flex h-10 items-center gap-2 rounded-2xl border px-4 text-xs font-bold shadow-sm backdrop-blur-md transition-colors hover:bg-[var(--bg-surface-hover)]"
                style={{
                  backgroundColor: 'color-mix(in srgb, var(--bg-surface) 88%, transparent)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              >
                <Minimize2 className="h-4 w-4" />
                <span className="hidden sm:inline">{dict.exitFullscreen}</span>
              </button>
            </div>
          </div>
        )}

        {/* Left Stage: Interactive Wheel */}
        <section className="flex w-full flex-col items-center justify-center">
          {!isFullscreen && (
            <h1 className="sr-only">
              {activeWheel.title} — {dict.brand}
            </h1>
          )}

          <div
            className={`relative flex w-full items-center justify-center ${
              isFullscreen
                ? 'h-[min(82vh,86vw)] max-w-[760px]'
                : 'aspect-square max-h-[600px] max-w-[600px] lg:h-[min(calc(100vh-170px),600px)]'
            }`}
          >
            <WheelCanvas
              ref={wheelRef}
              entries={activeWheel.entries}
              settings={activeWheel.settings}
              lang={lang}
              isFullscreen={isFullscreen}
              onSpinStart={() => setIsSpinning(true)}
              onSpinEnd={handleSpinEnd}
              onRequestPresets={() => setShowPresets(true)}
            />
          </div>

          {/* Primary Spin CTA & Keyboard Hints */}
          <div className="mt-4 flex flex-col items-center gap-3">
            <div className="flex items-center gap-2.5">
              <button
                id="btn-primary-spin"
                type="button"
                disabled={isSpinning || activeCount === 0}
                onClick={() => wheelRef.current?.spin()}
                className="inline-flex items-center gap-2 rounded-2xl px-7 py-3 text-sm font-extrabold tracking-wide text-white uppercase shadow-md transition-all hover:opacity-92 active:scale-[0.97] disabled:opacity-45"
                style={{ backgroundColor: 'var(--accent)' }}
              >
                <RotateCw className={`h-4 w-4 ${isSpinning ? 'animate-spin' : ''}`} />
                {isSpinning ? dict.spinning : dict.spin}
              </button>

              {!isFullscreen && (
                <button
                  type="button"
                  onClick={() => setIsFullscreen(true)}
                  className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border transition-colors hover:bg-[var(--bg-surface-hover)] sm:hidden"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-secondary)',
                  }}
                  aria-label={dict.fullscreen}
                >
                  <Maximize2 className="h-4 w-4" />
                </button>
              )}
            </div>

            {!isFullscreen && (
              <div
                className="hidden flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] sm:flex"
                style={{ color: 'var(--text-muted)' }}
              >
                <span className="inline-flex items-center gap-1.5">
                  <kbd
                    className="rounded-md border px-1.5 py-0.5 font-mono text-[10px] font-semibold"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    Space
                  </kbd>
                  {dict.shortcutSpin}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <kbd
                    className="rounded-md border px-1.5 py-0.5 font-mono text-[10px] font-semibold"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    F
                  </kbd>
                  {dict.shortcutFullscreen}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <kbd
                    className="rounded-md border px-1.5 py-0.5 font-mono text-[10px] font-semibold"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    M
                  </kbd>
                  {dict.shortcutMute}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <kbd
                    className="rounded-md border px-1.5 py-0.5 font-mono text-[10px] font-semibold"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    S
                  </kbd>
                  {dict.shortcutShuffle}
                </span>
              </div>
            )}
          </div>
        </section>

        {/* Right Sidebar: Entries & Results */}
        {!isFullscreen && (
          <EntryPanel
            lang={lang}
            entries={activeWheel.entries}
            results={activeWheel.results}
            paletteId={activeWheel.settings.paletteId}
            customColors={activeWheel.settings.customColors}
            canUndo={pastEntries.length > 0}
            canRedo={futureEntries.length > 0}
            onEntriesChange={setEntriesWithUndo}
            onUndo={handleUndo}
            onRedo={handleRedo}
            onShuffle={handleShuffle}
            onSortAsc={handleSortAsc}
            onSortDesc={handleSortDesc}
            onDedupe={handleDedupe}
            onRequestClear={() => setShowClearConfirm(true)}
            onImportLines={handleImportLines}
            onCopyResults={handleCopyResults}
            onExportCsv={handleExportCsv}
            onClearResults={() => updateActiveWheel((w) => ({ ...w, results: [] }))}
            onRestoreResult={handleRestoreResult}
          />
        )}
      </main>

      {/* Modals */}
      <WinnerModal
        result={winnerState?.result ?? null}
        title={activeWheel.settings.winnerMessage}
        lang={lang}
        autoRemoved={Boolean(winnerState?.autoRemoved)}
        autoHidden={Boolean(winnerState?.autoHidden)}
        canRemove={activeWheel.entries.some((e) => e.id === winnerState?.result.entryId)}
        onClose={() => setWinnerState(null)}
        onRemoveWinner={handleRemoveWinner}
        onHideWinner={handleHideWinner}
        onSpinAgain={handleSpinAgain}
      />

      <CustomizeModal
        open={showCustomize}
        lang={lang}
        langMode={langMode}
        theme={theme}
        isDarkActive={isDarkActive}
        settings={activeWheel.settings}
        onChange={updateSettings}
        onChangeLangMode={handleChangeLangMode}
        onChangeTheme={setTheme}
        onResetDefaults={() => {
          updateActiveWheel((w) => ({ ...w, settings: createDefaultSettings(lang) }))
          showToast(dict.toastResetDefaults)
        }}
        onClose={() => setShowCustomize(false)}
        onToast={showToast}
      />

      <PresetsModal
        open={showPresets}
        lang={lang}
        onSelect={handleSelectPreset}
        onClose={() => setShowPresets(false)}
      />

      <SavedWheelsModal
        open={showSaved}
        lang={lang}
        wheels={wheels}
        activeWheelId={activeWheelId}
        onSelect={(id) => {
          setActiveWheelId(id)
          setPastEntries([])
          setFutureEntries([])
          setShowSaved(false)
        }}
        onCreate={() => {
          handleNewWheel()
          setShowSaved(false)
        }}
        onDuplicate={handleDuplicateWheel}
        onDelete={handleDeleteWheel}
        onExportJson={handleExportJson}
        onImportJson={handleImportJson}
        onClose={() => setShowSaved(false)}
      />

      <ShareModal
        open={showShare}
        lang={lang}
        wheel={activeWheel}
        onClose={() => setShowShare(false)}
        onToast={showToast}
      />

      {/* Clear Confirmation Modal */}
      {showClearConfirm && (
        <div
          className="animate-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
          onClick={() => setShowClearConfirm(false)}
        >
          <div
            className="animate-modal-in w-full max-w-sm rounded-3xl border p-6"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
              boxShadow: 'var(--shadow-lg)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <h3 className="text-base font-extrabold" style={{ color: 'var(--text-primary)' }}>
                {dict.confirmClearTitle}
              </h3>
              <button
                type="button"
                onClick={() => setShowClearConfirm(false)}
                className="inline-flex h-7 w-7 items-center justify-center rounded-full hover:bg-[var(--bg-surface-muted)]"
                style={{ color: 'var(--text-secondary)' }}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-2 text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              {dict.confirmClearDesc}
            </p>
            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowClearConfirm(false)}
                className="rounded-xl border px-4 py-2 text-xs font-bold transition-colors hover:bg-[var(--bg-surface-muted)]"
                style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
              >
                {dict.cancel}
              </button>
              <button
                type="button"
                onClick={handleClearConfirm}
                className="rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-red-700"
              >
                {dict.confirm}
              </button>
            </div>
          </div>
        </div>
      )}

      <Toast message={toastMessage} />
    </div>
  )
}
