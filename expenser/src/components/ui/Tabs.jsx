import { useEffect } from 'react';
import Icon from './Icon';

// Swipes that start here belong to something else (card swipe, horizontal scrolling, text fields, overlays).
const NO_SWIPE = '[data-reorder-id], [data-no-tab-swipe], [data-modal], m3e-dialog, input, textarea, select, m3e-tabs, [class*="overflow-x-auto"]';
const MIN_DX = 70;

/**
 * Page-level tab bar (@m3e/web `m3e-tabs`): equal-width tabs with a sliding indicator, used above content
 * that React renders itself, so there are no m3e tab panels.
 * options: [{ id, label, icon?, tone? }]  - `tone` ('expense' | 'income') colours the selected tab and its indicator,
 * so the two sides are told apart by colour *and* by icon + label.
 */
export default function Tabs({ options, value, onChange, ariaLabel, className = '', swipe = true }) {
  // Swipe left / right anywhere on the page (touch only) to move to the next / previous tab.
  useEffect(() => {
    if (!swipe) return undefined;
    let start = null;
    const onStart = (e) => {
      const t = e.touches[0];
      start = e.touches.length === 1 && !e.target.closest?.(NO_SWIPE) ? { x: t.clientX, y: t.clientY, at: Date.now() } : null;
    };
    const onEnd = (e) => {
      if (!start) return;
      const t = e.changedTouches[0];
      const dx = t.clientX - start.x;
      const dy = t.clientY - start.y;
      const quick = Date.now() - start.at < 800;
      start = null;
      if (!quick || Math.abs(dx) < MIN_DX || Math.abs(dx) < Math.abs(dy) * 1.8) return;
      const next = options[options.findIndex((o) => o.id === value) + (dx < 0 ? 1 : -1)];
      if (!next) return;
      navigator.vibrate?.(8);
      onChange(next.id);
    };
    document.addEventListener('touchstart', onStart, { passive: true });
    document.addEventListener('touchend', onEnd, { passive: true });
    return () => {
      document.removeEventListener('touchstart', onStart);
      document.removeEventListener('touchend', onEnd);
    };
  }, [swipe, options, value, onChange]);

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
