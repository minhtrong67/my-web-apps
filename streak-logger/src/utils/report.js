import { downloadBlob, formatStamp } from './exportData'
import { translate } from '../i18n'

/**
 * Ảnh PNG báo cáo thống kê: tiêu đề, bốn thẻ số liệu và hai biểu đồ tròn kèm chú thích
 * dạng thanh tiến trình lượn sóng. Vẽ trực tiếp bằng canvas với font hệ thống nên
 * chữ tiếng Việt hiển thị đúng và không cần thư viện ngoài.
 */

const CARD_COLORS = ['#7C3AED', '#6366F1', '#A855F7', '#0EA5E9']
const PANEL_BG = '#F5F3FF'
const TRACK = '#E4DEF5'
const CANVAS_FONT = 'system-ui, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
const ROW_H = 54
const fmtPercent = (p) => `${Number.isInteger(p) ? p : p.toFixed(1)}%`
const entryText = (s) => `${s.count} · ${fmtPercent(s.percent)}`

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

/** Thanh tiến trình lượn sóng: đoạn đã đạt là đường sin, phần còn lại là đường thẳng kết thúc bằng một chấm. */
function paintWavyBar(ctx, x, y, w, percent, color) {
  const activeW = Math.max((w * percent) / 100, 14)
  const gap = 6
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'

  ctx.strokeStyle = color
  ctx.lineWidth = 4
  ctx.beginPath()
  for (let dx = 0; dx <= activeW - 2; dx += 1) {
    const py = y + Math.sin((dx / 24) * Math.PI * 2) * 3
    if (dx === 0) ctx.moveTo(x + 2, py)
    else ctx.lineTo(x + 2 + dx, py)
  }
  ctx.stroke()

  const trackStart = x + activeW + gap
  if (trackStart < x + w - 4) {
    ctx.strokeStyle = TRACK
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.moveTo(trackStart, y)
    ctx.lineTo(x + w - 2, y)
    ctx.stroke()
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.arc(x + w - 2, y, 2.5, 0, Math.PI * 2)
    ctx.fill()
  }
}

/** Vẽ một bảng biểu đồ tròn (tiêu đề, hình tròn có % trên miếng, chú thích) vào vùng [x, x + w]. */
function paintPiePanel(ctx, title, slices, x, y, w) {
  const r = 120
  const innerPad = 24
  const panelH = innerPad * 2 + 40 + r * 2 + 28 + Math.max(slices.length * ROW_H, 40)

  ctx.fillStyle = PANEL_BG
  roundRect(ctx, x, y, w, panelH, 28)
  ctx.fill()

  ctx.textBaseline = 'middle'
  ctx.textAlign = 'left'
  ctx.fillStyle = '#18181B'
  ctx.font = `700 20px ${CANVAS_FONT}`
  ctx.fillText(title, x + innerPad, y + innerPad + 12)

  if (!slices.length) {
    ctx.fillStyle = '#71717A'
    ctx.font = `15px ${CANVAS_FONT}`
    ctx.fillText(translate('exportDoc.report.noDataInRange'), x + innerPad, y + innerPad + 70)
    return
  }

  const total = slices.reduce((s, p) => s + p.count, 0)
  const cx = x + w / 2
  const cy = y + innerPad + 40 + r + 6
  let angle = -Math.PI / 2
  slices.forEach((s) => {
    const sweep = (s.count / total) * Math.PI * 2
    ctx.beginPath()
    ctx.moveTo(cx, cy)
    ctx.arc(cx, cy, r, angle, angle + sweep)
    ctx.closePath()
    ctx.fillStyle = s.color
    ctx.fill()
    ctx.lineWidth = 3
    ctx.strokeStyle = PANEL_BG
    ctx.stroke()
    if (s.percent >= 6) {
      const mid = angle + sweep / 2
      ctx.fillStyle = '#FFFFFF'
      ctx.font = `700 14px ${CANVAS_FONT}`
      ctx.textAlign = 'center'
      ctx.fillText(fmtPercent(s.percent), cx + r * 0.64 * Math.cos(mid), cy + r * 0.64 * Math.sin(mid))
    }
    angle += sweep
  })

  let ly = cy + r + 34
  const left = x + innerPad
  const right = x + w - innerPad
  slices.forEach((s) => {
    ctx.textAlign = 'left'
    ctx.fillStyle = '#18181B'
    ctx.font = `700 15px ${CANVAS_FONT}`
    ctx.fillText(s.name, left, ly)
    ctx.fillStyle = '#52525B'
    ctx.font = `14px ${CANVAS_FONT}`
    ctx.textAlign = 'right'
    ctx.fillText(entryText(s), right, ly)
    paintWavyBar(ctx, left, ly + 22, right - left, s.percent, s.color)
    ly += ROW_H
  })
  ctx.textAlign = 'left'
}

