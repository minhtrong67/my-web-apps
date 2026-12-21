import { useEffect, useState } from "react";
import * as m from "@material/material-color-utilities";

export const VARIANTS = { TonalSpot: m.SchemeTonalSpot, Expressive: m.SchemeExpressive, Vibrant: m.SchemeVibrant, Fidelity: m.SchemeFidelity, Content: m.SchemeContent, Rainbow: m.SchemeRainbow, FruitSalad: m.SchemeFruitSalad, Neutral: m.SchemeNeutral, Monochrome: m.SchemeMonochrome };
const DEFAULT = { mode: "system", seed: "#8e4ec6", variant: "TonalSpot" as keyof typeof VARIANTS, contrast: 0, radius: 1, scale: 90, weight: 600, font: "Google Sans Flex", motion: "expressive", cols: 4, shape: "cookie" };
export type Config = typeof DEFAULT;
const ROLES = ["primary", "onPrimary", "primaryContainer", "onPrimaryContainer", "secondary", "secondaryContainer", "onSecondaryContainer", "tertiary", "tertiaryContainer", "onTertiaryContainer", "surface", "onSurface", "surfaceContainer", "surfaceContainerHigh", "outline"] as const;
const SPRING: Record<string, string> = { expressive: "cubic-bezier(.3,1.35,.5,1)", standard: "cubic-bezier(.2,0,0,1)", off: "linear" };

export function useConfig() {
  const [cfg, setCfg] = useState<Config>(() => { try { return { ...DEFAULT, ...JSON.parse(localStorage.getItem("cfg3") ?? "{}") }; } catch { return DEFAULT; } });
  useEffect(() => {
    const mq = matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const dark = cfg.mode === "dark" || (cfg.mode === "system" && mq.matches);
      const scheme = new VARIANTS[cfg.variant](m.Hct.fromInt(m.argbFromHex(cfg.seed)), dark, cfg.contrast);
      const el = document.documentElement;
      for (const r of ROLES) el.style.setProperty("--" + r.replace(/[A-Z]/g, c => "-" + c.toLowerCase()), m.hexFromArgb(scheme[r]));
      el.style.colorScheme = dark ? "dark" : "light";
      el.style.fontSize = cfg.scale + "%";
      el.style.fontFamily = `"${cfg.font}", system-ui, sans-serif`;
      el.style.setProperty("--r", String(cfg.radius));
      el.style.setProperty("--w", String(cfg.weight));
      el.style.setProperty("--spring", SPRING[cfg.motion]);
      el.dataset.motion = cfg.motion;
    };
    apply(); mq.addEventListener("change", apply);
    try { localStorage.setItem("cfg3", JSON.stringify(cfg)); } catch { /* bỏ qua */ }
    return () => mq.removeEventListener("change", apply);
  }, [cfg]);
  return { cfg, set: (p: Partial<Config>) => setCfg(c => ({ ...c, ...p })), reset: () => setCfg(DEFAULT) };
}
