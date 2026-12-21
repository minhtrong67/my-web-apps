import type { User } from "firebase/auth";
import { Btn, Icon, SHAPES, TAGS, type Wall } from "./ui";

export function Categories({ walls, pick }: { walls: Wall[]; pick(t: string): void }) {
  return <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{TAGS.map((t, i) => {
    const list = walls.filter(w => w.tag === t);
    return (
      <button key={t} onClick={() => pick(t)} className="tile reveal cursor-pointer text-left">
        {list[0] ? <img src={list[0].thumb} alt="" className="h-44 w-full object-cover" /> : <span className="block h-44 bg-primary-container" />}
        <span className="flex items-center gap-4 p-4">
          <span style={{ clipPath: Object.values(SHAPES)[i % 5] }} className="grid size-14 place-items-center bg-primary-container text-on-primary-container">{list.length}</span>
          <span className="title text-xl">{t}</span>
        </span>
      </button>
    );
  })}</div>;
}

export function Profile({ user, admin, stats, shape, login, logout, settings }: { user: User | null; admin: boolean; stats: [string, number][]; shape: string; login(): void; logout(): void; settings(): void }) {
  return <div className="mx-auto grid max-w-3xl gap-4 sm:grid-cols-3">
    <section className="card reveal grid justify-items-center gap-3 p-8 text-center sm:col-span-3">
      <div className="float grid size-36 place-items-center overflow-hidden bg-primary-container text-on-primary-container" style={{ clipPath: SHAPES[shape] }}>
        {user?.photoURL ? <img src={user.photoURL} alt="" referrerPolicy="no-referrer" className="size-full object-cover" /> : <Icon name="person" />}
      </div>
      <h2 className="title text-4xl">{user?.displayName ?? "Khách"}</h2>
      <p>{user ? `${user.email}${admin ? ", quản trị viên" : ""}` : "Đăng nhập để hiện hồ sơ của bạn."}</p>
      <div className="flex flex-wrap justify-center gap-2">
        <Btn onClick={user ? logout : login}><Icon name={user ? "logout" : "login"} />{user ? "Đăng xuất" : "Đăng nhập Google"}</Btn>
        <Btn variant="tonal" onClick={settings}><Icon name="tune" />Cài đặt</Btn>
      </div>
    </section>
    {stats.map(([label, n]) => <div key={label} className="card reveal p-6 text-center"><span className="title block text-5xl text-primary">{n}</span>{label}</div>)}
  </div>;
}
