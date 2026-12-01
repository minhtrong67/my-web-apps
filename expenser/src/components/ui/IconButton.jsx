import Icon from './Icon';

const DANGER = { '--m3e-icon-button-icon-color': 'var(--md-error)', '--m3e-icon-button-unselected-icon-color': 'var(--md-error)' };

/** Round icon button (@m3e/web). `label` becomes the accessible name + tooltip; `compact` gives the 32px size. */
export default function IconButton({ icon, label, variant = 'standard', size = 24, compact = false, className = '', style, ...rest }) {
  return (
    <m3e-icon-button
      variant={variant === 'danger' ? 'standard' : variant}
      size={compact ? 'extra-small' : 'small'}
      aria-label={label}
      title={label}
      class={`shrink-0 ${className}`}
      style={variant === 'danger' ? { ...DANGER, ...style } : style}
      {...rest}
    >
      <Icon name={icon} size={compact ? Math.min(size, 20) : size} />
    </m3e-icon-button>
  );
}
