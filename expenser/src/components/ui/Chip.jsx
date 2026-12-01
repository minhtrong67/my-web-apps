import { useRef } from 'react';
import Icon from './Icon';

/** Filter chip (@m3e/web). Controlled: the parent's `selected` always wins over the chip's own toggle. */
export default function Chip({ selected = false, onClick, children, icon, className = '' }) {
  const latest = useRef(selected);
  latest.current = selected;

  function handleClick(e) {
    const el = e.currentTarget;
    onClick?.(e);
    requestAnimationFrame(() => {
      el.selected = latest.current;
    });
  }

  return (
    <m3e-filter-chip selected={selected} onClick={handleClick} class={`shrink-0 ${className}`}>
      {icon && !selected ? <Icon slot="icon" name={icon} size={18} /> : null}
      {children}
    </m3e-filter-chip>
  );
}
