"use client";

import { MutableRefObject, useCallback, useEffect, useRef } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { DrawSVGPlugin } from "gsap/DrawSVGPlugin";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import BlurTextReveal from "@/components/common/BlurTextReveal";
import WordShiftButton from "@/components/common/WordShiftButton";
import { useSiteSound } from "@/context/SiteSoundContext";
import { getCanvasManager } from "@/lib/canvasManager";
import { createStoneMonolithScene, StoneMonolithController } from "@/lib/stoneMonolith";
import { useTransitionReady } from "@/lib/transitionEvents";
import WorkSection, { WorkHandle } from "./WorkSection";

gsap.registerPlugin(DrawSVGPlugin, ScrollTrigger);

const SERVICE_ICONS: string[][] = [
  [
    "M35.9,59.8V.5",
    "M30,59.7V.4",
    "M6.4,59.8V.5",
    "M59.5,59.7V.4",
    "M53.6,59.7V.4",
    "M47.7,59.7V.4",
    "M41.8,59.7V.4",
    "M24.1,59.7V.3",
    "M18.2,59.7V.4",
    "M12.3,59.7V.4",
    "M.5,59.7V.4",
  ],
  [
    "M.6,30c0,16.2,13.2,29.4,29.4,29.4s29.4-13.2,29.4-29.4S46.2.6,30,.6.6,13.8.6,30Z",
    "M6.6,30c0,12.9,10.5,23.4,23.4,23.4s23.4-10.5,23.4-23.4S42.9,6.6,30,6.6,6.6,17.1,6.6,30Z",
    "M12.6,30c0,9.6,7.8,17.4,17.4,17.4s17.4-7.8,17.4-17.4-7.8-17.4-17.4-17.4-17.4,7.8-17.4,17.4Z",
    "M18.6,30c0,6.3,5.1,11.4,11.4,11.4s11.4-5.1,11.4-11.4-5.1-11.4-11.4-11.4-11.4,5.1-11.4,11.4Z",
    "M24.6,30c0,3,2.4,5.4,5.4,5.4s5.4-2.4,5.4-5.4-2.4-5.4-5.4-5.4-5.4,2.4-5.4,5.4Z",
  ],
  [
    "M.6,59.2c0,.1.1.3.3.3h58.3c.1,0,.3-.1.3-.3V.9c0-.1-.1-.3-.3-.3H.8c-.1,0-.3.1-.3.3v58.3h0Z",
    "M6.6,53.2c0,.1,0,.2.2.2h46.4c.1,0,.2,0,.2-.2V6.8c0-.1,0-.2-.2-.2H6.8c-.1,0-.2,0-.2.2v46.4h0Z",
    "M12.6,47.2c0,.1.1.3.3.3h34.3c.1,0,.3-.1.3-.3V12.9c0-.1-.1-.3-.3-.3H12.8c-.1,0-.3.1-.3.3v34.3h0Z",
    "M18.6,41.2c0,.1.1.2.2.2h22.3c.1,0,.2-.1.2-.2v-22.3c0-.1-.1-.2-.2-.2h-22.3c-.1,0-.2.1-.2.2v22.3h0Z",
    "M24.6,35.2c0,.1,0,.2.2.2h10.4c.1,0,.2,0,.2-.2v-10.4c0-.1,0-.2-.2-.2h-10.4c-.1,0-.2,0-.2.2v10.4Z",
    "M29.3,30.1c0-.4.3-.7.7-.7s.7.3.7.7-.3.7-.7.7-.7-.3-.7-.7Z",
  ],
  [
    "M.5,59.2c4.7-.1,8.8-1.1,12.5-3,10.1-5.1,16.5-15,16.5-26.2S23.1,8.8,13,3.7C9.3,1.9,5.2.9.5.8",
    "M59.6.8c-4.7.1-8.8,1.1-12.5,3-10.1,5.1-16.5,15-16.5,26.3s6.4,21.1,16.5,26.2c3.6,1.8,7.8,2.8,12.5,3",
    "M59.9,6.6c-9.8.6-16.8,5.1-21,13.5-1.5,3-2.2,6.3-2.2,9.9,0,3.6.8,6.9,2.3,9.9,4.3,8.4,11.3,12.9,21.1,13.4",
    "M.4,53.3c7.8-.4,13.9-3.5,18.2-9.2,3.2-4.2,4.8-8.9,4.8-14.1,0-5.2-1.6-9.9-4.8-14.1C14.3,10.2,8.2,7.1.4,6.7",
    "M.5,47.3c5.7-.3,10.3-2.6,13.6-7.1,2.3-3.1,3.4-6.4,3.4-10.2,0-3.7-1.1-7.1-3.4-10.2-3.3-4.5-7.8-6.8-13.6-7.1",
    "M59.8,12.6c-6.8.5-11.7,3.5-14.9,9-1.5,2.5-2.2,5.3-2.2,8.3s.7,5.8,2.2,8.3c3.2,5.5,8.2,8.5,14.9,9",
    "M59.6,18.7c-6.2.4-11,5.2-11,11.3,0,6.1,4.8,10.9,11,11.3",
    "M.4,41.3c5.3-.5,8.9-3.2,10.6-8.2.3-.9.5-1.9.5-3.1h0c0-1.2-.1-2.3-.4-3.1-1.7-5-5.2-7.7-10.5-8.2",
    "M.6,35.3c2.7-.3,4.9-2.5,4.9-5.3,0-2.8-2.1-5-4.9-5.3",
    "M59.7,24.6c-2.8.2-5.1,2.5-5.1,5.3,0,2.8,2.2,5.1,5,5.4",
  ],
  [
    "M47.9,25c0,2.3,0,4.1,0,5.3-.2,4.8-1.9,8.8-5.1,12.1-10,10.2-27.1,5.3-30.2-8.5-2.1-9.1,3.2-18.1,12.3-21,1.7-.5,4.7-.8,9.1-.8,5.8,0,15.2,0,26.1,0M53.7,25c0,2.5,0,4.4,0,5.5,0,3.2-.7,6.3-2.1,9.3-3,6.4-7.9,10.7-14.5,12.8-4.9,1.5-9.7,1.5-14.5-.1C6.5,47,1,27.1,12.3,14.3c3.3-3.7,7.4-6.2,12.4-7.4,1.9-.4,5.2-.7,10.1-.6,7.2,0,16.2,0,25.2,0M36.4,25c0,1,0,2.1,0,3.4,0,3-.4,5.3-3,6.9-3.7,2.4-8.3.4-9.5-3.7-.5-1.9-.2-3.7,1.1-5.4,2-2.7,4.4-2.6,8.1-2.6,12.4,0,21.1,0,26.1,0,.2,0,.3.1.3.3,0,3,.2,6,0,8.6-.9,9.5-5.4,16.9-13.4,22.2-12.7,8.4-30.1,5.2-39.3-6.9C-6.7,30.3,3.1,5.1,24.8,1.1c1.8-.3,5.2-.5,10.1-.5,4.2,0,13.3,0,25,0M42.1,25c0,1.2,0,2.8,0,5,0,5-3,9.4-7.7,11.3-7.6,3-16-2.3-16.5-10.5-.2-3.3.8-6.2,2.9-8.6,1.6-1.8,3.5-3.1,5.7-3.7,1.3-.4,3.5-.6,6.5-.6,11.4,0,21,0,27,0",
  ],
  [
    "M17.2,59.4h25.5",
    "M8.9,52.9h42.2",
    "M4.2,46.4h51.4",
    "M1.6,39.8h56.7",
    "M.4,33.3h59.2",
    "M.4,26.8h59.2",
    "M1.5,20.3h56.9",
    "M4.2,13.7h51.5",
    "M8.9,7.2h42.2",
    "M17.3.7h25.4",
  ],
];

