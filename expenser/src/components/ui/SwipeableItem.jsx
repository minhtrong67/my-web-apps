import { useEffect, useRef, useState } from 'react';
import Icon from './Icon';
import { releaseRects } from '../../utils/reorderFx';

const THRESHOLD = 72; // px drag distance that arms an action
const SOFT_MAX = 96; // rubber-band starts here
const HARD_MAX = 130;
const MOVE_SLOP = 6; // px a card in reorder mode must travel before it lifts
const EDGE = 90; // px from the viewport edge where dragging auto-scrolls

function withResistance(dx) {
  const abs = Math.abs(dx);
  if (abs <= SOFT_MAX) return dx;
  return Math.sign(dx) * Math.min(SOFT_MAX + (abs - SOFT_MAX) * 0.35, HARD_MAX);
}

function getScroller(el) {
  for (let node = el.parentElement; node; node = node.parentElement) {
    const { overflowY } = getComputedStyle(node);
    if ((overflowY === 'auto' || overflowY === 'scroll') && node.scrollHeight > node.clientHeight) return node;
  }
  return document.scrollingElement;
}

function vibrate(ms = 8) {
  try {
    navigator.vibrate?.(ms);
  } catch {
    /* not supported */
  }
}

const INTERACTIVE = 'button, a, input, textarea, select, label, [role="button"], m3e-button, m3e-icon-button, m3e-fab, m3e-filter-chip';

/**
 * Swipe right = edit, swipe left = delete (touch + mouse via Pointer Events).
 * Tap a card (pass `reorderId` + `onReorder(fromId, toId)`) to switch it into reorder mode: swiping is off,
 * the card is highlighted, and dragging it lifts it so it can be dropped onto another card to take its place.
 * Tap it again, tap elsewhere, or press Esc to leave reorder mode.
 * Vertical scrolling is untouched until a horizontal drag is clearly detected,
 * and pointer capture only starts then - so inner buttons stay clickable.
 */
