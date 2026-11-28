"use client";

import { useEffect, useRef } from "react";

// Pixel-art backdrop: a grid of square cells that twinkle in blue, plus a
// pixelated price line that scrolls and climbs. Canvas, no images.
export function PixelBackground({
  dark = false,
  className = "",
}: {
  dark?: boolean;
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const CELL = 14;
    let w = 0, h = 0, cols = 0, rows = 0, raf = 0;
    let visible = true;
    let seeds: Float32Array = new Float32Array(0);

    const resize = () => {
      const r = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = r.width; h = r.height;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.ceil(w / CELL); rows = Math.ceil(h / CELL);
      seeds = Float32Array.from({ length: cols * rows }, () => Math.random());
    };

    const line = (c: number, t: number) =>
      // pixel row of the price line at column c
      Math.round(
        rows * 0.62 -
          (c / cols) * rows * 0.3 +
          Math.sin((c + t * 6) / 5) * 2.2 +
          Math.sin((c + t * 9) / 2.3) * 0.8,
      );

    const draw = (ms: number) => {
      const t = ms / 1000;
      ctx.clearRect(0, 0, w, h);
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const s = seeds[y * cols + x];
          // fade toward the edges so text stays readable
          const edge = Math.min(x, cols - 1 - x) / (cols * 0.35);
          const v = Math.min(1, edge) * (1 - (y / rows) * 0.5);
          const tw = (Math.sin(t * (0.6 + s * 1.6) + s * 40) + 1) / 2;
          const a = (s > 0.72 ? 0.05 + tw * 0.28 : 0.025) * v;
          if (a < 0.02) continue;
          ctx.fillStyle = dark ? `rgba(120,130,255,${a})` : `rgba(0,0,255,${a})`;
          ctx.fillRect(x * CELL + 1, y * CELL + 1, CELL - 2, CELL - 2);
        }
      }
      // price line + soft fill under it, drawn as blocks
      for (let x = 0; x < cols; x++) {
        const ly = line(x, t);
        ctx.fillStyle = dark ? "rgba(140,150,255,0.9)" : "rgba(0,0,255,0.85)";
        ctx.fillRect(x * CELL + 1, ly * CELL + 1, CELL - 2, CELL - 2);
        for (let y = ly + 1; y < Math.min(rows, ly + 7); y++) {
          const fa = 0.14 * (1 - (y - ly) / 7);
          ctx.fillStyle = dark ? `rgba(140,150,255,${fa})` : `rgba(0,0,255,${fa})`;
          ctx.fillRect(x * CELL + 1, y * CELL + 1, CELL - 2, CELL - 2);
        }
      }
      // blinking head of the line
      const hx = cols - 4;
      const blink = Math.floor(t * 2) % 2 === 0;
      if (blink) {
        ctx.fillStyle = dark ? "#fff" : "#0000FF";
        ctx.fillRect(hx * CELL - 2, line(hx, t) * CELL - 2, CELL + 2, CELL + 2);
      }
      if (!reduce && visible) raf = requestAnimationFrame(draw);
    };

    resize();
    draw(0);
    if (!reduce) raf = requestAnimationFrame(draw);
    // Only animate while on screen (the feed mounts one canvas per card).
    const io = new IntersectionObserver(([e]) => {
      const was = visible;
      visible = e.isIntersecting;
      if (visible && !was && !reduce) raf = requestAnimationFrame(draw);
    });
    io.observe(canvas);
    const ro = new ResizeObserver(() => { resize(); if (reduce) draw(0); });
    ro.observe(canvas);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); };
  }, [dark]);

  return (
    <canvas
      ref={ref}
      aria-hidden
      className={`pixel-canvas ${className}`}
    />
  );
}
