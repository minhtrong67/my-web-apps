import Icon from './Icon';

/**
 * Page-level tab bar (@m3e/web `m3e-tabs`): equal-width tabs with a sliding indicator, used above content
 * that React renders itself, so there are no m3e tab panels.
 * options: [{ id, label, icon?, tone? }]  - `tone` ('expense' | 'income') colours the selected tab and its indicator,
 * so the two sides are told apart by colour *and* by icon + label.
 */
export default function Tabs({ options, value, onChange, ariaLabel, className = '' }) {
  const activeTone = options.find((o) => o.id === value)?.tone;
  return (
    <m3e-tabs
      stretch
      disable-swipe
      variant="secondary"
      aria-label={ariaLabel}
      class={`block w-full border-b border-outline-variant/60 ${className}`}
      style={activeTone ? { '--m3e-tabs-active-indicator-color': `var(--md-${activeTone})` } : undefined}
    >
      {options.map((o) => (
        <m3e-tab
          key={o.id}
          selected={o.id === value}
          onClick={() => o.id !== value && onChange(o.id)}
          style={o.tone ? { '--m3e-tab-selected-color': `var(--md-${o.tone})`, '--m3e-tab-unselected-color': `color-mix(in srgb, var(--md-${o.tone}) 55%, var(--md-on-surface-variant))` } : undefined}
        >
          {o.icon && <Icon slot="icon" name={o.icon} size={20} />}
          {o.label}
        </m3e-tab>
      ))}
    </m3e-tabs>
  );
}
