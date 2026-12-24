import type { Language, SharePayload, SpinResult, WheelEntry } from '../types/wheel'

function utf8ToBase64Url(input: string): string {
  const bytes = new TextEncoder().encode(input)
  let binary = ''
  bytes.forEach((b) => {
    binary += String.fromCharCode(b)
  })
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function base64UrlToUtf8(input: string): string {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((input.length + 3) % 4)
  const binary = atob(padded)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return new TextDecoder().decode(bytes)
}

export function encodeShareLink(payload: SharePayload): string {
  const encoded = utf8ToBase64Url(JSON.stringify(payload))
  const url = new URL(window.location.href)
  url.hash = `share=${encoded}`
  return url.toString()
}

export function decodeShareFromHash(): SharePayload | null {
  if (typeof window === 'undefined') return null
  const hash = window.location.hash
  if (!hash || !hash.includes('share=')) return null
  const raw = hash.replace(/^#/, '').split('&').find((part) => part.startsWith('share='))
  if (!raw) return null
  const encoded = raw.slice('share='.length)
  try {
    const json = base64UrlToUtf8(encoded)
    const parsed = JSON.parse(json) as SharePayload
    if (parsed && parsed.v === 1 && Array.isArray(parsed.e)) {
      return parsed
    }
    return null
  } catch {
    return null
  }
}

export function downloadTextFile(filename: string, content: string, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

export function exportResultsCsv(results: SpinResult[], lang: Language): string {
  const header =
    lang === 'vi'
      ? 'Lượt,Kết quả,Tỷ lệ (%),Thời gian'
      : 'Round,Winner,Chance (%),Timestamp'
  const escape = (val: string) => `"${val.replace(/"/g, '""')}"`
  const rows = results.map((r) => {
    const date = new Date(r.timestamp).toLocaleString(lang === 'vi' ? 'vi-VN' : 'en-US')
    return `${r.round},${escape(r.text)},${(r.probability * 100).toFixed(1)},${escape(date)}`
  })
  return `\uFEFF${header}\n${rows.join('\n')}`
}

export function parseEntriesFromText(raw: string): string[] {
  return raw
    .split(/\r?\n/)
    .map((line) => {
      // Handle CSV single-column or comma/tab separated sheets gracefully
      const trimmed = line.trim()
      if (!trimmed) return ''
      return trimmed.replace(/^["']|["']$/g, '').trim()
    })
    .filter(Boolean)
}

export function entriesToPlainText(entries: WheelEntry[]): string {
  return entries.map((e) => e.text).join('\n')
}
