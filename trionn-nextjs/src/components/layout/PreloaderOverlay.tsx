"use client";

import React, { useCallback, useEffect, useRef } from "react";
import { useTransition } from "@/context/TransitionContext";

const ORIGIN_CENTER = "52% 52%";
const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
const easeInOutQuad = (t: number) =>
  t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
const easeOutBack = (t: number) =>
  1 + 2.70158 * Math.pow(t - 1, 3) + 1.70158 * Math.pow(t - 1, 2);

class RafQueue {
  private ids = new Set<number>();
  private aborted = false;

  raf(cb: (now: number) => void) {
    if (this.aborted) return;
    const id = requestAnimationFrame((now) => {
      this.ids.delete(id);
      if (!this.aborted) cb(now);
    });
    this.ids.add(id);
  }

  requestVisibleFrame(cb: (now: number) => void) {
    this.raf((now) => {
      if (document.hidden) this.requestVisibleFrame(cb);
      else cb(now);
    });
  }

  abort() {
    this.aborted = true;
    this.ids.forEach((id) => cancelAnimationFrame(id));
    this.ids.clear();
  }
}

interface WaveItem {
  path: string;
  delay: number;
  fillX: number;
  fillY: number;
  fillW: number;
  fillH: number;
  axis: "h" | "v";
}

function buildWavePath(pos: number, seed: number, axis: "h" | "v") {
  const freq = 1.2 + ((0.37 * seed) % 0.8);
  const amp = 8 + ((0.61 * seed) % 14);
  const phase = (1.7 * seed) % (2 * Math.PI);
  let d = axis === "h" ? `M -10 ${pos.toFixed(1)}` : `M ${pos.toFixed(1)} -10`;
  for (let i = 1; i <= 60; i++) {
    if (axis === "h") {
      const x = (i / 60) * 598 - 10;
      const y = pos + amp * Math.sin((x / 578) * freq * Math.PI + phase);
      d += ` L ${x.toFixed(1)} ${y.toFixed(1)}`;
    } else {
      const y = (i / 60) * 606 - 10;
      const x = pos + amp * Math.sin((y / 586) * freq * Math.PI + phase);
      d += ` L ${x.toFixed(1)} ${y.toFixed(1)}`;
    }
  }
  return d;
}

function createWaveSet(dir: "bottom-up" | "left-right" | "top-down"): WaveItem[] {
  return Array.from({ length: 28 }, (_, idx) => {
    const seed = Math.PI * idx + 1.618;
    if (dir === "top-down") {
      const y = (idx + 0.5) * (586 / 28);
      return {
        path: buildWavePath(y, seed, "h"),
        delay: 0.028239 * idx,
        fillX: -10,
        fillY: y - 586 / 56,
        fillW: 600,
        fillH: 586 / 28 + 1,
        axis: "h",
      };
    }
    if (dir === "bottom-up") {
      const y = 586 - (idx + 0.5) * (586 / 28);
      return {
        path: buildWavePath(y, seed, "h"),
        delay: 0.028239 * idx,
        fillX: -10,
        fillY: y,
        fillW: 600,
        fillH: 586 / 28 + 1,
        axis: "h",
      };
    }
    const x = (idx + 0.5) * (578 / 28);
    return {
      path: buildWavePath(x, seed, "v"),
      delay: 0.028239 * idx,
      fillX: x - 578 / 56,
      fillY: -10,
      fillW: 578 / 28 + 1,
      fillH: 610,
      axis: "v",
    };
  });
}

const WAVES_A = createWaveSet("bottom-up");
const WAVES_B = createWaveSet("left-right");
const WAVES_C = createWaveSet("top-down");

