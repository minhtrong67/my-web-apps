import { useState, type FormEvent } from "react";
import { upload } from "./upload";
import { Btn, IconBtn, Icon, Select, TAGS } from "./ui";

type Item = { file: File; url: string; title: string; tag: string; desc: string; author: string; keywords: string; dim: string };

export default function Uploader({ toast }: { toast(m: string): void }) {
  const [items, setItems] = useState<Item[]>([]);
  const [busy, setBusy] = useState(false);
  const [pct, setPct] = useState(0);
  const patch = (url: string, p: Partial<Item>) => setItems(l => l.map(x => x.url === url ? { ...x, ...p } : x));
  const drop = (url: string) => { URL.revokeObjectURL(url); setItems(l => l.filter(x => x.url !== url)); };
  function add(list: FileList | null) {
    for (const file of Array.from(list ?? [])) {
      if (!file.type.startsWith("image/")) continue;
      if (file.size > 32 * 1024 * 1024) { toast(`${file.name} vượt quá 32 MB`); continue; }
      const url = URL.createObjectURL(file);
      setItems(l => [...l, { file, url, title: file.name.replace(/\.\w+$/, ""), tag: "", desc: "", author: "", keywords: "", dim: "" }]);
      createImageBitmap(file).then(b => patch(url, { dim: `${b.width} × ${b.height}` })).catch(() => {});
    }
  }
  async function send(e: FormEvent) {
    e.preventDefault();
    if (items.some(i => !i.tag)) return toast("Hãy chọn chủ đề cho mọi ảnh");
    setBusy(true); setPct(0);
    let n = 0;
    try {
      for (const it of items) {
        await upload(it.file, { title: it.title.trim(), tag: it.tag, desc: it.desc.trim(), author: it.author.trim(), keywords: it.keywords.trim() }, p => setPct(Math.round((n + p) / items.length * 100)));
        drop(it.url); n++;
      }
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
          <div className="grid content-start gap-3 sm:grid-cols-2">
            <label className="sm:col-span-2">Tiêu đề *<input required maxLength={80} className="field" value={it.title} onChange={e => patch(it.url, { title: e.target.value })} /></label>
            <div>Chủ đề *<Select label="Chọn chủ đề" value={it.tag} options={TAGS} onChange={tag => patch(it.url, { tag })} /></div>
            <label>Tác giả, nguồn<input maxLength={80} className="field" value={it.author} onChange={e => patch(it.url, { author: e.target.value })} /></label>
            <label className="sm:col-span-2">Từ khoá<input maxLength={120} placeholder="hoàng hôn, tím" className="field" value={it.keywords} onChange={e => patch(it.url, { keywords: e.target.value })} /></label>
            <label className="sm:col-span-2">Mô tả<textarea rows={3} maxLength={300} className="field" value={it.desc} onChange={e => patch(it.url, { desc: e.target.value })} /></label>
            <Btn variant="text" className="justify-self-end sm:col-span-2" onClick={() => drop(it.url)}><Icon name="delete" />Bỏ ảnh này</Btn>
          </div>
        </fieldset>
      ))}
      {items.length > 0 && <div className="card grid gap-3 p-4">
        {busy && <div role="progressbar" aria-valuenow={pct} className="flex items-center gap-3"><div className="flex flex-1 items-center gap-1"><i className="wavy h-4" style={{ width: `${pct}%` }} /><i className="h-1 flex-1 rounded-full bg-primary-container" /></div><output>{pct}%</output></div>}
        <div className="flex justify-between gap-2"><Btn variant="outlined" disabled={busy} onClick={() => items.forEach(i => drop(i.url))}>Huỷ tất cả</Btn><Btn type="submit" disabled={busy}><Icon name="publish" />{busy ? "Đang đăng" : `Đăng ${items.length} ảnh`}</Btn></div>
      </div>}
    </form>
  );
}
