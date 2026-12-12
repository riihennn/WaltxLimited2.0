"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollSmoother } from "gsap/ScrollSmoother";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import BlurTextReveal from "@/components/common/BlurTextReveal";
import ContactCTA from "@/components/common/ContactCTA";
import FadeInOnScroll from "@/components/common/FadeInOnScroll";
import LinePlusBlock from "@/components/common/LinePlusBlock";
import ScrollDownIndicator from "@/components/common/ScrollDownIndicator";
import TransitionLink from "@/components/common/TransitionLink";
import WordShiftButton from "@/components/common/WordShiftButton";
import { useSiteSound } from "@/context/SiteSoundContext";
import { projects } from "@/data/siteData";
import { useTransitionReady } from "@/lib/transitionEvents";

gsap.registerPlugin(ScrollTrigger, ScrollSmoother);

const BOLT_COLORS = [
  0xffffff,
  0x88ddff,
  0x44aaff,
  0x0066ff,
  0x00ccff,
  0xaaddff,
  0x0044cc,
];

const TUBE_LAYERS = [
  { color: 0x000d33, radius: 12, maxOpacity: 0.045 },
  { color: 0x001a66, radius: 7.8, maxOpacity: 0.09 },
  { color: 0x0033aa, radius: 4.8, maxOpacity: 0.14 },
  { color: 0x0055ee, radius: 2.6, maxOpacity: 0.23 },
  { color: 0x44aaff, radius: 1.2, maxOpacity: 0.43 },
  { color: 0xbbddff, radius: 0.4, maxOpacity: 0.63 },
];

const GLOW_LAYERS = [
  { color: 0x0033cc, maxOpacity: 0.13 },
  { color: 0x3399ff, maxOpacity: 0.27 },
  { color: 0x99ddff, maxOpacity: 0.49 },
];

const THUMB_URLS = [
  "/images/projects/loftloom/loftloom.jpg",
  "/images/projects/pulse-studio/pulse-studio.jpg",
  "/images/projects/myworker/myworker.jpg",
  "/images/projects/dfz/dfz.jpg",
  "/images/projects/domus/domus.jpg",
  "/images/projects/revnet/revnet.jpg",
  "/images/projects/finora/finora.jpg",
  "/images/projects/crowd-mouth/crowd-mouth.jpg",
  "/images/projects/technis/technis.jpg",
  "/images/projects/enterra/enterra.jpg",
  "/images/projects/8octa/8octa.jpg",
  "/images/projects/onedot/onedot.jpg",
  "/images/projects/imusic/imusic.jpg",
  "/images/projects/techno/techno.jpg",
  "/images/projects/z1-flux-solar/z1-flux-solar.jpg",
  "/images/projects/novaglam/novaglam.jpg",
  "/images/projects/reyden/reyden.jpg",
  "/images/projects/shore/shore.jpg",
  "/images/projects/stuffosome/stuffosome.jpg",
  "/images/projects/first-ground/first-ground.jpg",
  "/images/projects/reelix/reelix.jpg",
];

interface FloatingThumb {
  el: HTMLElement;
  TW: number;
  TH: number;
  floatX: number;
  floatY: number;
  floatVX: number;
  floatVY: number;
  floatScale: number;
  floatAge: number;
  floatLife: number;
  R: number;
  flyInDone: boolean;
  flyInStarted: boolean;
  _introStart: number;
  _introDone: boolean;
  curX: number;
  curY: number;
  curRotX: number;
  curRotY: number;
  _curScale?: number;
  _lastA?: number;
  _lastZ?: number;
  _alphaOverride?: number;
  _respawnState?: { phase: "in" | "out"; start: number; fromAlpha: number };
  _moveFromX?: number;
  _moveFromY?: number;
  _moveFromScale?: number;
  _moveFromAlpha?: number;
  _moveFromDepth?: number;
  _lockFloatX?: number;
  _lockFloatY?: number;
  _convInit?: boolean;
}

interface LineBolt {
  pts: { x: number; y: number }[];
  glowTubes: {
    group: THREE.Group;
    segments: THREE.Mesh[];
    material: THREE.MeshBasicMaterial;
    layer: (typeof TUBE_LAYERS)[number];
  }[];
  glowLines: { line: THREE.Line; pts: Float32Array; maxOpacity: number }[];
  travelLight: THREE.PointLight;
  coreLine: THREE.Line;
  branchCoreLine: THREE.Line;
  life: number;
  max: number;
  on: boolean;
  isCluster: boolean;
}

interface WorkWindow {
  _orbitReady?: boolean;
  _thumbAnimReady?: boolean;
  _thumbAnimDone?: boolean;
  _mouseTilt?: { mx: number; my: number };
  _initPageLines?: () => void;
  PageLines?: {
    init: () => void;
    rebuild: () => void;
    resetProg: () => void;
  };
}