function renderWaveProgress(
  strokeGroup: SVGGElement | null,
  fillGroup: SVGGElement | null,
  items: WaveItem[],
  progress: number
) {
  if (!strokeGroup || !fillGroup) return;
  if (progress <= 0) {
    strokeGroup.innerHTML = "";
    fillGroup.innerHTML = "";
    return;
  }
  let paths = "";
  let rects = "";
  items.forEach((item) => {
    const t = Math.max(0, Math.min(1, (progress - item.delay) / 0.154034));
    if (t <= 0) return;
    const fillT = easeInOutQuad(
      Math.min(1, (progress - item.delay) / 0.2156476)
    );
    if (fillT > 0) {
      rects +=
        item.axis === "h"
          ? `<rect x="${item.fillX}" y="${item.fillY.toFixed(1)}" width="${item.fillW}" height="${(
              item.fillH * fillT +
              2
            ).toFixed(1)}" fill="#434343"/>`
          : `<rect x="${item.fillX.toFixed(1)}" y="-10" width="${(
              item.fillW * fillT +
              2
            ).toFixed(1)}" height="610" fill="#434343"/>`;
    }
    const op = Math.max(
      0,
      1 - easeInOutQuad(Math.min(1, (progress - item.delay) / 0.3388748))
    );
    if (op > 0.01) {
      paths += `<path d="${item.path}" fill="none" stroke="#888" stroke-width="1.5" stroke-linecap="round" pathLength="1" stroke-dasharray="1" stroke-dashoffset="${(
        1 - easeInOutQuad(t)
      ).toFixed(4)}" opacity="${op.toFixed(3)}"/>`;
    }
  });
  fillGroup.innerHTML = rects;
  strokeGroup.innerHTML = paths;
}

const PATH_1 =
  "M269.431 257.019C268.708 258.271 268.717 259.816 269.455 261.06L286.98 290.611C288.54 293.241 292.355 293.219 293.885 290.57L327.284 232.72C328.825 230.052 332.677 230.054 334.215 232.724L425.279 390.875C425.982 392.095 427.275 392.856 428.682 392.878L463.65 393.434C466.755 393.483 468.73 390.129 467.18 387.438L353.861 190.681C353.148 189.444 353.149 187.921 353.863 186.685L388.264 127.101C388.965 125.885 388.979 124.391 388.299 123.163L371.368 92.5833C369.861 89.8615 365.96 89.8265 364.404 92.5208L269.431 257.019Z";
const PATH_2 =
  "M316.66 425.547C318.087 425.545 319.406 426.304 320.123 427.537L356.868 490.777C357.572 491.989 358.86 492.744 360.263 492.767L395.242 493.322C398.347 493.372 400.322 490.018 398.773 487.327L304.909 324.268C304.196 323.03 302.878 322.266 301.449 322.263L265.933 322.201C262.846 322.196 260.916 325.543 262.468 328.212L293.454 381.508C295.005 384.176 293.079 387.521 289.993 387.519L107.1 387.384C105.67 387.383 104.348 388.146 103.633 389.384L86.0729 419.792C84.532 422.461 86.4598 425.796 89.5411 425.793L316.66 425.547Z";
const PATH_3 =
  "M182.809 283.818C179.736 283.807 177.822 280.479 179.359 277.818L271.364 118.461C272.066 117.245 272.079 115.751 271.399 114.523L254.468 83.9432C252.961 81.2213 249.06 81.1863 247.504 83.8807L133.245 281.783C132.528 283.026 131.2 283.789 129.765 283.783L56.9478 283.499C55.5132 283.494 54.1855 284.257 53.4681 285.499L35.9048 315.92C34.3665 318.584 36.2864 321.915 39.363 321.92L229.336 322.201C230.767 322.203 232.091 321.441 232.806 320.201L250.222 290.036C251.759 287.375 249.845 284.047 246.771 284.036L182.809 283.818Z";

const PLUS_SVG = (
  <svg width="13" height="13" viewBox="0 0 13 13" fill="none" xmlns="http://www.w3.org/2000/svg">
    <line x1="6.5" y1="0" x2="6.5" y2="13" stroke="#555" />
    <line x1="13" y1="6.5" x2="0" y2="6.5" stroke="#555" />
  </svg>
);

const SPIN_DIRS = [1, -1, -1, 1];

