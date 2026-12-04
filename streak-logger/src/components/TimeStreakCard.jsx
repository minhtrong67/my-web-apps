import { Pencil, RotateCcw, Hourglass } from 'lucide-react'
import { useLang } from '../context/LangContext'
import { useNow } from '../hooks/useNow'
import { computeElapsedParts, formatElapsedParts, formatFullDateTime } from '../utils/date'
import CopyButton from './ui/CopyButton'
import IconButton from './ui/IconButton'
import Badge from './ui/Badge'

/** Ô số của một đơn vị thời gian (ngày, giờ, phút...). */
function Unit({ value, label }) {
  return (
    <div className="rounded-[20px] bg-[color-mix(in_oklab,var(--md-surface)_60%,transparent)] px-2 py-3 text-center min-w-0">
      <p className="tabular text-3xl sm:text-4xl font-bold leading-none">{String(value).padStart(2, '0')}</p>
      <p className="mt-1.5 text-xs font-semibold opacity-75 truncate">{label}</p>
    </div>
  )
}

/** Hàng thông tin phụ (thời điểm hiện tại, mốc) kèm nút sao chép. */
function InfoTile({ label, value, copyLabel }) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-[var(--radius-card)] bg-[var(--md-surface-container-low)] pl-5 pr-2 py-4">
      <div className="min-w-0">
        <p className="text-xs font-semibold text-[var(--md-on-surface-variant)]">{label}</p>
        <p className="mt-1 text-sm font-medium text-[var(--md-on-surface)] tabular">{value}</p>
      </div>
      <CopyButton text={value} label={copyLabel} className="shrink-0" />
    </div>
  )
}

/**
 * Thẻ mốc thời gian. Thẻ chính (đồng hồ đếm) nằm bên trái, hai ô thông tin nằm bên phải
 * trên màn hình rộng và xếp dọc trên mobile. Chỉ hiện các đơn vị cần thiết (năm, tháng khi > 0).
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
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:items-start">
      <section className="rounded-[28px] bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)] p-5 sm:p-7 flex flex-col gap-6">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <span className="shrink-0 w-14 h-14 rounded-[20px] bg-[var(--md-primary)] text-[var(--md-on-primary)] flex items-center justify-center">
              <Hourglass size={26} />
            </span>
            <div className="min-w-0">
              <h2 className="font-bold text-xl tracking-tight truncate">{streak.title}</h2>
              {streak.note && <p className="text-sm opacity-80 line-clamp-2 break-words">{streak.note}</p>}
            </div>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <IconButton icon={Pencil} label={t('common.edit')} onClick={() => onEdit(streak)} />
            <IconButton icon={RotateCcw} label={t('timeStreak.reset')} onClick={() => onReset(streak)} />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between gap-2 mb-3">
            <p className="text-sm font-semibold opacity-80">
              {parts.isFuture ? t('timeStreak.countdownLabel') : t('timeStreak.elapsed')}
            </p>
            {parts.isFuture && <Badge tone="info">{t('timeStreak.future')}</Badge>}
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-[repeat(auto-fit,minmax(5.5rem,1fr))] gap-2">
            {units.map(([value, label]) => (
              <Unit key={label} value={value} label={label} />
            ))}
          </div>
        </div>

        <div className="flex justify-end -mb-1 -mr-1">
          <CopyButton text={elapsedStr} label={t('timeStreak.copyElapsed')} className="!text-[var(--md-on-primary-container)]" />
        </div>
      </section>

      <div className="flex flex-col gap-3">
        <InfoTile label={t('timeStreak.current')} value={currentStr} copyLabel={t('timeStreak.copyCurrent')} />
        <InfoTile label={t('timeStreak.milestone')} value={milestoneStr} copyLabel={t('timeStreak.copyMilestone')} />
      </div>
    </div>
  )
}
