import Icon from './Icon';
import { m3eContent } from '../../utils/m3eVars';

// M3 Expressive buttons (@m3e/web): shape-morphing on press, spring motion, state layers.
// App variants map onto the five M3E variants; the "danger" ones recolour through M3E's CSS custom properties.
const M3E_VARIANT = {
  filled: 'filled',
  tonal: 'tonal',
  elevated: 'elevated',
  outlined: 'outlined',
  text: 'text',
  danger: 'filled',
  'outlined-danger': 'outlined',
  'text-danger': 'text',
};

const DANGER = {
  danger: { '--m3e-button-container-color': 'var(--md-error)', ...m3eContent('var(--md-on-error)') },
  'outlined-danger': m3eContent('var(--md-error)'),
  'text-danger': m3eContent('var(--md-error)'),
};

const M3E_SIZE = { sm: 'extra-small', md: 'small', lg: 'medium' };

export default function Button({ children, variant = 'filled', size = 'md', loading = false, disabled = false, icon, className = '', type = 'button', style, ...rest }) {
  return (
    <m3e-button
      type={type}
      variant={M3E_VARIANT[variant]}
      size={M3E_SIZE[size]}
      disabled={disabled || loading}
      class={`select-none whitespace-nowrap ${className}`}
      style={{ ...DANGER[variant], ...style }}
      {...rest}
    >
      {loading ? <m3e-loading-indicator slot="icon" style={{ width: 20, height: 20 }} /> : icon ? <Icon slot="icon" name={icon} size={18} /> : null}
      {children}
    </m3e-button>
  );
}