export function PreloaderOverlay() {
  const { phase, isLoaderComplete, markLoaderComplete, setContentVisible } =
    useTransition();

  const overlayRef = useRef<HTMLDivElement>(null);
  const whiteOverlayRef = useRef<HTMLDivElement>(null);
  const centerRef = useRef<HTMLDivElement>(null);
  const logoWrapRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const borderSvgRef = useRef<SVGSVGElement>(null);
  const borderRectRef = useRef<SVGRectElement>(null);
  const pageLabelRef = useRef<HTMLDivElement>(null);
  const counterRef = useRef<HTMLDivElement>(null);
  const reel1Ref = useRef<HTMLDivElement>(null);
  const reel2Ref = useRef<HTMLDivElement>(null);
  const reel3Ref = useRef<HTMLDivElement>(null);
  const beltsRef = useRef<HTMLDivElement[]>([]);

  const svg1Ref = useRef<SVGSVGElement>(null);
  const svg2Ref = useRef<SVGSVGElement>(null);
  const svg3Ref = useRef<SVGSVGElement>(null);
  const stroke1Ref = useRef<SVGPathElement>(null);
  const stroke2Ref = useRef<SVGPathElement>(null);
  const stroke3Ref = useRef<SVGPathElement>(null);

  const fill1Ref = useRef<SVGGElement>(null);
  const fill2Ref = useRef<SVGGElement>(null);
  const fill3Ref = useRef<SVGGElement>(null);
  const wave1Ref = useRef<SVGGElement>(null);
  const wave2Ref = useRef<SVGGElement>(null);
  const wave3Ref = useRef<SVGGElement>(null);

  const cornerTLRef = useRef<HTMLDivElement>(null);
  const cornerTRRef = useRef<HTMLDivElement>(null);
  const cornerBLRef = useRef<HTMLDivElement>(null);
  const cornerBRRef = useRef<HTMLDivElement>(null);

  const flyTLRef = useRef<HTMLDivElement>(null);
  const flyTRRef = useRef<HTMLDivElement>(null);
  const flyBLRef = useRef<HTMLDivElement>(null);
  const flyBRRef = useRef<HTMLDivElement>(null);

  const tag1Ref = useRef<HTMLSpanElement>(null);
  const tag2Ref = useRef<HTMLSpanElement>(null);
  const tag3Ref = useRef<HTMLSpanElement>(null);
  const dot1Ref = useRef<HTMLSpanElement>(null);
  const dot2Ref = useRef<HTMLSpanElement>(null);

  const startedRef = useRef(false);
  const completedRef = useRef(false);
  const scrollLockRafRef = useRef(0);
  const queueRef = useRef<RafQueue | null>(null);

  useEffect(() => {
    if (phase !== "loader") {
      if (scrollLockRafRef.current) cancelAnimationFrame(scrollLockRafRef.current);
      return;
    }
    const tick = () => {
      window.scrollTo(0, 0);
      scrollLockRafRef.current = requestAnimationFrame(tick);
    };
    scrollLockRafRef.current = requestAnimationFrame(tick);
    return () => {
      if (scrollLockRafRef.current) cancelAnimationFrame(scrollLockRafRef.current);
    };
  }, [phase]);

  const scatterPath = useCallback(
    (
      el: SVGSVGElement | null,
      dx: number,
      dy: number,
      rot: number,
      axis: "X" | "Y",
      delayMs: number,
      rotZ: number
    ) =>
      new Promise<void>((resolve) => {
        if (!el) return resolve();
        setTimeout(() => {
          const q = queueRef.current!;
          let elapsed = 0;
          let prev: number | undefined;
          q.requestVisibleFrame(function step(now) {
            if (prev !== undefined) elapsed += now - prev;
            prev = now;
            const p = Math.min(elapsed / 500, 1);
            const e = p * p * p;
            el.style.opacity = String(1 - e);
            el.style.transform = `translate(${dx * e}px,${dy * e}px) rotate${axis}(${
              rot * e
            }deg) rotateZ(${rotZ * e}deg) scale(${1 + 0.5 * e})`;
            if (p < 1) q.requestVisibleFrame(step);
            else {
              el.style.opacity = "0";
              resolve();
            }
          });
        }, delayMs);
      }),
    []
  );

  const runCounterAndFill = useCallback((onDone: () => void) => {
    const center = centerRef.current;
    const label = pageLabelRef.current;
    const counter = counterRef.current;
    const r1 = reel1Ref.current;
    const r2 = reel2Ref.current;
    const r3 = reel3Ref.current;
    const borderSvg = borderSvgRef.current;
    const borderRect = borderRectRef.current;
    const wrap = logoWrapRef.current;
    if (
      !center ||
      !label ||
      !counter ||
      !r1 ||
      !r2 ||
      !r3 ||
      !borderSvg ||
      !borderRect ||
      !wrap
    ) {
      return onDone();
    }

    const svgs = [svg1Ref.current, svg2Ref.current, svg3Ref.current];
    const corners = [
      cornerTLRef.current,
      cornerTRRef.current,
      cornerBLRef.current,
      cornerBRRef.current,
    ];
    const tags = [
      tag1Ref.current,
      tag2Ref.current,
      tag3Ref.current,
      dot1Ref.current,
      dot2Ref.current,
    ];

    center.style.visibility = "visible";
    label.textContent = "";
    label.style.opacity = "0";
    counter.style.opacity = "1";

    [fill1Ref, fill2Ref, fill3Ref, wave1Ref, wave2Ref, wave3Ref].forEach((r) => {
      if (r.current) r.current.innerHTML = "";
    });
    tags.forEach((t) => t?.classList.remove("visible"));

    r1.innerHTML = [0, 1].map((d) => `<div class="pl-slot-digit">${d}</div>`).join("");
    r2.innerHTML = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]
      .map((d) => `<div class="pl-slot-digit">${d}</div>`)
      .join("");
    r3.innerHTML = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0]
      .map((d) => `<div class="pl-slot-digit">${d}</div>`)
      .join("");

    svgs.forEach((s) => {
      if (s) {
        s.style.opacity = "1";
        s.style.transformOrigin = ORIGIN_CENTER;
        s.style.transform = "scale(1)";
      }
    });

    const w = wrap.offsetWidth;
    const h = wrap.offsetHeight;
    borderRect.setAttribute("x", "0.75");
    borderRect.setAttribute("y", "0.75");
    borderRect.setAttribute("width", (w - 1.5).toFixed(2));
    borderRect.setAttribute("height", (h - 1.5).toFixed(2));
    borderSvg.style.opacity = "1";
    borderRect.style.strokeDashoffset = "1";

    const [tl, tr, bl, br] = corners;
    const rot = { tl: 0, tr: 0, br: 0, bl: 0 };
    let prev: number | null = null;
    const perim = 2 * w + 2 * h;
    const pTop = w / perim;
    const pRight = (w + h) / perim;
    const pBottom = (2 * w + h) / perim;
    let shown2 = false;
    let shown3 = false;

    tags[0]?.classList.add("visible");
    const t0 = performance.now();

    const step = (now: number) => {
      const p = Math.min((now - t0) / 2000, 1);
      r1.style.transform = `translateY(${-p}rem)`;
      r2.style.transform = `translateY(${-(10 * p) % 10}rem)`;
      r3.style.transform = `translateY(${-(30 * p) % 10}rem)`;
      borderRect.style.strokeDashoffset = String(1 - p);

      const dt = prev ? (now - prev) / 1000 : 0;
      prev = now;
      rot.tl += 360 * dt;
      if (p >= pTop) rot.tr += 360 * dt;
      if (p >= pRight) rot.br += 360 * dt;
      if (p >= pBottom) rot.bl += 360 * dt;

      if (tl) tl.style.transform = `rotate(${rot.tl}deg)`;
      if (tr) tr.style.transform = `rotate(${rot.tr}deg)`;
      if (br) br.style.transform = `rotate(${rot.br}deg)`;
      if (bl) bl.style.transform = `rotate(${rot.bl}deg)`;

      if (!shown2 && p >= 0.05) {
        tags[3]?.classList.add("visible");
        tags[1]?.classList.add("visible");
        shown2 = true;
      }
      if (!shown3 && p >= 0.1) {
        tags[4]?.classList.add("visible");
        tags[2]?.classList.add("visible");
        shown3 = true;
      }

      renderWaveProgress(wave1Ref.current, fill1Ref.current, WAVES_A, p);
      renderWaveProgress(wave2Ref.current, fill2Ref.current, WAVES_B, p);
      renderWaveProgress(wave3Ref.current, fill3Ref.current, WAVES_C, p);

      if (p < 1) {
        queueRef.current?.requestVisibleFrame(step);
      } else {
        r1.style.transform = "translateY(-1rem)";
        r2.style.transform = "translateY(0px)";
        r3.style.transform = "translateY(0px)";
        borderRect.style.strokeDashoffset = "0";
        [tl, tr, br, bl].forEach((c) => {
          if (c) c.style.transform = "rotate(0deg)";
        });
        svgs.forEach((s) => {
          if (s) {
            s.style.opacity = "1";
            s.style.transformOrigin = ORIGIN_CENTER;
            s.style.transform = "scale(1)";
          }
        });
        [stroke1Ref.current, stroke2Ref.current, stroke3Ref.current].forEach((st) => {
          if (st) st.style.display = "none";
        });
        const fadeStart = performance.now();
        const fadeBorder = (n: number) => {
          const fp = Math.min((n - fadeStart) / 200, 1);
          borderSvg.style.opacity = String(1 - fp);
          if (fp < 1) queueRef.current?.raf(fadeBorder);
          else onDone();
        };
        queueRef.current?.raf(fadeBorder);
      }
    };
    queueRef.current?.requestVisibleFrame(step);
  }, []);

  const expandBox = useCallback((onDone: () => void) => {
    const box = boxRef.current;
    const wrap = logoWrapRef.current;
    const white = whiteOverlayRef.current;
    const corners = [
      cornerTLRef.current,
      cornerTRRef.current,
      cornerBLRef.current,
      cornerBRRef.current,
    ];
    if (!box || !wrap || !white) return onDone();

    const rect = wrap.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const sx = rect.left;
    const sy = rect.top;
    const sw = rect.width;
    const sh = rect.height;

    box.style.position = "fixed";
    box.style.inset = "auto";
    box.style.left = `${sx}px`;
    box.style.top = `${sy}px`;
    box.style.width = `${sw}px`;
    box.style.height = `${sh}px`;
    box.style.transform = "none";
    box.style.zIndex = "250";

    corners.forEach((c) => {
      if (c) {
        c.style.cssText +=
          ";position:fixed;left:auto;top:auto;right:auto;bottom:auto;transform:translate(-50%,-50%);z-index:300;";
      }
    });

    const t0 = performance.now();
    const step = (now: number) => {
      const p = Math.min((now - t0) / 900, 1);
      const ease = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      const x = sx - sx * ease;
      const y = sy - sy * ease;
      const w = sw + (vw - sw) * ease;
      const h = sh + (vh - sh) * ease;

      box.style.left = `${x}px`;
      box.style.top = `${y}px`;
      box.style.width = `${w}px`;
      box.style.height = `${h}px`;

      if (corners[0]) {
        corners[0].style.left = `${x - 12.5 + 6.5}px`;
        corners[0].style.top = `${y - 12.5 + 6.5}px`;
      }
      if (corners[1]) {
        corners[1].style.left = `${x + w + 12.5 - 6.5}px`;
        corners[1].style.top = `${y - 12.5 + 6.5}px`;
      }
      if (corners[2]) {
        corners[2].style.left = `${x - 12.5 + 6.5}px`;
        corners[2].style.top = `${y + h + 12.5 - 6.5}px`;
      }
      if (corners[3]) {
        corners[3].style.left = `${x + w + 12.5 - 6.5}px`;
        corners[3].style.top = `${y + h + 12.5 - 6.5}px`;
      }

      const shade = Math.round(210 * (1 - ease));
      box.style.background = `rgb(${shade},${shade},${shade})`;
      if (p >= 0.8) {
        const bgShade = Math.round(255 * (1 - (p - 0.8) / 0.2));
        white.style.background = `rgb(${bgShade},${bgShade},${bgShade})`;
      }
      if (p > 0.65) {
        corners.forEach((c) => {
          if (c) c.style.opacity = String(1 - (p - 0.65) / 0.35);
        });
      }
      if (p < 1) {
        queueRef.current?.requestVisibleFrame(step);
      } else {
        corners.forEach((c) => {
          if (c) c.style.opacity = "0";
        });
        box.style.background = "#000";
        white.style.background = "#000";
        box.style.left = "0";
        box.style.top = "0";
        box.style.width = "100vw";
        box.style.height = "100dvh";
        onDone();
      }
    };
    queueRef.current?.requestVisibleFrame(step);
  }, []);

  const flyInCornersAndLogo = useCallback((onDone: () => void) => {
    const fly = [
      flyTLRef.current,
      flyTRRef.current,
      flyBLRef.current,
      flyBRRef.current,
    ];
    const box = boxRef.current;
    const wrap = logoWrapRef.current;
    const corners = [
      cornerTLRef.current,
      cornerTRRef.current,
      cornerBLRef.current,
      cornerBRRef.current,
    ];
    if (!box || !wrap) return onDone();

    corners.forEach((c) => {
      if (c) c.style.opacity = "0";
    });
    box.style.opacity = "0";
    box.style.transform = "scale(0)";

    const cx = window.innerWidth / 2;
    const cy = window.innerHeight / 2;
    const rect = wrap.getBoundingClientRect();
    const targets = [
      { el: fly[0], sx: 60, sy: 60, fx: rect.left - 12.5 + 6.5, fy: rect.top - 12.5 + 6.5 },
      {
        el: fly[1],
        sx: window.innerWidth - 60,
        sy: 60,
        fx: rect.right + 12.5 - 6.5,
        fy: rect.top - 12.5 + 6.5,
      },
      {
        el: fly[2],
        sx: 60,
        sy: window.innerHeight - 60,
        fx: rect.left - 12.5 + 6.5,
        fy: rect.bottom + 12.5 - 6.5,
      },
      {
        el: fly[3],
        sx: window.innerWidth - 60,
        sy: window.innerHeight - 60,
        fx: rect.right + 12.5 - 6.5,
        fy: rect.bottom + 12.5 - 6.5,
      },
    ];

    targets.forEach(({ el, sx, sy }) => {
      if (el) {
        el.style.left = `${sx}px`;
        el.style.top = `${sy}px`;
        el.style.opacity = "1";
      }
    });

    let pathsStarted = false;
    const t0 = performance.now();

    const step = (now: number) => {
      const elapsed = now - t0;
      if (elapsed <= 900) {
        const p = Math.min(elapsed / 900, 1);
        const ease = 1 - Math.pow(1 - p, 5);
        targets.forEach(({ el, sx, sy }, idx) => {
          if (!el) return;
          el.style.left = `${sx + (cx - sx) * ease}px`;
          el.style.top = `${sy + (cy - sy) * ease}px`;
          el.style.transform = `translate(-50%,-50%) rotate(${
            720 * SPIN_DIRS[idx] * (1 - easeOutCubic(p))
          }deg)`;
        });
        queueRef.current?.requestVisibleFrame(step);
      } else {
        const p = Math.min((elapsed - 900) / 600, 1);
        const ease = easeOutCubic(p);
        const overshoot =
          1 + 2.8 * Math.pow(p - 1, 3) + 1.8 * Math.pow(p - 1, 2);

        box.style.opacity = "1";
        box.style.transform = `scale(${ease})`;

        if (!pathsStarted && ease >= 0.4) {
          pathsStarted = true;
          const pt0 = performance.now();
          const animPaths = (ptNow: number) => {
            const dt = ptNow - pt0;
            const animPart = (
              svgEl: SVGSVGElement | null,
              delay: number,
              rotY: number,
              rotZ: number
            ) => {
              if (!svgEl) return;
              const lp = Math.max(0, Math.min(1, (dt - delay) / 700));
              if (lp <= 0) return;
              const back = easeOutBack(lp);
              const inv = 1 - Math.max(0, Math.min(1, easeOutCubic(lp)));
              svgEl.style.opacity = String(Math.min(1, 3 * lp));
              svgEl.style.transformOrigin = ORIGIN_CENTER;
              svgEl.style.transform = `rotateY(${rotY * inv}deg) rotateZ(${
                rotZ * inv
              }deg) scale(${0.15 + 0.85 * back})`;
            };
            animPart(svg3Ref.current, 0, -60, 28);
            animPart(svg1Ref.current, 200, 60, -32);
            const p2 = Math.max(0, Math.min(1, (dt - 400) / 700));
            if (p2 > 0 && svg2Ref.current) {
              const back2 = easeOutBack(p2);
              const inv2 = 1 - Math.max(0, Math.min(1, easeOutCubic(p2)));
              svg2Ref.current.style.opacity = String(Math.min(1, 3 * p2));
              svg2Ref.current.style.transformOrigin = ORIGIN_CENTER;
              svg2Ref.current.style.transform = `rotateX(${-50 * inv2}deg) rotateZ(${
                -24 * inv2
              }deg) scale(${0.15 + 0.85 * back2})`;
            }
            if (dt < 1100) {
              queueRef.current?.requestVisibleFrame(animPaths);
            } else {
              [svg1Ref.current, svg2Ref.current, svg3Ref.current].forEach((s) => {
                if (s) {
                  s.style.opacity = "1";
                  s.style.transformOrigin = ORIGIN_CENTER;
                  s.style.transform = "scale(1)";
                }
              });
            }
          };
          queueRef.current?.requestVisibleFrame(animPaths);
        }

        const inv = 1 - ease;
        targets.forEach(({ el, fx, fy }, idx) => {
          if (!el) return;
          el.style.left = `${cx + (fx - cx) * overshoot}px`;
          el.style.top = `${cy + (fy - cy) * overshoot}px`;
          el.style.opacity = "1";
          el.style.transform = `translate(-50%,-50%) scale(1) rotate(${
            1080 * SPIN_DIRS[idx] * inv
          }deg)`;
        });

        if (p < 1) {
          queueRef.current?.requestVisibleFrame(step);
        } else {
          box.style.transform = "scale(1)";
          corners.forEach((c) => {
            if (c) c.style.opacity = "1";
          });
          targets.forEach(({ el }) => {
            if (el) {
              el.style.opacity = "0";
              el.style.transform = "translate(-50%,-50%) scale(1) rotate(0deg)";
            }
          });
          onDone();
        }
      }
    };
    queueRef.current?.requestVisibleFrame(step);
  }, []);

  useEffect(() => {
    if (phase !== "loader" || startedRef.current) return;
    startedRef.current = true;

    let cancelled = false;
    const timers: number[] = [];
    const safeTimeout = (fn: () => void, ms: number) => {
      const id = window.setTimeout(() => {
        if (!cancelled) fn();
      }, ms);
      timers.push(id);
      return id;
    };

    const q = new RafQueue();
    queueRef.current = q;

    const overlay = overlayRef.current;
    const center = centerRef.current;
    const box = boxRef.current;
    const white = whiteOverlayRef.current;
    const svgs = [svg1Ref.current, svg2Ref.current, svg3Ref.current];
    if (!overlay || !center || !box || !white) return;

    setContentVisible(false);
    beltsRef.current.forEach((b) => {
      if (b) {
        b.style.transform = "scaleY(0)";
        b.style.opacity = "0";
      }
    });
    overlay.classList.add("active");
    center.style.visibility = "visible";
    [cornerTLRef, cornerTRRef, cornerBLRef, cornerBRRef].forEach((c) => {
      if (c.current) c.current.style.opacity = "0";
    });
    box.style.opacity = "0";
    svgs.forEach((s) => {
      if (s) s.style.opacity = "0";
    });

    flyInCornersAndLogo(() => {
      if (cancelled) return;
      safeTimeout(() => {
        runCounterAndFill(() => {
          if (cancelled) return;
          box.style.opacity = "1";
          box.style.background = "#D2D2D2";
          scatterPath(svg2Ref.current, 0, 80, -50, "X", 0, -24);
          scatterPath(svg1Ref.current, 120, 0, 60, "Y", 100, -32);
          scatterPath(svg3Ref.current, -120, 0, -60, "Y", 200, 28);

          [
            counterRef.current,
            tag1Ref.current,
            tag2Ref.current,
            tag3Ref.current,
            dot1Ref.current,
            dot2Ref.current,
          ].forEach((el) => {
            if (el) {
              el.style.transition = "opacity 0.4s";
              el.style.opacity = "0";
            }
          });

          expandBox(() => {
            if (cancelled) return;
            setContentVisible(true);
            if (window.location.pathname === "/about") {
              safeTimeout(() => {
                document.documentElement.dataset.trionnEarlyStart = "true";
                window.dispatchEvent(
                  new CustomEvent("trionn-transition:early-start")
                );
              }, 200);
            }
            const t0 = performance.now();
            const fadeOut = (now: number) => {
              if (cancelled) return;
              const p = Math.min((now - t0) / 700, 1);
              const op = String(1 - p);
              box.style.opacity = op;
              white.style.opacity = op;
              if (p < 1) {
                queueRef.current?.requestVisibleFrame(fadeOut);
              } else {
                completedRef.current = true;
                center.style.visibility = "hidden";
                center.style.display = "none";
                box.style.display = "none";
                white.style.display = "none";
                box.style.cssText = "background:#D2D2D2;";
                [cornerTLRef, cornerTRRef, cornerBLRef, cornerBRRef].forEach((c) => {
                  if (c.current) c.current.style.cssText = "";
                });
                overlay.classList.remove("active");
                safeTimeout(() => {
                  center.style.display = "";
                }, 50);
                safeTimeout(() => {
                  markLoaderComplete();
                }, 50);
              }
            };
            queueRef.current?.requestVisibleFrame(fadeOut);
          });
        });
      }, 150);
    });

    return () => {
      cancelled = true;
      q.abort();
      timers.forEach((id) => window.clearTimeout(id));
      if (!completedRef.current) {
        startedRef.current = false;
      }
    };
  }, [
    phase,
    markLoaderComplete,
    setContentVisible,
    flyInCornersAndLogo,
    runCounterAndFill,
    scatterPath,
    expandBox,
  ]);

  return (
    <>
      <div
        ref={whiteOverlayRef}
        className="pl-white-overlay"
        style={isLoaderComplete ? { display: "none" } : undefined}
      />
      <div ref={overlayRef} className="pl-overlay">
        {Array.from({ length: 10 }, (_, idx) => (
          <div
            key={idx}
            ref={(el) => {
              if (el) beltsRef.current[idx] = el;
            }}
            className="pl-belt"
          />
        ))}
      </div>
      <div ref={flyTLRef} className="pl-flying-plus" style={{ opacity: 0 }}>
        {PLUS_SVG}
      </div>
      <div ref={flyTRRef} className="pl-flying-plus" style={{ opacity: 0 }}>
        {PLUS_SVG}
      </div>
      <div ref={flyBLRef} className="pl-flying-plus" style={{ opacity: 0 }}>
        {PLUS_SVG}
      </div>
      <div ref={flyBRRef} className="pl-flying-plus" style={{ opacity: 0 }}>
        {PLUS_SVG}
      </div>
      <div ref={centerRef} className="pl-overlay-center">
        <div ref={logoWrapRef} className="pl-overlay-logo-wrap">
          <div ref={boxRef} className="pl-logo-black-box" />
          <svg ref={borderSvgRef} className="pl-border-svg" style={{ opacity: 0 }}>
            <rect
              ref={borderRectRef}
              x="0.75"
              y="0.75"
              width="1"
              height="1"
              fill="none"
              stroke="#434343"
              strokeWidth="1.5"
              strokeDasharray="1"
              strokeDashoffset="1"
              pathLength={1}
              rx="2"
            />
          </svg>
          <div ref={cornerTLRef} className="pl-logo-corner-plus tl">
            {PLUS_SVG}
          </div>
          <div ref={cornerTRRef} className="pl-logo-corner-plus tr">
            {PLUS_SVG}
          </div>
          <div ref={cornerBLRef} className="pl-logo-corner-plus bl">
            {PLUS_SVG}
          </div>
          <div ref={cornerBRRef} className="pl-logo-corner-plus br">
            {PLUS_SVG}
          </div>

          <svg
            ref={svg1Ref}
            className="pl-t-path"
            viewBox="-79.5 -31.4 662 640"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <clipPath id="pl-clip1">
                <path fillRule="evenodd" clipRule="evenodd" d={PATH_1} />
              </clipPath>
            </defs>
            <path
              ref={stroke1Ref}
              fillRule="evenodd"
              clipRule="evenodd"
              d={PATH_1}
              fill="none"
              stroke="#aaa"
              strokeWidth="1.5"
            />
            <g clipPath="url(#pl-clip1)" ref={fill1Ref} />
            <g clipPath="url(#pl-clip1)" ref={wave1Ref} />
          </svg>

          <svg
            ref={svg2Ref}
            className="pl-t-path"
            viewBox="-79.5 -31.4 662 640"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <clipPath id="pl-clip2">
                <path fillRule="evenodd" clipRule="evenodd" d={PATH_2} />
              </clipPath>
            </defs>
            <path
              ref={stroke2Ref}
              fillRule="evenodd"
              clipRule="evenodd"
              d={PATH_2}
              fill="none"
              stroke="#aaa"
              strokeWidth="1.5"
            />
            <g clipPath="url(#pl-clip2)" ref={fill2Ref} />
            <g clipPath="url(#pl-clip2)" ref={wave2Ref} />
          </svg>

          <svg
            ref={svg3Ref}
            className="pl-t-path"
            viewBox="-79.5 -31.4 662 640"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <clipPath id="pl-clip3">
                <path fillRule="evenodd" clipRule="evenodd" d={PATH_3} />
              </clipPath>
            </defs>
            <path
              ref={stroke3Ref}
              fillRule="evenodd"
              clipRule="evenodd"
              d={PATH_3}
              fill="none"
              stroke="#aaa"
              strokeWidth="1.5"
            />
            <g clipPath="url(#pl-clip3)" ref={fill3Ref} />
            <g clipPath="url(#pl-clip3)" ref={wave3Ref} />
          </svg>

          <div ref={pageLabelRef} className="pl-overlay-page-label title" />
        </div>

        <div className="pl-overlay-tagline">
          <span ref={tag1Ref} className="pl-tag-word title">
            Discover
          </span>
          <span ref={dot1Ref} className="pl-tag-dot">
            ·
          </span>
          <span ref={tag2Ref} className="pl-tag-word title">
            Innovate
          </span>
          <span ref={dot2Ref} className="pl-tag-dot">
            ·
          </span>
          <span ref={tag3Ref} className="pl-tag-word title">
            Book
          </span>
        </div>

        <div ref={counterRef} className="pl-overlay-counter">
          <div className="pl-slot-reel">
            <div ref={reel1Ref} className="pl-slot-strip" />
          </div>
          <div className="pl-slot-reel">
            <div ref={reel2Ref} className="pl-slot-strip" />
          </div>
          <div className="pl-slot-reel">
            <div ref={reel3Ref} className="pl-slot-strip" />
          </div>
        </div>
      </div>
    </>
  );
}

export default PreloaderOverlay;
