export default function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="page-enter flex flex-col items-center justify-center text-center py-14 px-6 rounded-[var(--radius-card)] bg-[var(--md-surface-container-low)]">
      {Icon && (
        <div className="w-20 h-20 rounded-[28px] bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)] flex items-center justify-center mb-5">
          <Icon size={34} />
        </div>
      )}
      <p className="text-base font-semibold text-[var(--md-on-surface)] max-w-xs leading-snug">{title}</p>
      {description && <p className="mt-1 text-sm text-[var(--md-on-surface-variant)] max-w-xs">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}
