import { useState } from 'react'
import { Search, RotateCcw, SlidersHorizontal } from 'lucide-react'
import Input from './Input'
import Select from './Select'
import Button from './Button'
import { useLang } from '../../context/LangContext'

/**
 * Thanh công cụ của danh sách: ô tìm kiếm luôn hiển thị; nút "Bộ lọc" mở rộng phần sắp xếp
 * và các bộ lọc bổ sung (children). Huy hiệu trên nút cho biết đang có bộ lọc được áp dụng.
 */
export default function Toolbar({
  search,
  onSearchChange,
  sort,
  onSortChange,
  sortOptions,
  onResetFilters,
  hasActiveFilters,
  advancedActive = false,
  children,
}) {
  const { t } = useLang()
  const [filtersOpen, setFiltersOpen] = useState(false)

  return (
    <div className="mb-4 flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <div className="flex-1 min-w-0">
          <Input
            type="search"
            icon={Search}
            aria-label={t('common.search')}
            placeholder={t('common.searchPlaceholder')}
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            className="!rounded-full !h-12"
          />
        </div>
        <button
          type="button"
          onClick={() => setFiltersOpen((v) => !v)}
          aria-expanded={filtersOpen}
          aria-label={t('common.filter')}
          className={`m3-ripple morph relative shrink-0 inline-flex items-center justify-center gap-2 h-12 min-w-12 px-3 sm:px-5 text-sm font-semibold ${
            filtersOpen
              ? 'rounded-[16px] bg-[var(--md-secondary-container)] text-[var(--md-on-secondary-container)]'
              : 'rounded-full bg-[var(--md-surface-container-highest)] text-[var(--md-on-surface)]'
          }`}
        >
          <SlidersHorizontal size={18} />
          <span className="hidden sm:inline">{t('common.filter')}</span>
          {advancedActive && (
            <span aria-hidden="true" className="anim-pop absolute top-2 right-2 sm:static sm:ml-0.5 w-2.5 h-2.5 rounded-full bg-[var(--md-primary)]" />
          )}
        </button>
      </div>

      {/* Accordion: animate bằng grid-template-rows nên mở/đóng mượt, không cần max-height. */}
      <div className={`accordion ${filtersOpen ? 'accordion-open' : ''}`} inert={!filtersOpen}>
        <div>
          <div className="rounded-[var(--radius-card)] bg-[var(--md-surface-container-low)] p-4 flex flex-col gap-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {sortOptions && (
                <div className="flex flex-col gap-1.5">
                  <span className="text-xs font-semibold text-[var(--md-on-surface-variant)] px-1">{t('common.sort')}</span>
                  <Select value={sort} onChange={(e) => onSortChange(e.target.value)}>
                    {sortOptions.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </Select>
                </div>
              )}
              {children}
            </div>
            {hasActiveFilters && (
              <div className="flex justify-end">
                <Button variant="ghost" size="sm" icon={RotateCcw} onClick={onResetFilters}>
                  {t('common.resetFilters')}
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
