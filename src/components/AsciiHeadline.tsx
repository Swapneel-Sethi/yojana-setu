"use client";

import { useLayoutEffect, useRef, useState } from "react";

interface Cell {
  x: number;
  y: number;
  w: number;
  h: number;
  revealAt: number;
  shade: number;
  charIdx: number;
  raw?: boolean;
}

interface CharBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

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
  const doneRef = useRef(false);

  useLayoutEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const raf = requestAnimationFrame(() => {
      // Reduced motion still builds the permanent matrix, just without animation.
      if (reduced) doneRef.current = true;
      setStarted(true);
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

    const buildAndPlay = async (animate = true) => {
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
      if (!ctx) {
        setStarted(false);
        return;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const style = getComputedStyle(textEl);
      const fontSize = parseFloat(style.fontSize) || 84;
      const font = `${style.fontWeight} ${fontSize}px ${style.fontFamily}`;

      // Character boxes from the actual DOM layout (handles responsive wrapping).
      const wrapRect = wrap.getBoundingClientRect();
      const boxes: CharBox[] = [];
      const chars: string[] = [];
      const textNodes = Array.from(textEl.childNodes).filter(
        (n): n is Text => n.nodeType === Node.TEXT_NODE
      );
      for (const node of textNodes) {
        const text = node.textContent ?? "";
        for (let i = 0; i < text.length; i++) {
          const range = document.createRange();
          range.setStart(node, i);
          range.setEnd(node, i + 1);
          const rect = range.getClientRects()[0];
          if (!rect) continue;
          boxes.push({
            x: rect.left - wrapRect.left,
            y: rect.top - wrapRect.top,
            w: rect.width,
            h: rect.height,
          });
          chars.push(text[i]);
        }
      }
      if (!boxes.length) {
        setStarted(false);
        return;
      }

      // Offscreen raster painted glyph-by-glyph at DOM positions.
      const off = document.createElement("canvas");
      off.width = Math.max(1, Math.ceil(width));
      off.height = Math.max(1, Math.ceil(height));
      const octx = off.getContext("2d", { willReadFrequently: true });
      if (!octx) {
        setStarted(false);
        return;
      }
      // Slightly heavier raster weight keeps thin strokes legible at cell resolution.
      octx.font = font.replace(/^\d+/, "500");
      octx.textBaseline = "top";
      octx.fillStyle = "#000";
      // Draw whole DOM lines (preserves kerning); boxes still drive reveal timing.
      const lineGroups = new Map<string, { text: string; x: number; y: number }>();
      boxes.forEach((box, i) => {
        const key = String(Math.round(box.y));
        const group = lineGroups.get(key);
        if (group) group.text += chars[i];
        else lineGroups.set(key, { text: chars[i], x: box.x, y: box.y });
      });
      lineGroups.forEach((group) => octx.fillText(group.text, group.x, group.y));
      const pixels = octx.getImageData(0, 0, off.width, off.height).data;
      // Fit raster to canvas width so heavier weight never clips the last glyph.
      let inkRight = 0;
      for (let py = 0; py < off.height; py++) {
        for (let px = off.width - 1; px > inkRight; px--) {
          if (pixels[(py * off.width + px) * 4 + 3] > 110) {
            inkRight = px;
            break;
          }
        }
      }
      let neededWidth = inkRight;
      lineGroups.forEach((group) => {
        neededWidth = Math.max(neededWidth, group.x + octx.measureText(group.text).width);
      });
      const fit = neededWidth > width - 16 ? (width - 16) / Math.max(1, neededWidth) : 1;

      const totalChars = boxes.length;
      const PER_CHAR = 72;
      const SWEEP = 58;
      const totalMs = totalChars * PER_CHAR + SWEEP + 420;

      // Sample the raster into matrix cells using coverage (preserves counters/apertures).
      const scale = fontSize / 84;
      const cellW = Math.max(3, Math.round(4 * scale));
      const cellH = Math.max(4, Math.round(5 * scale));
      const cells: Cell[] = [];
      const alphaAt = (x: number, y: number) => {
        const px = Math.min(off.width - 1, Math.max(0, Math.floor(x)));
        const py = Math.min(off.height - 1, Math.max(0, Math.floor(y)));
        return pixels[(py * off.width + px) * 4 + 3];
      };
      for (let gy = 0; gy < height; gy += cellH) {
        for (let gx = 0; gx < width; gx += cellW) {
          let hits = 0;
          for (const fy of [0.25, 0.5, 0.75]) {
            for (const fx of [0.25, 0.5, 0.75]) {
              if (alphaAt(gx + cellW * fx, gy + cellH * fy) > 110) hits += 1;
            }
          }
          if (hits < 3) continue;
          const cx = gx + cellW / 2;
          const cy = gy + cellH / 2;
          let charIdx = boxes.length - 1;
          let colFrac = 0;
          for (let ci = 0; ci < boxes.length; ci++) {
            const b = boxes[ci];
            if (cy >= b.y - 2 && cy <= b.y + b.h + 2 && cx <= b.x + b.w + 2) {
              charIdx = ci;
              colFrac = b.w > 0 ? Math.min(1, Math.max(0, (cx - b.x) / b.w)) : 0;
              break;
            }
          }
          cells.push({
            x: gx,
            y: gy,
            w: cellW,
            h: cellH,
            revealAt: charIdx * PER_CHAR + colFrac * SWEEP,
            shade: hash(gx * 31 + gy * 17 + charIdx),
            charIdx,
          });
        }
      }
      // Guarantee sparse glyphs (e.g. ".") survive sampling with a minimal cell block.
      const counts = new Map<number, number>();
      for (const c of cells) counts.set(c.charIdx, (counts.get(c.charIdx) ?? 0) + 1);
      boxes.forEach((box, ci) => {
        const sparse = (counts.get(ci) ?? 0) < 4;
        if ((!sparse && chars[ci] !== ".") || chars[ci] === " ") return;
        const bandTop = chars[ci] === "." ? box.y + box.h * 0.58 : box.y + box.h * 0.5;
        const bandBottom = chars[ci] === "." ? box.y + box.h * 0.72 : box.y + box.h;
        for (let gy = bandTop; gy < bandBottom; gy += cellH) {
          for (let gx = box.x; gx < box.x + box.w; gx += cellW) {
            cells.push({
              x: gx,
              y: gy,
              w: cellW,
              h: cellH,
              revealAt: ci * PER_CHAR + SWEEP / 2,
              shade: hash(gx * 13 + gy * 7 + ci),
              charIdx: ci,
              raw: true,
            });
          }
        }
      });
      cells.sort((a, b) => a.revealAt - b.revealAt);

      const gradient = ctx.createLinearGradient(0, 0, 0, height);
      gradient.addColorStop(0, "#2fe673");
      gradient.addColorStop(0.55, "#17b85a");
      gradient.addColorStop(1, "#0d9448");

      const startTime = performance.now() + 90;

      // t = null renders the permanent final frame (all cells lit, no cursor).
      const drawFrame = (t: number | null) => {
        ctx.clearRect(0, 0, width, height);

        // Faint unlit matrix dots (visible in the reference video).
        ctx.fillStyle = "rgba(0, 60, 51, 0.10)";
        for (let gy = 0; gy < height; gy += cellH) {
          for (let gx = 0; gx < width; gx += cellW) {
            ctx.fillRect(gx + cellW * 0.3, gy + cellH * 0.3, Math.max(1, cellW * 0.4), Math.max(1, cellH * 0.4));
          }
        }

        for (const cell of cells) {
          if (t !== null && cell.revealAt > t) break;
          const flash = t !== null && t - cell.revealAt < 110;
          ctx.fillStyle = flash ? "#8dffb0" : gradient;
          ctx.globalAlpha = flash ? 1 : 0.82 + cell.shade * 0.18;
          ctx.fillRect((cell.raw ? cell.x : cell.x * fit) + 0.5, cell.y + 0.5, Math.max(0.5, (cell.raw ? cell.w : cell.w * fit) - 1), cell.h - 1);
        }
        ctx.globalAlpha = 1;

        if (t !== null && t >= 0) {
          // Glowing scanline cursor at the reveal frontier.
          const cursorIdx = Math.min(totalChars - 1, Math.floor(t / PER_CHAR));
          const box = boxes[cursorIdx];
          if (box && chars[cursorIdx] !== " " && t < totalMs - 320) {
            const bx = Math.max(0, (box.x - 2) * fit);
            const by = box.y + fontSize * 0.04;
            const bw = (box.w + 6) * fit;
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
      };

      if (!animate || doneRef.current) {
        drawFrame(null);
        return;
      }

      // Loop forever like the reference video: build -> hold completed matrix -> reset -> rebuild.
      const HOLD_MS = 2400;
      const CYCLE_MS = totalMs + HOLD_MS;
      const draw = (now: number) => {
        if (cancelled) return;
        const elapsed = now - startTime;
        const cycleT = ((elapsed % CYCLE_MS) + CYCLE_MS) % CYCLE_MS;
        if (cycleT < totalMs) drawFrame(cycleT);
        else drawFrame(null);
        raf = requestAnimationFrame(draw);
      };
      raf = requestAnimationFrame(draw);
    };

    void buildAndPlay();

    const onResize = () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        if (cancelled) return;
        cancelAnimationFrame(raf);
        void buildAndPlay(!doneRef.current);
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
          className="block transition-colors duration-500"
          style={{ color: started ? "transparent" : "var(--primary)" }}
        >
          Welfare benefits,
          <br />
          decoded and acted upon.
        </span>
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full"
        />
      </span>
    </h1>
  );
}
