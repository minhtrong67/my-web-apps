import { useMemo, useRef, useState } from 'react'
import {
  AlignLeft,
  ArrowDownAZ,
  ArrowUpZA,
  Copy,
  Download,
  Eye,
  EyeOff,
  Filter,
  List,
  Plus,
  Redo2,
  RotateCcw,
  Search,
  Shuffle,
  Trash2,
  Undo2,
  Upload,
} from 'lucide-react'
import { t } from '../constants/i18n'
import { getPaletteById } from '../constants/palettes'
import type { Language, SpinResult, WheelEntry } from '../types/wheel'
import { uid } from '../utils/color'
import { entriesToPlainText, parseEntriesFromText } from '../utils/share'

interface EntryPanelProps {
  lang: Language
  entries: WheelEntry[]
  results: SpinResult[]
  paletteId: string
  customColors: string[]
  canUndo: boolean
  canRedo: boolean
  onEntriesChange: (next: WheelEntry[]) => void
  onUndo: () => void
  onRedo: () => void
  onShuffle: () => void
  onSortAsc: () => void
  onSortDesc: () => void
  onDedupe: () => void
  onRequestClear: () => void
  onImportLines: (lines: string[]) => void
  onCopyResults: () => void
  onExportCsv: () => void
  onClearResults: () => void
  onRestoreResult: (result: SpinResult) => void
}

