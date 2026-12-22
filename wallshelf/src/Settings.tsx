import * as mcu from "@material/material-color-utilities";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { VARIANTS, type Config } from "./theme";
import { Btn, IconBtn, Icon, SHAPES, Slider, outside, shut, Select } from "./ui";

const Group = ({ title, children, cols = "grid-cols-3" }: { title: string; children: ReactNode; cols?: string }) => <section className="card p-4"><h3 className="title mb-3 text-lg">{title}</h3><div className={`grid items-center justify-items-stretch gap-2 ${cols}`}>{children}</div></section>;

export default function Settings({ cfg, set, reset, onClose }: { cfg: Config; set(p: Partial<Config>): void; reset(): void; onClose(): void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  const [up, setUp] = useState(false);
  const hue = Math.round(mcu.Hct.fromInt(mcu.argbFromHex(cfg.seed)).hue);
  const pick = <K extends keyof Config>(key: K, items: [Config[K], string][]) => items.map(([v, label]) =>
    <Btn key={label} variant={cfg[key] === v ? "filled" : "tonal"} shape={cfg[key] === v ? "square" : "round"} aria-pressed={cfg[key] === v} onClick={() => set({ [key]: v })}>{label}</Btn>);
  const slider = (key: "contrast" | "radius" | "scale" | "weight" | "cols", label: string, min: number, max: number, step: number) =>
    <Slider label={label} min={min} max={max} step={step} value={cfg[key]} onChange={v => set({ [key]: v })} />;
  return (
    <dialog ref={ref} onClick={outside} onCancel={e => { e.preventDefault(); shut(ref.current); }} onScroll={e => setUp(e.currentTarget.scrollTop > 200)} onClose={onClose} className="side frost ml-auto mr-0 h-dvh max-h-dvh w-[min(440px,100vw)] bg-surface p-4 text-on-surface">
      <div className="mb-3 flex items-center"><h2 className="title mr-auto text-4xl">Cài đặt</h2><IconBtn aria-label="Đóng" onClick={() => shut(ref.current)}><Icon name="close" /></IconBtn></div>
      <div className="grid gap-3">
        <Group title="Hiệu ứng" cols="grid-cols-1">{([["glass", "Kính mờ (frosted glass)"], ["auto", "Đổi màu theo ảnh đang xem"], ["device", "Dùng màu nhấn của thiết bị"]] as const).map(([k, label]) =>
          <button key={k} role="switch" aria-checked={cfg[k]} className="switch" onClick={() => set({ [k]: !cfg[k] })}>{label}<i /></button>)}</Group>
        <Group title="Giao diện">{pick("mode", [["system", "Hệ thống"], ["light", "Sáng"], ["dark", "Tối"]])}</Group>
        <Group title="Màu Material You" cols="grid-cols-4 !justify-items-center">
          {["#8e4ec6", "#b3261e", "#e8710a", "#386a20", "#00897b", "#0b57d0", "#d81b60"].map(c => <button key={c} aria-label={c} onClick={() => set({ seed: c })} style={{ background: c, clipPath: cfg.seed === c ? SHAPES.cookie : "circle()" }} className="size-10" />)}
          <div className="col-span-full w-full"><Slider label="Sắc độ tuỳ chọn" min={0} max={360} step={1} value={hue} onChange={h => set({ seed: mcu.hexFromArgb(mcu.Hct.from(h, 60, 50).toInt()) })} /></div>
        </Group>
        <Group title="Kiểu bảng màu" cols="grid-cols-3 text-sm">{pick("variant", Object.keys(VARIANTS).map(k => [k as Config["variant"], k]))}</Group>
        <Group title="Tương phản">{pick("contrast", [[0, "Chuẩn"], [0.5, "Vừa"], [1, "Cao"]])}</Group>
        <Group title="Hình khối" cols="grid-cols-5 !justify-items-center">{slider("radius", "Độ bo góc", 0, 1.6, 0.2)}
          {Object.entries(SHAPES).map(([k, v]) => <button key={k} aria-label={k} aria-pressed={cfg.shape === k} onClick={() => set({ shape: k })} style={{ clipPath: v }} className={`size-12 ${cfg.shape === k ? "bg-primary" : "bg-outline"}`} />)}
        </Group>
        <Group title="Chữ" cols="grid-cols-2"><div className="col-span-full"><Select label="Phông chữ" value={cfg.font} options={["Font hệ thống", "Google Sans Flex", "Inter", "Roboto", "Roboto Flex", "Roboto Serif", "Roboto Mono", "Noto Sans", "Noto Serif"]} onChange={font => set({ font })} /></div>{slider("scale", "Cỡ chữ (%)", 80, 115, 5)}{slider("weight", "Độ đậm tiêu đề", 400, 900, 100)}</Group>
        <Group title="Chuyển động">{pick("motion", [["expressive", "Expressive"], ["standard", "Standard"], ["off", "Tắt"]])}</Group>
        <Group title="Lưới ảnh">{slider("cols", "Số cột", 2, 5, 1)}</Group>
        <section className="card grid justify-items-center gap-2 p-5 text-center" aria-label="Giới thiệu">
          <img src="/favicon.svg" alt="" className="size-20" />
          <h3 className="title text-2xl">Wallshelf</h3>
          <p>Kho hình nền laptop mã nguồn mở, thiết kế theo Material 3 Expressive.</p>
          <p className="text-sm opacity-70">Tác giả: gnort67<br />AI hỗ trợ: Claude Sonnet 5.6<br />Giấy phép MIT</p>
        </section>
        <Btn variant="outlined" className="min-h-14" onClick={reset}>Khôi phục mặc định</Btn>
      </div>
      {up && <IconBtn variant="filled" aria-label="Lên đầu" className="pop !sticky bottom-2 float-right" onClick={() => ref.current?.scrollTo({ top: 0, behavior: "smooth" })}><Icon name="arrow_upward" /></IconBtn>}
    </dialog>
  );
}
