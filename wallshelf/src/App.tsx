import { lazy, Suspense, useEffect, useState } from "react";
import { flushSync } from "react-dom";
import Backdrop from "./Backdrop";
import { Categories, Profile } from "./Pages";
import { onAuthStateChanged, signInWithPopup, signOut, type User } from "firebase/auth";
import { collection, deleteDoc, doc, increment, onSnapshot, orderBy, query, updateDoc } from "firebase/firestore";
import { ADMIN_EMAIL, auth, db, google } from "./firebase";
const Viewer = lazy(() => import("./Viewer"));
const Uploader = lazy(() => import("./Uploader"));
const Settings = lazy(() => import("./Settings"));
import { colorOf, useConfig } from "./theme";
import { SEED_WALLS } from "./seeds";
import { Btn, IconBtn, Icon, Confirm, Img, preview, Scroller, Tooltip, quality, SHAPES, TAGS, type Wall } from "./ui";

const load = <T,>(k: string, d: T): T => { try { return JSON.parse(localStorage.getItem(k)!) ?? d; } catch { return d; } };

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [walls, setWalls] = useState<Wall[] | null>(null);
  const [tag, setTag] = useState("");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<"new" | "top">("new");
  const [fit, setFit] = useState(false);
  const [favs, setFavs] = useState<string[]>(() => load("favs", []));
  const { cfg, set, reset } = useConfig();
  const [panel, setPanel] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [ask, setAsk] = useState<{ title: string; text: string; label: string; run(): void } | null>(null);
  const [up, setUp] = useState(false);
  useEffect(() => { const f = () => setUp(window.scrollY > 400); addEventListener("scroll", f, { passive: true }); return () => removeEventListener("scroll", f); }, []);
  const [page, setPage] = useState(() => location.hash.slice(1) || "home");
  const [openId, setOpenId] = useState(() => new URLSearchParams(location.search).get("w") ?? "");
  const [msg, setMsg] = useState<{ t: string; k: string } | null>(null);
  const notify = (t: string, k = /^Đã/.test(t) ? "success" : /^(Hãy|Chưa)|vượt quá/.test(t) ? "warning" : /không|lỗi|chưa thành công/i.test(t) ? "error" : "info") => setMsg({ t, k });
  const admin = user?.email === ADMIN_EMAIL && user.emailVerified;

  useEffect(() => onAuthStateChanged(auth, setUser), []);
  useEffect(() => onSnapshot(query(collection(db, "wallpapers"), orderBy("createdAt", "desc")),
    s => setWalls(s.docs.map(d => ({ ...d.data(), id: d.id }) as Wall)),
    () => { setWalls([]); notify("Không tải được ảnh. Hãy kiểm tra Firestore và rules."); }), []);
  useEffect(() => { try { localStorage.setItem("favs", JSON.stringify(favs)); } catch { /* bỏ qua */ } }, [favs]);
  useEffect(() => {
    const ripple = (e: PointerEvent) => {
      const b = (e.target as Element).closest("button");
      if (!b) return;
      const d = document.createElement("i");
      d.className = "ripple"; d.style.left = e.clientX + "px"; d.style.top = e.clientY + "px";
      (b.closest("dialog") ?? document.body).append(d);
      setTimeout(() => d.remove(), 600);
    };
    addEventListener("pointerdown", ripple);
    return () => removeEventListener("pointerdown", ripple);
  }, []);
  useEffect(() => { history.replaceState(null, "", location.pathname + (openId ? `?w=${openId}` : "") + location.hash); }, [openId]);
  useEffect(() => {
    const change = () => {
      const apply = () => flushSync(() => { setPage(location.hash.slice(1) || "home"); scrollTo(0, 0); });
      apply();
    };
    const spot = (e: PointerEvent) => {
      const t = (e.target as Element).closest<HTMLElement>(".tile");
      if (!t) return;
      const r = t.getBoundingClientRect();
      t.style.setProperty("--mx", `${e.clientX - r.left}px`); t.style.setProperty("--my", `${e.clientY - r.top}px`);
    };
    addEventListener("hashchange", change); addEventListener("pointermove", spot);
    return () => { removeEventListener("hashchange", change); removeEventListener("pointermove", spot); };
  }, []);
  useEffect(() => { if (!msg) return; const t = setTimeout(() => setMsg(null), 3500); return () => clearTimeout(t); }, [msg]);

  const need = screen.width * devicePixelRatio;
  const all = [...(walls ?? []), ...SEED_WALLS];
  const shown = all.filter(w => page === "favorites" ? favs.includes(w.id) : (!tag || w.tag === tag) && (!fit || w.width >= need) && `${w.title} ${w.keywords ?? ""}`.toLowerCase().includes(search.toLowerCase()));
  if (page === "trending" || sort === "top") shown.sort((a, b) => (b.downloads ?? 0) - (a.downloads ?? 0));
  const open = all.find(w => w.id === openId);

  useEffect(() => {
    if (!open) return;
    if (cfg.auto && !cfg.device) colorOf(open.thumb).then(seed => set({ seed })).catch(() => {});
    if (!open.id.startsWith("seed")) updateDoc(doc(db, "wallpapers", open.id), { views: increment(1) }).catch(() => {});
  }, [open?.id, cfg.auto]);
  const like = (id: string) => { setFavs(f => f.includes(id) ? f.filter(x => x !== id) : [...f, id]); notify(favs.includes(id) ? "Đã bỏ yêu thích" : "Đã thêm vào yêu thích"); };
  const login = () => signInWithPopup(auth, google).then(() => notify("Đã đăng nhập")).catch(() => notify("Đăng nhập chưa thành công"));
  const random = () => shown.length ? setOpenId(shown[Math.floor(Math.random() * shown.length)].id) : notify("Chưa có ảnh để chọn");
  const step = (d: number) => { const i = shown.findIndex(w => w.id === openId); if (shown.length) setOpenId(shown[(i + d + shown.length) % shown.length].id); };
  async function download(w: Wall) {
    if (!w.id.startsWith("seed")) updateDoc(doc(db, "wallpapers", w.id), { downloads: increment(1) }).catch(() => {});
    try {
      const a = document.createElement("a");
      const r = await fetch(w.url.replace("auto=format", "fm=png"));
      if (!r.ok) throw new Error("tải lỗi");
      const blob = await r.blob();
      a.href = URL.createObjectURL(blob);
      a.download = `${w.title.replace(/[\\/:*?"<>|]/g, "")}.${({ "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/avif": "avif" } as Record<string, string>)[blob.type] ?? (w.url.split(".").pop()?.split("?")[0] || "png")}`;
      a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); notify("Đã tải xuống");
    } catch { notify("Chưa tải trực tiếp được, đã mở ảnh ở tab mới", "warning"); window.open(w.url, "_blank", "noopener"); }
  }
  const go = (p: string) => { location.hash = p; };
  const logout = () => setAsk({ title: "Đăng xuất?", text: "Bạn sẽ mất quyền quản trị cho đến khi đăng nhập lại.", label: "Đăng xuất", run: () => signOut(auth).then(() => notify("Đã đăng xuất")) });
  const chip = (on: boolean, label: string, click: () => void) =>
    <Btn variant={on ? "filled" : "tonal"} aria-pressed={on} onClick={click}>{label}</Btn>;
  type Item = [string, string, string];
  const browse: Item[] = [["home", "home", "Trang chủ"], ["trending", "trending_up", "Thịnh hành"], ["library", "photo_library", "Thư viện"], ["categories", "category", "Chủ đề"], ["favorites", "favorite", "Yêu thích"]];
  const you: Item[] = [...(admin ? [["upload", "cloud_upload", "Đăng ảnh"] as Item] : []), ["profile", "person", "Hồ sơ"]];
  const title = [...browse, ...you].find(n => n[0] === page)?.[2];
  const item = ([id, icon, label]: Item) => <button key={id} className="sideitem" aria-current={page === id ? "page" : undefined} onClick={() => go(id)}><Icon name={icon} />{label}</button>;
  const listing = ["home", "library", "trending", "favorites"].includes(page);
  const featured = all[0];

  return (
    <>
      <Backdrop />
      <div className="min-h-screen text-on-surface lg:pl-64">
        <aside onClick={() => setDrawer(false)} className={`card frost fixed inset-y-3 left-3 z-30 flex w-58 flex-col gap-1 overflow-y-auto p-3 transition-transform duration-300 lg:visible lg:translate-x-0 ${drawer ? "shadow-2xl" : "invisible -translate-x-[110%]"}`}>
          <button onClick={() => go("home")} className="mb-4 flex cursor-pointer items-center gap-3 p-2"><span className="spin size-9 bg-primary" style={{ clipPath: SHAPES[cfg.shape] }} /><strong className="title text-xl">Wallshelf</strong></button>
          {browse.map(item)}
          <hr className="my-3 opacity-20" />
          {you.map(item)}
          <button className="sideitem" onClick={() => setPanel(true)}><Icon name="settings" />Cài đặt</button>
          <Btn variant="tonal" className="mt-auto shrink-0" onClick={() => user ? logout() : login()}><Icon name={user ? "logout" : "login"} />{user ? "Đăng xuất" : "Đăng nhập"}</Btn>
        </aside>
        {drawer && <button aria-hidden className="fixed inset-0 z-20 bg-black/50 lg:hidden" onClick={() => setDrawer(false)} />}
        <header className="glass frost sticky top-2 z-10 mx-2 rounded-[28px] p-3">
          
          <div className="flex items-center gap-2">
            <IconBtn aria-label="Menu" className="lg:!hidden" onClick={() => setDrawer(true)}><Icon name="menu" /></IconBtn>
            <input type="search" value={search} onChange={e => { setSearch(e.target.value); if (!listing || page === "favorites") go("library"); }} placeholder="Tìm hình nền" aria-label="Tìm hình nền" className="field min-w-0 flex-1 !rounded-full" />
            <IconBtn variant="tonal" aria-label="Ngẫu nhiên" onClick={random}><Icon name="casino" /></IconBtn>
            <IconBtn variant="tonal" aria-label="Cài đặt" onClick={() => setPanel(true)}><Icon name="settings" /></IconBtn>
          </div>
          {listing && page !== "favorites" && <div className="mt-3"><Scroller>
            {["", ...TAGS].map(t => <span key={t} className="shrink-0">{chip(tag === t, t || "Tất cả", () => setTag(t))}</span>)}
            <span className="ml-auto shrink-0">{chip(fit, "Đủ nét cho màn hình", () => setFit(!fit))}</span>
          </Scroller></div>}
        </header>
        <main key={page} className="fadein px-4 pb-32 pt-2 lg:pb-10">
          {page === "home" && featured && !search && !tag && (
            <section className="card pop mb-6 grid overflow-hidden md:grid-cols-[2fr_1fr]">
              <button aria-label={`Xem ${featured.title}`} onClick={() => setOpenId(featured.id)} className="h-56 cursor-pointer md:h-80"><img src={preview(featured)} alt="" className="size-full object-cover" /></button>
              <div className="flex flex-col items-start justify-center gap-3 p-6">
                <span aria-hidden className="spin size-12 bg-primary" style={{ clipPath: SHAPES[cfg.shape] }} />
                <p className="opacity-70">Hình nền nổi bật</p>
                <h2 className="title text-3xl md:text-4xl">{featured.title}</h2>
                <p>{featured.tag}, {quality(featured)}</p>
                <Btn onClick={() => setOpenId(featured.id)}>Xem ảnh</Btn>
              </div>
            </section>
          )}
          <h1 className="title my-4 text-3xl">{page === "home" ? "Mới nhất" : title}</h1>
          {listing && (shown.length ? (
            <div className={`grid gap-4 sm:grid-cols-2 ${["lg:grid-cols-2", "lg:grid-cols-3", "lg:grid-cols-3 xl:grid-cols-4", "lg:grid-cols-4 2xl:grid-cols-5"][cfg.cols - 2]}`}>
              {!walls && [0, 1, 2, 3].map(i => <div key={i} className="skeleton aspect-[4/3] rounded-3xl" />)}
              {shown.map((w, i) => (
                <article key={w.id} className="tile reveal" style={{ animationDelay: `${(i % 8) * 60}ms` }}>
                  <button onClick={() => setOpenId(w.id)} className="block aspect-video w-full cursor-pointer overflow-hidden"><Img src={w.thumb} crossOrigin="anonymous" sizes="(min-width:1024px) 25vw, 100vw" alt={w.title} loading="lazy" className="size-full object-cover" /></button>
                  <div className="flex items-center gap-2 py-2 pl-4 pr-2">
                    <div className="mr-auto min-w-0"><h3 className="truncate font-medium">{w.title}</h3><p className="truncate text-sm opacity-70">{w.tag}, {w.views ?? 0} xem, {w.downloads ?? 0} tải</p></div>
                    <IconBtn variant={favs.includes(w.id) ? "filled" : "text"} aria-label="Yêu thích" onClick={() => like(w.id)}><Icon name={favs.includes(w.id) ? "favorite" : "favorite"} /></IconBtn>
                    <IconBtn aria-label="Tải xuống" onClick={() => download(w)}><Icon name="download" /></IconBtn>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="grid justify-items-center gap-4 py-16 text-center">
              <div style={{ clipPath: SHAPES[cfg.shape] }} className="float grid size-32 place-items-center bg-primary-container text-on-primary-container"><Icon name="wallpaper" /></div>
              <p>{page === "favorites" ? "Bạn chưa thích ảnh nào." : "Không có ảnh khớp bộ lọc."}</p>
              <Btn onClick={() => { setTag(""); setSearch(""); setFit(false); go("library"); }}>Xem toàn bộ thư viện</Btn>
            </div>
          ))}
          {page === "categories" && <Categories walls={all} pick={t => { setTag(t); setSearch(""); go("library"); }} />}
          {page === "upload" && (admin ? <Suspense fallback={<div className="skeleton h-40 rounded-3xl" />}><Uploader toast={notify} /></Suspense> : <p>Chỉ quản trị viên được đăng ảnh.</p>)}
          {page === "profile" && <Profile user={user} admin={!!admin} shape={cfg.shape} login={login} logout={logout} settings={() => setPanel(true)}
            stats={[["Hình nền", all.length], ["Yêu thích", all.filter(w => favs.includes(w.id)).length], ["Lượt tải", all.reduce((n, w) => n + (w.downloads ?? 0), 0)]]} />}
        </main>
        <nav aria-label="Điều hướng" className="dock frost lg:hidden" style={{ width: "calc(100vw - 16px)" }}>
          <div className="flex">{[browse[0], browse[2], browse[3], browse[4]].map(([id, icon, label]) => <button key={id} onClick={() => go(id)} aria-current={page === id ? "page" : undefined} className={`navitem rounded-3xl ${page === id ? "bg-primary-container text-on-primary-container" : ""}`}><Icon name={icon} /><span className="max-w-full truncate">{label}</span></button>)}<button className="navitem" onClick={() => setDrawer(true)}><Icon name="menu" /><span>Thêm</span></button></div>
        </nav>
        {up && <IconBtn variant="filled" aria-label="Lên đầu trang" className="pop !fixed bottom-24 right-4 z-10 shadow-lg lg:bottom-6" onClick={() => scrollTo({ top: 0, behavior: "smooth" })}><Icon name="arrow_upward" /></IconBtn>}
        <Suspense>{panel && <Settings cfg={cfg} set={set} reset={() => { reset(); notify("Đã khôi phục cài đặt"); }} onClose={() => setPanel(false)} />}</Suspense>
        {ask && <Confirm {...ask} onClose={() => setAsk(null)} />}
        {msg && <div key={msg.t + msg.k} role="status" popover="manual" ref={e => e?.showPopover?.()} className={`toast pop ${msg.k}`}><span className="tk"><Icon name={({ success: "check", warning: "priority_high", error: "close", info: "info" } as Record<string, string>)[msg.k]} /></span>{msg.t}</div>}
        <Tooltip />
        {open && <Suspense><Viewer wall={open} admin={!!admin && !open.id.startsWith("seed")} liked={favs.includes(open.id)} onClose={() => setOpenId("")} onStep={step} onLike={() => like(open.id)} onDownload={() => download(open)}
          onShare={() => navigator.clipboard.writeText(open.url).then(() => notify("Đã sao chép liên kết ảnh"), () => notify("Không sao chép được liên kết"))}
          onRename={title => updateDoc(doc(db, "wallpapers", open.id), { title }).then(() => notify("Đã đổi tên")).catch(() => notify("Không đổi được tên"))}
          onColor={seed => { set({ seed }); notify("Đã lấy màu từ ảnh"); }}
          onDelete={() => setAsk({ title: "Xoá ảnh?", text: `"${open.title}" sẽ bị xoá vĩnh viễn khỏi thư viện.`, label: "Xoá", run: () => deleteDoc(doc(db, "wallpapers", open.id)).then(() => { setOpenId(""); notify("Đã xoá ảnh"); }).catch(() => notify("Không xoá được ảnh")) })} /></Suspense>}
      </div>
    </>
  );
}
