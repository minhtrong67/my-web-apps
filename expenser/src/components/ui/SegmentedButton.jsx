import Icon from './Icon';

/**
 * M3 Expressive connected button group (@m3e/web): the selected segment is a filled pill, the others
 * have squarer inner corners and morph when the selection moves.
 * options: [{ id, label, icon?, tone? }]  - `tone` ('expense' | 'income') gives the selected segment semantic colours.
 */
// Selected segment = primary pill; tighter side padding so three labels fit on a phone.
const SEGMENT_STYLE = {
  '--m3e-button-selected-container-color': 'var(--md-primary)',
  '--m3e-button-selected-label-text-color': 'var(--md-on-primary)',
  '--m3e-button-selected-icon-color': 'var(--md-on-primary)',
  '--m3e-button-small-leading-space': '0.75rem',
  '--m3e-button-small-trailing-space': '0.75rem',
  '--m3e-button-medium-leading-space': '1rem',
  '--m3e-button-medium-trailing-space': '1rem',
};

const DENSE = { '--m3e-button-small-leading-space': '0.25rem', '--m3e-button-small-trailing-space': '0.25rem' };

const toneStyle = (tone) => ({
  '--m3e-button-selected-container-color': `var(--md-${tone}-container)`,
  '--m3e-button-selected-label-text-color': `var(--md-on-${tone}-container)`,
  '--m3e-button-selected-icon-color': `var(--md-on-${tone}-container)`,
});

export default function SegmentedButton({ options, value, onChange, className = '', ariaLabel, size = 'small', dense = false }) {
  return (
    <m3e-button-group variant="connected" size={size} role="radiogroup" aria-label={ariaLabel} class={`flex w-full ${className}`}>
      {options.map((o) => {
        const active = o.id === value;
        return (
          <m3e-button
            key={o.id}
            variant="tonal"
            size={size}
            toggle
            selected={active}
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.id)}
            class="min-w-0 flex-1"
            style={{ ...SEGMENT_STYLE, ...(dense ? DENSE : {}), ...(o.tone ? toneStyle(o.tone) : {}) }}
          >
            {o.icon ? <Icon slot="icon" name={o.icon} size={18} /> : null}
            {o.label}
          </m3e-button>
        );
      })}
    </m3e-button-group>
  );
}
