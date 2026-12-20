// Material You-style hue extraction (OKLCH hue of the most colorful pixels).
const lin = (c: number) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
export function rgbToOklch(r: number, g: number, b: number) {
  const [R, G, B] = [lin(r), lin(g), lin(b)];
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const k = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return { L, C: Math.hypot(a, k), h: ((Math.atan2(k, a) * 180) / Math.PI + 360) % 360 };
}
function hueFrom(src: CanvasImageSource): number | null {
  const c = document.createElement('canvas'); c.width = c.height = 48;
  const x = c.getContext('2d', { willReadFrequently: true })!;
  x.drawImage(src, 0, 0, 48, 48);
  const d = x.getImageData(0, 0, 48, 48).data;
  const bins = Array.from({ length: 36 }, () => ({ w: 0, s: 0, c: 0 }));
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 128) continue;
    const o = rgbToOklch(d[i], d[i + 1], d[i + 2]);
    if (o.C < 0.03 || o.L < 0.15 || o.L > 0.95) continue;
    const w = o.C * o.C, b = bins[Math.floor(o.h / 10) % 36], r = (o.h * Math.PI) / 180;
    b.w += w; b.s += w * Math.sin(r); b.c += w * Math.cos(r);
  }
  const best = bins.reduce((a, b) => (b.w > a.w ? b : a));
  return best.w ? Math.round(((Math.atan2(best.s, best.c) * 180) / Math.PI + 360) % 360) : null;
}
export async function avatarHue(url: string) {
  const img = new Image(); img.crossOrigin = 'anonymous'; img.src = url; await img.decode();
  return hueFrom(img);
}
export async function fileHue(f: File) { return hueFrom(await createImageBitmap(f)); }
export function systemHue() {
  const el = document.createElement('i'); el.style.color = 'AccentColor'; document.body.appendChild(el);
  const m = getComputedStyle(el).color.match(/[\d.]+/g); el.remove();
  if (!m) return null;
  const o = rgbToOklch(+m[0], +m[1], +m[2]);
  return o.C < 0.02 ? null : Math.round(o.h);
}
