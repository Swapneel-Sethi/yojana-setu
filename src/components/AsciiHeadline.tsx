"use client";

import { useLayoutEffect, useRef, useState } from "react";

interface Cell {
  x: number;
  y: number;
  w: number;
  h: number;
  revealAt: number;
  shade: number;
}

interface CharBox {
  x: number;
  y: number;
  w: number;
  h: number;
  startAt: number;
  endAt: number;
}

const LINES = ["Welfare benefits,", "decoded and acted upon."] as const;
const FULL_TEXT = "Welfare benefits, decoded and acted upon.";

function hash(n: number): number {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

export default function AsciiHeadline() {
  const wrapRef = useRef<HTMLSpanElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [started, setStarted] = useState(false);
  const [done, setDone] = useState(false);
  const doneRef = useRef(false);

  useLayoutEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const raf = requestAnimationFrame(() => {
      if (reduced) {
        doneRef.current = true;
        setDone(true);
      } else {
        setStarted(true);
      }
    });
    return () => cancelAnimationFrame(raf);
  }, []);

  useLayoutEffect(() => {
    if (!started) return;
    const wrap = wrapRef.current;
    const textEl = textRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !textEl || !canvas) return;

    let raf = 0;
    let cancelled = false;
    let resizeTimer: ReturnType<typeof setTimeout> | undefined;

    const buildAndPlay = async () => {
      try {
        await document.fonts.load('400 84px "Space Grotesk"');
        await document.fonts.ready;
      } catch {
        // fall back to loaded fonts
      }
      if (cancelled) return;

      const width = wrap.clientWidth;
      const height = wrap.clientHeight;
      if (!width || !height) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);

      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const style = getComputedStyle(textEl);
      const fontSize = parseFloat(style.fontSize) || 84;
      const lineHeight = parseFloat(style.lineHeight) || fontSize;
      const font = `${style.fontWeight} ${fontSize}px ${style.fontFamily}`;

      // Offscreen raster painted with the real headline font.
      const off = document.createElement("canvas");
      off.width = Math.max(1, Math.ceil(width));
      off.height = Math.max(1, Math.ceil(height));
      const octx = off.getContext("2d", { willReadFrequently: true });
      if (!octx) return;
      octx.font = font;
      octx.textBaseline = "top";
      octx.fillStyle = "#000";
      LINES.forEach((line, i) => octx.fillText(line, 0, i * lineHeight));
      const pixels = octx.getImageData(0, 0, off.width, off.height).data;

      // Character boxes (global index across both lines, line breaks skipped).
      const boxes: CharBox[] = [];
      let globalIndex = 0;
      const PER_CHAR = 72;
      const SWEEP = 58;
      LINES.forEach((line, lineIdx) => {
        let x = 0;
        for (const ch of line) {
          const w = Math.max(1, octx.measureText(ch).width);
          boxes.push({
            x,
            y: lineIdx * lineHeight,
            w,
            h: fontSize,
            startAt: globalIndex * PER_CHAR,
            endAt: globalIndex * PER_CHAR + SWEEP,
          });
          x += w;
          globalIndex += 1;
        }
      });
      const totalChars = globalIndex;
      const totalMs = totalChars * PER_CHAR + SWEEP + 420;

      // Sample the raster into matrix cells, assigned to characters.
      const scale = fontSize / 84;
      const cellW = Math.max(4, Math.round(6 * scale));
      const cellH = Math.max(5, Math.round(8 * scale));
      const cells: Cell[] = [];
      for (let gy = 0; gy < height; gy += cellH) {
        for (let gx = 0; gx < width; gx += cellW) {
          let maxAlpha = 0;
          for (const [sx, sy] of [
            [gx + cellW / 2, gy + cellH / 2],
            [gx + cellW * 0.25, gy + cellH / 2],
            [gx + cellW * 0.75, gy + cellH / 2],
            [gx + cellW / 2, gy + cellH * 0.25],
            [gx + cellW / 2, gy + cellH * 0.75],
          ] as const) {
            const px = Math.min(off.width - 1, Math.floor(sx));
            const py = Math.min(off.height - 1, Math.floor(sy));
            const a = pixels[(py * off.width + px) * 4 + 3];
            if (a > maxAlpha) maxAlpha = a;
          }
          if (maxAlpha < 110) continue;
          const lineIdx = Math.min(LINES.length - 1, Math.floor(gy / lineHeight));
          const lineStart = lineIdx === 0 ? 0 : LINES[0].length;
          let acc = 0;
          let charIdx = lineStart;
          let colFrac = 0;
          for (let ci = 0; ci < LINES[lineIdx].length; ci++) {
            const cw = octx.measureText(LINES[lineIdx][ci]).width;
            if (gx < acc + cw || ci === LINES[lineIdx].length - 1) {
              charIdx = lineStart + ci;
              colFrac = cw > 0 ? Math.min(1, Math.max(0, (gx - acc) / cw)) : 0;
              break;
            }
            acc += cw;
          }
          cells.push({
            x: gx,
            y: gy,
            w: cellW,
            h: cellH,
            revealAt: charIdx * PER_CHAR + colFrac * SWEEP,
            shade: hash(gx * 31 + gy * 17 + charIdx),
          });
        }
      }
      cells.sort((a, b) => a.revealAt - b.revealAt);

      const gradient = ctx.createLinearGradient(0, 0, 0, height);
      gradient.addColorStop(0, "#2fe673");
      gradient.addColorStop(0.55, "#17b85a");
      gradient.addColorStop(1, "#0d9448");

      const startTime = performance.now() + 90;

      const draw = (now: number) => {
        if (cancelled) return;
        const t = now - startTime;
        ctx.clearRect(0, 0, width, height);

        // Faint unlit matrix dots (visible in the reference video).
        ctx.fillStyle = "rgba(0, 60, 51, 0.14)";
        for (let gy = 0; gy < height; gy += cellH) {
          for (let gx = 0; gx < width; gx += cellW) {
            ctx.fillRect(gx + cellW * 0.3, gy + cellH * 0.3, Math.max(1, cellW * 0.4), Math.max(1, cellH * 0.4));
          }
        }

        if (t >= 0) {
          for (const cell of cells) {
            if (cell.revealAt > t) break;
            const age = t - cell.revealAt;
            const flash = age < 110;
            ctx.fillStyle = flash ? "#8dffb0" : gradient;
            ctx.globalAlpha = flash ? 1 : 0.82 + cell.shade * 0.18;
            ctx.fillRect(cell.x + 0.5, cell.y + 0.5, cell.w - 1, cell.h - 1);
          }
          ctx.globalAlpha = 1;

          // Glowing scanline cursor at the reveal frontier.
          const cursorIdx = Math.min(totalChars - 1, Math.floor(t / PER_CHAR));
          const box = boxes[cursorIdx];
          if (box && t < totalMs - 320) {
            const bx = Math.max(0, box.x - 2);
            const by = box.y + fontSize * 0.04;
            const bw = box.w + 6;
            const bh = fontSize * 0.92;
            ctx.save();
            ctx.shadowColor = "rgba(34, 230, 110, 0.9)";
            ctx.shadowBlur = 22;
            const cg = ctx.createLinearGradient(0, by, 0, by + bh);
            cg.addColorStop(0, "#63ff96");
            cg.addColorStop(1, "#1fc45c");
            ctx.fillStyle = cg;
            ctx.beginPath();
            ctx.rect(bx, by, bw, bh);
            ctx.fill();
            ctx.clip();
            ctx.shadowBlur = 0;
            ctx.strokeStyle = "rgba(0, 60, 30, 0.35)";
            ctx.lineWidth = 1;
            ctx.beginPath();
            for (let sy = by + 2; sy < by + bh; sy += 3) {
              ctx.moveTo(bx, sy);
              ctx.lineTo(bx + bw, sy);
            }
            ctx.stroke();
            ctx.restore();
          }
        }

        if (t >= totalMs) {
          doneRef.current = true;
          setDone(true);
          return;
        }
        raf = requestAnimationFrame(draw);
      };
      raf = requestAnimationFrame(draw);
    };

    void buildAndPlay();

    const onResize = () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        if (cancelled || doneRef.current) return;
        cancelAnimationFrame(raf);
        void buildAndPlay();
      }, 220);
    };
    const observer = new ResizeObserver(onResize);
    observer.observe(wrap);

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      clearTimeout(resizeTimer);
      observer.disconnect();
    };
  }, [started]);

  return (
    <h1 className="display-hero text-primary" aria-label={FULL_TEXT}>
      <span ref={wrapRef} className="relative block">
        <span
          ref={textRef}
          aria-hidden="true"
          className="block transition-colors duration-700"
          style={{ color: started && !done ? "transparent" : "var(--primary)" }}
        >
          Welfare benefits,
          <br />
          decoded and acted upon.
        </span>
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full transition-opacity duration-700"
          style={{ opacity: done ? 0 : 1 }}
        />
      </span>
    </h1>
  );
}
