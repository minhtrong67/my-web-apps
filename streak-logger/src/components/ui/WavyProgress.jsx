import { useEffect, useState } from 'react'

const WAVE_W = 24
const WAVE_H = 12

/** Một chu kỳ sóng sin dạng ảnh SVG lặp ngang; kéo dài ra ngoài khung để chỗ nối không bị cụt đầu nét. */
const waveImage = (color) =>
  `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='${WAVE_W}' height='${WAVE_H}' viewBox='0 0 ${WAVE_W} ${WAVE_H}'>` +
      `<path d='M-12 6 Q-6 1 0 6 T12 6 T24 6 T36 6' fill='none' stroke='${color}' stroke-width='3.2' stroke-linecap='round'/></svg>`,
  )}")`

/**
 * Thanh tiến trình tuyến tính lượn sóng (Material 3 Expressive, "wavy progress indicator").
 * Phần đã đạt là đường sóng chạy chậm, phần còn lại là đường thẳng bo tròn kết thúc bằng một chấm.
 * `value` từ 0 đến 100. Tiến trình dâng lên mượt khi hiển thị lần đầu và khi giá trị đổi.
 */
export default function WavyProgress({ value, color = 'var(--md-primary)', label, className = '' }) {
  const [shown, setShown] = useState(0)
  const clamped = Math.min(100, Math.max(0, value))

  useEffect(() => {
    const id = requestAnimationFrame(() => setShown(clamped))
    return () => cancelAnimationFrame(id)
  }, [clamped])

  // Dải màu trong data URI không đọc được biến CSS, nên màu phải là giá trị cụ thể.
  const resolved = color.startsWith('var(') ? '#7C3AED' : color

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(clamped)}
      className={`flex items-center h-4 ${className}`}
    >
      <div
        className="wave-fill shrink-0 h-3"
        style={{
          width: `max(${shown}%, 14px)`,
          backgroundImage: waveImage(resolved),
          backgroundSize: `${WAVE_W}px ${WAVE_H}px`,
          backgroundRepeat: 'repeat-x',
          transition: 'width 0.9s var(--ease-emphasized)',
        }}
      />
      <div className="relative flex-1 min-w-0 h-1 ml-1.5 rounded-full bg-[var(--md-surface-container-highest)]">
        <span className="absolute right-0 top-0 w-1 h-1 rounded-full" style={{ backgroundColor: resolved }} />
      </div>
    </div>
  )
}
