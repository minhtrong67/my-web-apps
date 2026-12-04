import { formatDateOnly, getPeriodOfDay } from './date'

/**
 * Mô tả cột của bảng nhật ký streak, dùng cho báo cáo PDF.
 * `labelKey` là khóa i18n của tiêu đề cột, `get` lấy giá trị hiển thị.
 */
export const POST_COLUMNS = [
  { key: 'date', labelKey: 'common.date', get: (r) => formatDateOnly(r.post_date) },
  { key: 'time', labelKey: 'common.time', get: (r) => r.post_time?.slice(0, 5) },
  { key: 'period', labelKey: 'streakPost.filterPeriod', get: (r, t) => t(`streakPost.period.${getPeriodOfDay(r.post_time)}`) },
  { key: 'duration', labelKey: 'streakPost.fieldDuration', get: (r) => r.duration },
  { key: 'description', labelKey: 'common.description', get: (r) => r.description || '' },
]
