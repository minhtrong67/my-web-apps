import type { Id3Tags } from '../types/audio'

/**
 * Encode a string as UTF-16LE with BOM for ID3v2.3 text frames
 * so Vietnamese diacritics display accurately across media players.
 */
function encodeUtf16LeWithBom(text: string): Uint8Array {
  const bytes = new Uint8Array(2 + text.length * 2)
  bytes[0] = 0xff
  bytes[1] = 0xfe
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i)
    bytes[2 + i * 2] = code & 0xff
    bytes[2 + i * 2 + 1] = (code >> 8) & 0xff
  }
  return bytes
}

function buildTextFrame(frameId: string, value: string): Uint8Array {
  const encoded = encodeUtf16LeWithBom(value)
  const payloadSize = 1 + encoded.length // 1 byte encoding marker (0x01 = UTF-16 with BOM)
  const frame = new Uint8Array(10 + payloadSize)

  for (let i = 0; i < 4; i++) {
    frame[i] = frameId.charCodeAt(i)
  }
  // Big-endian 32-bit size (ID3v2.3 uses regular integer, not synchsafe, for frame size)
  frame[4] = (payloadSize >> 24) & 0xff
  frame[5] = (payloadSize >> 16) & 0xff
  frame[6] = (payloadSize >> 8) & 0xff
  frame[7] = payloadSize & 0xff
  // Flags = 0x00, 0x00
  frame[8] = 0
  frame[9] = 0
  frame[10] = 0x01 // UTF-16 with BOM
  frame.set(encoded, 11)
  return frame
}

function writeSynchsafe(target: Uint8Array, offset: number, value: number): void {
  target[offset] = (value >> 21) & 0x7f
  target[offset + 1] = (value >> 14) & 0x7f
  target[offset + 2] = (value >> 7) & 0x7f
  target[offset + 3] = value & 0x7f
}

/**
 * Prepends an ID3v2.3 metadata header to raw MP3 bytes if any tag field is non-empty.
 */
export function buildId3v23Header(tags: Id3Tags): Uint8Array | null {
  const frames: Uint8Array[] = []
  if (tags.title.trim()) frames.push(buildTextFrame('TIT2', tags.title.trim()))
  if (tags.artist.trim()) frames.push(buildTextFrame('TPE1', tags.artist.trim()))
  if (tags.album.trim()) frames.push(buildTextFrame('TALB', tags.album.trim()))
  if (/^\d{4}$/.test(tags.year.trim())) {
    frames.push(buildTextFrame('TYER', tags.year.trim()))
  }

  if (frames.length === 0) return null

  const totalFrameBytes = frames.reduce((sum, f) => sum + f.length, 0)
  const header = new Uint8Array(10 + totalFrameBytes)
  // "ID3"
  header[0] = 0x49
  header[1] = 0x44
  header[2] = 0x33
  // Version 2.3.0
  header[3] = 0x03
  header[4] = 0x00
  // Flags
  header[5] = 0x00
  writeSynchsafe(header, 6, totalFrameBytes)

  let offset = 10
  for (const frame of frames) {
    header.set(frame, offset)
    offset += frame.length
  }
  return header
}
