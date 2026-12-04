/**
 * Đầu trang. Trên mobile, tên trang đã nằm ở app bar nên tiêu đề chỉ còn cho trình đọc màn hình;
 * từ 768px trở lên tiêu đề lớn hiển thị ở đây.
 */
export default function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-5 md:mb-6">
      <div className="min-w-0">
        <h1 className="sr-only md:not-sr-only display-title text-4xl text-[var(--md-on-surface)]">{title}</h1>
        {subtitle && <p className="text-sm md:text-base text-[var(--md-on-surface-variant)] md:mt-1.5">{subtitle}</p>}
      </div>
      {actions && <div className="flex items-center gap-2 flex-wrap">{actions}</div>}
    </div>
  )
}
