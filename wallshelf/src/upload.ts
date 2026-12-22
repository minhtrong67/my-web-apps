import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { db } from "./firebase";
export type Meta = { title: string; tag: string; desc: string; author: string; keywords: string };
export async function upload(file: File, meta: Meta, onProgress: (p: number) => void) {
  const body = new FormData();
  body.append("image", file);
  const d = await new Promise<any>((ok, fail) => {
    const x = new XMLHttpRequest();
    x.open("POST", `https://api.imgbb.com/1/upload?key=${import.meta.env.VITE_IMGBB_API_KEY}`);
    x.upload.onprogress = e => onProgress(e.loaded / e.total);
    x.onerror = () => fail(new Error("Lỗi mạng"));
    x.onload = () => { try { const j = JSON.parse(x.responseText); j.success ? ok(j.data) : fail(new Error(j.error?.message)); } catch { fail(new Error("imgbb phản hồi lỗi")); } };
    x.send(body);
  });
  await addDoc(collection(db, "wallpapers"), { ...meta, url: d.url, thumb: d.medium?.url ?? d.url, width: Number(d.width), height: Number(d.height), createdAt: serverTimestamp() });
}