export function EntryPanel({
  lang,
  entries,
  results,
  paletteId,
  customColors,
  canUndo,
  canRedo,
  onEntriesChange,
  onUndo,
  onRedo,
  onShuffle,
  onSortAsc,
  onSortDesc,
  onDedupe,
  onRequestClear,
  onImportLines,
  onCopyResults,
  onExportCsv,
  onClearResults,
  onRestoreResult,
}: EntryPanelProps) {
  const dict = t(lang)
  const [activeTab, setActiveTab] = useState<'entries' | 'results'>('entries')
  const [editorMode, setEditorMode] = useState<'text' | 'list'>('text')
  const [searchQuery, setSearchQuery] = useState('')
  const [newEntryText, setNewEntryText] = useState('')
  const [sortAscNext, setSortAscNext] = useState(true)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const palette = useMemo(() => getPaletteById(paletteId), [paletteId])
  const activeColors = useMemo(
    () => (paletteId === 'custom' && customColors.length > 0 ? customColors : palette.colors),
    [paletteId, customColors, palette.colors]
  )

  const activeEntries = useMemo(() => entries.filter((e) => e.enabled && e.text.trim()), [entries])
  const totalWeight = useMemo(
    () => activeEntries.reduce((sum, e) => sum + Math.max(0.1, e.weight || 1), 0),
    [activeEntries]
  )

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return entries
    return entries.filter((e) => e.text.toLowerCase().includes(q))
  }, [entries, searchQuery])

  // Sync textarea changes while preserving weights/colors/enabled state for matching lines
  const handleTextareaChange = (raw: string) => {
    const lines = raw.split('\n')
    const pool = new Map<string, WheelEntry[]>()
    for (const entry of entries) {
      const key = entry.text
      const bucket = pool.get(key) ?? []
      bucket.push(entry)
      pool.set(key, bucket)
    }

    const next: WheelEntry[] = []
    for (const line of lines) {
      if (line.trim() === '') continue
      const bucket = pool.get(line)
      if (bucket && bucket.length > 0) {
        next.push(bucket.shift()!)
      } else {
        next.push({
          id: uid('item'),
          text: line,
          weight: 1,
          enabled: true,
        })
      }
    }
    onEntriesChange(next)
  }

  const handleAddSingle = (e: React.FormEvent) => {
    e.preventDefault()
    const clean = newEntryText.trim()
    if (!clean) return
    onEntriesChange([...entries, { id: uid('item'), text: clean, weight: 1, enabled: true }])
    setNewEntryText('')
  }

  const updateEntry = (id: string, patch: Partial<WheelEntry>) => {
    onEntriesChange(entries.map((item) => (item.id === id ? { ...item, ...patch } : item)))
  }

  const duplicateEntry = (idx: number) => {
    const target = entries[idx]
    if (!target) return
    const copy: WheelEntry = { ...target, id: uid('item') }
    const next = [...entries]
    next.splice(idx + 1, 0, copy)
    onEntriesChange(next)
  }

  const removeEntry = (id: string) => {
    onEntriesChange(entries.filter((item) => item.id !== id))
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : ''
      const lines = parseEntriesFromText(text)
      if (lines.length > 0) {
        onImportLines(lines)
      }
    }
    reader.readAsText(file)
    e.target.value = ''
  }

  return (
    <aside
      className="flex h-full min-h-[460px] flex-col overflow-hidden rounded-2xl border lg:max-h-[calc(100vh-104px)]"
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: 'var(--border-subtle)',
        boxShadow: 'var(--shadow-md)',
      }}
    >
      {/* Top Tabs */}
      <div
        className="flex shrink-0 items-center gap-1 border-b p-2"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        <button
          id="tab-entries"
          type="button"
          onClick={() => setActiveTab('entries')}
          className="flex flex-1 items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-bold transition-all"
          style={{
            backgroundColor: activeTab === 'entries' ? 'var(--bg-surface-muted)' : 'transparent',
            color: activeTab === 'entries' ? 'var(--text-primary)' : 'var(--text-secondary)',
          }}
        >
          <span>{dict.tabEntries}</span>
          <span
            className="rounded-md px-1.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums"
            style={{
              backgroundColor: activeTab === 'entries' ? 'var(--bg-surface)' : 'var(--bg-surface-muted)',
              color: 'var(--text-primary)',
            }}
          >
            {activeEntries.length}
          </span>
        </button>

        <button
          id="tab-results"
          type="button"
          onClick={() => setActiveTab('results')}
          className="flex flex-1 items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-bold transition-all"
          style={{
            backgroundColor: activeTab === 'results' ? 'var(--bg-surface-muted)' : 'transparent',
            color: activeTab === 'results' ? 'var(--text-primary)' : 'var(--text-secondary)',
          }}
        >
          <span>{dict.tabResults}</span>
          <span
            className="rounded-md px-1.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums"
            style={{
              backgroundColor: activeTab === 'results' ? 'var(--bg-surface)' : 'var(--bg-surface-muted)',
              color: results.length > 0 ? 'var(--accent)' : 'var(--text-secondary)',
            }}
          >
            {results.length}
          </span>
        </button>
      </div>

      {/* ENTRIES TAB */}
      {activeTab === 'entries' ? (
        <div className="flex min-h-0 flex-1 flex-col">
          {/* Quick Action Toolbar */}
          <div
            className="flex shrink-0 flex-wrap items-center justify-between gap-1.5 border-b px-3 py-2"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <div className="flex items-center gap-1">
              <button
                id="btn-shuffle"
                type="button"
                onClick={onShuffle}
                disabled={entries.length < 2}
                className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-semibold transition-colors hover:bg-[var(--bg-surface-muted)] disabled:opacity-40"
                style={{ color: 'var(--text-primary)' }}
                title={`${dict.shuffle} (S)`}
              >
                <Shuffle className="h-3.5 w-3.5" />
                <span className="hidden xl:inline">{dict.shuffle}</span>
              </button>

              <button
                id="btn-sort"
                type="button"
                onClick={() => {
                  if (sortAscNext) onSortAsc()
                  else onSortDesc()
                  setSortAscNext((p) => !p)
                }}
                disabled={entries.length < 2}
                className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-semibold transition-colors hover:bg-[var(--bg-surface-muted)] disabled:opacity-40"
                style={{ color: 'var(--text-primary)' }}
                title={sortAscNext ? dict.sortAsc : dict.sortDesc}
              >
                {sortAscNext ? <ArrowDownAZ className="h-3.5 w-3.5" /> : <ArrowUpZA className="h-3.5 w-3.5" />}
                <span className="hidden xl:inline">A–Z</span>
              </button>

              <button
                id="btn-dedupe"
                type="button"
                onClick={onDedupe}
                disabled={entries.length < 2}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors hover:bg-[var(--bg-surface-muted)] disabled:opacity-40"
                style={{ color: 'var(--text-secondary)' }}
                title={dict.dedupe}
                aria-label={dict.dedupe}
              >
                <Filter className="h-3.5 w-3.5" />
              </button>

              <button
                id="btn-import-file"
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors hover:bg-[var(--bg-surface-muted)]"
                style={{ color: 'var(--text-secondary)' }}
                title={`${dict.importFile} (.txt / .csv)`}
                aria-label={dict.importFile}
              >
                <Upload className="h-3.5 w-3.5" />
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".txt,.csv,text/plain,text/csv"
                className="hidden"
                onChange={handleFileChange}
              />
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={onUndo}
                disabled={!canUndo}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors hover:bg-[var(--bg-surface-muted)] disabled:opacity-35"
                style={{ color: 'var(--text-secondary)' }}
                title={`${dict.undo} (Ctrl+Z)`}
                aria-label={dict.undo}
              >
                <Undo2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={onRedo}
                disabled={!canRedo}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors hover:bg-[var(--bg-surface-muted)] disabled:opacity-35"
                style={{ color: 'var(--text-secondary)' }}
                title={`${dict.redo} (Ctrl+Y)`}
                aria-label={dict.redo}
              >
                <Redo2 className="h-3.5 w-3.5" />
              </button>
              <button
                id="btn-clear-entries"
                type="button"
                onClick={onRequestClear}
                disabled={entries.length === 0}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors hover:bg-red-500/10 hover:text-red-500 disabled:opacity-35"
                style={{ color: 'var(--text-secondary)' }}
                title={dict.clearAll}
                aria-label={dict.clearAll}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Mode Toggle + Quick Info */}
          <div className="flex shrink-0 items-center justify-between gap-2 px-3 pt-2.5 pb-1.5">
            <div
              className="inline-flex rounded-lg p-0.5"
              style={{ backgroundColor: 'var(--bg-surface-muted)' }}
            >
              <button
                id="btn-mode-text"
                type="button"
                onClick={() => setEditorMode('text')}
                className="inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold transition-all"
                style={{
                  backgroundColor: editorMode === 'text' ? 'var(--bg-surface)' : 'transparent',
                  color: editorMode === 'text' ? 'var(--text-primary)' : 'var(--text-secondary)',
                  boxShadow: editorMode === 'text' ? 'var(--shadow-sm)' : 'none',
                }}
              >
                <AlignLeft className="h-3 w-3" />
                {dict.modeText}
              </button>
              <button
                id="btn-mode-list"
                type="button"
                onClick={() => setEditorMode('list')}
                className="inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold transition-all"
                style={{
                  backgroundColor: editorMode === 'list' ? 'var(--bg-surface)' : 'transparent',
                  color: editorMode === 'list' ? 'var(--text-primary)' : 'var(--text-secondary)',
                  boxShadow: editorMode === 'list' ? 'var(--shadow-sm)' : 'none',
                }}
              >
                <List className="h-3 w-3" />
                {dict.modeDetail}
              </button>
            </div>

            <span className="font-mono text-[11px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
              {activeEntries.length}/{entries.length} {dict.activeCount}
            </span>
          </div>

          {/* Editor Body */}
          {editorMode === 'text' ? (
            <div className="flex min-h-0 flex-1 flex-col p-3 pt-1.5">
              <textarea
                id="textarea-entries"
                value={entriesToPlainText(entries)}
                onChange={(e) => handleTextareaChange(e.target.value)}
                placeholder={dict.textPlaceholder}
                spellCheck={false}
                className="min-h-[280px] w-full flex-1 resize-none rounded-xl border p-3.5 text-sm leading-7 transition-colors focus:border-[var(--accent)] focus:outline-none"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>
          ) : (
            <div className="flex min-h-0 flex-1 flex-col px-3 pt-1 pb-3">
              {/* Search + Add single entry */}
              <form onSubmit={handleAddSingle} className="mb-2 flex gap-1.5">
                <input
                  type="text"
                  value={newEntryText}
                  onChange={(e) => setNewEntryText(e.target.value)}
                  placeholder={dict.addEntryPlaceholder}
                  className="min-w-0 flex-1 rounded-xl border px-3 py-1.5 text-xs focus:border-[var(--accent)] focus:outline-none"
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                />
                <button
                  type="submit"
                  className="inline-flex shrink-0 items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold text-white transition-opacity hover:opacity-90"
                  style={{ backgroundColor: 'var(--accent)' }}
                >
                  <Plus className="h-3.5 w-3.5" />
                  {dict.add}
                </button>
              </form>

              {entries.length > 5 && (
                <div className="relative mb-2">
                  <Search
                    className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2"
                    style={{ color: 'var(--text-muted)' }}
                  />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={dict.searchPlaceholder}
                    className="w-full rounded-xl border py-1.5 pr-3 pl-8 text-xs focus:border-[var(--accent)] focus:outline-none"
                    style={{
                      backgroundColor: 'var(--bg-canvas)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </div>
              )}

              <div className="flex-1 space-y-1.5 overflow-y-auto pr-1">
                {filteredEntries.map((entry, idx) => {
                  const globalIdx = entries.findIndex((e) => e.id === entry.id)
                  const sliceColor = entry.color || activeColors[globalIdx % activeColors.length]
                  const chance =
                    entry.enabled && totalWeight > 0
                      ? ((Math.max(0.1, entry.weight || 1) / totalWeight) * 100).toFixed(1)
                      : '0.0'

                  return (
                    <div
                      key={entry.id}
                      className={`group flex items-center gap-2 rounded-xl border px-2 py-1.5 transition-colors ${
                        entry.enabled ? '' : 'opacity-50'
                      }`}
                      style={{
                        backgroundColor: 'var(--bg-canvas)',
                        borderColor: 'var(--border-subtle)',
                      }}
                    >
                      {/* Custom Color Picker Dot */}
                      <label
                        className="relative flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded-full border border-black/15"
                        style={{ backgroundColor: sliceColor }}
                        title={dict.customColor}
                      >
                        <input
                          type="color"
                          value={sliceColor}
                          onChange={(e) => updateEntry(entry.id, { color: e.target.value })}
                          className="sr-only"
                        />
                      </label>

                      {/* Editable Entry Text */}
                      <input
                        type="text"
                        value={entry.text}
                        onChange={(e) => updateEntry(entry.id, { text: e.target.value })}
                        className={`min-w-0 flex-1 bg-transparent text-xs font-medium focus:outline-none ${
                          entry.enabled ? '' : 'line-through'
                        }`}
                        style={{ color: 'var(--text-primary)' }}
                      />

                      {/* Weight Stepper */}
                      <div
                        className="flex shrink-0 items-center gap-0.5 rounded-lg px-1 py-0.5"
                        style={{ backgroundColor: 'var(--bg-surface-muted)' }}
                        title={`${dict.weight} (${dict.chance}: ${chance}%)`}
                      >
                        <button
                          type="button"
                          onClick={() =>
                            updateEntry(entry.id, {
                              weight: Math.max(1, Math.round((entry.weight || 1) - 1)),
                            })
                          }
                          className="h-5 w-4 text-[11px] font-bold hover:text-[var(--accent)]"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          −
                        </button>
                        <span
                          className="min-w-[20px] text-center font-mono text-[11px] font-semibold tabular-nums"
                          style={{ color: 'var(--text-primary)' }}
                        >
                          {entry.weight || 1}×
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateEntry(entry.id, {
                              weight: Math.min(20, Math.round((entry.weight || 1) + 1)),
                            })
                          }
                          className="h-5 w-4 text-[11px] font-bold hover:text-[var(--accent)]"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          +
                        </button>
                      </div>

                      {/* Hide / Show */}
                      <button
                        type="button"
                        onClick={() => updateEntry(entry.id, { enabled: !entry.enabled })}
                        className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md transition-colors hover:bg-[var(--bg-surface-hover)]"
                        style={{ color: entry.enabled ? 'var(--text-secondary)' : 'var(--accent)' }}
                        title={entry.enabled ? dict.hide : dict.show}
                      >
                        {entry.enabled ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                      </button>

                      {/* Duplicate */}
                      <button
                        type="button"
                        onClick={() => duplicateEntry(idx === -1 ? globalIdx : globalIdx)}
                        className="hidden h-6 w-6 shrink-0 items-center justify-center rounded-md transition-colors hover:bg-[var(--bg-surface-hover)] sm:inline-flex"
                        style={{ color: 'var(--text-muted)' }}
                        title={dict.duplicate}
                      >
                        <Copy className="h-3 w-3" />
                      </button>

                      {/* Remove */}
                      <button
                        type="button"
                        onClick={() => removeEntry(entry.id)}
                        className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md transition-colors hover:bg-red-500/10 hover:text-red-500"
                        style={{ color: 'var(--text-muted)' }}
                        title={dict.remove}
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* Subtle Footer Status */}
          <div
            className="flex shrink-0 items-center justify-between border-t px-3.5 py-2 text-[11px]"
            style={{
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-muted)',
              backgroundColor: 'var(--bg-canvas)',
            }}
          >
            <span className="font-mono tabular-nums">
              {dict.totalWeight}: {totalWeight.toFixed(0)}
            </span>
            <span>
              {entries.length - activeEntries.length > 0
                ? `${entries.length - activeEntries.length} ${dict.hidden.toLowerCase()}`
                : dict.clickToSpin.split(' ').slice(0, 4).join(' ')}
            </span>
          </div>
        </div>
      ) : (
        /* RESULTS TAB */
        <div className="flex min-h-0 flex-1 flex-col">
          {results.length > 0 && (
            <div
              className="flex shrink-0 items-center justify-between gap-2 border-b px-3 py-2"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={onCopyResults}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-colors hover:bg-[var(--bg-surface-muted)]"
                  style={{ color: 'var(--text-primary)' }}
                >
                  <Copy className="h-3.5 w-3.5" />
                  {dict.copyResults}
                </button>
                <button
                  type="button"
                  onClick={onExportCsv}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-colors hover:bg-[var(--bg-surface-muted)]"
                  style={{ color: 'var(--text-primary)' }}
                >
                  <Download className="h-3.5 w-3.5" />
                  {dict.exportCsv}
                </button>
              </div>
              <button
                type="button"
                onClick={onClearResults}
                className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-semibold transition-colors hover:bg-red-500/10 hover:text-red-500"
                style={{ color: 'var(--text-secondary)' }}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          <div className="flex-1 overflow-y-auto p-3">
            {results.length === 0 ? (
              <div className="flex h-full min-h-[260px] flex-col items-center justify-center px-6 text-center">
                <p className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                  {dict.noResults}
                </p>
                <p className="mt-1.5 text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                  {dict.noResultsDesc}
                </p>
              </div>
            ) : (
              <ol className="space-y-2">
                {results.map((r) => (
                  <li
                    key={r.id}
                    className="flex items-center justify-between gap-2.5 rounded-xl border px-3 py-2.5"
                    style={{
                      backgroundColor: 'var(--bg-canvas)',
                      borderColor: 'var(--border-subtle)',
                    }}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg font-mono text-[11px] font-bold text-white tabular-nums"
                        style={{ backgroundColor: r.color }}
                      >
                        {r.round}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                          {r.text}
                        </p>
                        <p className="font-mono text-[10px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
                          {new Date(r.timestamp).toLocaleTimeString(lang === 'vi' ? 'vi-VN' : 'en-US', {
                            hour: '2-digit',
                            minute: '2-digit',
                            second: '2-digit',
                          })}{' '}
                          · {(r.probability * 100).toFixed(1)}%
                        </p>
                      </div>
                    </div>

                    {r.removed && (
                      <button
                        type="button"
                        onClick={() => onRestoreResult(r)}
                        className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold transition-colors hover:bg-[var(--bg-surface-hover)]"
                        style={{
                          backgroundColor: 'var(--bg-surface-muted)',
                          color: 'var(--text-secondary)',
                        }}
                        title={dict.restoreEntry}
                      >
                        <RotateCcw className="h-3 w-3" />
                        {dict.restoreEntry}
                      </button>
                    )}
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>
      )}
    </aside>
  )
}
