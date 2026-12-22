import { useEffect, useRef, useState } from "react";
import { hexFromArgb, sourceColorFromImage } from "@material/material-color-utilities";
import { Btn, IconBtn, Icon, Img, outside, preview, shut, quality, type Wall } from "./ui";
type P = { wall: Wall & { desc?: string }; liked: boolean; admin: boolean; onClose(): void; onStep(d: number): void; onLike(): void; onDownload(): void; onShare(): void; onRename(t: string): void; onDelete(): void; onColor(hex: string): void };

export default function Viewer(p: P) {
  const ref = useRef<HTMLDialogElement>(null);
  const [mock, setMock] = useState("Ảnh");
    const [name, setName] = useState<string | null>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  const w = p.wall;
  async function pickColor() {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = w.thumb;
    try { await img.decode(); p.onColor(hexFromArgb(await sourceColorFromImage(img))); } catch { /* ảnh chặn CORS */ }
  }
  const action = (icon: string, label: string, run: () => void, on = false) =>
    <Btn variant={on ? "filled" : "tonal"} className="!flex-col !gap-1 !px-1 py-3 text-xs" onClick={run}><Icon name={icon} />{label}</Btn>;
  return (
    <dialog ref={ref} onClick={outside} onCancel={e => { e.preventDefault(); shut(ref.current); }} onClose={p.onClose} onKeyDown={e => { if (e.key === "ArrowLeft") p.onStep(-1); if (e.key === "ArrowRight") p.onStep(1); }}
      className="sheet frost noscroll m-auto max-h-[94dvh] w-[min(1280px,95vw)] rounded-[32px] bg-surface p-3 text-on-surface">
      <div className="grid gap-3 lg:grid-cols-[1fr_320px]">
        <div className="card flex min-w-0 flex-col justify-center gap-3 p-3">
          <div key={w.id + mock} className="pop flex h-[min(56dvh,56vw)] min-h-60 w-full flex-col items-center justify-center">
            {mock === "Ảnh" ? <div className="relative size-full"><img src={w.thumb} alt="" crossOrigin="anonymous" className="absolute inset-0 size-full rounded-2xl object-contain" /><img src={preview(w)} alt={w.title} className="veil relative size-full rounded-2xl object-contain" onLoad={e => e.currentTarget.classList.add("loaded")} ref={e => { if (e?.complete && e.naturalWidth) e.classList.add("loaded"); }} /></div> : <>
              <div className={`min-h-0 max-w-full overflow-hidden border-neutral-900 bg-neutral-900 ${({ Laptop: "aspect-video h-[85%] rounded-t-2xl border-[10px]", PC: "aspect-video h-[75%] rounded-xl border-8", Tablet: "aspect-[4/3] h-[90%] rounded-3xl border-[12px]", Phone: "aspect-[9/19] h-full rounded-[32px] border-8" } as Record<string, string>)[mock]}`}><Img src={preview(w)} alt={w.title} className="size-full object-cover" /></div>
              {mock === "Laptop" && <div className="h-3 w-[80%] rounded-b-2xl bg-neutral-500" />}
              {mock === "PC" && <><div className="h-8 w-16 bg-neutral-600" /><div className="h-2 w-40 rounded-full bg-neutral-500" /></>}
            </>}
          </div>
          <div className="flex justify-center gap-2">
            <IconBtn variant="tonal" aria-label="Ảnh trước" onClick={() => p.onStep(-1)}><Icon name="arrow_back" /></IconBtn>
            <div className="flex gap-1">{[["Ảnh", "image"], ["Laptop", "laptop_windows"], ["PC", "desktop_windows"], ["Tablet", "tablet"], ["Phone", "smartphone"]].map(([k, icon]) => <IconBtn key={k} aria-label={k} variant={mock === k ? "filled" : "tonal"} onClick={() => setMock(k)}><Icon name={icon} /></IconBtn>)}</div>
            <IconBtn variant="tonal" aria-label="Ảnh sau" onClick={() => p.onStep(1)}><Icon name="arrow_forward" /></IconBtn>
          </div>
        </div>
        <aside className="card flex flex-col gap-4 p-5">
          <div className="flex items-start gap-2">
            <h2 className="title mr-auto text-2xl">{w.title}</h2>
            <IconBtn aria-label="Đóng" onClick={() => shut(ref.current)}><Icon name="close" /></IconBtn>
          </div>
          {w.desc && <p className="opacity-80">{w.desc}</p>}
          <dl className="grid grid-cols-2 gap-y-2 text-sm">
            {[["Chất lượng", quality(w)], ["Kích thước", `${w.width} × ${w.height}`], ["Chủ đề", w.tag], ["Lượt xem", w.views ?? 0], ["Lượt tải", w.downloads ?? 0], ["Tác giả", w.author || "Không rõ"]].map(([k, v]) => <div key={k} className="contents"><dt className="opacity-60">{k}</dt><dd className="text-right">{v}</dd></div>)}
          </dl>
          <Btn size="medium" onClick={p.onDownload}><Icon name="download" />Tải xuống</Btn>
          <div className="grid grid-cols-3 gap-2">
            {action(p.liked ? "favorite" : "favorite", "Thích", p.onLike, p.liked)}
            {action("palette", "Lấy màu", pickColor)}
            {action("share", "Chia sẻ", p.onShare)}
            {p.admin && action("edit", "Đổi tên", () => setName(w.title))}
            {p.admin && action("delete", "Xoá", p.onDelete)}
          </div>
          {name !== null && <div className="flex gap-2"><input aria-label="Tên mới" className="field" value={name} onChange={e => setName(e.target.value)} /><IconBtn aria-label="Lưu" variant="filled" onClick={() => { if (name.trim()) p.onRename(name.trim()); setName(null); }}><Icon name="check" /></IconBtn></div>}
        </aside>
      </div>
    </dialog>
  );
}
