import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useOutletContext } from 'react-router-dom';
import Icon from './Icon';

const QUERY = '(min-width: 1024px)';

/**
 * Page-level floating action button (@m3e/web). Rendered into the layout's FAB column so it stacks
 * with the back-to-top button. Extended (icon + label) on large screens, icon only on phones.
 */
export default function Fab({ label, onClick, icon = 'add' }) {
  const ctx = useOutletContext();
  const slot = ctx?.fabSlot;
  const [wide, setWide] = useState(() => window.matchMedia(QUERY).matches);

  useEffect(() => {
    const mq = window.matchMedia(QUERY);
    const on = (e) => setWide(e.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);

  if (!slot) return null;
  return createPortal(
    <m3e-fab variant="primary-container" size="medium" extended={wide} aria-label={label} title={label} onClick={onClick} class="animate-scale-in">
      <Icon name={icon} size={24} />
      <span slot="label">{label}</span>
    </m3e-fab>,
    slot,
  );
}