interface ServiceCardItem {
  id: string;
  svgIndex: number;
  title: string;
  description: string;
}

const LEFT_CARDS: ServiceCardItem[] = [
  {
    id: "card-L0",
    svgIndex: 0,
    title: "AI-Native Discovery",
    description:
      "Intelligent search and curation helping people discover UAE leisure experiences effortlessly.",
  },
  {
    id: "card-L1",
    svgIndex: 1,
    title: "Yacht & Marine Charters",
    description:
      "Yacht charters, boat experiences and marine leisure discovery across the UAE.",
  },
  {
    id: "card-L2",
    svgIndex: 2,
    title: "Dining & Brunches",
    description:
      "Discover brunch venues and dining experiences across Dubai.",
  },
];

const RIGHT_CARDS: ServiceCardItem[] = [
  {
    id: "card-R0",
    svgIndex: 3,
    title: "Events & Nightlife",
    description:
      "Electronic music events, nightlife venues and event discovery in Dubai and Abu Dhabi.",
  },
  {
    id: "card-R1",
    svgIndex: 4,
    title: "UAE Travel & Lifestyle",
    description:
      "Curated UAE travel guides, lifestyle discovery and regional events.",
  },
  {
    id: "card-R2",
    svgIndex: 5,
    title: "VIP Tables & Bookings",
    description:
      "VIP tables, guestlists and premium nightlife bookings across Dubai.",
  },
];

const DISCIPLINES = ["A.I.", "Discovery", "Booking", "Leisure"];

const getSvcDuration = (mob: boolean) => (mob ? 600 : 800);
const getIntroGap = (mob: boolean) => (mob ? 60 : 150);
const getTotalSequence = (mob: boolean) => 200 + getIntroGap(mob) + getSvcDuration(mob) + 200;
const isMobileVw = () => window.innerWidth < 768;
const randRange = (a: number, b: number) => a + Math.random() * (b - a);
const randInt = (a: number, b: number) => Math.floor(randRange(a, b + 1));

function ServiceCardBox({ data }: { data: ServiceCardItem }) {
  const paths = SERVICE_ICONS[data.svgIndex];
  return (
    <div className="w-full relative">
      <div className="card-inner pointer-events-auto bg-[#000]/60 lg:bg-[#000]/20 border-0 rounded-lg p-10 h-full flex flex-col justify-between overflow-hidden relative backdrop-blur-md min-h-fit md:min-h-79">
        <div className="card-top relative z-10 flex justify-between items-start gap-6">
          <h3 className="text-white m-0 max-w-50">{data.title}</h3>
          <svg
            viewBox="0 0 60 60"
            xmlns="http://www.w3.org/2000/svg"
            className="card-svg-icon shrink-0 w-16 lg:w-25 h-16 lg:h-25"
            aria-hidden="true"
          >
            {paths.map((d, i) => (
              <path
                key={i}
                className="svg-path"
                fill="none"
                stroke="#d8d8d8"
                strokeMiterlimit={10}
                style={{ vectorEffect: "non-scaling-stroke" }}
                d={d}
              />
            ))}
          </svg>
        </div>
        <p className="text-light-font relative z-10 m-0 small max-w-88 md:max-w-78 2xl:max-w-80 4xl:max-w-75 mt-10">
          {data.description}
        </p>
      </div>
    </div>
  );
}

function SoundSync({ soundRef }: { soundRef: MutableRefObject<boolean> }) {
  const { soundEnabled } = useSiteSound();
  useEffect(() => {
    soundRef.current = soundEnabled;
  }, [soundEnabled, soundRef]);
  return null;
}

interface TextParticle {
  el: HTMLSpanElement;
  ox: number;
  oy: number;
  fontSize: number;
  isHero: boolean;
  offX: number;
  offY: number;
  tx: number | null;
  ty: number | null;
  heroScale: number;
  dirX: number;
  dirY: number;
  speed: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  fadeOffset: number;
}

