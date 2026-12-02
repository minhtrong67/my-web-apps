import { useLayoutEffect, useRef } from 'react';
import { releaseRects } from '../utils/reorderFx';

/**
 * FLIP animation for a re-ordered grid: when `orderKey` changes, every direct child with `data-reorder-id`
 * glides from its old slot to its new one; a card that was just dropped glides from where it was let go.
 */
export function useFlip(containerRef, orderKey) {
  const previous = useRef(new Map());

  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const next = new Map();
    [...container.children].forEach((el) => {
      const id = el.getAttribute('data-reorder-id');
      if (!id) return;
      next.set(id, { left: el.offsetLeft, top: el.offsetTop });
      if (reduce) return;
      const dropped = releaseRects.get(id);
      const before = previous.current.get(id);
      let from = null;
      if (dropped) {
        const now = el.getBoundingClientRect();
        from = { dx: dropped.left - now.left, dy: dropped.top - now.top, scale: 1.045 };
        releaseRects.delete(id);
      } else if (before && (Math.abs(before.left - el.offsetLeft) > 1 || Math.abs(before.top - el.offsetTop) > 1)) {
        from = { dx: before.left - el.offsetLeft, dy: before.top - el.offsetTop, scale: 1 };
      }
      if (!from) return;
      el.style.zIndex = from.scale > 1 ? '20' : '10';
      const anim = el.animate(
        [{ transform: `translate(${from.dx}px, ${from.dy}px) scale(${from.scale})` }, { transform: 'none' }],
        { duration: 380, easing: 'cubic-bezier(0.2, 0, 0, 1)' },
      );
      anim.onfinish = () => {
        el.style.zIndex = '';
      };
    });
    previous.current = next;
  }, [containerRef, orderKey]);
}
