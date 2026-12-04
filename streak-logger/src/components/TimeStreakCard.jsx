import { CalendarClock, Flame, Pencil, RotateCcw } from 'lucide-react'
import { useLang } from '../context/LangContext'
import { useNow } from '../hooks/useNow'
import { computeElapsedParts, formatElapsedParts, formatFullDateTime } from '../utils/date'
import { COOKIE_PATH } from '../theme/brand'
import CopyButton from './ui/CopyButton'
import Badge from './ui/Badge'

/** Số cột của lưới ô số trên mobile: luôn lấp đầy hàng, không để ô lẻ loi (4 ô: lưới 2x2; 5 ô: hàng trên 2 ô, hàng dưới 3 ô). */
const MOBILE_COLS = { 4: 'grid-cols-2', 5: 'grid-cols-6', 6: 'grid-cols-3' }

/** Ô số của một đơn vị thời gian; ô giây (đơn vị đang chạy) được nhấn màu. */
function Unit({ value, label, live, className = '' }) {
  return (
    <div
      className={`rounded-[24px] px-2 py-5 sm:py-5 text-center min-w-0 ${className} ${
        live
          ? 'bg-[var(--md-primary)] text-[var(--md-on-primary)]'
          : 'bg-[color-mix(in_oklab,var(--md-surface)_62%,transparent)]'
      }`}
    >
      <p className="tabular text-4xl sm:text-5xl font-bold leading-none tracking-tight">{String(value).padStart(2, '0')}</p>
      <p className="mt-2 text-xs sm:text-sm font-semibold opacity-75 truncate">{label}</p>
    </div>
  )
}

/** Nút viên thuốc có nhãn chữ dùng trên nền thẻ chính. */
function PillButton({ icon: Icon, children, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="m3-ripple morph inline-flex items-center justify-center gap-2 h-12 sm:h-10 px-4 rounded-full active:rounded-[12px] bg-[color-mix(in_oklab,var(--md-surface)_72%,transparent)] text-[var(--md-on-surface)] text-sm font-semibold"
    >
      <Icon size={18} />
      {children}
    </button>
  )
}

/** Cặp nút Sửa / Đặt lại. `short` dùng nhãn ngắn cho hàng nút nửa chiều rộng trên mobile. */
function ActionButtons({ onEdit, onReset, t, short = false, className = '' }) {
  return (
    <div className={className}>
      <PillButton icon={Pencil} onClick={onEdit}>{t('common.edit')}</PillButton>
      <PillButton icon={RotateCcw} onClick={onReset}>{short ? t('timeStreak.resetShort') : t('timeStreak.reset')}</PillButton>
    </div>
  )
}

/** Hàng thông tin phụ (thời điểm hiện tại, mốc) kèm nút sao chép có nhãn. */
function InfoTile({ label, value, copyLabel }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-[var(--radius-card)] bg-[var(--md-surface-container-low)] pl-6 pr-4 py-5">
      <div className="min-w-0">
        <p className="text-xs font-semibold text-[var(--md-on-surface-variant)]">{label}</p>
        <p className="mt-1 text-sm font-semibold text-[var(--md-on-surface)] tabular">{value}</p>
      </div>
      <CopyButton withLabel text={value} label={copyLabel} className="shrink-0 bg-[var(--md-surface-container-highest)] text-[var(--md-on-surface)]" />
    </div>
  )
}

/**
 * Trang Time Streak: thẻ chính (đồng hồ đếm trực tiếp) bên trái; bên phải là hai ô thông tin. Xếp dọc trên mobile. Chỉ hiện các đơn vị cần thiết (năm, tháng khi > 0).
 */
