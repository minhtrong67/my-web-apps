/**
 * Linear progress (@m3e/web, Material 3 Expressive wavy style). `value` / `max` = determinate;
 * pass `color` for category colours, otherwise the theme primary is used.
 */
export default function ProgressBar({ value, max = 100, color, label, wavy = true, className = '' }) {
  return (
    <m3e-linear-progress-indicator
      variant={wavy ? 'wavy' : 'flat'}
      // M3E flattens the wave at exactly 100%; stop a hair short so full bars stay expressive
      value={Math.max(0, Math.min(value, max * 0.985))}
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