export function WorkClient() {
  const { soundEnabled } = useSiteSound();
  const soundRef = useRef(soundEnabled);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const scopeRef = useRef<HTMLDivElement>(null);
  const ambientAudioRef = useRef<HTMLAudioElement | null>(null);
  const footerVisibleRef = useRef(false);
  const fadeRafRef = useRef<number | null>(null);
  const [showBottomLine, setShowBottomLine] = useState(false);
  const transitionReady = useTransitionReady();

  const fadeAmbientTo = (target: number, ms: number, done?: () => void) => {
    const audio = ambientAudioRef.current;
    if (!audio) return;
    if (fadeRafRef.current) cancelAnimationFrame(fadeRafRef.current);
    const startT = performance.now();
    const startVol = audio.volume;
    const step = () => {
      const p = Math.min((performance.now() - startT) / ms, 1);
      const ease = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      audio.volume = startVol + (target - startVol) * ease;
      if (p < 1) {
        fadeRafRef.current = requestAnimationFrame(step);
      } else {
        fadeRafRef.current = null;
        done?.();
      }
    };
    fadeRafRef.current = requestAnimationFrame(step);
  };

  const syncAmbientAudio = () => {
    const audio = ambientAudioRef.current;
    if (!audio) return;
    if (soundRef.current && !footerVisibleRef.current) {
      if (audio.paused) {
        audio.volume = 0;
        audio.play().catch(() => {});
      }
      fadeAmbientTo(0.6, 600);
    } else {
      fadeAmbientTo(0, 800, () => {
        if (!soundRef.current || footerVisibleRef.current) audio.pause();
      });
    }
  };

  useEffect(() => {
    soundRef.current = soundEnabled;
    syncAmbientAudio();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [soundEnabled]);

  useEffect(() => {
    const audio = new Audio("/audio/work-listing.mp3");
    audio.loop = true;
    audio.preload = "auto";
    audio.volume = 0.6;
    ambientAudioRef.current = audio;
    return () => {
      if (fadeRafRef.current) cancelAnimationFrame(fadeRafRef.current);
      audio.pause();
      ambientAudioRef.current = null;
    };
  }, []);

  useEffect(() => {
    const onVis = () => {
      if (document.hidden) {
        if (fadeRafRef.current) {
          cancelAnimationFrame(fadeRafRef.current);
          fadeRafRef.current = null;
        }
        if (ambientAudioRef.current) {
          ambientAudioRef.current.volume = 0;
          ambientAudioRef.current.pause();
        }
      }
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  useEffect(() => {
    if (!transitionReady) return;
    const footer = document.querySelector(".site-footer");
    if (!footer) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        footerVisibleRef.current = entry.isIntersecting;
        syncAmbientAudio();
      },
      { threshold: 0.05 }
    );
    io.observe(footer);
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [transitionReady]);

  useGSAP(
    () => {
      if (!transitionReady) return;
      const win = window as unknown as WorkWindow;

      const posMap: Record<string, { ml: string; mr: string }> = {
        left: { ml: "4%", mr: "auto" },
        right: { ml: "auto", mr: "4%" },
        center: { ml: "auto", mr: "auto" },
      };
      const sizeMap: Record<string, { w: string; ar: string }> = {
        small: { w: "29%", ar: "812/568" },
        medium: { w: "36%", ar: "812/568" },
        large: { w: "41%", ar: "812/568" },
        xlarge: { w: "46%", ar: "812/568" },
      };

      document.querySelectorAll<HTMLElement>(".project-card").forEach((card) => {
        card.removeAttribute("style");
        const p = posMap[card.dataset.pos || "left"] || posMap.left;
        const s = sizeMap[card.dataset.size || "medium"] || sizeMap.medium;
        card.style.marginLeft = p.ml;
        card.style.marginRight = p.mr;
        card.style.width = s.w;
        const img = card.querySelector<HTMLElement>(".card-thumb img");
        if (img) img.style.aspectRatio = s.ar;
      });

      const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
      const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
      const easeInOutQuad = (t: number) =>
        t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

      let orbitRadius = 220;
      const calcRadius = () => {
        orbitRadius = Math.floor(0.26 * window.innerWidth);
        const maxR = 0.36 * window.innerHeight;
        if (0.49757104789172696 * orbitRadius > maxR) {
          orbitRadius = Math.floor(maxR / 0.49757104789172696);
        }
        if (orbitRadius < 80) orbitRadius = 80;
      };

      let thumbs: FloatingThumb[] = [];
      let centerOriginX = 0;
      let centerOriginY = 0;
      let stopped = false;
      let curConv = 0;
      let tgtConv = 0;
      let lastTs = 0;
      let normConv = 0;
      let wasInConv = false;
      let holdUntil = 0;
      let staggerSpan = 1;
      let thumbDelays: number[] = [];
      let _logoElapsed = 0;
      let tiltX = 0;
      let tiltY = 0;
      let logoStartTs = 0;
      let lastDir = 0;
      let refreshRaf = 0;
      let svgInitDone = false;

      type DissolveBand = {
        path: string;
        delay: number;
        fillX: number;
        fillY: number;
        fillW: number;
        fillH: number;
        axis: "h" | "v";
      };
      let bandsBottomUp: DissolveBand[] | null = null;
      let bandsLeftRight: DissolveBand[] | null = null;
      let bandsTopDown: DissolveBand[] | null = null;

      const getSvgEls = () => ({
        t1: document.querySelector<HTMLElement>("#t1"),
        t2: document.querySelector<HTMLElement>("#t2"),
        t3: document.querySelector<HTMLElement>("#t3"),
        pg1: document.querySelector<HTMLElement>("#particles1"),
        pg2: document.querySelector<HTMLElement>("#particles2"),
        pg3: document.querySelector<HTMLElement>("#particles3"),
        lg1: document.querySelector<HTMLElement>("#lightning1"),
        lg2: document.querySelector<HTMLElement>("#lightning2"),
        lg3: document.querySelector<HTMLElement>("#lightning3"),
      });

      const makeWaveH = (y: number, seed: number) => {
        const freq = 1.2 + ((0.37 * seed) % 0.8);
        const amp = 8 + ((0.61 * seed) % 14);
        const phase = (1.7 * seed) % (Math.PI * 2);
        let d = `M -10 ${y.toFixed(1)}`;
        for (let i = 1; i <= 60; i++) {
          const x = (i / 60) * 598 - 10;
          const dy = amp * Math.sin((x / 578) * freq * Math.PI + phase);
          d += ` L ${x.toFixed(1)} ${(y + dy).toFixed(1)}`;
        }
        return d;
      };

      const makeWaveV = (x: number, seed: number) => {
        const freq = 1.2 + ((0.37 * seed) % 0.8);
        const amp = 8 + ((0.61 * seed) % 14);
        const phase = (1.7 * seed) % (Math.PI * 2);
        let d = `M ${x.toFixed(1)} -10`;
        for (let i = 1; i <= 60; i++) {
          const y = (i / 60) * 606 - 10;
          const dx = amp * Math.sin((y / 586) * freq * Math.PI + phase);
          d += ` L ${(x + dx).toFixed(1)} ${y.toFixed(1)}`;
        }
        return d;
      };

      const buildBands = (dir: "top-down" | "bottom-up" | "left-right"): DissolveBand[] =>
        Array.from({ length: 28 }, (_, i) => {
          const seed = Math.PI * i + 1.618;
          if (dir === "top-down") {
            const y = (i + 0.5) * 20.928571428571427;
            return {
              path: makeWaveH(y, seed),
              delay: 0.030370370370370374 * i,
              fillX: -10,
              fillY: y - 10.464285714285714,
              fillW: 600,
              fillH: 21.928571428571427,
              axis: "h",
            };
          }
          if (dir === "bottom-up") {
            const y = 586 - (i + 0.5) * 20.928571428571427;
            return {
              path: makeWaveH(y, seed),
              delay: 0.030370370370370374 * i,
              fillX: -10,
              fillY: y,
              fillW: 600,
              fillH: 21.928571428571427,
              axis: "h",
            };
          }
          const x = (i + 0.5) * 20.642857142857142;
          return {
            path: makeWaveV(x, seed),
            delay: 0.030370370370370374 * i,
            fillX: x - 10.321428571428571,
            fillY: -10,
            fillW: 21.642857142857142,
            fillH: 610,
            axis: "v",
          };
        });

      const ensureSvgReady = () => {
        const els = getSvgEls();
        if (!els.t1 || !els.t2 || !els.t3) return null;
        if (!svgInitDone) {
          [els.lg1, els.lg2, els.lg3].forEach((el) => {
            if (el) el.style.display = "block";
          });
          [els.t1, els.t2, els.t3].forEach((el) => {
            if (el) {
              el.style.opacity = "0";
              el.style.transformOrigin = "50% 50%";
            }
          });
          bandsBottomUp = buildBands("bottom-up");
          bandsLeftRight = buildBands("left-right");
          bandsTopDown = buildBands("top-down");
          svgInitDone = true;
        }
        return els;
      };

      const renderBandGroup = (
        lgEl: HTMLElement | null,
        pgEl: HTMLElement | null,
        bands: DissolveBand[],
        prog: number
      ) => {
        if (!lgEl || !pgEl) return;
        if (prog <= 0) {
          lgEl.innerHTML = "";
          pgEl.innerHTML = "";
          return;
        }
        let lines = "";
        let fills = "";
        bands.forEach((b) => {
          const lineT = clamp01((prog - b.delay) / 0.18);
          if (lineT <= 0) return;
          const fillT = easeInOutQuad(clamp01((prog - b.delay) / 0.252));
          if (fillT > 0) {
            if (b.axis === "h") {
              fills += `<rect x="${b.fillX}" y="${b.fillY.toFixed(1)}" width="${
                b.fillW
              }" height="${(b.fillH * fillT).toFixed(1)}" fill="#D0D0D0"/>`;
            } else {
              fills += `<rect x="${b.fillX.toFixed(1)}" y="-10" width="${(
                b.fillW * fillT
              ).toFixed(1)}" height="610" fill="#D0D0D0"/>`;
            }
          }
          const alpha = Math.max(0, 1 - easeInOutQuad(clamp01((prog - b.delay) / 0.396)));
          if (alpha > 0.01) {
            const offset = (1 - easeInOutQuad(lineT)).toFixed(4);
            lines += `<path d="${b.path}" fill="none" stroke="#303640" stroke-width="1.5" stroke-opacity="0.7" stroke-linecap="round" pathLength="1" stroke-dasharray="1" stroke-dashoffset="${offset}" opacity="${alpha.toFixed(
              3
            )}"/>`;
          }
        });
        pgEl.innerHTML = fills;
        lgEl.innerHTML = lines;
      };

      let lastDissolve = -1;
      let introComplete = false;

      const updateLogoState = (prog: number, now: number) => {
        const els = ensureSvgReady();
        if (!els) return;
        if (!logoStartTs && now) logoStartTs = now;

        if (prog <= 0.001) {
          if (lastDissolve > 0.001) {
            const z = getSvgEls();
            [z.pg1, z.pg2, z.pg3, z.lg1, z.lg2, z.lg3].forEach((node) => {
              if (node) node.innerHTML = "";
            });
          }
          if (!introComplete) {
            const baseT = logoStartTs || now;
            const cur = now || performance.now();
            const pieces = [
              { el: els.t3, delay: 0, x: -120, y: 0, rot: -60, axis: "Y", z: 28 },
              { el: els.t1, delay: 200, x: 120, y: 0, rot: 60, axis: "Y", z: -32 },
              { el: els.t2, delay: 400, x: 0, y: 80, rot: -50, axis: "X", z: -24 },
            ];
            pieces.forEach((p) => {
              if (!p.el) return;
              const t = easeOutCubic(clamp01((cur - baseT - p.delay) / 700));
              const inv = 1 - t;
              const sc = 1.5 - 0.5 * t;
              p.el.style.opacity = t.toFixed(3);
              p.el.style.transform = `translate(${(p.x * inv).toFixed(2)}px,${(
                p.y * inv
              ).toFixed(2)}px) rotate${p.axis}(${(p.rot * inv).toFixed(2)}deg) rotateZ(${(
                p.z * inv
              ).toFixed(2)}deg) scale(${sc.toFixed(4)})`;
            });
            introComplete = cur - baseT >= 1100;
          }
          lastDissolve = prog;
          return;
        }

        introComplete = false;
        if (Math.abs(prog - lastDissolve) < 0.0005) return;
        lastDissolve = prog;

        [els.t1, els.t2, els.t3].forEach((node) => {
          if (node) {
            node.style.opacity = "1";
            node.style.transform = "translate(0,0) scale(1)";
          }
        });

        renderBandGroup(els.lg1, els.pg1, bandsBottomUp || buildBands("bottom-up"), prog);
        renderBandGroup(els.lg2, els.pg2, bandsLeftRight || buildBands("left-right"), prog);
        renderBandGroup(els.lg3, els.pg3, bandsTopDown || buildBands("top-down"), prog);
      };

      const seedFloatMotion = (item: FloatingThumb) => {
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        item.floatX = Math.random() * (vw + item.TW) - item.TW;
        item.floatY = Math.random() * (vh + item.TH) - item.TH;
        const spd = 18 + 28 * Math.random();
        const ang = Math.random() * Math.PI * 2;
        item.floatVX = Math.cos(ang) * spd;
        item.floatVY = Math.sin(ang) * spd;
        item.floatScale = 0.35 + 0.65 * Math.random();
        item.floatAge = 0;
        item.floatLife = 6 + 6 * Math.random();
      };

      const initFloatingThumbs = () => {
        calcRadius();
        const header = document.querySelector("#page-header");
        if (!header) return;
        const ftEls = Array.from(header.querySelectorAll<HTMLElement>(".ft"));
        const pool = [...THUMB_URLS, ...THUMB_URLS, ...THUMB_URLS, ...THUMB_URLS].slice(
          0,
          ftEls.length
        );
        for (let i = pool.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [pool[i], pool[j]] = [pool[j], pool[i]];
        }

        thumbs = [];
        ftEls.forEach((el, idx) => {
          el.style.cssText =
            "position:absolute;width:170px;height:114px;opacity:0;visibility:visible;left:0px;top:0px;transform-origin:center center;border-radius:8px;overflow:hidden;will-change:transform,opacity,left,top;box-shadow:none;";
          const img = el.querySelector("img");
          if (img) {
            img.src = pool[idx % pool.length];
            img.style.cssText = "width:100%;height:100%;object-fit:cover;display:block;";
          }
          const item: FloatingThumb = {
            el,
            TW: 170,
            TH: 114,
            floatX: 0,
            floatY: 0,
            floatVX: 0,
            floatVY: 0,
            floatScale: 0.7,
            floatAge: 0,
            floatLife: 8,
            R: orbitRadius,
            flyInDone: true,
            flyInStarted: true,
            _introStart: performance.now() + 70 * idx,
            _introDone: false,
            curX: 0,
            curY: 0,
            curRotX: 0,
            curRotY: 0,
          };
          seedFloatMotion(item);
          item.floatAge = 0.9 + (idx / Math.max(1, ftEls.length)) * 0.15;
          thumbs[idx] = item;
        });

        staggerSpan = 1 / (1 + (thumbs.length - 1) * 0.2);
        const step = 0.2 * staggerSpan;
        thumbDelays = thumbs.map((_, i) => i * step);
        normConv = 0;
      };

      const updateCenterOrigin = () => {
        const header = document.querySelector("#page-header");
        centerOriginX = window.innerWidth / 2;
        centerOriginY = window.innerHeight / 2;
        if (header) {
          const rect = header.getBoundingClientRect();
          centerOriginX -= rect.left;
          centerOriginY -= rect.top;
        }
      };

      let orbitRaf = 0;
      const runOrbitLoop = (now: number) => {
        orbitRaf = requestAnimationFrame(runOrbitLoop);
        if (stopped) return;

        const dt = Math.min((now - lastTs) / 1000, 0.05);
        lastTs = now;
        const rate = 1 - Math.pow(0.001, dt);
        curConv += (tgtConv - curConv) * rate;
        if (Math.abs(tgtConv - curConv) < 0.5) curConv = tgtConv;

        const prevNorm = _logoElapsed;
        normConv = Math.min(1, curConv / 1600);
        if (normConv < 0.0001) {
          normConv = 0;
          curConv = 0;
          tgtConv = 0;
        }
        const conv = normConv;
        if (normConv > 0.0001) holdUntil = Math.max(holdUntil, now + 1);

        const enteringConv = normConv > 0.0001 && !wasInConv;
        const leavingConv = normConv <= 0.0001 && wasInConv;
        win._orbitReady = thumbs.length > 0 && thumbs.every((t) => t.flyInDone);

        const delta = normConv - prevNorm;
        const dir = delta > 0.0001 ? 1 : delta < -0.0001 ? -1 : lastDir;
        if (dir !== lastDir) lastDir = dir;
        if (normConv === 0) lastDir = 0;

        const dot = document.querySelector<HTMLElement>("#header-dot");
        if (dot) {
          dot.style.visibility = "visible";
          dot.style.transition = "";
          dot.style.opacity = conv * conv * conv >= 0.999 ? "0" : "1";
        }

        const tilt = win._mouseTilt || {
          mx: window.innerWidth / 2,
          my: window.innerHeight / 2,
        };
        const lc = document.querySelector<HTMLElement>("#logo-circle");
        const nx = (tilt.mx - window.innerWidth / 2) / (window.innerWidth / 2);
        const ny = (tilt.my - window.innerHeight / 2) / (window.innerHeight / 2);
        tiltX += (-13 * ny - tiltX) * 0.07;
        tiltY += (18 * nx - tiltY) * 0.07;
        if (lc) {
          lc.style.opacity = "1";
          lc.style.transform = `perspective(800px) rotateX(${tiltX.toFixed(
            2
          )}deg) rotateY(${tiltY.toFixed(2)}deg)`;
        }
        if (dot) {
          dot.style.transform = `translate3d(-50%, -50%, 0) scale(1) perspective(800px) rotateX(${tiltX.toFixed(
            2
          )}deg) rotateY(${tiltY.toFixed(2)}deg)`;
        }

        updateLogoState(conv, now);

        const headerEl = document.querySelector("#page-header");
        let cx = window.innerWidth / 2;
        let cy = window.innerHeight / 2;
        if (headerEl) {
          const rect = headerEl.getBoundingClientRect();
          cx = window.innerWidth / 2 - rect.left;
          cy = window.innerHeight / 2 - rect.top - 0.16 * window.innerHeight;
        }

        const vw = window.innerWidth;
        const vh = window.innerHeight;

        for (let i = 0; i < thumbs.length; i++) {
          const item = thumbs[i];
          item.floatX += item.floatVX * dt;
          item.floatY += item.floatVY * dt;
          item.floatAge += dt;

          const offscreen =
            item.floatX < -2 * item.TW ||
            item.floatX > vw + 2 * item.TW ||
            item.floatY < -2 * item.TH ||
            item.floatY > vh + 2 * item.TH;

          if (
            (normConv <= 0.001 && now >= holdUntil && (item.floatAge >= item.floatLife || offscreen)) ||
            item._respawnState
          ) {
            if (!item._respawnState) {
              const fa = typeof item._lastA === "number" ? item._lastA : 1;
              item._respawnState = { phase: "out", start: now, fromAlpha: fa };
            }
            const rs = item._respawnState;
            if (rs.phase === "out") {
              const t = clamp01((now - rs.start) / 420);
              item._alphaOverride = rs.fromAlpha * (1 - easeInOutQuad(t));
              if (t >= 1) {
                item.el.style.opacity = "0";
                item._lastA = 0;
                seedFloatMotion(item);
                item.floatAge = 0;
                item._respawnState = { phase: "in", start: now, fromAlpha: 0 };
                item._alphaOverride = 0;
              }
            } else {
              const t = clamp01((now - rs.start) / 720);
              item._alphaOverride = easeOutCubic(t);
              if (t >= 1) {
                delete item._respawnState;
                delete item._alphaOverride;
              }
            }
          } else {
            delete item._alphaOverride;
            if (item.floatX < -2 * item.TW) item.floatX = vw + item.TW;
            else if (item.floatX > vw + 2 * item.TW) item.floatX = -item.TW;
            if (item.floatY < -2 * item.TH) item.floatY = vh + item.TH;
            else if (item.floatY > vh + 2 * item.TH) item.floatY = -item.TH;
          }
        }

        const snapshot = thumbs.map((item) => {
          const sc = item.floatScale || 0.7;
          const age = item.floatAge || 0;
          const life = item.floatLife || 8;
          const naturalA =
            performance.now() < holdUntil
              ? 1
              : age < 0.8
              ? age / 0.8
              : age > life - 1.2
              ? Math.max(0, (life - age) / 1.2)
              : 1;
          const alpha =
            typeof item._alphaOverride === "number" ? clamp01(item._alphaOverride) : naturalA;
          return {
            x: item.floatX || 0,
            y: item.floatY || 0,
            screenX: (item.floatX || 0) + item.TW / 2,
            screenY: (item.floatY || 0) + item.TH / 2,
            depthN: sc,
            depthScale: sc,
            depthAlpha: alpha,
          };
        });

        if (enteringConv) {
          thumbs.forEach((item, idx) => {
            const s = snapshot[idx];
            item._moveFromX = s.x;
            item._moveFromY = s.y;
            item._moveFromScale = s.depthScale;
            item._moveFromAlpha = s.depthAlpha;
            item._moveFromDepth = s.depthN;
            item._lockFloatX = item.floatX;
            item._lockFloatY = item.floatY;
          });
          wasInConv = true;
        }

        if (leavingConv) {
          holdUntil = now + 1400;
          const count = Math.max(1, thumbs.length);
          thumbs.forEach((item, idx) => {
            item._convInit = false;
            item.floatAge = (idx / count) * (item.floatLife || 8) * 0.72;
            delete item._moveFromX;
            delete item._moveFromY;
            delete item._moveFromScale;
            delete item._moveFromAlpha;
            delete item._moveFromDepth;
            delete item._lockFloatX;
            delete item._lockFloatY;
            delete item._respawnState;
            delete item._alphaOverride;
          });
          wasInConv = false;
        }

        thumbs.forEach((item, idx) => {
          if (item.el.style.visibility === "hidden") {
            item.el.style.visibility = "visible";
            item.el.style.transition = "";
          }
          if (!item.flyInStarted) {
            item.el.style.opacity = "0";
            return;
          }
          const snap = snapshot[idx];
          if (normConv > 0) {
            const t = easeInOutQuad(clamp01((conv - thumbDelays[idx]) / staggerSpan));
            const targetX = centerOriginX - item.TW / 2;
            const targetY = centerOriginY - item.TH / 2;
            const dfx = typeof item._lockFloatX === "number" ? item.floatX - item._lockFloatX : 0;
            const dfy = typeof item._lockFloatY === "number" ? item.floatY - item._lockFloatY : 0;
            const fromX =
              typeof item._moveFromX === "number" ? item._moveFromX + dfx : snap.x;
            const fromY =
              typeof item._moveFromY === "number" ? item._moveFromY + dfy : snap.y;
            const sc =
              typeof item._moveFromScale === "number" ? item._moveFromScale : snap.depthScale;
            const alpha =
              typeof item._moveFromAlpha === "number" ? item._moveFromAlpha : snap.depthAlpha;
            const depthN =
              typeof item._moveFromDepth === "number" ? item._moveFromDepth : snap.depthN;
            const px = fromX + (targetX - fromX) * t;
            const py = fromY + (targetY - fromY) * t;
            item.curX = px;
            item.curY = py;

            const inv = 1 - t;
            const dx = (snap.screenX - cx) / item.R;
            const dy = (snap.screenY - cy) / item.R;
            const mTilt = win._mouseTilt || {
              mx: window.innerWidth / 2,
              my: window.innerHeight / 2,
            };
            const rx = (mTilt.mx - (px + item.TW / 2)) / (window.innerWidth / 2);
            const ry = (mTilt.my - (py + item.TH / 2)) / (window.innerHeight / 2);

            item.curRotY += (-32 * dx * inv * 0.4 + 14 * rx * 0.6 * inv - item.curRotY) * 0.1;
            item.curRotX += (22 * dy * inv * 0.4 + -10 * ry * 0.6 * inv - item.curRotX) * 0.1;
            item._curScale = sc * (1 - 0.92 * t);
            item.el.style.transform = `translate3d(${px}px,${py}px,0) scale(${Math.max(
              0.01,
              item._curScale
            )}) perspective(600px) rotateY(${item.curRotY.toFixed(
              3
            )}deg) rotateX(${item.curRotX.toFixed(3)}deg)`;

            const finalA = Math.max(0, alpha * (t > 0.85 ? 1 - (t - 0.85) / 0.15 : 1));
            if (item._lastA !== finalA) {
              item.el.style.opacity = String(finalA);
              item._lastA = finalA;
            }
            const zi = Math.round(20 * depthN + 1);
            if (item._lastZ !== zi) {
              item.el.style.zIndex = String(zi);
              item._lastZ = zi;
            }
            return;
          }

          item.curX = snap.x;
          item.curY = snap.y;
          item._convInit = false;

          let intro = { alpha: 1, scale: 1, y: 0 };
          if (!item._introDone) {
            const p = clamp01((now - (item._introStart || 0)) / 760);
            const e = easeOutCubic(p);
            if (p >= 1) item._introDone = true;
            intro = { alpha: e, scale: 0.86 + 0.14 * e, y: (1 - e) * 22 };
          }
          const yPos = snap.y + (intro.y || 0);
          const sc = snap.depthScale * intro.scale;
          const aOut = clamp01(snap.depthAlpha * intro.alpha);
          const spdMag = Math.sqrt((item.floatVX || 0) ** 2 + (item.floatVY || 0) ** 2);
          const bankY = spdMag > 0 ? (-(item.floatVX || 0) / spdMag) * 8 : 0;
          const bankX = spdMag > 0 ? ((item.floatVY || 0) / spdMag) * 5 : 0;

          const mTilt = win._mouseTilt || {
            mx: window.innerWidth / 2,
            my: window.innerHeight / 2,
          };
          const mx = (mTilt.mx - (snap.x + item.TW / 2)) / (window.innerWidth / 2);
          const my = (mTilt.my - (yPos + item.TH / 2)) / (window.innerHeight / 2);

          item.curRotY += (0.3 * bankY + 14 * mx * 0.7 - item.curRotY) * 0.06;
          item.curRotX += (0.3 * bankX - 10 * my * 0.7 - item.curRotX) * 0.06;
          item.el.style.transform = `translate3d(${snap.x}px,${yPos}px,0) scale(${Math.max(
            0.01,
            sc
          )}) perspective(600px) rotateY(${item.curRotY.toFixed(
            3
          )}deg) rotateX(${item.curRotX.toFixed(3)}deg)`;

          if (item._lastA !== aOut) {
            item.el.style.opacity = String(aOut);
            item._lastA = aOut;
          }
          const zi = Math.round(15 * snap.depthN + 1);
          if (item._lastZ !== zi) {
            item.el.style.zIndex = String(zi);
            item._lastZ = zi;
          }
        });

        _logoElapsed = normConv;
      };

      let linesStarted = false;
      const setConvProgress = (p: number) => {
        const cl = Math.max(0, Math.min(1, p));
        tgtConv = 1600 * cl;
        const wasDone = win._thumbAnimDone;
        if (cl >= 0.9995) {
          win._thumbAnimDone = true;
          stopped = false;
          setShowBottomLine(true);
        } else if (cl <= 0.985) {
          win._thumbAnimDone = false;
        }
        if (win._thumbAnimDone && !wasDone && !linesStarted && win._initPageLines) {
          linesStarted = true;
          win._initPageLines();
        }
        if (!win._thumbAnimDone && wasDone) {
          const lc = document.querySelector<HTMLElement>("#logo-circle");
          if (lc) {
            lc.classList.remove("lines-started");
            lc.style.top = "";
          }
          win.PageLines?.resetProg();
        }
      };

      let headerSt: ScrollTrigger | null = null;
      const getScrollY = () => {
        const sm = ScrollSmoother.get();
        return sm ? sm.scrollTop() : window.scrollY;
      };

      // Dual-canvas spark lines state
      let lineCanvas: HTMLCanvasElement | null = null;
      let lctx: CanvasRenderingContext2D | null = null;
      let lineW = 0;
      let lineH = 0;
      let sparkCanvas: HTMLCanvasElement | null = null;
      let sparkRenderer: THREE.WebGLRenderer | null = null;
      let sparkScene: THREE.Scene | null = null;
      let sparkCam: THREE.OrthographicCamera | null = null;
      let lineTime = 0;
      let hoverBolts: LineBolt[] = [];
      let clusterBolts: LineBolt[] = [];
      let boltCooldown = 0;
      let sparkBurstLeft = 0;
      let sparkHoverActive = false;
      let sparkWasAway = true;
      let sparkSoundPlayed = false;

      type CurvePt = { x: number; y: number; nx: number; ny: number; t: number };
      let baseC1: CurvePt[] = [];
      let baseC2: CurvePt[] = [];
      let baseC3: CurvePt[] = [];
      let cardNodes: {
        el: HTMLElement;
        dotX: number;
        dotY: number;
        lineT: number;
        opacity: number;
        phase: number;
        _touched?: boolean;
      }[] = [];
      let startYDoc = 0;
      let endCardsY = 0;
      let contactBtnY = 0;
      let stopTs: number[] = [];
      let smoothLineP = 0;
      let targetLineP = 0;
      let drawC1: { x: number; y: number; t: number }[] = [];
      let drawC2: { x: number; y: number; t: number }[] = [];
      let drawC3: { x: number; y: number; t: number }[] = [];
      let flashes: { flash: boolean; x: number; y: number; life: number; maxLife: number }[] = [];

      let audioCtx: AudioContext | null = null;
      let sparkBuf: AudioBuffer | null = null;
      let sparkBufReady = false;
      let audioInitAttempted = false;
      let activeSparkSrc: AudioBufferSourceNode | null = null;
      let activeSparkGain: GainNode | null = null;

      const initSparkAudio = () => {
        if (audioCtx || audioInitAttempted) return;
        audioInitAttempted = true;
        try {
          const Ctor =
            window.AudioContext ||
            (window as unknown as { webkitAudioContext: typeof AudioContext })
              .webkitAudioContext;
          audioCtx = new Ctor();
          audioCtxRef.current = audioCtx;
          fetch("/assets/hero-spark.mp3")
            .then((r) => {
              if (!r.ok) throw new Error("fetch failed");
              return r.arrayBuffer();
            })
            .then((b) => audioCtx!.decodeAudioData(b))
            .then((buf) => {
              sparkBuf = buf;
              sparkBufReady = true;
            })
            .catch((e) => console.warn("spark audio buffer load failed:", e));
        } catch (e) {
          console.warn("AudioContext failed:", e);
        }
      };

      const stopHoverSpark = (fade = 0.035) => {
        const src = activeSparkSrc;
        const g = activeSparkGain;
        activeSparkSrc = null;
        activeSparkGain = null;
        if (src && audioCtx) {
          try {
            if (g && fade > 0) {
              g.gain.cancelScheduledValues(audioCtx.currentTime);
              g.gain.setValueAtTime(g.gain.value, audioCtx.currentTime);
              g.gain.linearRampToValueAtTime(0.0001, audioCtx.currentTime + fade);
            }
            setTimeout(() => {
              try {
                src.stop();
              } catch {
                // ignore
              }
            }, Math.max(20, 1000 * fade + 20));
          } catch {
            try {
              src.stop();
            } catch {
              // ignore
            }
          }
        }
      };

      const unlockSparkAudio = () => {
        if (soundRef.current) {
          initSparkAudio();
          if (audioCtx && audioCtx.state === "suspended") {
            audioCtx.resume().catch(() => {});
          }
          ["pointerdown", "mousedown", "click", "wheel", "keydown", "touchstart"].forEach(
            (ev) => document.removeEventListener(ev, unlockSparkAudio)
          );
        }
      };
      ["pointerdown", "mousedown", "click", "wheel", "keydown", "touchstart"].forEach((ev) =>
        document.addEventListener(ev, unlockSparkAudio, { passive: true })
      );

      const lerpCoord = (
        ax: number,
        ay: number,
        bx: number,
        by: number,
        t0: number,
        t1: number,
        t: number
      ): [number, number] => {
        if (Math.abs(t1 - t0) < 1e-10) return [ax, ay];
        const u = (t - t0) / (t1 - t0);
        return [ax + u * (bx - ax), ay + u * (by - ay)];
      };

      const buildSpline = (pts: { x: number; y: number }[]): CurvePt[] => {
        const out: CurvePt[] = [];
        const segs = pts.length - 1;
        const cum = [0];
        for (let i = 0; i < segs; i++) {
          cum.push(cum[i] + Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y));
        }
        for (let i = 0; i < segs; i++) {
          const p0 = pts[Math.max(0, i - 1)];
          const p1 = pts[i];
          const p2 = pts[i + 1];
          const p3 = pts[Math.min(segs, i + 2)];
          const k0 = cum[Math.max(0, i - 1)];
          const k1 = cum[i];
          const k2 = cum[i + 1];
          const k3 = cum[Math.min(segs, i + 2)];
          for (let s = 0; s <= 200; s++) {
            if (s === 0 && out.length) continue;
            const u = k1 + (s / 200) * (k2 - k1);
            const [ax, ay] = lerpCoord(p0.x, p0.y, p1.x, p1.y, k0, k1, u);
            const [bx, by] = lerpCoord(p1.x, p1.y, p2.x, p2.y, k1, k2, u);
            const [cx, cy] = lerpCoord(p2.x, p2.y, p3.x, p3.y, k2, k3, u);
            const [dx, dy] = lerpCoord(ax, ay, bx, by, k0, k2, u);
            const [ex, ey] = lerpCoord(bx, by, cx, cy, k1, k3, u);
            const [fx, fy] = lerpCoord(dx, dy, ex, ey, k1, k2, u);
            out.push({ x: fx, y: fy, nx: 0, ny: 1, t: 0 });
          }
        }
        let acc = 0;
        const arcDists = [0];
        for (let i = 1; i < out.length; i++) {
          acc += Math.hypot(out[i].x - out[i - 1].x, out[i].y - out[i - 1].y);
          arcDists.push(acc);
        }
        const total = acc || 1;
        for (let i = 0; i < out.length; i++) out[i].t = arcDists[i] / total;
        for (let i = 0; i < out.length; i++) {
          const prev = out[Math.max(0, i - 1)];
          const next = out[Math.min(out.length - 1, i + 1)];
          const tx = next.x - prev.x;
          const ty = next.y - prev.y;
          const len = Math.hypot(tx, ty) || 1;
          out[i].nx = -ty / len;
          out[i].ny = tx / len;
        }
        return out;
      };

      const displaceSpline = (pts: CurvePt[], seed: number) => {
        const amp = 0.022 * lineW;
        const ph = 0.5 * lineTime + 2.1 * seed;
        return pts.map((pt) => {
          let att = 1;
          for (let i = 0; i < stopTs.length; i++) {
            const d = Math.abs(pt.t - stopTs[i]);
            if (d < 0.03) att = Math.min(att, d / 0.03);
          }
          const arg = pt.t * Math.PI * 32 + ph;
          const w1 = Math.cos(arg) * amp * att;
          const w2 = Math.sin(arg) * amp * 0.35 * att;
          return {
            x: pt.x + pt.nx * w1 - pt.ny * w2,
            y: pt.y + pt.ny * w1 + pt.nx * w2,
            t: pt.t,
          };
        });
      };

      const rebuildCurves = () => {
        const cards = Array.from(document.querySelectorAll<HTMLElement>(".project-card"));
        if (!cards.length) return;
        const sy = getScrollY();
        const midX = lineW / 2;
        const phEl = document.querySelector<HTMLElement>("#page-header");
        startYDoc =
          (phEl
            ? Math.max(0, phEl.getBoundingClientRect().top + sy + phEl.offsetHeight - window.innerHeight)
            : Math.max(0, window.innerHeight)) +
          0.5 * lineH;

        cardNodes = cards.map((el) => {
          const rect = (el.querySelector(".card-thumb") || el).getBoundingClientRect();
          return {
            el,
            dotX: rect.left + rect.width / 2,
            dotY: rect.top + sy,
            lineT: 0,
            opacity: 0,
            phase: Math.random() * Math.PI * 2,
          };
        });
        endCardsY = cardNodes[cardNodes.length - 1].dotY;

        const ctaBtn = document.querySelector("#contact-btn");
        const ctaRect = ctaBtn ? ctaBtn.getBoundingClientRect() : null;
        const ctaX = ctaRect ? ctaRect.left + ctaRect.width / 2 : midX;
        contactBtnY = ctaRect ? ctaRect.top + sy : endCardsY + 0.4 * lineH;

        const rnd = (a: number, b: number) => a + Math.random() * (b - a);
        const jitter = rnd(0.15, 0.28);
        const lanes = Array.from({ length: cardNodes.length }, () => {
          const c = rnd(0.25, 0.7);
          const trio = [
            Math.max(0.05, Math.min(0.9, c + rnd(-jitter, jitter))),
            Math.max(0.05, Math.min(0.9, c + rnd(-jitter, jitter))),
            Math.max(0.05, Math.min(0.9, c + rnd(-jitter, jitter))),
          ].sort((a, b) => a - b);
          if (trio[1] - trio[0] < 0.12) trio[1] = trio[0] + 0.12;
          if (trio[2] - trio[1] < 0.12) trio[2] = trio[1] + 0.12;
          if (trio[2] > 0.92) {
            trio[2] = 0.92;
            trio[1] = Math.min(trio[1], 0.8);
            trio[0] = Math.min(trio[0], trio[1] - 0.12);
          }
          return trio;
        });

        const p1: { x: number; y: number }[] = [{ x: midX, y: startYDoc }];
        const p2: { x: number; y: number }[] = [{ x: midX, y: startYDoc }];
        const p3: { x: number; y: number }[] = [{ x: midX, y: startYDoc }];
        let curY = startYDoc;

        cardNodes.forEach((cn, idx) => {
          const l = lanes[idx % lanes.length];
          const midY = curY + 0.5 * (cn.dotY - curY);
          const lx1 = lineW * l[0];
          const lx2 = lineW * l[1];
          const lx3 = lineW * l[2];
          p1.push({ x: lx1 + 0.3 * (cn.dotX - lx1), y: midY });
          p2.push({ x: lx2 + 0.3 * (cn.dotX - lx2), y: midY });
          p3.push({ x: lx3 + 0.3 * (cn.dotX - lx3), y: midY });
          p1.push({ x: cn.dotX, y: cn.dotY });
          p2.push({ x: cn.dotX, y: cn.dotY });
          p3.push({ x: cn.dotX, y: cn.dotY });
          curY = cn.dotY;
        });

        const yOff1 = contactBtnY - 0.55 * lineH;
        const yOff2 = contactBtnY - 0.28 * lineH;
        p1.push({ x: 0.08 * lineW, y: yOff1 }, { x: 0.12 * lineW, y: yOff2 });
        p2.push({ x: 0.18 * lineW, y: yOff1 }, { x: 0.22 * lineW, y: yOff2 });
        p3.push({ x: 0.3 * lineW, y: yOff1 }, { x: 0.34 * lineW, y: yOff2 });

        const nearEndY = contactBtnY - 0.07 * lineH;
        p1.push({ x: ctaX - 40, y: nearEndY }, { x: ctaX, y: contactBtnY });
        p2.push({ x: ctaX, y: nearEndY }, { x: ctaX, y: contactBtnY });
        p3.push({ x: ctaX + 40, y: nearEndY }, { x: ctaX, y: contactBtnY });

        baseC1 = buildSpline(p1);
        baseC2 = buildSpline(p2);
        baseC3 = buildSpline(p3);

        const milestones = cardNodes.map((n) => n.dotY).concat([contactBtnY]);
        const totalSpanY = Math.max(1, contactBtnY - startYDoc);
        const stops = [{ y: startYDoc, t: 0 }];
        milestones.forEach((y) => stops.push({ y, t: clamp01((y - startYDoc) / totalSpanY) }));
        stops.push({ y: contactBtnY + 1, t: 1 });

        const reparam = (pts: CurvePt[]) => {
          let si = 0;
          for (let i = 0; i < pts.length; i++) {
            const y = pts[i].y;
            while (si < stops.length - 2 && y > stops[si + 1].y) si++;
            const s0 = stops[si];
            const s1 = stops[si + 1];
            const dy = s1.y - s0.y;
            const u = dy < 1 ? 0 : clamp01((y - s0.y) / dy);
            pts[i].t = s0.t + u * (s1.t - s0.t);
          }
        };
        reparam(baseC1);
        reparam(baseC2);
        reparam(baseC3);

        stopTs = [0];
        milestones.forEach((y) => stopTs.push(clamp01((y - startYDoc) / totalSpanY)));
        stopTs.push(1);
      };

      const drawSplineStroke = (
        pts: { x: number; y: number; t: number }[],
        progress: number,
        sy: number
      ) => {
        if (!pts.length || progress <= 0 || !lctx) return;
        lctx.save();
        lctx.strokeStyle = "rgba(48,54,64,1)";
        lctx.lineWidth = 1;
        lctx.lineCap = "round";
        lctx.lineJoin = "round";
        lctx.globalAlpha = 1;
        lctx.beginPath();
        let started = false;
        for (let i = 0; i < pts.length && pts[i].t <= progress; i++) {
          const x = pts[i].x;
          const y = pts[i].y - sy;
          if (x < -10 || x > lineW + 10) {
            started = false;
            continue;
          }
          if (started) lctx.lineTo(x, y);
          else {
            lctx.moveTo(x, y);
            started = true;
          }
        }
        if (started) lctx.stroke();
        lctx.restore();
      };

      const makeBolt = (isCluster = false): LineBolt => {
        const glowTubes = TUBE_LAYERS.map((layer) => {
          const mat = new THREE.MeshBasicMaterial({
            color: layer.color,
            transparent: true,
            opacity: 0,
            depthTest: false,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
          });
          const geo = new THREE.CylinderGeometry(layer.radius, layer.radius, 1, 8, 1, true);
          const group = new THREE.Group();
          group.renderOrder = 996;
          group.visible = false;
          const segments: THREE.Mesh[] = [];
          for (let s = 0; s < 9; s++) {
            const m = new THREE.Mesh(geo, mat);
            m.renderOrder = 996;
            m.visible = false;
            group.add(m);
            segments.push(m);
          }
          sparkScene?.add(group);
          return { group, segments, material: mat, layer };
        });

        const glowLines = GLOW_LAYERS.map((gl) => {
          const pts = new Float32Array(30);
          const geo = new THREE.BufferGeometry();
          geo.setAttribute("position", new THREE.BufferAttribute(pts, 3));
          geo.setDrawRange(0, 10);
          const mat = new THREE.LineBasicMaterial({
            color: gl.color,
            transparent: true,
            opacity: 0,
            depthTest: false,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
          });
          const line = new THREE.Line(geo, mat);
          line.renderOrder = 998;
          sparkScene?.add(line);
          return { line, pts, maxOpacity: gl.maxOpacity };
        });

        const travelLight = new THREE.PointLight(0xaaccff, 0, 14);
        sparkScene?.add(travelLight);

        const coreGeo = new THREE.BufferGeometry();
        coreGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(30), 3));
        coreGeo.setDrawRange(0, 10);
        const coreMat = new THREE.LineBasicMaterial({
          color: 0x88ccff,
          transparent: true,
          opacity: 0,
          depthTest: false,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          toneMapped: false,
        });
        const coreLine = new THREE.Line(coreGeo, coreMat);
        coreLine.renderOrder = 999;
        sparkScene?.add(coreLine);

        const brGeo = new THREE.BufferGeometry();
        brGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(18), 3));
        brGeo.setDrawRange(0, 6);
        const branchCoreLine = new THREE.Line(brGeo, coreMat);
        branchCoreLine.renderOrder = 999;
        sparkScene?.add(branchCoreLine);

        return {
          pts: [],
          glowTubes,
          glowLines,
          travelLight,
          coreLine,
          branchCoreLine,
          life: 0,
          max: 0,
          on: false,
          isCluster,
        };
      };

      const fireLineBolt = (b: LineBolt, x0: number, y0: number, x1: number, y1: number) => {
        const dx = x1 - x0;
        const dy = y1 - y0;
        const dist = Math.hypot(dx, dy) || 0.001;
        const nx = -dy / dist;
        const ny = dx / dist;
        const side = Math.random() > 0.5 ? 1 : -1;
        const pts: { x: number; y: number }[] = [{ x: x0, y: y0 }];
        for (let s = 1; s <= 9; s++) {
          const u = s / 9;
          const j = Math.min(0.18 * dist, 10) * (0.5 + 0.8 * Math.random()) * Math.sin(u * Math.PI);
          const k = Math.min(0.08 * dist, 5) * Math.sin(u * Math.PI) * side;
          pts.push({
            x: x0 + dx * u + (Math.random() - 0.5) * j * 1.4 + nx * k,
            y: y0 + dy * u + (Math.random() - 0.5) * j + ny * k * (0.6 + 0.8 * Math.random()),
          });
        }
        pts.push({ x: x1, y: y1 });

        b.pts = pts;
        b.max = 0.07 + 0.08 * Math.random();
        b.life = b.max;
        b.on = true;

        const col = BOLT_COLORS[Math.floor(Math.random() * BOLT_COLORS.length)];
        (b.coreLine.material as THREE.LineBasicMaterial).color.setHex(col);

        const va = new THREE.Vector3();
        const vb = new THREE.Vector3();
        const mid = new THREE.Vector3();
        const dir = new THREE.Vector3();
        const quat = new THREE.Quaternion();
        const up = new THREE.Vector3(0, 1, 0);

        b.glowTubes.forEach((gt) => {
          gt.group.visible = true;
          for (let s = 0; s < 9; s++) {
            va.set(b.pts[s].x, -b.pts[s].y, 0);
            vb.set(b.pts[s + 1].x, -b.pts[s + 1].y, 0);
            const len = va.distanceTo(vb);
            const seg = gt.segments[s];
            if (len < 0.0001) {
              seg.visible = false;
              continue;
            }
            mid.copy(va).lerp(vb, 0.5);
            dir.copy(vb).sub(va).normalize();
            quat.setFromUnitVectors(up, dir);
            seg.position.copy(mid);
            seg.quaternion.copy(quat);
            seg.scale.set(1, len, 1);
            seg.visible = true;
          }
        });

        b.glowLines.forEach((gl) => {
          const pos = gl.line.geometry.attributes.position as THREE.BufferAttribute;
          for (let s = 0; s <= 9; s++) {
            gl.pts[3 * s] = b.pts[s].x;
            gl.pts[3 * s + 1] = -b.pts[s].y;
            gl.pts[3 * s + 2] = 0;
          }
          (pos.array as Float32Array).set(gl.pts);
          pos.needsUpdate = true;
        });
      };

      const renderBoltMeshes = (b: LineBolt, sy: number) => {
        const lifeR = b.life / b.max;
        const flick = 0.7 + 0.3 * Math.random();
        const mul = b.isCluster ? 1 : 1.5;

        b.glowTubes.forEach((gt) => {
          gt.group.position.y = sy;
          gt.material.opacity = gt.layer.maxOpacity * lifeR * flick * (0.9 + 0.1 * Math.random()) * mul;
        });
        b.glowLines.forEach((gl) => {
          gl.line.position.y = sy;
          (gl.line.material as THREE.LineBasicMaterial).opacity =
            gl.maxOpacity * lifeR * flick * (0.9 + 0.1 * Math.random()) * mul;
        });
        (b.coreLine.material as THREE.LineBasicMaterial).opacity = Math.min(1, 1.5 * lifeR * flick);

        const pos = b.coreLine.geometry.getAttribute("position") as THREE.BufferAttribute;
        for (let i = 0; i < b.pts.length; i++) {
          pos.setXYZ(i, b.pts[i].x, -(b.pts[i].y - sy), 0);
        }
        b.coreLine.geometry.setDrawRange(0, b.pts.length);
        pos.needsUpdate = true;

        const li = Math.floor((1 - lifeR) * (b.pts.length - 1));
        if (b.pts[li]) {
          b.travelLight.position.set(b.pts[li].x, -(b.pts[li].y - sy), 0);
          b.travelLight.intensity = (12 + 8 * Math.random()) * lifeR;
        }
      };

      const hideBoltMeshes = (b: LineBolt) => {
        b.glowTubes.forEach((gt) => {
          gt.group.visible = false;
          gt.material.opacity = 0;
        });
        b.travelLight.intensity = 0;
        (b.coreLine.material as THREE.LineBasicMaterial).opacity = 0;
        (b.branchCoreLine.material as THREE.LineBasicMaterial).opacity = 0;
      };

      let ptrX = -9999;
      let ptrY = -9999;
      let isTouchPtr = false;
      const onDocMouseMove = (e: MouseEvent) => {
        ptrX = e.clientX;
        ptrY = e.clientY;
        isTouchPtr = false;
      };
      const onDocPtrDown = (e: PointerEvent) => {
        if (e.pointerType === "touch") {
          ptrX = e.clientX;
          ptrY = e.clientY;
          isTouchPtr = true;
          sparkHoverActive = false;
        }
      };
      const onDocPtrMove = (e: PointerEvent) => {
        if (e.pointerType === "touch") {
          ptrX = e.clientX;
          ptrY = e.clientY;
          isTouchPtr = true;
        }
      };
      const onDocPtrUp = (e: PointerEvent) => {
        if (e.pointerType === "touch") {
          ptrX = -9999;
          ptrY = -9999;
        }
      };
      document.addEventListener("mousemove", onDocMouseMove);
      document.addEventListener("pointerdown", onDocPtrDown);
      document.addEventListener("pointermove", onDocPtrMove);
      document.addEventListener("pointerup", onDocPtrUp);
      document.addEventListener("pointercancel", onDocPtrUp);

      let linePrevTs = 0;
      let lineRaf = 0;
      let cleared = false;

      const tickLines = (now: number) => {
        lineRaf = requestAnimationFrame(tickLines);
        const dt = Math.min((now - linePrevTs) / 1000, 0.05);
        linePrevTs = now;
        lineTime += dt;

        const sy = getScrollY();
        if (!baseC1.length) {
          smoothLineP = 0;
          targetLineP = 0;
        } else {
          const s0 = Math.max(0, startYDoc - 0.5 * lineH);
          const s1 = Math.max(s0 + 1, contactBtnY - 0.5 * lineH);
          const raw = clamp01((sy - s0) / (s1 - s0));
          targetLineP += (raw - targetLineP) * 0.14;
          if (raw === 0) targetLineP = 0;
          smoothLineP = targetLineP;
        }

        const anyBolt =
          hoverBolts.some((b) => b.on) || clusterBolts.some((b) => b.on);
        const anyFlash = flashes.length > 0;
        const anyCard = cardNodes.some((n) => n.opacity > 0.001);
        if (!(smoothLineP > 0.0005 || anyBolt || anyFlash || anyCard)) {
          if (!cleared && lctx) {
            lctx.clearRect(0, 0, lineW, lineH);
            if (sparkRenderer) sparkRenderer.clear();
            cleared = true;
          }
          return;
        }
        cleared = false;

        drawC1 = displaceSpline(baseC1, 1);
        drawC2 = displaceSpline(baseC2, 2.3);
        drawC3 = displaceSpline(baseC3, 3.7);

        if (lctx) {
          lctx.clearRect(0, 0, lineW, lineH);
          lctx.save();
          lctx.beginPath();
          lctx.rect(0, 0, lineW, lineH);
          lctx.clip();

          drawSplineStroke(drawC1, smoothLineP, sy);
          drawSplineStroke(drawC2, smoothLineP, sy);
          drawSplineStroke(drawC3, smoothLineP, sy);

          cardNodes.forEach((node) => {
            const dy = node.dotY - sy;
            if (dy < -20 || dy > lineH + 20) return;
            lctx!.save();
            lctx!.fillStyle = "rgba(215,215,205,1)";
            lctx!.globalAlpha = 0.55;
            lctx!.beginPath();
            lctx!.arc(node.dotX, dy, 1.5, 0, Math.PI * 2);
            lctx!.fill();
            lctx!.restore();
          });

          if (smoothLineP > 0.005) {
            [drawC1, drawC2, drawC3].forEach((curve) => {
              if (!curve.length) return;
              let head = curve[0];
              for (let i = curve.length - 1; i >= 0; i--) {
                if (curve[i].t <= smoothLineP) {
                  head = curve[i];
                  break;
                }
              }
              const hy = head.y - sy;
              if (hy < -10 || hy > lineH + 10 || head.x < 0 || head.x > lineW) return;
              lctx!.save();
              lctx!.fillStyle = "rgba(200,200,200,1)";
              lctx!.globalAlpha = 0.85;
              lctx!.beginPath();
              lctx!.arc(head.x, hy, 1.5, 0, Math.PI * 2);
              lctx!.fill();
              lctx!.restore();
            });
          }
          lctx.restore();

          let reachY = startYDoc;
          [drawC1, drawC2, drawC3].forEach((curve) => {
            for (let i = curve.length - 1; i >= 0; i--) {
              if (curve[i].t <= smoothLineP) {
                if (curve[i].y > reachY) reachY = curve[i].y;
                break;
              }
            }
          });

          cardNodes.forEach((node) => {
            const reached = Number(reachY >= node.dotY);
            if (!node._touched && reached === 1) {
              node._touched = true;
              const bursts = Math.random() > 0.5 ? 1 : 2;
              for (let b = 0; b < bursts; b++) {
                const ang = Math.random() * Math.PI * 2;
                const rad = 30 + 30 * Math.random();
                const tx = node.dotX + Math.cos(ang) * rad;
                const ty = node.dotY + Math.sin(ang) * rad;
                for (let k = 0; k < 5; k++) {
                  const slot =
                    clusterBolts.find((cb) => !cb.on) ||
                    clusterBolts[Math.floor(Math.random() * clusterBolts.length)];
                  fireLineBolt(slot, node.dotX, node.dotY, tx, ty);
                  slot.life += 0.03 * Math.random();
                  slot.max = slot.life;
                }
              }
              flashes.push({ flash: true, x: node.dotX, y: node.dotY, life: 0.1, maxLife: 0.1 });

              if (soundRef.current) {
                initSparkAudio();
                const playBlip = () => {
                  if (!sparkBufReady || !audioCtx || !sparkBuf) return;
                  try {
                    const gain = audioCtx.createGain();
                    gain.gain.setValueAtTime(0.22, audioCtx.currentTime);
                    const src = audioCtx.createBufferSource();
                    src.buffer = sparkBuf;
                    src.connect(gain);
                    gain.connect(audioCtx.destination);
                    src.start(0);
                    setTimeout(() => {
                      try {
                        gain.gain.cancelScheduledValues(audioCtx!.currentTime);
                        gain.gain.setValueAtTime(gain.gain.value, audioCtx!.currentTime);
                        gain.gain.linearRampToValueAtTime(0.0001, audioCtx!.currentTime + 0.04);
                        setTimeout(() => {
                          try {
                            src.stop();
                          } catch {
                            // ignore
                          }
                        }, 60);
                      } catch {
                        // ignore
                      }
                    }, 180);
                  } catch {
                    // ignore
                  }
                };
                if (audioCtx && audioCtx.state === "suspended") {
                  audioCtx.resume().then(playBlip).catch(() => {});
                } else {
                  playBlip();
                }
              }
            }
            if (reached === 0) node._touched = false;
            node.opacity += (reached - node.opacity) * 0.09;
            node.el.style.opacity = Math.min(1, Math.max(0, node.opacity)).toFixed(3);
          });

          // Interactive pointer sparking
          if (smoothLineP >= 0.01) {
            const curves = [drawC1, drawC2, drawC3];
            let hitCurveIdx = -1;
            let hitPt: { x: number; y: number } | null = null;
            for (let ci = 0; ci < 3; ci++) {
              const curve = curves[ci];
              let best = 324;
              for (let i = 0; i < curve.length && curve[i].t <= smoothLineP; i++) {
                const dx = curve[i].x - ptrX;
                const dy = curve[i].y - sy - ptrY;
                const d2 = dx * dx + dy * dy;
                if (d2 < best) {
                  best = d2;
                  hitPt = curve[i];
                }
              }
              if (hitPt) {
                hitCurveIdx = ci;
                break;
              }
            }

            if (hitPt) {
              if (!sparkHoverActive && sparkWasAway) {
                sparkHoverActive = true;
                sparkBurstLeft = 5 + Math.floor(2 * Math.random());
                sparkSoundPlayed = false;
                sparkWasAway = false;
              }
              if (boltCooldown <= 0 && sparkBurstLeft > 0) {
                const others = [0, 1, 2]
                  .filter((i) => i !== hitCurveIdx)
                  .map((i) => curves[i]);
                hoverBolts.forEach((b) => {
                  const targetCurve = others[Math.floor(Math.random() * others.length)];
                  let bestPt: { x: number; y: number } | null = null;
                  let bestD2 = Infinity;
                  for (
                    let i = 0;
                    i < targetCurve.length && targetCurve[i].t <= smoothLineP;
                    i++
                  ) {
                    const d2 =
                      (targetCurve[i].x - hitPt!.x) ** 2 +
                      (targetCurve[i].y - hitPt!.y) ** 2;
                    if (d2 < bestD2) {
                      bestD2 = d2;
                      bestPt = targetCurve[i];
                    }
                  }
                  if (bestPt) fireLineBolt(b, hitPt!.x, hitPt!.y, bestPt.x, bestPt.y);
                });

                if (!sparkSoundPlayed && soundRef.current) {
                  initSparkAudio();
                  const playLoop = () => {
                    if (!sparkBufReady || !audioCtx || !sparkBuf) return;
                    try {
                      stopHoverSpark(0.015);
                      const gain = audioCtx.createGain();
                      gain.gain.setValueAtTime(0.22, audioCtx.currentTime);
                      const src = audioCtx.createBufferSource();
                      src.buffer = sparkBuf;
                      src.connect(gain);
                      gain.connect(audioCtx.destination);
                      activeSparkSrc = src;
                      activeSparkGain = gain;
                      src.start(0);
                      src.onended = () => {
                        if (activeSparkSrc === src) {
                          activeSparkSrc = null;
                          activeSparkGain = null;
                        }
                      };
                    } catch {
                      // ignore
                    }
                  };
                  if (audioCtx && audioCtx.state === "suspended") {
                    audioCtx.resume().then(playLoop).catch(() => {});
                  } else {
                    playLoop();
                  }
                  sparkSoundPlayed = true;
                }
                sparkBurstLeft--;
                if (sparkBurstLeft <= 0) stopHoverSpark(0.05);
                boltCooldown = 0.04 + 0.06 * Math.random();
              }
            } else {
              const wasActive = sparkHoverActive;
              sparkHoverActive = false;
              sparkWasAway = true;
              if (!isTouchPtr) {
                if (wasActive) stopHoverSpark(0.05);
                sparkBurstLeft = 0;
                sparkSoundPlayed = false;
              }
            }
          }
          boltCooldown = Math.max(0, boltCooldown - dt);

          hoverBolts.forEach((b) => {
            if (!b.on) {
              hideBoltMeshes(b);
              return;
            }
            b.life -= dt;
            if (b.life <= 0) {
              b.on = false;
              hideBoltMeshes(b);
              return;
            }
            renderBoltMeshes(b, sy);
          });

          flashes = flashes.filter((fl) => {
            fl.life -= dt;
            if (fl.life <= 0) return false;
            const lr = fl.life / fl.maxLife;
            const r = 13 * (1 - lr);
            const a = 0.75 * lr;
            lctx!.save();
            const grad = lctx!.createRadialGradient(
              fl.x,
              fl.y - sy,
              0,
              fl.x,
              fl.y - sy,
              Math.max(0.1, r)
            );
            grad.addColorStop(0, `rgba(200,230,255,${a})`);
            grad.addColorStop(0.5, `rgba(40,120,255,${0.5 * a})`);
            grad.addColorStop(1, "rgba(0,0,0,0)");
            lctx!.fillStyle = grad;
            lctx!.beginPath();
            lctx!.arc(fl.x, fl.y - sy, Math.max(0.1, r), 0, Math.PI * 2);
            lctx!.fill();
            lctx!.restore();
            return true;
          });

          clusterBolts.forEach((b) => {
            if (!b.on) {
              hideBoltMeshes(b);
              return;
            }
            b.life -= dt;
            if (b.life <= 0) {
              b.on = false;
              hideBoltMeshes(b);
              return;
            }
            renderBoltMeshes(b, sy);
          });
        }

        if (sparkRenderer && sparkScene && sparkCam) {
          sparkRenderer.render(sparkScene, sparkCam);
        }
      };

      const resizeCanvases = () => {
        lineW = window.innerWidth;
        lineH = window.innerHeight;
        if (lineCanvas) {
          lineCanvas.width = lineW;
          lineCanvas.height = lineH;
        }
        if (sparkRenderer && sparkCam) {
          sparkRenderer.setSize(lineW, lineH);
          sparkCam.left = 0;
          sparkCam.right = lineW;
          sparkCam.top = 0;
          sparkCam.bottom = -lineH;
          sparkCam.updateProjectionMatrix();
        }
        rebuildCurves();
      };

      let debouncedLineResize: (() => void) | null = null;
      let prevLineW = 0;
      let lcPrevParent: ParentNode | null = null;
      let lcNextSib: ChildNode | null = null;
      let scPrevParent: ParentNode | null = null;
      let scNextSib: ChildNode | null = null;

      const initPageLines = () => {
        lineCanvas = document.querySelector<HTMLCanvasElement>("#line-canvas");
        sparkCanvas = document.querySelector<HTMLCanvasElement>("#spark-webgl-canvas");
        if (!lineCanvas || !sparkCanvas) return;

        if (lineCanvas.parentNode !== document.body) {
          lcPrevParent = lineCanvas.parentNode;
          lcNextSib = lineCanvas.nextSibling;
          document.body.appendChild(lineCanvas);
        }
        if (sparkCanvas.parentNode !== document.body) {
          scPrevParent = sparkCanvas.parentNode;
          scNextSib = sparkCanvas.nextSibling;
          document.body.appendChild(sparkCanvas);
        }

        if (!sparkRenderer) {
          sparkRenderer = new THREE.WebGLRenderer({
            canvas: sparkCanvas,
            antialias: true,
            alpha: true,
            powerPreference: "high-performance",
          });
          sparkRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
          sparkRenderer.toneMapping = THREE.ACESFilmicToneMapping;
          sparkRenderer.toneMappingExposure = 1.1;
          sparkScene = new THREE.Scene();
          sparkCam = new THREE.OrthographicCamera(0, window.innerWidth, 0, -window.innerHeight, 0.1, 100);
          sparkCam.position.z = 10;
        }

        lctx = lineCanvas.getContext("2d");
        if (lineRaf) {
          cancelAnimationFrame(lineRaf);
          lineRaf = 0;
        }
        if (debouncedLineResize) window.removeEventListener("resize", debouncedLineResize);

        clusterBolts = Array.from({ length: 8 }, () => makeBolt(true));
        hoverBolts = Array.from({ length: 6 }, () => makeBolt(false));
        document.querySelectorAll<HTMLElement>(".project-card").forEach((c) => {
          c.style.opacity = "0";
          c.style.transition = "none";
        });

        prevLineW = window.innerWidth;
        resizeCanvases();

        let timer: ReturnType<typeof setTimeout> | null = null;
        debouncedLineResize = () => {
          if (timer) clearTimeout(timer);
          timer = setTimeout(() => {
            if (window.innerWidth !== prevLineW) {
              prevLineW = window.innerWidth;
              resizeCanvases();
            }
          }, 200);
        };
        window.addEventListener("resize", debouncedLineResize);
        lineRaf = requestAnimationFrame((ts) => {
          linePrevTs = ts;
          lineRaf = requestAnimationFrame(tickLines);
        });
      };

      win.PageLines = {
        init: initPageLines,
        rebuild: rebuildCurves,
        resetProg: () => {
          smoothLineP = 0;
          targetLineP = 0;
        },
      };
      win._initPageLines = initPageLines;
      win._mouseTilt = { mx: window.innerWidth / 2, my: window.innerHeight / 2 };

      const onWinMouseMove = (e: MouseEvent) => {
        if (win._mouseTilt) {
          win._mouseTilt.mx = e.clientX;
          win._mouseTilt.my = e.clientY;
        }
      };
      document.addEventListener("mousemove", onWinMouseMove);

      const startHeader = () => {
        document.body.style.backgroundColor = "#040508";
        ensureSvgReady();
        calcRadius();
        updateLogoState(0, performance.now());
        logoStartTs = performance.now();

        const lc = document.querySelector<HTMLElement>("#logo-circle");
        if (lc) {
          lc.style.opacity = "1";
          lc.style.visibility = "visible";
          lc.style.transform = "perspective(800px)";
        }

        win._thumbAnimReady = true;
        win._thumbAnimDone = false;
        updateCenterOrigin();
        initFloatingThumbs();
        requestAnimationFrame((ts) => {
          lastTs = ts;
          orbitRaf = requestAnimationFrame(runOrbitLoop);
        });

        const pinEl = document.querySelector("#page-header-pin");
        if (pinEl) {
          headerSt = ScrollTrigger.create({
            trigger: pinEl,
            start: "top top",
            end: "+=100%",
            pin: true,
            pinSpacing: true,
            scrub: true,
            invalidateOnRefresh: true,
            onUpdate: (self) => setConvProgress(self.progress),
            onRefresh: (self) => {
              if (refreshRaf) cancelAnimationFrame(refreshRaf);
              refreshRaf = requestAnimationFrame(() => {
                refreshRaf = 0;
                setConvProgress(self.progress);
              });
            },
          });
          headerSt.refresh();
        }
      };

      let prevVw = window.innerWidth;
      const onHeaderResize = () => {
        if (window.innerWidth !== prevVw) {
          prevVw = window.innerWidth;
          updateCenterOrigin();
          if (win._thumbAnimDone !== true) initFloatingThumbs();
          headerSt?.refresh();
        }
      };
      window.addEventListener("resize", onHeaderResize);

      const fallbackLinesTimer = setTimeout(() => {
        if (!win._thumbAnimReady) initPageLines();
      }, 200);

      if (document.readyState === "complete") startHeader();
      else window.addEventListener("load", startHeader, { once: true });

      let flagwaveHandle: { dispose: () => void } | null = null;
      let disposed = false;
      import("@/lib/workFlagwave")
        .then((mod) => {
          if (!disposed) flagwaveHandle = mod.initFlagwave(document.body);
        })
        .catch((err) => console.warn("flagwave init failed", err));

      return () => {
        disposed = true;
        flagwaveHandle?.dispose();
        window.removeEventListener("resize", onHeaderResize);
        if (debouncedLineResize) window.removeEventListener("resize", debouncedLineResize);
        window.removeEventListener("load", startHeader);
        document.removeEventListener("mousemove", onDocMouseMove);
        document.removeEventListener("pointerdown", onDocPtrDown);
        document.removeEventListener("pointermove", onDocPtrMove);
        document.removeEventListener("pointerup", onDocPtrUp);
        document.removeEventListener("pointercancel", onDocPtrUp);
        document.removeEventListener("mousemove", onWinMouseMove);
        ["pointerdown", "mousedown", "click", "wheel", "keydown", "touchstart"].forEach((ev) =>
          document.removeEventListener(ev, unlockSparkAudio)
        );
        stopped = true;
        if (orbitRaf) cancelAnimationFrame(orbitRaf);
        if (lineRaf) cancelAnimationFrame(lineRaf);
        if (refreshRaf) cancelAnimationFrame(refreshRaf);
        clearTimeout(fallbackLinesTimer);
        headerSt?.kill();
        if (lineCanvas && lctx) {
          try {
            lctx.clearRect(0, 0, lineCanvas.width, lineCanvas.height);
          } catch {
            // ignore
          }
        }
        if (lineCanvas && lcPrevParent) {
          try {
            lcPrevParent.insertBefore(lineCanvas, lcNextSib);
          } catch {
            lineCanvas.parentNode?.removeChild(lineCanvas);
          }
          lcPrevParent = null;
          lcNextSib = null;
        }
        if (sparkCanvas && scPrevParent) {
          try {
            scPrevParent.insertBefore(sparkCanvas, scNextSib);
          } catch {
            sparkCanvas.parentNode?.removeChild(sparkCanvas);
          }
          scPrevParent = null;
          scNextSib = null;
        }
        if (sparkRenderer) {
          sparkRenderer.dispose();
          if (sparkCanvas && sparkCanvas.parentNode === document.body) {
            document.body.removeChild(sparkCanvas);
          }
        }
        [...hoverBolts, ...clusterBolts].forEach((b) => {
          b.glowTubes?.forEach((gt) => {
            sparkScene?.remove(gt.group);
            if (gt.segments.length > 0) {
              gt.segments[0].geometry.dispose();
              gt.material.dispose();
            }
          });
          b.glowLines?.forEach((gl) => {
            sparkScene?.remove(gl.line);
            gl.line.geometry.dispose();
            (gl.line.material as THREE.Material).dispose();
          });
          sparkScene?.remove(b.travelLight);
          sparkScene?.remove(b.coreLine);
          b.coreLine.geometry.dispose();
          (b.coreLine.material as THREE.Material).dispose();
          sparkScene?.remove(b.branchCoreLine);
          b.branchCoreLine.geometry.dispose();
        });
        delete win._mouseTilt;
        delete win._thumbAnimReady;
        delete win._thumbAnimDone;
        delete win._orbitReady;
        delete win._initPageLines;
        delete win.PageLines;
        stopHoverSpark(0);
        if (audioCtx) {
          try {
            audioCtx.close();
          } catch {
            // ignore
          }
        }
      };
    },
    { scope: scopeRef, dependencies: [transitionReady] }
  );

  return (
    <div
      ref={scopeRef}
      className="bg-[#040508] text-light-font relative overflow-hidden font-sans"
    >
      <div id="header-dot" />
      <div id="page-header" className="relative">
        <div
          id="page-header-pin"
          className="h-[100svh] w-full flex flex-col items-center justify-center text-center gap-0"
        >
          <div className="absolute inset-0 overflow-hidden z-5 pointer-events-none">
            {THUMB_URLS.map((src, i) => (
              <div
                key={i}
                className="ft absolute w-43 rounded-sm overflow-hidden opacity-0"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={src}
                  alt=""
                  className="w-full aspect-4/3 object-cover block opacity-100"
                />
              </div>
            ))}
          </div>

          <div className="tr__container w-full flex flex-col items-center">
            <div
              id="logo-circle"
              className="relative w-80 h-80 flex items-center justify-center pointer-events-none z-20 shrink-0 transform-3d will-change-transform"
            >
              <div
                id="logo-svg-wrap"
                className="absolute inset-0 w-full h-full z-1 pointer-events-none perspective-midrange transform-3d translate-x-[5%]"
              >
                <svg
                  className="logo-t-path"
                  id="t1"
                  style={{ opacity: 0 }}
                  viewBox="0 0 578 586"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <defs>
                    <clipPath id="clip1">
                      <path
                        fillRule="evenodd"
                        clipRule="evenodd"
                        d="M488.1 279.2L485.4 280.6L482.5 281.1L367.4 281.1L360.3 279.8L355.3 277.8L350.9 275.2L344.0 268.9L341.9 265.8L338.3 258.8L336.6 250.9L336.3 171.1L336.7 168.5L338.1 165.0L341.9 161.6L344.5 160.5L347.7 160.1L403.2 160.1L406.5 160.6L410.2 162.1L413.3 165.6L414.7 170.6L414.8 228.0L415.1 232.0L416.2 234.7L418.9 237.8L422.2 239.2L476.5 239.4L481.0 240.2L484.1 241.7L488.6 245.9L490.3 249.1L491.0 252.0L491.0 274.4L490.3 276.7ZM436.4 411.7L435.2 413.7L433.3 415.3L429.1 416.7L353.2 416.6L352.8 416.1L352.6 412.4L352.6 382.1L351.7 379.8L350.0 377.6L348.2 376.5L345.8 376.1L343.4 376.5L341.6 377.6L339.8 379.8L338.8 382.4L338.4 416.6L263.4 416.7L261.0 416.6L258.1 415.5L255.7 413.2L254.5 409.8L254.3 395.8L256.0 388.8L259.1 382.6L266.0 376.0L296.8 356.8L300.1 354.2L296.9 351.8L267.4 333.6L260.2 327.7L257.6 323.5L255.3 317.8L254.4 312.6L254.3 304.4L254.4 300.2L256.0 296.1L258.2 293.9L261.2 292.8L338.2 292.6L338.7 293.3L339.2 321.5L339.9 323.4L341.9 325.5L344.5 326.7L346.3 326.8L348.4 326.3L350.2 325.2L351.8 323.1L352.6 320.5L352.7 295.4L352.8 293.1L353.2 292.6L426.2 292.6L430.1 292.8L432.8 293.9L434.9 295.6L436.4 298.1L437.1 300.7L437.2 306.0L436.5 317.3L435.2 321.0L432.3 326.3L429.5 329.4L424.8 333.2L394.8 351.9L391.0 354.7L424.3 375.9L431.3 381.9L434.6 386.9L437.0 394.3L437.2 407.9Z"
                      />
                    </clipPath>
                  </defs>
                  <path
                    fillRule="evenodd"
                    clipRule="evenodd"
                    d="M488.1 279.2L485.4 280.6L482.5 281.1L367.4 281.1L360.3 279.8L355.3 277.8L350.9 275.2L344.0 268.9L341.9 265.8L338.3 258.8L336.6 250.9L336.3 171.1L336.7 168.5L338.1 165.0L341.9 161.6L344.5 160.5L347.7 160.1L403.2 160.1L406.5 160.6L410.2 162.1L413.3 165.6L414.7 170.6L414.8 228.0L415.1 232.0L416.2 234.7L418.9 237.8L422.2 239.2L476.5 239.4L481.0 240.2L484.1 241.7L488.6 245.9L490.3 249.1L491.0 252.0L491.0 274.4L490.3 276.7ZM436.4 411.7L435.2 413.7L433.3 415.3L429.1 416.7L353.2 416.6L352.8 416.1L352.6 412.4L352.6 382.1L351.7 379.8L350.0 377.6L348.2 376.5L345.8 376.1L343.4 376.5L341.6 377.6L339.8 379.8L338.8 382.4L338.4 416.6L263.4 416.7L261.0 416.6L258.1 415.5L255.7 413.2L254.5 409.8L254.3 395.8L256.0 388.8L259.1 382.6L266.0 376.0L296.8 356.8L300.1 354.2L296.9 351.8L267.4 333.6L260.2 327.7L257.6 323.5L255.3 317.8L254.4 312.6L254.3 304.4L254.4 300.2L256.0 296.1L258.2 293.9L261.2 292.8L338.2 292.6L338.7 293.3L339.2 321.5L339.9 323.4L341.9 325.5L344.5 326.7L346.3 326.8L348.4 326.3L350.2 325.2L351.8 323.1L352.6 320.5L352.7 295.4L352.8 293.1L353.2 292.6L426.2 292.6L430.1 292.8L432.8 293.9L434.9 295.6L436.4 298.1L437.1 300.7L437.2 306.0L436.5 317.3L435.2 321.0L432.3 326.3L429.5 329.4L424.8 333.2L394.8 351.9L391.0 354.7L424.3 375.9L431.3 381.9L434.6 386.9L437.0 394.3L437.2 407.9Z"
                    fill="none"
                    stroke="#303640"
                    strokeWidth="1.5"
                    strokeOpacity="0.7"
                  />
                  <g clipPath="url(#clip1)" id="particles1" />
                  <g clipPath="url(#clip1)" id="lightning1" />
                </svg>

                <svg
                  className="logo-t-path"
                  id="t2"
                  style={{ opacity: 0 }}
                  viewBox="0 0 578 586"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <defs>
                    <clipPath id="clip2">
                      <path
                        fillRule="evenodd"
                        clipRule="evenodd"
                        d="M325.1 277.8L322.6 280.0L318.4 281.2L270.5 281.1L266.8 280.7L263.4 278.6L261.8 275.4L261.5 255.2L250.2 254.8L247.5 254.9L247.0 255.4L247.0 273.3L246.3 276.7L244.3 279.4L241.8 280.8L190.9 281.1L187.5 280.5L185.3 279.4L183.3 277.1L182.3 273.1L182.3 191.9L183.4 185.6L185.0 180.9L186.9 176.9L191.0 171.1L194.9 167.4L201.4 163.2L207.2 161.1L215.7 160.0L295.0 160.1L298.9 160.6L305.8 162.6L314.2 167.8L318.9 172.5L323.7 180.1L325.3 184.8L326.5 191.7L326.6 272.5L326.3 275.2ZM252.6 188.5L249.1 190.3L247.0 194.5L247.0 238.5L248.6 239.1L259.4 239.0L261.2 238.9L261.5 238.3L261.6 194.3L260.0 191.1L257.8 189.3L255.7 188.5ZM246.0 326.3L245.9 339.4L244.7 342.4L242.0 344.8L238.3 345.8L203.0 345.8L200.8 346.6L198.8 348.4L197.6 352.6L197.5 409.8L196.8 412.4L195.5 414.3L193.0 415.9L189.9 416.7L117.7 416.7L114.8 416.5L112.1 415.4L109.6 412.9L108.5 409.8L108.5 352.9L108.2 350.2L107.2 348.1L105.0 346.4L102.1 345.8L67.9 345.7L65.2 344.7L62.9 342.6L61.7 339.4L61.6 336.3L61.6 324.2L62.7 317.6L64.6 312.3L67.9 306.6L73.1 300.7L78.2 297.0L85.3 293.9L92.1 292.7L208.3 292.5L219.6 293.1L225.2 295.0L230.3 297.6L234.9 301.2L238.9 305.4L242.0 310.5L244.2 315.5L245.5 320.7Z"
                      />
                    </clipPath>
                  </defs>
                  <path
                    fillRule="evenodd"
                    clipRule="evenodd"
                    d="M325.1 277.8L322.6 280.0L318.4 281.2L270.5 281.1L266.8 280.7L263.4 278.6L261.8 275.4L261.5 255.2L250.2 254.8L247.5 254.9L247.0 255.4L247.0 273.3L246.3 276.7L244.3 279.4L241.8 280.8L190.9 281.1L187.5 280.5L185.3 279.4L183.3 277.1L182.3 273.1L182.3 191.9L183.4 185.6L185.0 180.9L186.9 176.9L191.0 171.1L194.9 167.4L201.4 163.2L207.2 161.1L215.7 160.0L295.0 160.1L298.9 160.6L305.8 162.6L314.2 167.8L318.9 172.5L323.7 180.1L325.3 184.8L326.5 191.7L326.6 272.5L326.3 275.2ZM252.6 188.5L249.1 190.3L247.0 194.5L247.0 238.5L248.6 239.1L259.4 239.0L261.2 238.9L261.5 238.3L261.6 194.3L260.0 191.1L257.8 189.3L255.7 188.5ZM246.0 326.3L245.9 339.4L244.7 342.4L242.0 344.8L238.3 345.8L203.0 345.8L200.8 346.6L198.8 348.4L197.6 352.6L197.5 409.8L196.8 412.4L195.5 414.3L193.0 415.9L189.9 416.7L117.7 416.7L114.8 416.5L112.1 415.4L109.6 412.9L108.5 409.8L108.5 352.9L108.2 350.2L107.2 348.1L105.0 346.4L102.1 345.8L67.9 345.7L65.2 344.7L62.9 342.6L61.7 339.4L61.6 336.3L61.6 324.2L62.7 317.6L64.6 312.3L67.9 306.6L73.1 300.7L78.2 297.0L85.3 293.9L92.1 292.7L208.3 292.5L219.6 293.1L225.2 295.0L230.3 297.6L234.9 301.2L238.9 305.4L242.0 310.5L244.2 315.5L245.5 320.7Z"
                    fill="none"
                    stroke="#303640"
                    strokeWidth="1.5"
                    strokeOpacity="0.7"
                  />
                  <g clipPath="url(#clip2)" id="particles2" />
                  <g clipPath="url(#clip2)" id="lightning2" />
                </svg>

                <svg
                  className="logo-t-path"
                  id="t3"
                  style={{ opacity: 0 }}
                  viewBox="0 0 578 586"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <defs>
                    <clipPath id="clip3">
                      <path
                        fillRule="evenodd"
                        clipRule="evenodd"
                        d="M172.5 164.9L173.5 167.9L173.6 170.6L173.5 249.6L171.4 258.5L167.7 265.7L163.8 270.4L156.4 276.2L151.4 278.8L143.0 280.9L122.1 281.2L116.6 280.6L110.4 278.9L104.8 276.2L98.5 271.5L93.2 265.7L84.7 273.6L78.7 277.3L75.0 278.9L69.7 280.4L64.5 281.1L43.4 281.1L35.7 279.4L28.6 276.2L20.4 269.4L15.7 262.5L12.9 255.1L11.8 248.3L11.6 178.5L12.0 167.2L13.6 164.0L16.3 161.6L21.2 160.0L61.6 160.0L66.8 160.6L70.0 162.7L71.3 164.9L72.1 168.2L72.1 223.5L72.6 225.4L73.7 226.9L77.1 228.3L79.5 227.8L81.2 226.7L82.7 223.3L82.8 168.5L84.1 164.5L87.1 161.6L89.2 160.6L92.1 160.1L97.6 160.7L100.9 162.7L103.1 166.4L103.5 223.5L104.8 226.7L106.3 227.8L108.7 228.3L112.4 226.9L113.5 225.4L114.1 223.3L114.4 160.3L164.6 160.1L169.4 161.6Z"
                      />
                    </clipPath>
                  </defs>
                  <path
                    fillRule="evenodd"
                    clipRule="evenodd"
                    d="M172.5 164.9L173.5 167.9L173.6 170.6L173.5 249.6L171.4 258.5L167.7 265.7L163.8 270.4L156.4 276.2L151.4 278.8L143.0 280.9L122.1 281.2L116.6 280.6L110.4 278.9L104.8 276.2L98.5 271.5L93.2 265.7L84.7 273.6L78.7 277.3L75.0 278.9L69.7 280.4L64.5 281.1L43.4 281.1L35.7 279.4L28.6 276.2L20.4 269.4L15.7 262.5L12.9 255.1L11.8 248.3L11.6 178.5L12.0 167.2L13.6 164.0L16.3 161.6L21.2 160.0L61.6 160.0L66.8 160.6L70.0 162.7L71.3 164.9L72.1 168.2L72.1 223.5L72.6 225.4L73.7 226.9L77.1 228.3L79.5 227.8L81.2 226.7L82.7 223.3L82.8 168.5L84.1 164.5L87.1 161.6L89.2 160.6L92.1 160.1L97.6 160.7L100.9 162.7L103.1 166.4L103.5 223.5L104.8 226.7L106.3 227.8L108.7 228.3L112.4 226.9L113.5 225.4L114.1 223.3L114.4 160.3L164.6 160.1L169.4 161.6Z"
                    fill="none"
                    stroke="#303640"
                    strokeWidth="1.5"
                    strokeOpacity="0.7"
                  />
                  <g clipPath="url(#clip3)" id="particles3" />
                  <g clipPath="url(#clip3)" id="lightning3" />
                </svg>
              </div>
            </div>

            <BlurTextReveal
              as="h1"
              text="Our platforms"
              animationType="chars"
              stagger={0.08}
              className="z-2 mb-6"
              once={true}
            />
            <div
              id="line-origin"
              className="absolute w-0 h-0 top-1/2 left-1/2 pointer-events-none invisible"
            />
            <FadeInOnScroll className="small" delay={0.5}>
              Six AI-native discovery and booking platforms <br />
              built and operated by WaltX Limited across the UAE.
            </FadeInOnScroll>
          </div>

          <div className="flex items-center absolute bottom-14 left-0 w-full justify-center text-light-font opacity-50 pointer-events-none banner-scroll">
            <ScrollDownIndicator />
          </div>
        </div>
      </div>

      <canvas
        id="line-canvas"
        className="fixed top-0 left-0 pointer-events-none z-2 will-change-contents"
      />
      <canvas
        id="spark-webgl-canvas"
        className="fixed top-0 left-0 pointer-events-none z-3 will-change-contents"
      />

      <main
        id="projects-grid"
        className="relative py-10 lg:py-20 z-10 flex flex-col gap-20"
      >
        {projects.map((project, idx) => (
          <article
            key={project.slug || idx}
            className="project-card"
            data-pos={project.pos}
            data-size={project.size}
          >
            <div className="card-thumb overflow-hidden mb-6 rounded-sm relative">
              <TransitionLink
                href={`/work/${project.slug}`}
                className="thumb-link"
                aria-label={`Open ${project.title}`}
                transitionLabel={project.title}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={project.image}
                  alt={project.title}
                  className="rounded-sm"
                />
              </TransitionLink>
            </div>
            <div className="card-info flex flex-col gap-4">
              <div className="flex justify-between">
                <h2 className="h3 w-7/12">{project.title}</h2>
              </div>
              <div className="flex flex-col sm:flex-row justify-between gap-10">
                <p
                  className="text-light-font/60 w-full sm:w-7/12 small max-w-80 4xl:max-w-75"
                  dangerouslySetInnerHTML={{
                    __html: Array.isArray(project.subTitle)
                      ? project.subTitle.join("")
                      : project.subTitle,
                  }}
                />
                <div className="w-full sm:w-5/12 flex sm:justify-end">
                  <WordShiftButton
                    text="EXPLORE PLATFORM"
                    label={project.slug}
                    href={`/work/${project.slug}`}
                    styleVars={{ buttonWrapperColor: "#D8D8D8" }}
                  />
                </div>
              </div>
            </div>
          </article>
        ))}
      </main>

      <div id="contact-section" className="py-20 lg:py-37.5">
        <div className="tr__container flex flex-col gap-10 items-center">
          <div id="contact-btn">
            <ContactCTA
              text="Contact Us"
              styleVars={{ buttonWrapperColor: "#D8D8D8" }}
            />
          </div>
          <h3 className="text-center text-light-font max-w-258">
            WaltX Limited builds and operates dedicated leisure platforms
            spanning yacht charters, dining, nightlife, travel, and VIP bookings
            across the UAE.
          </h3>
        </div>
      </div>

      {showBottomLine && (
        <div className="tr__container">
          <LinePlusBlock
            lineClass="bg-[#2F323B] left-1/2! -translate-x-1/2"
            plusClass="col-span-12 mx-auto"
            iconColor="#D8D8D8"
          />
        </div>
      )}
    </div>
  );
}

export default WorkClient;
