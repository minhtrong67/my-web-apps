import { createSignal } from 'solid-js';
const read = (k: string, d: string) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } };
export type Sig<T> = readonly [() => T, (v: T) => void, T];
type W<T> = T extends string ? string : T extends number ? number : T extends boolean ? boolean : T;
function p<T extends string | number | boolean>(key: string, def: T): Sig<W<T>> {
  const raw = read(key, String(def));
  const v = (typeof def === 'number' ? Number(raw) : typeof def === 'boolean' ? raw === 'true' : raw) as T;
  const [g, s] = createSignal<any>(v);
  // Stored only when set, so changed defaults still reach visitors.
  const set = (x: W<T>) => { (s as (x: W<T>) => void)(x); try { localStorage.setItem(key, String(x)); } catch {} };
  return [g, set, def as W<T>];
}
export const S = {
  theme: p('theme', 'system'), hue: p('hue', 320), source: p('source', 'avatar'), variant: p('variant', 'tonal'), contrast: p('contrast', 'standard'),
  shape: p('shape', 'soft'), avatar: p('avatar', 'auto'), motion: p('motion', 'expressive'), bg: p('bg', true), glow: p('glow', true),
  font: p('font', 'm3e'), design: p('design', 'm3e'), cs: p('cs', 1), frost: p('frost', true),
  mica: p('mica', true), reveal: p('reveal', true), faccent: p('faccent', '#0078d4'), fsource: p('fsource', 'avatar'),
  fcorner: p('fcorner', 'round'), seed: p('seed', ''), fanim: p('fanim', true), fsize: p('fsize', 100), fcompact: p('fcompact', false), ffont: p('ffont', 'segoe'), size: p('size', 'm'), density: p('density', 'comfortable'),
};
export const resetAll = () => Object.entries(S).forEach(([k, [, set, def]]) => {
  if (k === 'design') return;
  (set as (v: unknown) => void)(def);
  try { localStorage.removeItem(k); } catch {}
});
export const [settingsOpen, setSettingsOpen] = createSignal(false);
export const SEEDS = [['Rose', 355], ['Plum', 320], ['Coral', 28], ['Amber', 75], ['Teal', 190], ['Blue', 255]] as const;
