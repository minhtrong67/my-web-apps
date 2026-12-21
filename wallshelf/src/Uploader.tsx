import { useState, type FormEvent } from "react";
import { upload } from "./upload";
import { Btn, IconBtn, Icon, TAGS } from "./ui";

type Item = { file: File; url: string; title: string; tag: string; desc: string; dim: string };
const field = "w-full rounded-2xl border border-outline bg-surface px-4 py-3 focus:border-primary focus:outline-2 focus:outline-primary";

export default function Uploader({ toast }: { toast(m: string): void }) {
  const [items, setItems] = useState<Item[]>([]);
  const [busy, setBusy] = useState(false);
  const [total, setTotal] = useState(0);
  const patch = (url: string, p: Partial<Item>) => setItems(l => l.map(x => x.url === url ? { ...x, ...p } : x));
  const drop = (url: string) => { URL.revokeObjectURL(url); setItems(l => l.filter(x => x.url !== url)); };
  function add(list: FileList | null) {
    for (const file of Array.from(list ?? [])) {
      if (!file.type.startsWith("image/")) continue;
      if (file.size > 32 * 1024 * 1024) { toast(`${file.name} vượt quá 32 MB`); continue; }
      const url = URL.createObjectURL(file);
      setItems(l => [...l, { file, url, title: file.name.replace(/\.\w+$/, ""), tag: TAGS[0], desc: "", dim: "" }]);
      createImageBitmap(file).then(b => patch(url, { dim: `${b.width} × ${b.height}` })).catch(() => {});
    }
  }
  async function send(e: FormEvent) {
    e.preventDefault();
    setBusy(true); setTotal(items.length);
    let n = 0;
    try {
      for (const it of items) { await upload(it.file, { title: it.title.trim(), tag: it.tag, desc: it.desc.trim() }); drop(it.url); n++; }
      toast(`Đã đăng ${n} ảnh`);
    } catch (err) { toast(`Đăng ảnh lỗi: ${(err as Error).message}`); }
    setBusy(false);
  }
  return (
    <form onSubmit={send} className="mx-auto grid max-w-5xl gap-4">
      <label onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); add(e.dataTransfer.files); }} className="card grid cursor-pointer justify-items-center gap-2 border-2 border-dashed border-outline p-10 text-center hover:border-primary">
        <Icon name="cloud_upload" />Kéo thả ảnh vào đây hoặc bấm để chọn
        <span className="text-sm opacity-60">Tối đa 32 MB mỗi ảnh, nên từ 1920 × 1080</span>
        <input type="file" accept="image/*" multiple className="sr-only" disabled={busy} onChange={e => { add(e.target.files); e.target.value = ""; }} />
      </label>
      {items.map(it => (
        <fieldset key={it.url} disabled={busy} className="card pop grid gap-4 p-4 md:grid-cols-[280px_1fr]">
          <div>
            <img src={it.url} alt="" className="aspect-video w-full rounded-2xl object-cover" />
            <p className="mt-2 text-sm opacity-70">{it.dim}, {(it.file.size / 1048576).toFixed(1)} MB</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-[1fr_180px_auto]">
            <label>Tên ảnh<input required maxLength={80} className={field} value={it.title} onChange={e => patch(it.url, { title: e.target.value })} /></label>
            <label>Chủ đề<select className={field} value={it.tag} onChange={e => patch(it.url, { tag: e.target.value })}>{TAGS.map(t => <option key={t}>{t}</option>)}</select></label>
            <IconBtn aria-label="Bỏ ảnh này" className="self-end" onClick={() => drop(it.url)}><Icon name="delete" /></IconBtn>
            <label className="sm:col-span-3">Mô tả, nguồn ảnh<textarea rows={2} maxLength={300} className={field} value={it.desc} onChange={e => patch(it.url, { desc: e.target.value })} /></label>
          </div>
        </fieldset>
      ))}
      {busy && <progress className="bar" value={total - items.length} max={total} />}
      {items.length > 0 && <Btn type="submit" size="medium" className="justify-self-end" disabled={busy}>{busy ? "Đang đăng…" : `Đăng ${items.length} ảnh`}</Btn>}
    </form>
  );
}
