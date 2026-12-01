import Icon from './Icon';

/**
 * Page-level tab bar (@m3e/web `m3e-tabs`): equal-width tabs with a sliding indicator, used above content
 * that React renders itself, so there are no m3e tab panels.
 * options: [{ id, label, icon? }]
 */
export default function Tabs({ options, value, onChange, ariaLabel, className = '' }) {
  return (
    <m3e-tabs stretch disable-swipe variant="secondary" aria-label={ariaLabel} class={`block w-full border-b border-outline-variant/60 ${className}`}>
      {options.map((o) => (
        <m3e-tab key={o.id} selected={o.id === value} onClick={() => o.id !== value && onChange(o.id)}>
          {o.icon && <Icon slot="icon" name={o.icon} size={20} />}
          {o.label}
        </m3e-tab>
      ))}
    </m3e-tabs>
  );
}
