import { createSignal } from 'solid-js';
const read = (k: string, d: string) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } };
export type Sig<T> = readonly [() => T, (v: T) => void, T];
type W<T> = T extends string ? string : T extends number ? number : T extends boolean ? boolean : T;
function p<T extends string | number | boolean>(key: string, def: T): Sig<W<T>> {
  const raw = read(key, String(def));
  const v = (typeof def === 'number' ? Number(raw) : typeof def === 'boolean' ? raw === 'true' : raw) as T;
  const [g, s] = createSignal<any>(v);
  return [g, (x: W<T>) => (s as (x: W<T>) => void)(x), def as W<T>];
}
export const S = {
  theme: p('theme', 'system'), hue: p('hue', 355), source: p('source', 'preset'), variant: p('variant', 'tonal'), contrast: p('contrast', 'standard'),
  shape: p('shape', 'soft'), avatar: p('avatar', 'auto'), motion: p('motion', 'expressive'), bg: p('bg', true), glow: p('glow', true),
  font: p('font', 'm3e'), size: p('size', 'm'), density: p('density', 'comfortable'),
};
export const resetAll = () => Object.values(S).forEach(([, set, def]) => (set as (v: unknown) => void)(def));
export const [settingsOpen, setSettingsOpen] = createSignal(false);
export const SEEDS = [['Rose', 355], ['Plum', 320], ['Coral', 28], ['Amber', 75], ['Teal', 190], ['Blue', 255]] as const;
