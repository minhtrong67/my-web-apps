import { useEffect, useRef, useState } from 'react';
import Icon from './Icon';
import { useT } from '../../i18n';

const THRESHOLD = 72; // px drag distance that arms an action
const SOFT_MAX = 96; // rubber-band starts here
const HARD_MAX = 130;
const HOLD_MS = 280; // press-and-hold time that turns a drag into "reorder"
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

/**
 * Swipe right = edit, swipe left = delete (touch + mouse via Pointer Events).
 * Press and hold, then drag = reorder (pass `reorderId` + `onReorder(fromId, toId)`): the card lifts and is
 * dropped onto another card to take its place.
 * Vertical scrolling is untouched until a horizontal drag is clearly detected,
 * and pointer capture only starts then - so inner buttons stay clickable.
 */
export default function SwipeableItem({ onEdit, onDelete, children, className = '', style, rounded = 'rounded-2xl', disabled = false, reorderId, onReorder, handle = 'center' }) {
  const t = useT();
  const [dragX, setDragX] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [armed, setArmed] = useState(null);
  const [lifted, setLifted] = useState(false);
  const start = useRef({ x: 0, y: 0 });
  const axis = useRef(null);
  const dragRef = useRef(0);
  const outerRef = useRef(null);
  const innerRef = useRef(null);
  const holdTimer = useRef(0);
  const reorder = useRef({ active: false, x: 0, y: 0, scroll: 0, scroller: null, target: null, last: null, raf: 0, swallowClick: false });
  const canReorder = !!(reorderId && onReorder && !disabled);

  // While a card is lifted the page must not scroll under the finger (touch).
  useEffect(() => {
    const el = innerRef.current;
    if (!el) return undefined;
    const block = (e) => reorder.current.active && e.cancelable && e.preventDefault();
    el.addEventListener('touchmove', block, { passive: false });
    return () => el.removeEventListener('touchmove', block);
  }, []);

  useEffect(() => () => {
    clearTimeout(holdTimer.current);
    cancelAnimationFrame(reorder.current.raf);
  }, []);

  function applyLift(clientX, clientY) {
    const r = reorder.current;
    const outer = outerRef.current;
    if (!outer) return;
    const scrollDelta = r.scroller ? r.scroller.scrollTop - r.scroll : 0;
    outer.style.transform = `translate(${clientX - r.x}px, ${clientY - r.y + scrollDelta}px) scale(1.03)`;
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
    innerRef.current?.setPointerCapture?.(e.pointerId);
    setDragging(false);
    setDragX(0);
    setLifted(true);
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
    r.swallowClick = true;
    setTimeout(() => {
      r.swallowClick = false;
    }, 0);
    if (outer) {
      outer.style.transition = 'transform 260ms cubic-bezier(0.2, 0, 0, 1)';
      outer.style.transform = '';
      setTimeout(() => {
        if (outerRef.current) outerRef.current.style.transition = '';
      }, 280);
    }
    setLifted(false);
    if (commit && targetId && targetId !== String(reorderId)) onReorder(reorderId, targetId);
  }

  function onPointerDown(e) {
    if (disabled || (e.pointerType === 'mouse' && e.button !== 0)) return;
    start.current = { x: e.clientX, y: e.clientY };
    axis.current = null;
    setDragging(true);
    if (canReorder) {
      const pointer = { clientX: e.clientX, clientY: e.clientY, pointerId: e.pointerId };
      clearTimeout(holdTimer.current);
      holdTimer.current = setTimeout(() => {
        if (axis.current === null) startReorder(pointer);
      }, HOLD_MS);
    }
  }

  // The grip: pressing it lifts the card straight away (no hold needed).
  function onHandleDown(e) {
    e.stopPropagation();
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    start.current = { x: e.clientX, y: e.clientY };
    axis.current = null;
    startReorder({ clientX: e.clientX, clientY: e.clientY, pointerId: e.pointerId });
  }

  function onPointerMove(e) {
    const r = reorder.current;
    if (r.active) {
      r.last = { clientX: e.clientX, clientY: e.clientY };
      applyLift(e.clientX, e.clientY);
      return;
    }
    if (!dragging || disabled) return;
    const dx = e.clientX - start.current.x;
    const dy = e.clientY - start.current.y;
    if (axis.current === null && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) {
      clearTimeout(holdTimer.current);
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
    clearTimeout(holdTimer.current);
    if (reorder.current.active) {
      finishReorder(e.type === 'pointerup');
      return;
    }
    if (!dragging) return;
    setDragging(false);
    if (axis.current === 'x') {
      if (dragRef.current >= THRESHOLD && onEdit) onEdit();
      else if (dragRef.current <= -THRESHOLD && onDelete) onDelete();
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
      className={`relative h-full ${lifted ? 'z-30 shadow-elev-3' : 'overflow-hidden'} ${rounded} ${className}`}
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
        className={`group relative h-full touch-pan-y select-none ${canReorder ? (lifted ? 'cursor-grabbing' : 'cursor-grab') : ''} ${lifted ? 'opacity-95' : ''}`}
      >
        {children}
        {canReorder && (
          <button
            type="button"
            tabIndex={-1}
            aria-label={t('common.dragHandle')}
            title={t('common.dragHandle')}
            onPointerDown={onHandleDown}
            className={`state-layer absolute right-1.5 z-10 flex h-9 w-9 touch-none cursor-grab items-center justify-center rounded-full text-on-surface-variant active:cursor-grabbing ${handle === 'top' ? 'top-1.5' : 'top-1/2 -translate-y-1/2'}`}
          >
            <Icon name="drag_indicator" size={22} />
          </button>
        )}
      </div>
    </div>
  );
}
