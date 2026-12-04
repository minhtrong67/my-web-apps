/**
 * Tiện ích dùng chung khi xuất tệp: tên tệp, định dạng thời gian và tải về.
 * Sao lưu dữ liệu (JSON/CSV) nằm ở utils/backup.js, ảnh báo cáo thống kê ở utils/report.js.
 */

const pad = (n) => String(n).padStart(2, '0')

/** Hậu tố thời gian cho tên tệp, ví dụ 20260929-1530. */
export function timestampSuffix(date = new Date()) {
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}-${pad(date.getHours())}${pad(date.getMinutes())}`
}

/** Chuỗi ngày giờ dạng 29/09/2026 15:30 dùng trong phần đầu ảnh báo cáo. */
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