function ServicesShowcase({
  scrollProgressRef,
  embedded = false,
}: {
  scrollProgressRef?: MutableRefObject<number>;
  embedded?: boolean;
}) {
  const transitionReady = useTransitionReady();
  const soundEnabledRef = useRef(false);
  const stoneImgRef = useRef<HTMLImageElement>(null);
  const stoneCanvasRef = useRef<HTMLCanvasElement>(null);
  const stoneCtrlRef = useRef<StoneMonolithController | null>(null);
  const stoneStartRef = useRef(0);
  const desktopVidRef = useRef<HTMLVideoElement>(null);
  const mobileVidRef = useRef<HTMLVideoElement>(null);
  const thunderRef = useRef<HTMLAudioElement>(null);
  const headingRef = useRef<HTMLDivElement>(null);
  const tag1Ref = useRef<HTMLDivElement>(null);
  const tag2Ref = useRef<HTMLDivElement>(null);
  const whiteVeilRef = useRef<HTMLDivElement>(null);
  const copyWrapRef = useRef<HTMLDivElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const stickyStageRef = useRef<HTMLDivElement>(null);
  const stripeRefs = useRef<(HTMLDivElement | null)[]>([]);
  const stripeTlState = useRef<{
    tl: gsap.core.Timeline | null;
    targets: HTMLDivElement[];
  }>({ tl: null, targets: [] });
  const cardMapRef = useRef<Record<string, HTMLDivElement | null>>({});
  const setCardRef = useCallback(
    (id: string) => (el: HTMLDivElement | null) => {
      cardMapRef.current[id] = el;
    },
    []
  );

  const TOTAL_FRAMES = 371;
  const simRef = useRef({
    imgs: Array<HTMLImageElement>(TOTAL_FRAMES),
    loaded: 0,
    preloading: false,
    videoIdx: 0,
    scrollT: 0,
    cardsT: 0,
    particles: [] as TextParticle[],
    prevInZone: false,
    particleContainer: null as HTMLDivElement | null,
    gsapTL: null as gsap.core.Timeline | null,
    cardsTL: null as gsap.core.Timeline | null,
    svgFired: new Set<string>(),
    pairCenterTimes: [] as { lk: string; rk: string; centerTime: number }[],
  });

  const measureChars = useCallback(() => {
    const out: {
      ch: string;
      x: number;
      y: number;
      fontSize: number;
      fontFamily: string;
      fontWeight: string;
      fontStyle: string;
      color: string;
    }[] = [];
    const container = headingRef.current;
    if (!container) return out;

    container.querySelectorAll("[data-line]").forEach((lineEl) => {
      const style = getComputedStyle(lineEl);
      const textNode = lineEl.firstChild;
      if (!textNode || textNode.nodeType !== Node.TEXT_NODE) return;
      const raw = textNode.textContent || "";
      const tt = style.textTransform;
      const cased =
        tt === "uppercase"
          ? raw.toUpperCase()
          : tt === "lowercase"
          ? raw.toLowerCase()
          : tt === "capitalize"
          ? raw.replace(/\S+/g, (w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
          : raw;
      if (cased.length !== raw.length) return;

      const fontSize = parseFloat(style.fontSize);
      const range = document.createRange();
      for (let i = 0; i < raw.length; i++) {
        range.setStart(textNode, i);
        range.setEnd(textNode, i + 1);
        const rect = range.getBoundingClientRect();
        if (rect.width !== 0 || rect.height !== 0) {
          out.push({
            ch: cased[i],
            x: rect.left + rect.width / 2,
            y: rect.top + rect.height / 2,
            fontSize,
            fontFamily: style.fontFamily,
            fontWeight: style.fontWeight,
            fontStyle: style.fontStyle,
            color: style.color,
          });
        }
      }
    });
    return out;
  }, []);

  const spawnParticles = useCallback(() => {
    const sim = simRef.current;
    if (sim.gsapTL) {
      sim.gsapTL.kill();
      sim.gsapTL = null;
    }
    if (sim.particleContainer) {
      sim.particleContainer.remove();
      sim.particleContainer = null;
    }
    sim.particles = [];

    const overlay = document.createElement("div");
    overlay.style.cssText =
      "position:fixed;inset:0;pointer-events:none;z-index:999;overflow:visible;isolation:isolate;mix-blend-mode:difference;";
    document.body.appendChild(overlay);
    sim.particleContainer = overlay;

    const chars = measureChars();
    const maxDim = Math.max(window.innerWidth, window.innerHeight);
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const heroCount = randInt(2, 3);
    const heroSet = new Set<number>();
    while (heroSet.size < Math.min(heroCount, chars.length)) {
      heroSet.add(randInt(0, chars.length - 1));
    }

    chars.forEach((c, idx) => {
      const isHero = heroSet.has(idx);
      const span = document.createElement("span");
      span.textContent = c.ch;
      span.style.cssText = `position:absolute;top:0;left:0;font-family:${c.fontFamily};font-style:${c.fontStyle};font-weight:${c.fontWeight};font-size:${c.fontSize}px;color:${c.color};font-synthesis:none;transform-origin:center center;will-change:transform,opacity;white-space:nowrap;line-height:1;-webkit-font-smoothing:antialiased;`;
      overlay.appendChild(span);

      const rect = span.getBoundingClientRect();
      const offX = -(rect.width / 2);
      const offY = -(rect.height / 2);
      gsap.set(span, { x: c.x + offX, y: c.y + offY, opacity: 1 });

      const ang = randRange(-Math.PI, Math.PI);
      sim.particles.push({
        el: span,
        ox: c.x,
        oy: c.y,
        fontSize: c.fontSize,
        isHero,
        offX,
        offY,
        tx: isHero ? vw / 2 + randRange(-0.15 * vw, 0.15 * vw) : null,
        ty: isHero ? vh / 2 + randRange(-0.15 * vh, 0.15 * vh) : null,
        heroScale: isHero ? randRange(6, 10) : 1,
        dirX: Math.cos(ang),
        dirY: Math.sin(ang) * randRange(-1, 0.18),
        speed: isHero ? randRange(0.05, 0.15) * maxDim : randRange(0.4, 0.9) * maxDim,
        rotX: randRange(-360, 360),
        rotY: randRange(-360, 360),
        rotZ: isHero ? randRange(-15, 15) : randRange(-180, 180),
        fadeOffset: randRange(0, 0.3),
      });
    });

    const tl = gsap.timeline({ paused: true });
    tl.to(
      { _p: 0 },
      {
        _p: 1,
        duration: 1,
        ease: "none",
        onUpdate() {
          const p = this.progress();
          sim.particles.forEach((pt) => {
            const x = pt.isHero
              ? pt.ox + ((pt.tx ?? 0) - pt.ox) * p
              : pt.ox + pt.dirX * pt.speed * p;
            const y = pt.isHero
              ? pt.oy + ((pt.ty ?? 0) - pt.oy) * p
              : pt.oy + pt.dirY * pt.speed * p;
            const opacity = pt.isHero
              ? p < 0.15
                ? p / 0.15
                : p > 0.7
                ? 1 - (p - 0.7) / 0.3
                : 1
              : p < pt.fadeOffset + 0.3
              ? 1
              : Math.max(0, 1 - (p - pt.fadeOffset - 0.3) / 0.35);
            const fs = pt.isHero
              ? pt.fontSize * (1 + (pt.heroScale - 1) * Math.min(1, p / 0.5))
              : pt.fontSize;
            const sx = Math.cos((pt.rotY * p * Math.PI) / 180);
            const sy = pt.isHero ? 1 : Math.cos((pt.rotX * p * Math.PI) / 180);
            const rot = pt.rotZ * p;

            gsap.set(pt.el, {
              x: x + pt.offX,
              y: y + pt.offY,
              fontSize: fs,
              rotation: rot,
              scaleX: sx,
              scaleY: sy,
              opacity: Math.max(0, opacity),
            });
          });
        },
      }
    );
    sim.gsapTL = tl;
  }, [measureChars]);

  const clearParticles = useCallback(() => {
    const sim = simRef.current;
    if (sim.gsapTL) {
      sim.gsapTL.kill();
      sim.gsapTL = null;
    }
    if (sim.particleContainer) {
      sim.particleContainer.remove();
      sim.particleContainer = null;
    }
    sim.particles = [];
  }, []);

  const buildCardsTL = useCallback(() => {
    const sim = simRef.current;
    sim.cardsTL?.kill();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const compact = vw < 768;
    const tablet = vw >= 768 && vw < 1512;
    const pad = compact ? 24 : 40;
    const cw = compact ? vw - 2 * pad : tablet ? Math.round(0.42 * vw) : Math.round(0.28 * vw);
    const ch = compact ? Math.round(0.55 * cw) : Math.round(0.32 * vh);

    const els = Object.values(cardMapRef.current).filter(Boolean) as HTMLDivElement[];
    els.forEach((el) => {
      el.style.width = `${cw}px`;
      el.style.height = `${ch}px`;
    });
    gsap.set(els, { opacity: 0, x: 0, y: 0 });

    const tl = gsap.timeline({ paused: true });
    if (compact) {
      const order = ["card-L0", "card-R0", "card-L1", "card-R1", "card-L2", "card-R2"];
      sim.svgFired = new Set();
      sim.pairCenterTimes = order.map((id, i) => ({
        lk: id,
        rk: "",
        centerTime: 0.12 * i + 0.09,
      }));
      order.forEach((id, idx) => {
        const el = cardMapRef.current[id];
        if (!el) return;
        const frames = [];
        for (let s = 0; s <= 12; s++) {
          const t = s / 12;
          const x = (vw - cw) / 2;
          const y = vh + t * (-ch - vh);
          const opacity = t < 0.15 ? t / 0.15 : t > 0.85 ? 1 - (t - 0.85) / 0.15 : 1;
          frames.push({ x, y, opacity });
        }
        tl.to(el, { keyframes: frames, duration: 0.3, ease: "none" }, 0.12 * idx);
        const paths = el.querySelectorAll(".svg-path");
        if (paths.length) gsap.set(paths, { drawSVG: "0%" });
      });
    } else {
      const pairs: [string, string][] = [
        ["card-L0", "card-R0"],
        ["card-L1", "card-R1"],
        ["card-L2", "card-R2"],
      ];
      sim.svgFired = new Set();
      sim.pairCenterTimes = pairs.map(([lk, rk], i) => ({
        lk,
        rk,
        centerTime: 0.2 * i + 0.135,
      }));
      pairs.forEach(([lk, rk], idx) => {
        const at = 0.2 * idx;
        const left = cardMapRef.current[lk];
        const right = cardMapRef.current[rk];
        if (!left || !right) return;
        const lf = [];
        const rf = [];
        for (let s = 0; s <= 12; s++) {
          const t = s / 12;
          const arc = t <= 0.5 ? Math.sin(t * Math.PI) : 1;
          const lStartX = -(0.7 * cw);
          const lEndX = tablet ? pad : 0.1 * vw;
          const rStartX = vw - 0.3 * cw;
          const rEndX = tablet ? vw - pad - cw : 0.9 * vw - cw;
          const opacity = t < 0.15 ? t / 0.15 : t > 0.85 ? 1 - (t - 0.85) / 0.15 : 1;
          lf.push({ x: lStartX + arc * (lEndX - lStartX), y: vh + t * (-ch - vh), opacity });
          rf.push({ x: rStartX + arc * (rEndX - rStartX), y: -ch + t * (vh + ch), opacity });
        }
        tl.to(left, { keyframes: lf, duration: 0.45, ease: "none" }, at);
        tl.to(right, { keyframes: rf, duration: 0.45, ease: "none" }, at);
        const lp = left.querySelectorAll(".svg-path");
        const rp = right.querySelectorAll(".svg-path");
        if (lp.length) gsap.set(lp, { drawSVG: "0%" });
        if (rp.length) gsap.set(rp, { drawSVG: "0%" });
      });
    }

    sim.cardsTL = tl;
  }, []);

  const updateCards = useCallback(
    (progress: number) => {
      const sim = simRef.current;
      if (!sim.cardsTL) buildCardsTL();
      const els = Object.values(cardMapRef.current).filter(Boolean) as HTMLDivElement[];
      if (progress < 0.56) {
        gsap.set(els, { opacity: 0, x: 0, y: 0 });
        return;
      }
      const p = Math.min(1, (progress - 0.56) / 0.44);
      sim.cardsTL?.progress(p);
      const t = sim.cardsTL?.time() ?? 0;
      sim.pairCenterTimes.forEach(({ lk, rk, centerTime }) => {
        if (!sim.svgFired.has(lk) && t >= centerTime) {
          sim.svgFired.add(lk);
          const lEl = cardMapRef.current[lk];
          const rEl = cardMapRef.current[rk];
          if (lEl) {
            const pths = lEl.querySelectorAll(".svg-path");
            if (pths.length) {
              gsap.fromTo(
                pths,
                { drawSVG: "0%" },
                { drawSVG: "100%", duration: 1.5, ease: "none", stagger: 0.04 }
              );
            }
          }
          if (rEl) {
            const pths = rEl.querySelectorAll(".svg-path");
            if (pths.length) {
              gsap.fromTo(
                pths,
                { drawSVG: "0%" },
                { drawSVG: "100%", duration: 1.5, ease: "none", stagger: 0.04 }
              );
            }
          }
        }
      });
    },
    [buildCardsTL]
  );

  const showFrame = useCallback((idx: number) => {
    const imgEl = stoneImgRef.current;
    if (!imgEl) return;
    const sim = simRef.current;
    const frame = sim.imgs[Math.round(idx)];
    if (frame && frame.complete && frame.naturalWidth > 0) {
      if (imgEl.style.display !== "block") imgEl.style.display = "block";
      if (imgEl.src !== frame.src) imgEl.src = frame.src;
    } else if (imgEl.style.display !== "none") {
      imgEl.style.display = "none";
    }
  }, []);

  const layoutStoneFrame = useCallback(() => {
    const imgEl = stoneImgRef.current;
    if (!imgEl) return;
    const isPhone = window.matchMedia("(max-width: 677px)").matches;
    const isSmall = window.matchMedia("(max-width: 767px)").matches;
    const isTablet = window.matchMedia("(min-width: 768px) and (max-width: 1023px)").matches;
    let w: number;
    let h: number;
    if (isPhone || isSmall) {
      w = 999;
      h = 594;
    } else if (isTablet) {
      h = Math.round(0.75 * Math.round(window.visualViewport?.height ?? window.innerHeight));
      w = Math.round((16 / 9) * h);
    } else {
      h = Math.round(window.visualViewport?.height ?? window.innerHeight);
      w = Math.round((16 / 9) * h);
    }
    imgEl.style.width = `${w}px`;
    imgEl.style.height = `${h}px`;
    simRef.current.cardsTL = null;
    showFrame(simRef.current.videoIdx);
  }, [showFrame]);

  const setHeadingVisible = useCallback((visible: boolean) => {
    if (!headingRef.current) return;
    headingRef.current.style.transition = "none";
    headingRef.current.style.opacity = visible ? "1" : "0";
  }, []);

  const preloadFrames = useCallback(() => {
    const sim = simRef.current;
    if (sim.preloading || sim.loaded > 0) return;
    sim.preloading = true;
    sim.loaded = TOTAL_FRAMES;
    showFrame(0);
  }, [showFrame]);

  useGSAP(
    () => {
      if (!transitionReady) return;
      const sim = simRef.current;
      layoutStoneFrame();
      stoneStartRef.current = performance.now();
      const stageEl = stickyStageRef.current;
      if (stoneCanvasRef.current && stageEl && !stoneCtrlRef.current) {
        try {
          stoneCtrlRef.current = createStoneMonolithScene(
            stoneCanvasRef.current,
            stageEl.clientWidth || window.innerWidth,
            stageEl.clientHeight || window.innerHeight
          );
        } catch {
          stoneCtrlRef.current = null;
        }
      }
      (typeof requestIdleCallback !== "undefined"
        ? requestIdleCallback
        : (fn: () => void) => setTimeout(fn, 200))(() => preloadFrames());
      buildCardsTL();

      const els = Object.values(cardMapRef.current).filter(Boolean);
      if (els.length) gsap.set(els, { opacity: 0, x: 0, y: 0 });

      const onResize = () => {
        layoutStoneFrame();
        const stEl = stickyStageRef.current;
        if (stEl) {
          stoneCtrlRef.current?.resize(
            stEl.clientWidth || window.innerWidth,
            stEl.clientHeight || window.innerHeight
          );
        }
      };
      window.addEventListener("resize", onResize);

      const manager = getCanvasManager();
      const taskId = manager.register(() => {
        if (!sim.loaded) return;
        if (scrollProgressRef) {
          const p = scrollProgressRef.current;
          const mob = isMobileVw();
          const gap = getIntroGap(mob);
          const tot = getTotalSequence(mob);
          const sStart = (200 + gap) / tot;
          const sEnd = (200 + gap + getSvcDuration(mob)) / tot;
          sim.scrollT = p < sStart ? 0 : p > sEnd ? 1 : (p - sStart) / (sEnd - sStart);

          const stripeProg = Math.max(0, Math.min(1, (p - sEnd) / (1 - sEnd)));
          const stripes = stripeRefs.current.filter(Boolean) as HTMLDivElement[];
          if (stripes.length > 0) {
            const st = stripeTlState.current;
            if (
              !st.tl ||
              st.targets.length !== stripes.length ||
              st.targets.some((el, i) => el !== stripes[i]) ||
              stripes.some((el) => !el.isConnected)
            ) {
              st.tl?.kill();
              const isMob = window.innerWidth <= 768;
              const stl = gsap.timeline({ paused: true, defaults: { ease: "none" } });
              stl.addLabel("stripes_start");
              for (let i = 0; i < stripes.length; i++) {
                const at = (0.3 * (stripes.length - 1 - i)) / (stripes.length - 1 || 1);
                stl.to(
                  stripes[i],
                  { scaleY: 1, duration: 0.3, ease: "none" },
                  `stripes_start+=${at}`
                );
              }
              const testimonials = document.getElementById("testimonials");
              if (testimonials) {
                gsap.set(testimonials, {
                  marginTop: "-100dvh",
                  willChange: "transform",
                  force3D: true,
                });
              }
              stl.to(
                testimonials,
                { yPercent: 0, ease: "none" },
                isMob ? "stripes_start-=0.16" : "stripes_start-=0.4"
              );
              stl.to({}, { duration: 0.1 });
              st.tl = stl;
              st.targets = stripes;
            }
            st.tl.progress(stripeProg);
          }

          const sT = sim.scrollT;
          if (whiteVeilRef.current) {
            whiteVeilRef.current.style.opacity = String(
              sT <= 0 ? 1 : sT >= 0.12 ? 0 : 1 - sT / 0.12
            );
          }
          sim.cardsT += (sT - sim.cardsT) * 0.08;

          if (copyWrapRef.current) {
            copyWrapRef.current.style.mixBlendMode = "difference";
            const t = gsap.utils.clamp(0, 1, (sT - 0.01) / 0.12);
            const col = gsap.utils.interpolate("rgba(216,216,216,1)", "rgba(255,255,255,1)", t);
            copyWrapRef.current
              .querySelectorAll<HTMLElement>("[data-services-copy], [data-services-copy] *")
              .forEach((node) => node.style.setProperty("color", col, "important"));

            if (tag1Ref.current && tag2Ref.current) {
              tag1Ref.current.style.opacity = String(gsap.utils.clamp(0, 1, 1 - (t - 0.3) / 0.2));
              tag2Ref.current.style.opacity = String(gsap.utils.clamp(0, 1, (t - 0.5) / 0.2));
              const c1 = tag1Ref.current.querySelectorAll<HTMLElement>(".chars");
              const c2 = tag2Ref.current.querySelectorAll<HTMLElement>(".chars");
              c1.forEach((ch, idx) => {
                const start = (idx / c1.length) * 0.3;
                const a = gsap.utils.clamp(0, 1, (t - start) / 0.2);
                ch.style.opacity = String(1 - a);
                ch.style.filter = `blur(${12 * a}px)`;
              });
              c2.forEach((ch, idx) => {
                const start = 0.5 + (idx / c2.length) * 0.3;
                const a = gsap.utils.clamp(0, 1, (t - start) / 0.2);
                ch.style.opacity = String(a);
                ch.style.filter = `blur(${(1 - a) * 12}px)`;
              });
            }
          }

          if (stoneImgRef.current) {
            stoneImgRef.current.style.opacity = String(gsap.utils.clamp(0, 1, sT / 0.08));
          }
          if (stoneCanvasRef.current) {
            stoneCanvasRef.current.style.opacity = String(gsap.utils.clamp(0, 1, sT / 0.08));
          }
          stoneCtrlRef.current?.update(sim.scrollT, (performance.now() - stoneStartRef.current) / 1000);

          const activeVid =
            window.innerWidth >= 768 ? desktopVidRef.current : mobileVidRef.current;
          const inactiveVid =
            window.innerWidth >= 768 ? mobileVidRef.current : desktopVidRef.current;
          if (activeVid) {
            activeVid.style.opacity = String(0.5 * gsap.utils.clamp(0, 1, (sT - 0.04) / 0.08));
            if (sT >= 0.04 && activeVid.paused && !activeVid.dataset.playPending) {
              activeVid.dataset.playPending = "1";
              activeVid
                .play()
                .then(() => {
                  delete activeVid.dataset.playPending;
                })
                .catch(() => {});
            } else if (sT < 0.04) {
              delete activeVid.dataset.playPending;
              if (!activeVid.paused) activeVid.pause();
            }
          }
          if (inactiveVid) {
            inactiveVid.style.opacity = "0";
            if (!inactiveVid.paused) inactiveVid.pause();
          }

          if (thunderRef.current) {
            const playThunder = soundEnabledRef.current && sT >= 0.04 && p < 0.95;
            if (playThunder && thunderRef.current.paused) {
              thunderRef.current.play().catch(() => {});
            } else if (!playThunder && !thunderRef.current.paused) {
              thunderRef.current.pause();
            }
            if (playThunder) {
              const fadeIn = gsap.utils.clamp(0, 1, (sT - 0.04) / 0.16);
              const fadeOut = 1 - gsap.utils.clamp(0, 1, (p - 0.85) / 0.1);
              thunderRef.current.volume = fadeIn * fadeOut;
            }
          }
        }

        const targetFrame = 370 * sim.scrollT;
        sim.videoIdx += (targetFrame - sim.videoIdx) * 0.12;
        const inZone = sim.scrollT >= 0.35 && sim.scrollT <= 0.53;
        const pastZone = sim.scrollT > 0.53;
        const zoneProg = inZone ? (sim.scrollT - 0.35) / 0.18 : 0;

        if (inZone && !sim.prevInZone) spawnParticles();
        if (!inZone && sim.prevInZone) clearParticles();
        sim.prevInZone = inZone;

        showFrame(sim.videoIdx);
        if (inZone && sim.gsapTL) {
          sim.gsapTL.progress(zoneProg);
          setHeadingVisible(false);
        } else if (pastZone) {
          setHeadingVisible(false);
        } else {
          setHeadingVisible(true);
        }

        updateCards(sim.cardsT);
      }, false);

      const io = new IntersectionObserver(
        ([entry]) => {
          const on = entry.isIntersecting;
          manager.setActive(taskId, on);
          if (on) {
            if (scrollProgressRef) preloadFrames();
          } else {
            if (desktopVidRef.current && !desktopVidRef.current.paused) desktopVidRef.current.pause();
            if (mobileVidRef.current && !mobileVidRef.current.paused) mobileVidRef.current.pause();
            if (thunderRef.current && !thunderRef.current.paused) thunderRef.current.pause();
          }
        },
        { root: null, threshold: 0, rootMargin: "128px 0px" }
      );
      if (stickyStageRef.current) io.observe(stickyStageRef.current);

      return () => {
        manager.unregister(taskId);
        io.disconnect();
        window.removeEventListener("resize", onResize);
        stoneCtrlRef.current?.dispose();
        stoneCtrlRef.current = null;
        clearParticles();
        sim.cardsTL?.kill();
        if (stripeTlState.current.tl) {
          stripeTlState.current.tl.kill();
          stripeTlState.current.tl = null;
          stripeTlState.current.targets = [];
        }
      };
    },
    [
      layoutStoneFrame,
      preloadFrames,
      showFrame,
      spawnParticles,
      clearParticles,
      setHeadingVisible,
      updateCards,
      buildCardsTL,
      scrollProgressRef,
      embedded,
      transitionReady,
    ]
  );

  return (
    <section
      ref={sectionRef}
      id="trionn-services"
      className={`relative min-h-dvh ${embedded ? "h-full min-h-0 w-full" : ""}`}
    >
      <SoundSync soundRef={soundEnabledRef} />
      <div
        ref={stickyStageRef}
        className={`relative w-full overflow-hidden bg-[#000] ${
          embedded ? "h-full min-h-dvh" : "h-dvh min-h-dvh"
        }`}
      >
        <div
          ref={whiteVeilRef}
          className="pointer-events-none absolute inset-0 z-25 bg-white"
          style={{ opacity: Number(embedded) }}
          aria-hidden={true}
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          ref={stoneImgRef}
          id="c"
          alt=""
          aria-hidden={true}
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 block max-[677px]:w-full max-[677px]:h-full md:h-dvh md:w-auto max-w-none object-contain"
          style={{ opacity: Number(!embedded), display: "none" }}
          onError={(e) => {
            e.currentTarget.style.display = "none";
          }}
        />
        <canvas
          ref={stoneCanvasRef}
          id="stone-3d-canvas"
          aria-hidden={true}
          className="pointer-events-none absolute inset-0 w-full h-full z-2"
          style={{ opacity: Number(!embedded) }}
        />
        <video
          ref={desktopVidRef}
          src="/video/homepage-services-video.mp4"
          muted
          loop
          playsInline
          preload="auto"
          className="pointer-events-none object-cover z-1 mix-blend-screen absolute inset-0 h-full w-full min-h-full min-w-full hidden md:block"
          style={{
            opacity: 0,
            transform: "rotate(180deg) translateZ(0)",
            willChange: "opacity",
          }}
        />
        <video
          ref={mobileVidRef}
          src="/video/homepage-services-video_m.mp4"
          muted
          loop
          playsInline
          preload="auto"
          className="pointer-events-none object-cover z-1 mix-blend-screen absolute inset-0 h-full w-full min-h-full min-w-full md:hidden"
          style={{
            opacity: 0,
            transform: "rotate(180deg) translateZ(0)",
            willChange: "opacity",
          }}
        />
        <audio
          ref={thunderRef}
          src="/audio/thunder.mp3"
          loop
          preload="auto"
          onTimeUpdate={(e) => {
            if (e.currentTarget.currentTime >= 14) e.currentTarget.currentTime = 0;
          }}
        />

        <div
          className="absolute inset-0 pointer-events-none overflow-hidden z-2 max-md:z-40"
          style={{ perspective: "93.75rem" }}
        >
          {LEFT_CARDS.map((card) => (
            <div
              key={card.id}
              ref={setCardRef(card.id)}
              className="svc-card z-10 absolute top-0 left-0 will-change-[transform,opacity] transform-3d lg:p-6"
            >
              <ServiceCardBox data={card} />
            </div>
          ))}
          {RIGHT_CARDS.map((card) => (
            <div
              key={card.id}
              ref={setCardRef(card.id)}
              className="svc-card absolute z-10 top-0 left-0 will-change-[transform,opacity] transform-3d lg:p-6"
            >
              <ServiceCardBox data={card} />
            </div>
          ))}
        </div>

        <div
          ref={copyWrapRef}
          className="tr__container relative flex h-full flex-col items-center justify-between pt-40 lg:pt-30 pb-20 z-30"
        >
          <div data-services-copy="true" className="relative z-20 block">
            <BlurTextReveal
              as="span"
              text="OUR PLATFORMS"
              animationType="chars"
              stagger={0.05}
              className={`title text-center relative z-20 block transition-colors duration-500 ${
                embedded ? "" : "text-light-font"
              }`}
            />
          </div>

          <div
            ref={headingRef}
            className="relative z-20 my-20 flex w-full items-center justify-center pointer-events-none"
          >
            <div className="text-center">
              {DISCIPLINES.map((label, idx) => (
                <div
                  key={idx}
                  data-line="true"
                  data-services-copy="true"
                  className={`block mrquee-text uppercase transition-colors duration-500 ${
                    embedded ? "" : "text-light-font"
                  }`}
                >
                  {label}
                </div>
              ))}
            </div>
          </div>

          <div className="relative z-20 flex flex-col gap-10 md:flex-row w-full justify-center lg:justify-between">
            <div className="hidden w-1/3 lg:block" />
            <div
              data-services-copy="true"
              className="w-full lg:text-center md:w-1/2 lg:w-1/3 relative min-h-10"
            >
              <div
                ref={tag1Ref}
                className="absolute inset-0 flex items-center justify-center md:justify-start lg:justify-center"
                style={{ opacity: 1 }}
              >
                <BlurTextReveal
                  as="span"
                  text="✦ AI-native discovery and booking for UAE leisure."
                  animationType="chars"
                  stagger={0.05}
                  className={`title relative z-20 block ${
                    embedded ? "" : "text-light-font"
                  }`}
                />
              </div>
              <div
                ref={tag2Ref}
                className="absolute inset-0 flex items-center justify-center md:justify-start lg:justify-center"
                style={{ opacity: 0 }}
              >
                <BlurTextReveal
                  as="span"
                  html="✦ Product-focused technology built by WaltX Limited."
                  animationType="chars"
                  stagger={0.05}
                  className={`title relative z-20 block ${
                    embedded ? "" : "text-light-font"
                  }`}
                />
              </div>
            </div>
            <div className="flex w-full justify-center md:justify-end md:w-1/2 lg:w-1/3">
              <WordShiftButton
                text="explore capabilities"
                href="/services"
                customClass="relative z-20"
                styleVars={{ buttonWrapperColor: "#D8D8D8" }}
              />
            </div>
          </div>
        </div>

        <div className="absolute inset-0 pointer-events-none flex flex-col w-full h-full z-30 max-md:z-50">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              data-stripe-id={`svc-stripe-${i}`}
              ref={(el) => {
                if (el) stripeRefs.current[i] = el;
              }}
              style={{
                flex: 1,
                width: "100%",
                marginTop: i > 0 ? "-0.5px" : undefined,
                paddingBottom: "0.5px",
                backgroundColor: "#fff",
                transform: "scaleY(0)",
                transformOrigin: "bottom",
                willChange: "transform",
              }}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

export function WorkServicesSequence() {
  const rootRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const workWrapRef = useRef<HTMLDivElement>(null);
  const servicesWrapRef = useRef<HTMLDivElement>(null);
  const servicesProgRef = useRef(0);
  const workHandleRef = useRef<WorkHandle | null>(null);
  const transitionReady = useTransitionReady();

  useGSAP(
    () => {
      if (!transitionReady) return;
      const root = rootRef.current;
      const track = trackRef.current;
      const workWrap = workWrapRef.current;
      const servicesWrap = servicesWrapRef.current;
      if (!root || !track || !servicesWrap || !workWrap) return;

      if (isMobileVw()) {
        gsap.set([track, workWrap], { clearProps: "transform" });
        gsap.set(servicesWrap, { clearProps: "transform", autoAlpha: 1 });
        root.querySelectorAll(".js-work-card-inner").forEach((el) => gsap.set(el, { y: 0, opacity: 1 }));
        root.querySelectorAll(".js-card-line").forEach((el) => gsap.set(el, { scaleY: 1 }));
        root.querySelectorAll(".js-card-line-horizontal").forEach((el) => gsap.set(el, { scaleX: 1 }));
        requestAnimationFrame(() => {
          const count = root.querySelectorAll(".js-work-card").length;
          for (let i = 0; i < count; i++) workHandleRef.current?.playPanel(i);
        });

        const totalMob = 100 + (getSvcDuration(true) + 100);
        const splitP = 100 / totalMob;
        const fullSeq = getTotalSequence(true);
        const startRatio = (200 + getIntroGap(true)) / fullSeq;
        gsap.set(servicesWrap, { marginTop: "-100vh", zIndex: 1 });

        const st = ScrollTrigger.create({
          trigger: servicesWrap,
          start: "top top",
          end: `+=${totalMob}%`,
          pin: true,
          pinSpacing: true,
          anticipatePin: 1,
          onUpdate: (self) => {
            servicesProgRef.current =
              startRatio +
              (splitP >= 1 ? 0 : Math.max(0, (self.progress - splitP) / (1 - splitP))) *
                (1 - startRatio);
          },
        });
        return () => {
          st.kill();
          gsap.set(workWrap, { clearProps: "y,zIndex,backgroundColor" });
          gsap.set(servicesWrap, { clearProps: "marginTop,zIndex" });
        };
      }

      const linesFired = new Set<number>();
      const panelsFired = new Set<number>();
      const state = { p: 0 };

      const updateDesktop = () => {
        const p = state.p;
        servicesProgRef.current = p;
        gsap.set(servicesWrap, { autoAlpha: Number(p >= 0.15) });

        const maxScrollX = Math.max(0, track.scrollWidth - workWrap.clientWidth);
        const vw = window.innerWidth;
        const totSeq = getTotalSequence(false);
        const gap = getIntroGap(false);
        const p1 = 200 / totSeq;
        const p2 = (200 + gap) / totSeq;

        const workP = p <= 0 ? 0 : p >= p1 ? 1 : p / p1;
        const slideP = p <= p1 ? 0 : p >= p2 ? 1 : (p - p1) / (p2 - p1);

        const scrollX = workP * maxScrollX;
        gsap.to(track, { x: -scrollX, y: 0 });
        gsap.to(servicesWrap, { xPercent: 0, yPercent: 0 });
        gsap.to(workWrap, { x: -vw * slideP, y: 0 });

        const cards = root.querySelectorAll<HTMLElement>(".js-work-card");
        const startX = 0.5 * vw;
        const stepW = 0.5 * vw;

        cards.forEach((card, idx) => {
          const inner = card.querySelector(".js-work-card-inner");
          const lines = card.querySelectorAll(".js-card-line");
          if (inner) {
            const normX = (startX + idx * stepW + stepW / 2 - scrollX) / vw;
            const yOff =
              normX > 1.2
                ? 550
                : normX > 0.5
                ? 550 * (1 - (1 - Math.pow(1 - (1.2 - normX) / 0.7, 3)))
                : 0;
            gsap.set(inner, { y: yOff, force3D: true });
            if (normX < 1.05 && !panelsFired.has(idx)) {
              panelsFired.add(idx);
              workHandleRef.current?.playPanel(idx);
            }
            if (normX < 1 && !linesFired.has(idx)) {
              linesFired.add(idx);
              const hLines = card.querySelectorAll(".js-card-line-horizontal");
              if (lines.length) {
                gsap.to(lines, {
                  scaleY: 1,
                  duration: 1.2,
                  ease: "power2.out",
                  delay: 0.1 * idx,
                });
              }
              if (hLines.length) {
                gsap.to(hLines, {
                  scaleX: 1,
                  duration: 1.2,
                  ease: "power2.out",
                  delay: 0.1 * idx,
                });
              }
            }
          }
        });
      };

      const isMobInit = window.innerWidth < 768;
      root.querySelectorAll(".js-work-card").forEach((card) => {
        const inner = card.querySelector(".js-work-card-inner");
        if (inner) gsap.set(inner, { y: 550 * Number(!isMobInit), opacity: 1, force3D: true });
      });
      root.querySelectorAll(".js-card-line").forEach((ln) => {
        gsap.set(ln, { scaleY: 0, transformOrigin: "top", force3D: true });
      });
      gsap.set(servicesWrap, { xPercent: 0, autoAlpha: 0 });

      const st = ScrollTrigger.create({
        trigger: root,
        start: "top top",
        end: `+=${getTotalSequence(isMobileVw())}%`,
        pin: true,
        pinSpacing: true,
        anticipatePin: 1,
        onUpdate: (self) => {
          state.p = self.progress;
          updateDesktop();
        },
      });
      updateDesktop();

      const refresh = () => st.refresh();
      const raf1 = requestAnimationFrame(refresh);
      const onLoad = () => {
        refresh();
        requestAnimationFrame(refresh);
      };
      if (document.readyState === "complete") {
        requestAnimationFrame(refresh);
      } else {
        window.addEventListener("load", onLoad, { once: true });
      }
      let raf2 = 0;
      const ro = new ResizeObserver(() => {
        cancelAnimationFrame(raf2);
        raf2 = requestAnimationFrame(refresh);
      });
      ro.observe(document.body);

      return () => {
        cancelAnimationFrame(raf1);
        cancelAnimationFrame(raf2);
        window.removeEventListener("load", onLoad);
        ro.disconnect();
        st.kill();
      };
    },
    { scope: rootRef, dependencies: [transitionReady] }
  );

  return (
    <div
      ref={rootRef}
      id="work-section"
      className="relative w-full min-h-screen bg-white max-md:overflow-visible md:min-h-dvh md:h-dvh md:overflow-hidden"
    >
      <div
        ref={workWrapRef}
        className="relative md:absolute md:inset-0 z-2 min-h-dvh overflow-visible pointer-events-none will-change-transform"
      >
        <WorkSection trackRef={trackRef} workHandleRef={workHandleRef} />
      </div>
      <div
        ref={servicesWrapRef}
        className="relative md:absolute md:inset-0 z-1 will-change-transform min-h-dvh"
      >
        <ServicesShowcase scrollProgressRef={servicesProgRef} embedded={true} />
      </div>
    </div>
  );
}

export default WorkServicesSequence;
