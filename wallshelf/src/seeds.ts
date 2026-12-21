import type { Wall } from "./ui";
const u = (id: string, w: number) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&q=80&w=${w}&h=${w * 9 / 16}`;
export const SEED_WALLS: Wall[] = ([
  ["1506905925346-21bda4d32df4", "Đỉnh núi trên mây", 0], ["1469474968028-56623f02e42e", "Thung lũng nắng", 0], ["1470071459604-3b5ec3a7fe05", "Đồi sương", 0],
  ["1441974231531-c6227db76b6e", "Rừng xanh", 0], ["1507525428034-b723cf961d3e", "Bờ biển", 1], ["1519681393784-d120267933ba", "Đêm sao", 0],
  ["1451187580459-43490279c0fa", "Trái đất về đêm", 3], ["1518770660439-4636190af475", "Bảng mạch", 3], ["1461749280684-dccba630e2f6", "Dòng code", 3],
  ["1557683316-973673baf926", "Chuyển sắc", 1], ["1540959733332-eab4deabeeaf", "Tokyo", 4], ["1494438639946-1ebd1d20bf85", "Khoảng trắng", 1],
] as const).map(([id, title, t], i) => ({ id: `seed-${i}`, title, tag: ["Thiên nhiên", "Tối giản", "Anime", "Công nghệ", "Khác"][t], url: u(id, 3840), thumb: u(id, 960), width: 3840, height: 2160 }));
