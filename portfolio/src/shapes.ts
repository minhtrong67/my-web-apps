// M3E-style shapes as 96-point polygons; same point count lets clip-path morph between them.
const N = 96;
const TAU = Math.PI * 2;
const mk = (f: (t: number) => number) => {
  const ts = Array.from({ length: N }, (_, i) => (i / N) * TAU - Math.PI / 2);
  const rs = ts.map(f), m = Math.max(...rs);
  return `polygon(${ts.map((t, i) => `${(50 + (49 * rs[i] / m) * Math.cos(t)).toFixed(2)}% ${(50 + (49 * rs[i] / m) * Math.sin(t)).toFixed(2)}%`).join(',')})`;
};
const cookie = (n: number, a: number) => (t: number) => 1 - a + a * Math.cos(n * (t + Math.PI / 2));
const sunny = (n: number, a: number) => (t: number) => { const c = Math.cos(n * (t + Math.PI / 2)); return 1 - a + a * Math.sign(c) * Math.abs(c) ** 0.75; };
const poly = (n: number, round: number) => (t: number) => {
  const a = (((t + Math.PI / 2) % (TAU / n)) + TAU / n) % (TAU / n) - Math.PI / n;
  return (1 - round) * (Math.cos(Math.PI / n) / Math.cos(a)) + round;
};
const squircle = (t: number) => 1 / (Math.abs(Math.cos(t)) ** 4 + Math.abs(Math.sin(t)) ** 4) ** 0.25;

export const SHAPES: Record<string, string> = {
  circle: mk(() => 1), cookie9: mk(cookie(9, 0.07)), cookie6: mk(cookie(6, 0.1)), cookie4: mk(cookie(4, 0.14)),
  sunny: mk(sunny(8, 0.14)), burst: mk(sunny(12, 0.16)), pentagon: mk(poly(5, 0.4)), gem: mk(poly(6, 0.4)),
  diamond: mk(poly(4, 0.45)), triangle: mk(poly(3, 0.5)), squircle: mk(squircle),
};
export const SHAPE_VARS = Object.fromEntries(Object.entries(SHAPES).map(([k, v]) => [`--sh-${k}`, v]));
export const AVATAR_SHAPES = ['cookie9', 'sunny', 'pentagon', 'cookie6', 'gem', 'squircle', 'burst', 'cookie4'];
