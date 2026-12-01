import { forwardRef, useEffect, useId, useRef } from 'react';
import Icon from './Icon';

function mergeRefs(...refs) {
  return (node) => {
    refs.forEach((r) => {
      if (typeof r === 'function') r(node);
      else if (r) r.current = node;
    });
  };
}

/** Outlined textarea that grows with its content. */
const Textarea = forwardRef(function Textarea(
  { label, error, hint, icon, value, onChange, className = '', id, ...rest },
  ref,
) {
  const innerRef = useRef(null);
  const autoId = useId();
  const inputId = id || autoId;

  function resize(el) {
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }

  useEffect(() => {
    resize(innerRef.current);
  }, [value]);

  return (
    <m3e-form-field variant="outlined" hide-subscript={error || hint ? "never" : "always"} class={`block w-full ${className}`}>
      {icon && <Icon slot="prefix" name={icon} className="text-on-surface-variant" />}
      {label && (
        <label slot="label" htmlFor={inputId}>
          {label}
        </label>
      )}
      <textarea
        ref={mergeRefs(innerRef, ref)}
        id={inputId}
        rows={1}
        value={value}
        onChange={(e) => {
          resize(e.target);
          onChange?.(e);
        }}
        aria-invalid={!!error}
        {...rest}
      />
      {error ? <span slot="error">{error}</span> : hint ? <span slot="hint">{hint}</span> : null}
    </m3e-form-field>
  );
});

export default Textarea;
