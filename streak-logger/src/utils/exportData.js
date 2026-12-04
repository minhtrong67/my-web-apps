import { PDF_FONT } from './pdfFonts'
import { translate } from '../i18n'

/**
 * Tiện ích dùng chung khi xuất tệp: tên tệp, tải về và phần đầu/cuối trang PDF của báo cáo.
 * Sao lưu dữ liệu (JSON/CSV) nằm ở utils/backup.js, báo cáo thống kê ở utils/report.js.
 */

const BRAND = '#7C3AED'

const pad = (n) => String(n).padStart(2, '0')

/** Hậu tố thời gian cho tên tệp, ví dụ 20260929-1530. */
export function timestampSuffix(date = new Date()) {
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}-${pad(date.getHours())}${pad(date.getMinutes())}`
}

/** Chuỗi ngày giờ dạng 29/09/2026 15:30 dùng trong phần đầu tài liệu. */
export function formatStamp(date = new Date()) {
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()} ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  // Thu hồi URL sau một nhịp để trình duyệt kịp bắt đầu tải.
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** Vẽ chân trang (tên app + số trang) cho tất cả các trang sau khi đã biết tổng số trang. */
export function drawPdfFooters(doc) {
  const total = doc.internal.getNumberOfPages()
  const w = doc.internal.pageSize.getWidth()
  const h = doc.internal.pageSize.getHeight()
  for (let i = 1; i <= total; i++) {
    doc.setPage(i)
    doc.setFont(PDF_FONT, 'normal')
    doc.setFontSize(8)
    doc.setTextColor('#A1A1AA')
    doc.text(translate('exportDoc.credit'), 40, h - 20)
    doc.text(translate('exportDoc.page', { page: i, total }), w - 40, h - 20, { align: 'right' })
  }
}

/** Vẽ dải tiêu đề màu violet ở đầu trang đầu tiên. */
export function drawPdfHeader(doc, title, subtitle) {
  const w = doc.internal.pageSize.getWidth()
  doc.setFillColor(BRAND)
  doc.rect(0, 0, w, 78, 'F')
  doc.setFont(PDF_FONT, 'bold')
  doc.setFontSize(18)
  doc.setTextColor('#FFFFFF')
  doc.text(title, 40, 38)
  doc.setFont(PDF_FONT, 'normal')
  doc.setFontSize(9.5)
  doc.setTextColor('#EDE9FE')
  doc.text(subtitle, 40, 58)
}
