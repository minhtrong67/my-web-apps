import { useEffect, useState } from "react";
import { flushSync } from "react-dom";
import Backdrop from "./Backdrop";
import { Categories, Profile } from "./Pages";
import { onAuthStateChanged, signInWithPopup, signOut, type User } from "firebase/auth";
import { collection, deleteDoc, doc, increment, onSnapshot, orderBy, query, updateDoc } from "firebase/firestore";
import { ADMIN_EMAIL, auth, db, google } from "./firebase";
import Viewer from "./Viewer";
import Uploader from "./Uploader";
import Settings from "./Settings";
import { useConfig } from "./theme";
import { SEED_WALLS } from "./seeds";
import { Btn, IconBtn, Icon, quality, SHAPES, TAGS, type Wall } from "./ui";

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
  const [up, setUp] = useState(false);
  useEffect(() => { const f = () => setUp(window.scrollY > 400); addEventListener("scroll", f, { passive: true }); return () => removeEventListener("scroll", f); }, []);
  const [page, setPage] = useState(() => location.hash.slice(1) || "home");
  const [openId, setOpenId] = useState(() => new URLSearchParams(location.search).get("w") ?? "");
  const [msg, setMsg] = useState("");
  const admin = user?.email === ADMIN_EMAIL && user.emailVerified;

  useEffect(() => onAuthStateChanged(auth, setUser), []);
  useEffect(() => onSnapshot(query(collection(db, "wallpapers"), orderBy("createdAt", "desc")),
    s => setWalls(s.docs.map(d => ({ ...d.data(), id: d.id }) as Wall)),
    () => { setWalls([]); setMsg("Không tải được ảnh. Hãy kiểm tra Firestore và rules."); }), []);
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
      if (document.startViewTransition && document.documentElement.dataset.motion !== "off") document.startViewTransition(apply); else apply();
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
  useEffect(() => { if (!msg) return; const t = setTimeout(() => setMsg(""), 3500); return () => clearTimeout(t); }, [msg]);

  const need = screen.width * devicePixelRatio;
  const all = [...(walls ?? []), ...SEED_WALLS];
  const shown = all.filter(w => page === "favorites" ? favs.includes(w.id) : (!tag || w.tag === tag) && (!fit || w.width >= need) && w.title.toLowerCase().includes(search.toLowerCase()));
  if (page === "trending" || sort === "top") shown.sort((a, b) => (b.downloads ?? 0) - (a.downloads ?? 0));
  const open = all.find(w => w.id === openId);

  const like = (id: string) => setFavs(f => f.includes(id) ? f.filter(x => x !== id) : [...f, id]);
  const login = () => signInWithPopup(auth, google).catch(() => setMsg("Đăng nhập chưa thành công"));
  const random = () => shown.length ? setOpenId(shown[Math.floor(Math.random() * shown.length)].id) : setMsg("Chưa có ảnh để chọn");
  const step = (d: number) => { const i = shown.findIndex(w => w.id === openId); if (shown.length) setOpenId(shown[(i + d + shown.length) % shown.length].id); };
  async function download(w: Wall) {
    if (!w.id.startsWith("seed")) updateDoc(doc(db, "wallpapers", w.id), { downloads: increment(1) }).catch(() => {});
    try {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(await (await fetch(w.url)).blob());
      a.download = `${w.title}.${w.url.split(".").pop()}`;
      a.click(); URL.revokeObjectURL(a.href); setMsg("Đã tải xuống");
    } catch { window.open(w.url, "_blank", "noopener"); }
  }
  const go = (p: string) => { location.hash = p; };
  const chip = (on: boolean, label: string, click: () => void) =>
    <Btn variant={on ? "filled" : "tonal"} shape={on ? "square" : "round"} aria-pressed={on} onClick={click}>{label}</Btn>;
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
        <aside className="card fixed inset-y-3 left-3 hidden w-58 flex-col gap-1 overflow-y-auto p-3 lg:flex">
          <button onClick={() => go("home")} className="mb-4 flex cursor-pointer items-center gap-3 p-2"><span className="spin size-9 bg-primary" style={{ clipPath: SHAPES[cfg.shape] }} /><strong className="title text-xl">Wallshelf</strong></button>
          {browse.map(item)}
          <hr className="my-3 opacity-20" />
          {you.map(item)}
          <button className="sideitem" onClick={() => setPanel(true)}><Icon name="settings" />Cài đặt</button>
          <Btn variant="tonal" className="mt-auto shrink-0" onClick={() => user ? signOut(auth) : login()}><Icon name={user ? "logout" : "login"} />{user ? "Đăng xuất" : "Đăng nhập"}</Btn>
        </aside>
        <header className="glass sticky top-0 z-10 px-4 py-3">
          <div className="flex items-center gap-2">
            <input type="search" value={search} onChange={e => { setSearch(e.target.value); if (!listing || page === "favorites") go("library"); }} placeholder="Tìm hình nền" aria-label="Tìm hình nền" className="card min-w-0 flex-1 px-5 py-3" />
            <IconBtn variant="tonal" aria-label="Ngẫu nhiên" onClick={random}><Icon name="casino" /></IconBtn>
            <IconBtn variant="tonal" aria-label="Cài đặt" onClick={() => setPanel(true)}><Icon name="settings" /></IconBtn>
          </div>
          {listing && page !== "favorites" && <div className="mt-3 flex gap-2 overflow-x-auto">
            {["", ...TAGS].map(t => <span key={t} className="shrink-0">{chip(tag === t, t || "Tất cả", () => setTag(t))}</span>)}
            <span className="ml-auto shrink-0">{chip(fit, "Đủ nét cho màn hình", () => setFit(!fit))}</span>
          </div>}
        </header>
        <main className="px-4 pb-32 pt-2 lg:pb-10">
          {page === "home" && featured && !search && !tag && (
            <section className="card pop mb-6 grid overflow-hidden md:grid-cols-[2fr_1fr]">
              <button aria-label={`Xem ${featured.title}`} onClick={() => setOpenId(featured.id)} className="h-56 cursor-pointer md:h-80"><img src={featured.url} alt="" className="size-full object-cover" /></button>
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
              {shown.map((w, i) => (
                <article key={w.id} className="tile reveal" style={{ animationDelay: `${(i % 8) * 60}ms` }}>
                  <button onClick={() => setOpenId(w.id)} className="block aspect-video w-full cursor-pointer overflow-hidden"><img src={w.thumb} alt={w.title} loading="lazy" className="size-full object-cover" /></button>
                  <div className="flex items-center gap-2 py-2 pl-4 pr-2">
                    <div className="mr-auto min-w-0"><h3 className="truncate font-medium">{w.title}</h3><p className="text-sm opacity-70">{w.tag}, {w.downloads ?? 0} lượt tải</p></div>
                    <IconBtn variant={favs.includes(w.id) ? "filled" : "text"} aria-label="Yêu thích" onClick={() => like(w.id)}><Icon name={favs.includes(w.id) ? "heart_check" : "favorite"} /></IconBtn>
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
          {page === "upload" && (admin ? <Uploader toast={setMsg} /> : <p>Chỉ quản trị viên được đăng ảnh.</p>)}
          {page === "profile" && <Profile user={user} admin={!!admin} shape={cfg.shape} login={login} logout={() => signOut(auth)} settings={() => setPanel(true)}
            stats={[["Hình nền", all.length], ["Yêu thích", all.filter(w => favs.includes(w.id)).length], ["Lượt tải", all.reduce((n, w) => n + (w.downloads ?? 0), 0)]]} />}
        </main>
        <nav aria-label="Điều hướng" className="dock lg:hidden" style={{ width: "calc(100vw - 16px)" }}>
          <div className="flex">{[...browse, ...you].map(([id, icon, label]) => <button key={id} onClick={() => go(id)} aria-current={page === id ? "page" : undefined} className={`navitem rounded-3xl ${page === id ? "bg-primary-container text-on-primary-container" : ""}`}><Icon name={icon} /><span className="max-w-full truncate">{label}</span></button>)}</div>
        </nav>
        {up && <IconBtn variant="filled" aria-label="Lên đầu trang" className="pop !fixed bottom-24 right-4 z-10 shadow-lg lg:bottom-6" onClick={() => scrollTo({ top: 0, behavior: "smooth" })}><Icon name="arrow_upward" /></IconBtn>}
        {panel && <Settings cfg={cfg} set={set} reset={reset} onClose={() => setPanel(false)} />}
        {msg && <div role="status" className="pop fixed inset-x-4 bottom-28 z-20 mx-auto w-fit rounded-2xl bg-on-surface px-5 py-3 text-surface">{msg}</div>}
        {open && <Viewer wall={open} admin={!!admin && !open.id.startsWith("seed")} liked={favs.includes(open.id)} onClose={() => setOpenId("")} onStep={step} onLike={() => like(open.id)} onDownload={() => download(open)}
          onShare={() => navigator.clipboard.writeText(location.href).then(() => setMsg("Đã sao chép liên kết"))}
          onRename={title => updateDoc(doc(db, "wallpapers", open.id), { title }).catch(() => setMsg("Không đổi được tên"))}
          onColor={seed => { set({ seed }); setMsg("Đã lấy màu từ ảnh"); }}
          onDelete={() => { if (confirm(`Xoá "${open.title}"?`)) deleteDoc(doc(db, "wallpapers", open.id)).then(() => setOpenId("")).catch(() => setMsg("Không xoá được ảnh")); }} />}
      </div>
    </>
  );
}
