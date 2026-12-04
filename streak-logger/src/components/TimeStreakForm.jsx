import { useEffect, useState } from 'react'
import { Check, Save, X } from 'lucide-react'
import { useLang } from '../context/LangContext'
import { toDateTimeLocalValue } from '../utils/date'
import { LIMITS, cleanLine, cleanMultiline, validateTimeStreak } from '../utils/validation'
import Field from './ui/Field'
import Input from './ui/Input'
import Textarea from './ui/Textarea'
import Button from './ui/Button'
import Sheet from './ui/Sheet'

const FORM_ID = 'time-streak-form'

/**
 * Form thiết lập / sửa mốc thời gian (ít trường nên dùng hộp thoại).
 * Dữ liệu được trim và kiểm tra trước khi lưu; khi sửa phải qua hộp thoại xác nhận cập nhật.
 */
export default function TimeStreakForm({ open, onClose, onSubmit, initial }) {
  const { t } = useLang()
  const [title, setTitle] = useState('')
  const [startAt, setStartAt] = useState('')
  const [note, setNote] = useState('')
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  // Đồng bộ lại các trường mỗi lần mở để luôn hiển thị đúng dữ liệu hiện tại.
  useEffect(() => {
    if (!open) return
    setTitle(initial?.title || '')
    setStartAt(toDateTimeLocalValue(initial ? initial.start_at : new Date()))
    setNote(initial?.note || '')
    setErrors({})
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  const persist = async (values) => {
    setSaving(true)
    try {
      await onSubmit(values)
      onClose()
    } finally {
      setSaving(false)
    }
  }

  const handleSubmit = async (e) => {
    e?.preventDefault()
    const { values, errors: nextErrors } = validateTimeStreak({ title, startAtLocal: startAt, note })
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) {
      // Lỗi hiện ngay dưới từng ô; đưa con trỏ tới ô đầu tiên bị lỗi.
      setTimeout(() => document.querySelector('[aria-invalid="true"]')?.focus(), 0)
      return
    }
    try {
      await persist(values)
    } catch {
      // Toast lỗi đã được hiển thị ở trang cha, giữ nguyên hộp thoại để người dùng sửa lại.
    }
  }

  return (
    <>
      <Sheet
        open={open}
        onClose={saving ? () => {} : onClose}
        title={initial ? t('timeStreak.editTitle') : t('timeStreak.addTitle')}
        footer={
          <>
            <Button variant="secondary" icon={X} onClick={onClose} disabled={saving} size="lg">
              {t('common.cancel')}
            </Button>
            <Button type="submit" form={FORM_ID} icon={initial ? Save : Check} loading={saving} size="lg">
              {initial ? t('common.update') : t('common.save')}
            </Button>
          </>
        }
      >
        <form id={FORM_ID} onSubmit={handleSubmit} noValidate>
          <Field label={t('timeStreak.fieldTitle')} required error={errors.title}>
            <Input
              value={title}
              maxLength={LIMITS.title}
              aria-invalid={!!errors.title}
              onChange={(e) => setTitle(e.target.value)}
              onBlur={() => setTitle(cleanLine(title))}
              placeholder={t('timeStreak.fieldTitlePlaceholder')}
              autoFocus
            />
          </Field>
          <Field label={t('timeStreak.fieldStart')} required error={errors.startAt}>
            <Input type="datetime-local" value={startAt} aria-invalid={!!errors.startAt} onChange={(e) => setStartAt(e.target.value)} />
          </Field>
          <Field label={`${t('timeStreak.fieldNote')} (${t('common.optional')})`} error={errors.note}>
            <Textarea
              value={note}
              maxLength={LIMITS.note}
              aria-invalid={!!errors.note}
              onChange={(e) => setNote(e.target.value)}
              onBlur={() => setNote(cleanMultiline(note))}
              placeholder={t('timeStreak.fieldNotePlaceholder')}
              rows={5}
            />
          </Field>
        </form>
      </Sheet>
    </>
  )
}
