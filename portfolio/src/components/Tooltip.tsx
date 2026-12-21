import { onSettled } from 'solid-js';

// One shared tooltip. Uses the top layer (popover) so it also shows above dialogs.
export function Tooltip() {
  let el!: HTMLDivElement;
  onSettled(() => {
    const SEL = '[data-tip],button[aria-label],a[aria-label]';
    let cur: HTMLElement | null = null, timer = 0, last = 0;
    const textOf = (n: HTMLElement) => n.dataset.tip || (n.textContent?.trim() ? '' : n.getAttribute('aria-label') ?? '');
    const find = (t: EventTarget | null) => {
      let n = (t as HTMLElement | null)?.closest?.<HTMLElement>(SEL) ?? null;
      while (n && !textOf(n)) n = n.parentElement?.closest<HTMLElement>(SEL) ?? null;
      return n;
    };
    const place = () => {
      if (!cur) return;
      const r = cur.getBoundingClientRect(), w = el.offsetWidth, h = el.offsetHeight, g = 10, m = 8;
      const above = r.top - m, below = innerHeight - r.bottom - m;
      const side = above >= h + g ? 'top' : below >= h + g ? 'bottom' : above > below ? 'top' : 'bottom';
      const y = Math.min(Math.max(side === 'top' ? r.top - h - g : r.bottom + g, m), innerHeight - h - m);
      const x = Math.min(Math.max(r.left + r.width / 2 - w / 2, m), innerWidth - w - m);
      const ax = Math.min(Math.max(r.left + r.width / 2 - x, 12), w - 12);
      Object.assign(el.style, { left: `${x}px`, top: `${y}px` });
      el.style.setProperty('--ax', `${ax}px`);
      el.dataset.side = side;
    };
    const hide = () => {
      clearTimeout(timer); cur = null; el.classList.remove('on');
      try { el.hidePopover(); } catch {}
      last = Date.now();
    };
    const show = () => {
      if (!cur) return;
      const txt = textOf(cur);
      if (!txt) return;
      el.textContent = txt;
      try { if (!el.matches(':popover-open')) el.showPopover(); } catch {}
      place();
      requestAnimationFrame(() => el.classList.add('on'));
    };
    const start = (n: HTMLElement, delay: number) => { hide(); cur = n; if (delay) timer = window.setTimeout(show, delay); else show(); };
    const over = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const n = find(e.target);
      if (n === cur) return;
      if (!n) { if (cur) hide(); return; }
      start(n, Date.now() - last < 300 ? 0 : 450);
    };
    const out = (e: PointerEvent) => { if (cur && !cur.contains(e.relatedTarget as Node | null)) hide(); };
    const focus = (e: FocusEvent) => { const t = e.target as HTMLElement; if (t.matches?.(':focus-visible')) { const n = find(t); if (n) start(n, 0); } };
    const key = (e: KeyboardEvent) => e.key === 'Escape' && cur && hide();
    document.addEventListener('pointerover', over);
    document.addEventListener('pointerout', out);
    document.addEventListener('pointerdown', hide);
    document.addEventListener('focusin', focus);
    document.addEventListener('focusout', hide);
    document.addEventListener('keydown', key);
    addEventListener('scroll', hide, { passive: true, capture: true });
    addEventListener('resize', hide);
    return () => {
      document.removeEventListener('pointerover', over); document.removeEventListener('pointerout', out); document.removeEventListener('pointerdown', hide);
      document.removeEventListener('focusin', focus); document.removeEventListener('focusout', hide); document.removeEventListener('keydown', key);
      removeEventListener('scroll', hide, true); removeEventListener('resize', hide);
    };
  });
  return <div ref={el} class="tip" role="tooltip" {...{ popover: 'manual' }} />;
}
