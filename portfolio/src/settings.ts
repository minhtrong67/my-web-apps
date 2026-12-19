import { createSignal } from 'solid-js';
const ls = (k: string, d: string) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } };
export type Mode = 'light' | 'dark' | 'system';
export type Shape = 'sharp' | 'soft' | 'expressive';
export const [mode, setMode] = createSignal<Mode>(ls('theme', 'system') as Mode);
export const [hue, setHue] = createSignal(Number(ls('hue', '355')));
export const [shape, setShape] = createSignal<Shape>(ls('shape', 'soft') as Shape);
export const [calm, setCalm] = createSignal(ls('calm', '0') === '1');
export const [settingsOpen, setSettingsOpen] = createSignal(false);