export default function TimeStreakCard({ streak, onEdit, onReset }) {
  const { t } = useLang()
  const now = useNow(1000)
  const parts = computeElapsedParts(streak.start_at, now)
  const elapsedStr = formatElapsedParts(parts, t)
  const currentStr = formatFullDateTime(now)
  const milestoneStr = formatFullDateTime(streak.start_at)

  const units = []
  if (parts.years > 0) units.push([parts.years, t('timeStreak.years')])
  if (parts.years > 0 || parts.months > 0) units.push([parts.months, t('timeStreak.months')])
  units.push([parts.days, t('timeStreak.days')])
  units.push([parts.hours, t('timeStreak.hours')])
  units.push([parts.minutes, t('timeStreak.minutes')])
  units.push([parts.seconds, t('timeStreak.seconds')])

  return (
    <div className="grid gap-4 sm:gap-5 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] lg:items-start">
      <section className="relative overflow-hidden rounded-[32px] bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)] p-6 sm:p-8 flex flex-col gap-8">
        <svg viewBox="0 0 512 512" aria-hidden="true" className="absolute -right-24 -top-24 w-80 text-[var(--md-primary)] opacity-[0.12] pointer-events-none" style={{ animation: 'spin-slow 90s linear infinite' }}>
          <path d={COOKIE_PATH} fill="currentColor" />
        </svg>
        <svg viewBox="0 0 512 512" aria-hidden="true" className="absolute -left-16 -bottom-20 w-56 text-[var(--md-tertiary)] opacity-[0.12] pointer-events-none">
          <path d={COOKIE_PATH} fill="currentColor" />
        </svg>

        <div className="relative flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <span className="shrink-0 w-14 h-14 rounded-[20px] bg-[var(--md-primary)] text-[var(--md-on-primary)] flex items-center justify-center">
              <Flame size={28} />
            </span>
            <div className="min-w-0">
              <h2 className="font-bold text-2xl sm:text-3xl tracking-tight break-words">{streak.title}</h2>
              {streak.note && <p className="mt-0.5 text-sm opacity-80 line-clamp-2 break-words">{streak.note}</p>}
            </div>
          </div>
          <ActionButtons onEdit={() => onEdit(streak)} onReset={() => onReset(streak)} t={t} className="hidden sm:flex items-center gap-2 shrink-0" />
        </div>

        <div className="relative">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2 min-w-0">
              <p className="text-sm font-semibold opacity-80 truncate">
                {parts.isFuture ? t('timeStreak.countdownLabel') : t('timeStreak.elapsed')}
              </p>
              {parts.isFuture && <Badge tone="info">{t('timeStreak.future')}</Badge>}
            </div>
            <CopyButton
              withLabel
              text={elapsedStr}
              label={t('timeStreak.copyElapsed')}
              className="shrink-0 bg-[color-mix(in_oklab,var(--md-surface)_72%,transparent)] text-[var(--md-on-surface)]"
            />
          </div>
          <div className={`grid ${MOBILE_COLS[units.length]} sm:grid-cols-[repeat(auto-fit,minmax(6rem,1fr))] gap-3 sm:gap-2.5`}>
            {units.map(([value, label], i) => (
              <Unit
                key={label}
                value={value}
                label={label}
                live={i === units.length - 1}
                className={units.length === 5 ? (i < 2 ? 'col-span-3 sm:col-span-1' : 'col-span-2 sm:col-span-1') : ''}
              />
            ))}
          </div>
        </div>

        <p className="relative inline-flex items-center gap-2 text-sm font-medium opacity-85">
          <CalendarClock size={18} className="shrink-0" />
          <span>{t('timeStreak.since')} {milestoneStr}</span>
        </p>

        <ActionButtons onEdit={() => onEdit(streak)} onReset={() => onReset(streak)} t={t} short className="relative grid grid-cols-2 gap-3 sm:hidden" />
      </section>

      <div className="flex flex-col gap-4 sm:gap-5">
        <InfoTile label={t('timeStreak.current')} value={currentStr} copyLabel={t('timeStreak.copyCurrent')} />
        <InfoTile label={t('timeStreak.milestone')} value={milestoneStr} copyLabel={t('timeStreak.copyMilestone')} />
      </div>
    </div>
  )
}
