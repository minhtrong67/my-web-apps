import { useEffect, useRef, useState } from "react";
import { hexFromArgb, sourceColorFromImage } from "@material/material-color-utilities";
import { Btn, IconBtn, Icon, outside, quality, type Wall } from "./ui";
type P = { wall: Wall & { desc?: string }; liked: boolean; admin: boolean; onClose(): void; onStep(d: number): void; onLike(): void; onDownload(): void; onShare(): void; onRename(t: string): void; onDelete(): void; onColor(hex: string): void };

export default function Viewer(p: P) {
  const ref = useRef<HTMLDialogElement>(null);
  const [mock, setMock] = useState(false);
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
    <dialog ref={ref} onClick={outside} onClose={p.onClose} onKeyDown={e => { if (e.key === "ArrowLeft") p.onStep(-1); if (e.key === "ArrowRight") p.onStep(1); }}
      className="sheet m-auto max-h-[94dvh] w-[min(1280px,95vw)] rounded-[32px] bg-surface p-3 text-on-surface">
      <div className="grid gap-3 lg:grid-cols-[1fr_320px]">
        <div className="card flex min-w-0 flex-col justify-center gap-3 p-3">
          <div key={w.id} className="pop">
            {mock ? (
              <div className="mx-auto max-w-3xl">
                <img src={w.url} alt={w.title} className="aspect-video w-full rounded-t-2xl border-[10px] border-neutral-900 object-cover" />
                <div className="mx-[-3%] h-4 rounded-b-3xl bg-neutral-500" />
              </div>
            ) : <img src={w.url} alt={w.title} className="max-h-[68dvh] w-full rounded-2xl object-contain" />}
          </div>
          <div className="flex justify-center gap-2">
            <IconBtn variant="tonal" aria-label="Ảnh trước" onClick={() => p.onStep(-1)}><Icon name="arrow_back" /></IconBtn>
            <Btn variant="tonal" onClick={() => setMock(!mock)}><Icon name={mock ? "image" : "laptop_windows"} />{mock ? "Ảnh gốc" : "Xem trên laptop"}</Btn>
            <IconBtn variant="tonal" aria-label="Ảnh sau" onClick={() => p.onStep(1)}><Icon name="arrow_forward" /></IconBtn>
          </div>
        </div>
        <aside className="card flex flex-col gap-4 p-5">
          <div className="flex items-start gap-2">
            <h2 className="title mr-auto text-2xl">{w.title}</h2>
            <IconBtn aria-label="Đóng" onClick={() => ref.current?.close()}><Icon name="close" /></IconBtn>
          </div>
          {w.desc && <p className="opacity-80">{w.desc}</p>}
          <dl className="grid grid-cols-2 gap-y-2 text-sm">
            {[["Chất lượng", quality(w)], ["Kích thước", `${w.width} × ${w.height}`], ["Chủ đề", w.tag], ["Lượt tải", w.downloads ?? 0]].map(([k, v]) => <div key={k} className="contents"><dt className="opacity-60">{k}</dt><dd className="text-right">{v}</dd></div>)}
          </dl>
          <Btn size="medium" onClick={p.onDownload}><Icon name="download" />Tải xuống</Btn>
          <div className="grid grid-cols-3 gap-2">
            {action(p.liked ? "heart_check" : "favorite", "Thích", p.onLike, p.liked)}
            {action("palette", "Lấy màu", pickColor)}
            {action("share", "Chia sẻ", p.onShare)}
            {p.admin && action("edit", "Đổi tên", () => { const t = prompt("Tên mới", w.title)?.trim(); if (t) p.onRename(t); })}
            {p.admin && action("delete", "Xoá", p.onDelete)}
          </div>
        </aside>
      </div>
    </dialog>
  );
}
