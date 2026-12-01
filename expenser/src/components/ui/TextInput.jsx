import { forwardRef, useId } from 'react';
import Icon from './Icon';

/** Outlined text field (@m3e/web `m3e-form-field`) with a floating label, optional leading icon and helper / error line. */
const TextInput = forwardRef(function TextInput(
  { label, error, hint, icon, trailing, required, className = '', id, type = 'text', ...rest },
  ref,
) {
  const autoId = useId();
  const inputId = id || autoId;
  return (
    <m3e-form-field variant="outlined" hide-subscript={error || hint ? "never" : "always"} float-label={['date', 'datetime-local', 'time', 'month'].includes(type) ? 'always' : 'auto'} class={`block w-full ${className}`}>
      {icon && <Icon slot="prefix" name={icon} className="text-on-surface-variant" />}
      {label && (
        <label slot="label" htmlFor={inputId}>
          {label}
        </label>
      )}
      <input ref={ref} id={inputId} type={type} required={required} aria-invalid={!!error} {...rest} />
      {trailing && <span slot="suffix">{trailing}</span>}
      {error ? <span slot="error">{error}</span> : hint ? <span slot="hint">{hint}</span> : null}
    </m3e-form-field>
  );
});

export default TextInput;
