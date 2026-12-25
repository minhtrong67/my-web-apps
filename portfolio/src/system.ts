import { createSignal } from 'solid-js';
import { rgbToOklch, avatarHue } from './color';
import { S } from './settings';

// Browsers expose the real OS accent only to installed web apps.
export const isInstalled = () => matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone === true;
export const hasDropper = () => typeof window !== 'undefined' && 'EyeDropper' in window;

let deferred: any = null;
export const [canInstall, setCanInstall] = createSignal(false);
if (typeof window !== 'undefined') addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; setCanInstall(true); });
export const install = async () => { await deferred?.prompt(); deferred = null; setCanInstall(false); };

// Any CSS color -> [r, g, b], via canvas so every color() syntax works.
export function toRgb(css: string): [number, number, number] {
  const x = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
  x.fillStyle = css; x.fillRect(0, 0, 1, 1);
  const d = x.getImageData(0, 0, 1, 1).data;
  return [d[0], d[1], d[2]];
}
export const toHex = (rgb: number[]) => `#${rgb.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
function systemCss() {
  const el = document.createElement('i'); el.style.color = 'AccentColor'; document.body.appendChild(el);
  const c = getComputedStyle(el).color; el.remove();
  return c;
}

/** Apply a picked color to the active design style. */
export function applyColor(css: string, source: string) {
  const rgb = toRgb(css);
  if (S.design[0]() === 'fluent') { S.faccent[1](toHex(rgb)); S.fsource[1](source); return; }
  const o = rgbToOklch(...rgb);
  S.hue[1](Math.round(o.h)); S.cs[1](Math.round(Math.min(1, o.C / 0.12) * 100) / 100); S.source[1](source);
}
export function syncSystem() {
  if (!isInstalled()) return false;
  applyColor(systemCss(), 'system');
  return true;
}
/** Re-read a live source (on load and when the window is focused again). */
export async function refreshSource(avatar: string) {
  const src = S.design[0]() === 'fluent' ? S.fsource[0]() : S.source[0]();
  if (src === 'system') syncSystem();
  if (src === 'avatar') {
    const h = await avatarHue(avatar).catch(() => null);
    if (h == null) return;
    if (S.design[0]() === 'fluent') S.faccent[1](toHex(toRgb(`oklch(.55 .16 ${h})`)));
    else { S.hue[1](h); S.cs[1](1); }
  }
}
export async function pickFromScreen() {
  try { applyColor((await new (window as any).EyeDropper().open()).sRGBHex, 'screen'); } catch {}
}
