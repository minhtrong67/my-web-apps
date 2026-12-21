import { useEffect, useRef } from "react";
import { SHAPES } from "./ui";

export default function Backdrop() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!, g = c.getContext("2d")!;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let id = 0, mx = -999, my = -999;
    const dots = Array.from({ length: 45 }, () => ({ x: Math.random() * innerWidth, y: Math.random() * innerHeight, r: 2 + Math.random() * 5, v: .1 + Math.random() * .35 }));
    const size = () => { c.width = innerWidth; c.height = innerHeight; };
    const move = (e: PointerEvent) => { mx = e.clientX; my = e.clientY; };
    const draw = () => {
      if (document.querySelector("dialog[open]")) { id = requestAnimationFrame(draw); return; }
      g.clearRect(0, 0, c.width, c.height);
      const root = document.documentElement;
      g.fillStyle = root.style.getPropertyValue("--primary"); g.globalAlpha = .35;
      for (const d of dots) {
        d.y -= d.v; if (d.y < -10) d.y = c.height + 10;
        const dx = d.x - mx, dy = d.y - my, k = Math.max(0, 1 - Math.hypot(dx, dy) / 140);
        g.beginPath(); g.arc(d.x + dx * k * .5, d.y + dy * k * .5, d.r * (1 + k), 0, 6.3); g.fill();
      }
      if (!still && root.dataset.motion !== "off") id = requestAnimationFrame(draw);
    };
    size(); draw();
    addEventListener("resize", size); addEventListener("pointermove", move);
    return () => { cancelAnimationFrame(id); removeEventListener("resize", size); removeEventListener("pointermove", move); };
  }, []);
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="aurora" />
      <div className="morph -left-24 top-1/4 size-96 bg-primary" />
      <div className="morph -right-20 bottom-10 size-80 bg-tertiary" style={{ animationDelay: "-7s", clipPath: SHAPES.clover }} />
      <canvas ref={ref} className="absolute inset-0" />
    </div>
  );
}