export default function SwipeableItem({ onEdit, onDelete, children, className = '', style, rounded = 'rounded-2xl', disabled = false, reorderId, onReorder }) {
  const [dragX, setDragX] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [armed, setArmed] = useState(null);
  const [lifted, setLifted] = useState(false);
  const [mode, setMode] = useState(false); // reorder mode (card selected for dragging)
  const pending = useRef(false);
  const start = useRef({ x: 0, y: 0 });
  const axis = useRef(null);
  const dragRef = useRef(0);
  const outerRef = useRef(null);
  const innerRef = useRef(null);
  const reorder = useRef({ active: false, x: 0, y: 0, scroll: 0, scroller: null, target: null, last: null, raf: 0, swallowClick: false });
  const canReorder = !!(reorderId && onReorder && !disabled);
  const modeOn = mode && canReorder;

  // While a card is lifted the page must not scroll under the finger (touch).
  useEffect(() => {
    const el = innerRef.current;
    if (!el) return undefined;
    const block = (e) => reorder.current.active && e.cancelable && e.preventDefault();
    el.addEventListener('touchmove', block, { passive: false });
    return () => el.removeEventListener('touchmove', block);
  }, []);

  useEffect(() => () => {
    cancelAnimationFrame(reorder.current.raf);
  }, []);

  // Only one card is in reorder mode at a time.
  useEffect(() => {
    const other = (e) => String(e.detail) !== String(reorderId) && setMode(false);
    window.addEventListener('expenser:reorder', other);
    return () => window.removeEventListener('expenser:reorder', other);
  }, [reorderId]);

  // Leave reorder mode on an outside press or Esc.
  useEffect(() => {
    if (!modeOn) return undefined;
    const down = (e) => !outerRef.current?.contains(e.target) && setMode(false);
    const key = (e) => e.key === 'Escape' && setMode(false);
    document.addEventListener('pointerdown', down, true);
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('pointerdown', down, true);
      document.removeEventListener('keydown', key);
    };
  }, [modeOn]);

  function applyLift(clientX, clientY) {
    const r = reorder.current;
    const outer = outerRef.current;
    if (!outer) return;
    const scrollDelta = r.scroller ? r.scroller.scrollTop - r.scroll : 0;
    outer.style.transform = `translate(${clientX - r.x}px, ${clientY - r.y + scrollDelta}px) scale(1.045) rotate(${Math.max(-2.5, Math.min(2.5, (clientX - (r.last?.clientX ?? clientX)) * 0.12))}deg)`;
    // Which card is under the pointer? (the lifted one ignores the pointer meanwhile)
    outer.style.pointerEvents = 'none';
    const hit = document.elementFromPoint(clientX, clientY)?.closest('[data-reorder-id]');
    outer.style.pointerEvents = '';
    const target = hit && hit !== outer ? hit : null;
    if (target !== r.target) {
      r.target?.removeAttribute('data-drop-target');
      target?.setAttribute('data-drop-target', '');
      r.target = target;
    }
  }

  function autoScroll() {
    const r = reorder.current;
    if (!r.active || !r.last) return;
    const { clientY } = r.last;
    const h = window.innerHeight;
    const speed = clientY < EDGE ? -((EDGE - clientY) / EDGE) * 14 : clientY > h - EDGE ? ((clientY - (h - EDGE)) / EDGE) * 14 : 0;
    if (speed && r.scroller) {
      r.scroller.scrollTop += speed;
      applyLift(r.last.clientX, r.last.clientY);
    }
    r.raf = requestAnimationFrame(autoScroll);
  }

  function startReorder(e) {
    const r = reorder.current;
    r.active = true;
    r.x = start.current.x;
    r.y = start.current.y;
    r.scroller = getScroller(outerRef.current);
    r.scroll = r.scroller?.scrollTop || 0;
    r.last = { clientX: e.clientX, clientY: e.clientY };
    if (outerRef.current) {
      outerRef.current.style.transition = 'transform 180ms cubic-bezier(0.2, 0, 0, 1), box-shadow 180ms';
      outerRef.current.style.willChange = 'transform';
      setTimeout(() => {
        if (reorder.current.active && outerRef.current) outerRef.current.style.transition = 'transform 70ms linear';
      }, 190);
    }
    innerRef.current?.setPointerCapture?.(e.pointerId);
    setDragging(false);
    setDragX(0);
    setLifted(true);
    document.body.setAttribute('data-reordering', '');
    vibrate(14);
    r.raf = requestAnimationFrame(autoScroll);
  }

  function finishReorder(commit) {
    const r = reorder.current;
    cancelAnimationFrame(r.raf);
    const outer = outerRef.current;
    const targetId = r.target?.getAttribute('data-reorder-id');
    r.target?.removeAttribute('data-drop-target');
    r.target = null;
    r.active = false;
    document.body.removeAttribute('data-reordering');
    r.swallowClick = true;
    setTimeout(() => {
      r.swallowClick = false;
    }, 0);
    if (outer) {
      const willMove = commit && targetId && targetId !== String(reorderId);
      outer.style.willChange = '';
      if (willMove) {
        // The list is about to re-order: remember where the card was let go so it can glide into its new slot.
        releaseRects.set(String(reorderId), outer.getBoundingClientRect());
        outer.style.transition = '';
        outer.style.transform = '';
      } else {
        outer.style.transition = 'transform 280ms cubic-bezier(0.2, 0, 0, 1)';
        outer.style.transform = '';
        setTimeout(() => {
          if (outerRef.current) outerRef.current.style.transition = '';
        }, 300);
      }
    }
    setLifted(false);
    if (commit && targetId && targetId !== String(reorderId)) onReorder(reorderId, targetId);
  }

  function onPointerDown(e) {
    if (disabled || (e.pointerType === 'mouse' && e.button !== 0)) return;
    start.current = { x: e.clientX, y: e.clientY };
    axis.current = null;
    if (modeOn) {
      // Reorder mode: no swiping - the next move lifts the card, a plain tap leaves the mode.
      pending.current = true;
      e.currentTarget.setPointerCapture?.(e.pointerId);
      return;
    }
    setDragging(true);
  }

  function onPointerMove(e) {
    const r = reorder.current;
    if (r.active) {
      r.last = { clientX: e.clientX, clientY: e.clientY };
      applyLift(e.clientX, e.clientY);
      return;
    }
    if (pending.current) {
      if (Math.hypot(e.clientX - start.current.x, e.clientY - start.current.y) > MOVE_SLOP) {
        pending.current = false;
        startReorder({ clientX: e.clientX, clientY: e.clientY, pointerId: e.pointerId });
        applyLift(e.clientX, e.clientY);
      }
      return;
    }
    if (!dragging || disabled) return;
    const dx = e.clientX - start.current.x;
    const dy = e.clientY - start.current.y;
    if (axis.current === null && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) {
      axis.current = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
      if (axis.current === 'x') e.currentTarget.setPointerCapture?.(e.pointerId);
    }
    if (axis.current !== 'x') return;
    let next = dx;
    if (!onEdit && next > 0) next = 0;
    if (!onDelete && next < 0) next = 0;
    next = withResistance(next);
    dragRef.current = next;
    setDragX(next);
    const nextArmed = next >= THRESHOLD ? 'edit' : next <= -THRESHOLD ? 'delete' : null;
    setArmed((prev) => {
      if (nextArmed && nextArmed !== prev) vibrate();
      return nextArmed;
    });
  }

  function onPointerUp(e) {
    if (reorder.current.active) {
      finishReorder(e.type === 'pointerup');
      setMode(false);
      return;
    }
    if (pending.current) {
      // Tapped the selected card again: leave reorder mode.
      pending.current = false;
      setMode(false);
      return;
    }
    if (!dragging) return;
    setDragging(false);
    const tap = axis.current === null && e.type === 'pointerup' && Math.hypot(e.clientX - start.current.x, e.clientY - start.current.y) < 8;
    if (axis.current === 'x') {
      if (dragRef.current >= THRESHOLD && onEdit) onEdit();
      else if (dragRef.current <= -THRESHOLD && onDelete) onDelete();
    } else if (tap && canReorder && !e.target.closest?.(INTERACTIVE)) {
      setMode(true);
      window.dispatchEvent(new CustomEvent('expenser:reorder', { detail: reorderId }));
      vibrate(10);
    }
    dragRef.current = 0;
    setDragX(0);
    setArmed(null);
    axis.current = null;
  }

  const editProgress = Math.min(1, Math.max(0, dragX) / THRESHOLD);
  const deleteProgress = Math.min(1, Math.max(0, -dragX) / THRESHOLD);
  const anim = dragging ? 'none' : 'opacity 250ms ease, transform 250ms ease';

  return (
    <div
      ref={outerRef}
      data-reorder-id={canReorder ? reorderId : undefined}
      data-lifted={lifted ? '' : undefined}
      className={`relative h-full ${lifted ? 'z-30 shadow-[0_18px_40px_rgba(0,0,0,0.35)]' : 'overflow-hidden'} ${modeOn && !lifted ? 'z-10 scale-[1.02] shadow-elev-3 ring-2 ring-primary' : ''} transition-[transform,box-shadow] duration-200 ${rounded} ${className}`}
      style={style}
    >
      {onEdit && (
        <div className="absolute inset-y-0 left-0 flex w-full items-center justify-start bg-primary pl-5 text-on-primary" style={{ opacity: editProgress, transition: anim }}>
          <span style={{ transform: `scale(${0.7 + editProgress * (armed === 'edit' ? 0.45 : 0.3)})`, transition: anim }}>
            <Icon name="edit" size={22} />
          </span>
        </div>
      )}
      {onDelete && (
        <div className="absolute inset-y-0 right-0 flex w-full items-center justify-end bg-error pr-5 text-on-error" style={{ opacity: deleteProgress, transition: anim }}>
          <span style={{ transform: `scale(${0.7 + deleteProgress * (armed === 'delete' ? 0.45 : 0.3)})`, transition: anim }}>
            <Icon name="delete" size={22} />
          </span>
        </div>
      )}
      <div
        ref={innerRef}
        onClickCapture={(e) => {
          if (reorder.current.swallowClick) {
            e.stopPropagation();
            e.preventDefault();
          }
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        style={{
          transform: `translateX(${dragX}px)`,
          transition: dragging ? 'none' : 'transform 350ms cubic-bezier(0.2, 0, 0, 1)',
          willChange: dragging ? 'transform' : 'auto',
        }}
        className={`group relative h-full select-none ${modeOn ? 'touch-none' : 'touch-pan-y'} ${canReorder ? (lifted ? 'cursor-grabbing' : modeOn ? 'cursor-grab' : 'cursor-pointer') : ''}`}
      >
        {children}
      </div>
    </div>
  );
}
