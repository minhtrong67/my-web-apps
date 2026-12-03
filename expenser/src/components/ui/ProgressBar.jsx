/**
 * Linear progress (@m3e/web, Material 3 Expressive wavy style). `value` / `max` = determinate;
 * pass `color` for category colours, otherwise the theme primary is used.
 */
export default function ProgressBar({ value, max = 100, color, label, wavy = true, className = '' }) {
  return (
    <m3e-linear-progress-indicator
      variant={wavy ? 'wavy' : 'flat'}
      // M3E flattens the wave below 10% and above 95% (spec); a full bar stops at 94% so it stays wavy
      value={Math.max(0, Math.min(value, max * 0.94))}
      max={max}
      aria-label={label}
      class={`block w-full ${className}`}
      style={{
        '--m3e-progress-indicator-color': color || 'var(--md-primary)',
        '--m3e-progress-indicator-track-color': 'var(--md-surface-container-highest)',
      }}
    />
  );
}
