import { useEffect, useState } from "react";
import * as m from "@material/material-color-utilities";

export const VARIANTS = { TonalSpot: m.SchemeTonalSpot, Expressive: m.SchemeExpressive, Vibrant: m.SchemeVibrant, Fidelity: m.SchemeFidelity, Content: m.SchemeContent, Rainbow: m.SchemeRainbow, FruitSalad: m.SchemeFruitSalad, Neutral: m.SchemeNeutral, Monochrome: m.SchemeMonochrome };
const DEFAULT = { mode: "system", seed: "#8e4ec6", variant: "TonalSpot" as keyof typeof VARIANTS, contrast: 0, radius: 1, scale: 100, weight: 600, font: "Google Sans Flex", motion: "expressive", cols: 4, shape: "cookie", glass: true, auto: true, device: false };
const memo = new Map<string, string>();
export async function colorOf(url: string) {
  if (memo.has(url)) return memo.get(url)!;
  const img = new Image(); img.crossOrigin = "anonymous"; img.src = url;
  await img.decode();
  const g = Object.assign(document.createElement("canvas"), { width: 48, height: 27 }).getContext("2d", { willReadFrequently: true })!;
  g.drawImage(img, 0, 0, 48, 27);
  const d = g.getImageData(0, 0, 48, 27).data, px: number[] = [];
  for (let i = 0; i < d.length; i += 4) px.push(((255 << 24) | (d[i] << 16) | (d[i + 1] << 8) | d[i + 2]) >>> 0);
  const hex = m.hexFromArgb(m.Score.score(m.QuantizerCelebi.quantize(px, 64))[0]);
  memo.set(url, hex);
  return hex;
}
function systemAccent() {
  const e = Object.assign(document.createElement("i"), { style: "color:AccentColor" });
  document.body.append(e);
  const c = getComputedStyle(e).color.match(/\d+/g); e.remove();
  return c && c.length >= 3 ? "#" + c.slice(0, 3).map(n => (+n).toString(16).padStart(2, "0")).join("") : null;
}export type Config = typeof DEFAULT;
const ROLES = ["primary", "onPrimary", "primaryContainer", "onPrimaryContainer", "secondary", "secondaryContainer", "onSecondaryContainer", "tertiary", "tertiaryContainer", "onTertiaryContainer", "surface", "onSurface", "surfaceContainer", "surfaceContainerHigh", "outline", "inverseSurface", "inverseOnSurface"] as const;
const SPRING: Record<string, string> = { expressive: "cubic-bezier(.3,1.35,.5,1)", standard: "cubic-bezier(.2,0,0,1)", off: "linear" };

const css = (r: string) => "--" + r.replace(/[A-Z]/g, c => "-" + c.toLowerCase());
for (const r of ROLES) try { CSS.registerProperty({ name: css(r), syntax: "<color>", inherits: true, initialValue: "#141218" }); } catch { /* đã đăng ký */ }

export function useConfig() {
  const [cfg, setCfg] = useState<Config>(() => { try { return { ...DEFAULT, ...JSON.parse(localStorage.getItem("cfg4") ?? "{}") }; } catch { return DEFAULT; } });
  useEffect(() => {
    const mq = matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const dark = cfg.mode === "dark" || (cfg.mode === "system" && mq.matches);
      const scheme = new VARIANTS[cfg.variant](m.Hct.fromInt(m.argbFromHex(cfg.device ? systemAccent() ?? cfg.seed : cfg.seed)), dark, cfg.contrast);
      const el = document.documentElement;
      for (const r of ROLES) el.style.setProperty(css(r), m.hexFromArgb(scheme[r]));
      el.style.colorScheme = dark ? "dark" : "light";
      el.style.fontSize = cfg.scale * 0.9375 + "%";
      el.style.transition = cfg.motion === "off" ? "none" : ROLES.map(r => css(r) + " .45s").join();
      el.dataset.glass = cfg.glass ? "on" : "off";
      el.style.fontFamily = cfg.font === "Font hệ thống" ? "system-ui, sans-serif" : `"${cfg.font}", system-ui, sans-serif`;
      el.style.setProperty("--r", String(cfg.radius));
      el.style.setProperty("--w", String(cfg.weight));
      el.style.setProperty("--spring", SPRING[cfg.motion]);
      el.dataset.motion = cfg.motion;
    };
    apply(); mq.addEventListener("change", apply);
    try { localStorage.setItem("cfg4", JSON.stringify(cfg)); } catch { /* bỏ qua */ }
    return () => mq.removeEventListener("change", apply);
  }, [cfg]);
  return { cfg, set: (p: Partial<Config>) => setCfg(c => ({ ...c, ...p })), reset: () => setCfg(DEFAULT) };
}
