import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { db } from "./firebase";
export async function upload(file: File, meta: { title: string; tag: string; desc: string }) {
  if (file.size > 32 * 1024 * 1024) throw new Error(`${file.name} vượt quá 32 MB`);
  const body = new FormData();
  body.append("image", file);
  const res = await fetch(`https://api.imgbb.com/1/upload?key=${import.meta.env.VITE_IMGBB_API_KEY}`, { method: "POST", body });
  const json = await res.json();
  if (!json.success) throw new Error(json.error?.message ?? "imgbb từ chối ảnh");
  const d = json.data;
  await addDoc(collection(db, "wallpapers"), {
    ...meta, url: d.url, thumb: d.medium?.url ?? d.url,
    width: Number(d.width), height: Number(d.height), createdAt: serverTimestamp(),
  });
}
