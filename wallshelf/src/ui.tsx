import type { ButtonHTMLAttributes } from "react";
export type Wall = { id: string; title: string; tag: string; url: string; thumb: string; width: number; height: number; downloads?: number };
export const TAGS = ["Thiên nhiên", "Tối giản", "Anime", "Công nghệ", "Khác"];
export const quality = (w: Wall) => w.width >= 3840 ? "4K" : w.width >= 2560 ? "2K" : "FHD";
const blob = (n: number, d: number) => `polygon(${Array.from({ length: 120 }, (_, i) => { const a = i / 120 * 6.2832, r = 50 - d + d * Math.cos(a * n); return `${(50 + r * Math.cos(a)).toFixed(1)}% ${(50 + r * Math.sin(a)).toFixed(1)}%`; }).join()})`;
export const SHAPES: Record<string, string> = { cookie: blob(9, 3), clover: blob(4, 7), sunny: blob(8, 4), flower: blob(6, 5), burst: blob(14, 4) };

export const Icon = ({ name }: { name: string; slot?: string }) => <span aria-hidden className="icon">{name}</span>;
type B = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: string; size?: string; shape?: string };
export const Btn = ({ variant = "filled", size, shape, className = "", ...p }: B) =>
  <button type="button" {...p} className={`btn ${variant} ${size ?? ""} ${shape === "square" ? "square" : ""} ${className}`} />;
export const IconBtn = (p: B) => <Btn variant="text" {...p} className={`ib ${p.className ?? ""}`} />;

export function outside(e: React.MouseEvent<HTMLDialogElement>) {
  if (e.target !== e.currentTarget) return;
  const r = e.currentTarget.getBoundingClientRect();
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) e.currentTarget.close();
}
export function Slider({ label, value, min, max, step, onChange }: { label: string; value: number; min: number; max: number; step: number; onChange(v: number): void }) {
  return (
    <label className="col-span-full">
      <span className="flex justify-between"><span>{label}</span><output>{value}</output></span>
      <span className="m3slider" style={{ "--p": (value - min) / (max - min) } as React.CSSProperties}>
        <input type="range" min={min} max={max} step={step} value={value} onChange={e => onChange(+e.target.value)} />
        <i className="on" /><i className="off" /><i className="knob" />
      </span>
    </label>
  );
}