/** Xuất ảnh PNG gồm tiêu đề, thẻ số liệu và hai biểu đồ tròn. */
export async function exportStatsPng({ rangeKey, rangeLabel, cards, timeSlices, periodSlices, filename }) {
  const W = 1240
  const PAD = 40
  const HEADER_H = 110
  const CARD_H = 96
  const GAP = 20
  const panelW = (W - PAD * 2 - GAP) / 2
  const rowsMax = Math.max(timeSlices.length, periodSlices.length, 1)
  const H = HEADER_H + 24 + CARD_H + 28 + (24 * 2 + 40 + 240 + 28 + Math.max(rowsMax * ROW_H, 40)) + PAD
  const scale = H * 2 <= 16000 ? 2 : 1

  const canvas = document.createElement('canvas')
  canvas.width = W * scale
  canvas.height = H * scale
  const ctx = canvas.getContext('2d')
  ctx.scale(scale, scale)
  ctx.textBaseline = 'middle'

  ctx.fillStyle = '#FFFFFF'
  ctx.fillRect(0, 0, W, H)
  ctx.fillStyle = '#7C3AED'
  ctx.fillRect(0, 0, W, HEADER_H)
  ctx.fillStyle = '#FFFFFF'
  ctx.font = `700 30px ${CANVAS_FONT}`
  ctx.fillText(translate('exportDoc.report.title'), PAD, 46)
  ctx.fillStyle = '#EDE9FE'
  ctx.font = `15px ${CANVAS_FONT}`
  ctx.fillText(
    translate('exportDoc.report.stamp', { range: translate(`exportDoc.report.rangeTitle.${rangeKey}`), label: rangeLabel, time: formatStamp() }),
    PAD,
    80,
  )

  const cardW = (W - PAD * 2 - GAP * (cards.length - 1)) / cards.length
  const cardY = HEADER_H + 24
  cards.forEach((c, i) => {
    const x = PAD + i * (cardW + GAP)
    ctx.fillStyle = CARD_COLORS[i % CARD_COLORS.length]
    roundRect(ctx, x, cardY, cardW, CARD_H, 22)
    ctx.fill()
    ctx.fillStyle = '#EDE9FE'
    ctx.font = `600 14px ${CANVAS_FONT}`
    ctx.fillText(c.label, x + 20, cardY + 30)
    ctx.fillStyle = '#FFFFFF'
    ctx.font = `700 ${c.value.length > 10 ? 22 : 30}px ${CANVAS_FONT}`
    ctx.fillText(c.value, x + 20, cardY + 64)
  })

  const panelsY = cardY + CARD_H + 28
  paintPiePanel(ctx, translate('exportDoc.report.sectionOverTime'), timeSlices, PAD, panelsY, panelW)
  paintPiePanel(ctx, translate('exportDoc.report.sectionByPeriod'), periodSlices, PAD + panelW + GAP, panelsY, panelW)

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'))
  if (!blob) throw new Error(translate('exportDoc.pngError'))
  downloadBlob(blob, filename)
}
