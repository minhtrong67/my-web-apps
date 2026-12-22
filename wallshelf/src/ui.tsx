import { useEffect, useRef, useState, type ImgHTMLAttributes, type ReactNode, type CSSProperties } from "react";
import type { ButtonHTMLAttributes } from "react";
export type Wall = { id: string; title: string; tag: string; url: string; thumb: string; width: number; height: number; downloads?: number; views?: number; author?: string; keywords?: string; desc?: string };
export const TAGS = ["Thiên nhiên", "Tối giản", "Anime", "Công nghệ", "Khác", "Vũ trụ", "Thành phố", "Động vật", "Xe cộ", "Game", "Phim", "Trừu tượng", "Kiến trúc", "Biển", "Núi rừng", "Hoa", "Tối màu", "Gradient", "Du lịch", "Thể thao"];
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
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) shut(e.currentTarget);
}
export function Slider({ label, value, min, max, step, onChange }: { label: string; value: number; min: number; max: number; step: number; onChange(v: number): void }) {
  return (
    <label className="col-span-full w-full justify-self-stretch">
      <span className="flex justify-between"><span>{label}</span><output>{value}</output></span>
      <span className="m3slider" style={{ "--p": (value - min) / (max - min) } as React.CSSProperties}>
        <input type="range" min={min} max={max} step={step} value={value} onChange={e => onChange(+e.target.value)} />
        <i className="on" /><i className="off" /><i className="knob" />
      </span>
    </label>
  );
}

export function shut(d: HTMLDialogElement | null) {
  if (!d || d.classList.contains("closing")) return;
  d.classList.add("closing"); setTimeout(() => d.close(), 260);
}
export function Img({ className = "", ...p }: ImgHTMLAttributes<HTMLImageElement>) {
  const [ok, setOk] = useState(false);
  return <img {...p} decoding="async" ref={e => { if (e?.complete && e.naturalWidth) setOk(true); }} onLoad={() => setOk(true)} onError={() => setOk(true)} className={`${className} ${ok ? "loaded" : "skeleton"}`} />;
}
export function Select({ label, value, options, onChange }: { label: string; value: string; options: string[]; onChange(v: string): void }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const plain = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  const list = options.filter(o => plain(o).includes(plain(q)));
  return (
    <div className="relative" onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }} onKeyDown={e => { if (open && e.key === "Escape") { e.preventDefault(); e.stopPropagation(); setOpen(false); } }}>
      <button type="button" className="field flex items-center justify-between" aria-haspopup="listbox" aria-expanded={open} onClick={() => { setOpen(!open); setQ(""); }}>{value || <span className="opacity-60">{label}</span>}<Icon name={open ? "expand_less" : "expand_more"} /></button>
      {open && <div role="listbox" aria-label={label} className="menu pop">
        <input autoFocus type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="Tìm…" aria-label="Tìm trong danh sách" className="field sticky top-0 mb-1 !min-h-10 !rounded-full" />
        {list.map(o => <button type="button" role="option" aria-selected={o === value} key={o} onClick={() => { onChange(o); setOpen(false); }}>{o}{o === value && <Icon name="check" />}</button>)}
        {!list.length && <p className="p-3 text-center opacity-60">Không tìm thấy</p>}
      </div>}
    </div>
  );
}
export function Tooltip() {
  const [t, setT] = useState<{ text: string; x: number; y: number } | null>(null);
  useEffect(() => {
    const over = (e: PointerEvent) => {
      const b = e.pointerType === "mouse" ? (e.target as Element).closest("button[aria-label]") : null;
      const r = b?.getBoundingClientRect();
      setT(r ? { text: b!.getAttribute("aria-label")!, x: Math.min(Math.max(r.x + r.width / 2, 70), innerWidth - 70), y: r.top > 60 ? r.top - 36 : r.bottom + 8 } : null);
    };
    addEventListener("pointerover", over); addEventListener("pointerdown", over);
    return () => { removeEventListener("pointerover", over); removeEventListener("pointerdown", over); };
  }, []);
  return t && <div key={t.text} popover="manual" ref={e => e?.showPopover?.()} className="tip" style={{ left: t.x, top: t.y }}>{t.text}</div>;
}

export const preview = (w: Wall) => w.url.replace("w=3840&h=2160", "w=1600&h=900");
export function Scroller({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({ l: false, r: false });
  const upd = () => { const e = ref.current!; setEdge({ l: e.scrollLeft > 4, r: e.scrollLeft + e.clientWidth < e.scrollWidth - 4 }); };
  useEffect(() => { upd(); const o = new ResizeObserver(upd); o.observe(ref.current!); return () => o.disconnect(); }, []);
  const go = (d: number) => ref.current?.scrollBy({ left: d * 280, behavior: "smooth" });
  return (
    <div className="flex items-center gap-1">
      {edge.l && <IconBtn variant="tonal" aria-label="Cuộn trái" onClick={() => go(-1)}><Icon name="chevron_left" /></IconBtn>}
      <div ref={ref} onScroll={upd} style={{ "--l": edge.l ? "28px" : "0px", "--r": edge.r ? "28px" : "0px" } as CSSProperties} className="noscroll edge flex min-w-0 flex-1 gap-2 overflow-x-auto">{children}</div>
      {edge.r && <IconBtn variant="tonal" aria-label="Cuộn phải" onClick={() => go(1)}><Icon name="chevron_right" /></IconBtn>}
    </div>
  );
}
export function Confirm({ title, text, label, run, onClose }: { title: string; text: string; label: string; run(): void; onClose(): void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  return (
    <dialog ref={ref} onClick={outside} onCancel={e => { e.preventDefault(); shut(ref.current); }} onClose={onClose} className="sheet frost m-auto w-[min(400px,92vw)] rounded-[28px] p-6 text-on-surface">
      <h2 className="title text-2xl">{title}</h2>
      <p className="my-3 opacity-80">{text}</p>
      <div className="flex justify-end gap-2"><Btn variant="text" onClick={() => shut(ref.current)}>Huỷ</Btn><Btn onClick={() => { run(); shut(ref.current); }}>{label}</Btn></div>
    </dialog>
  );
}
