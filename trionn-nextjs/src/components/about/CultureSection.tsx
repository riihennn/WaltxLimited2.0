"use client";

import { useEffect, useRef } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import BlurTextReveal from "@/components/common/BlurTextReveal";
import ContactCTA from "@/components/common/ContactCTA";
import FadeInOnScroll from "@/components/common/FadeInOnScroll";
import LinePlusBlock from "@/components/common/LinePlusBlock";
import { useSiteSound } from "@/context/SiteSoundContext";
import { getCanvasManager } from "@/lib/canvasManager";
import { cancelRoboticSpeech, speakRobotic } from "@/lib/roboticSpeech";
import { useTransitionReady } from "@/lib/transitionEvents";

gsap.registerPlugin(ScrollTrigger);

interface TeamMember {
  name: string;
  file: string;
  role: string;
}

const TEAM_MEMBERS: TeamMember[] = [
  { name: "WALTX ECOSYSTEM", file: "prabhat", role: "Masdar City, UAE" },
  { name: "AI DISCOVERY", file: "gaurav", role: "Platform Systems" },
  { name: "MARINE LEISURE", file: "rushi", role: "Yacht Guide UAE" },
  { name: "DINING GUIDES", file: "dhruv", role: "Dubai Brunches" },
  { name: "EVENT DISCOVERY", file: "sandip", role: "Rave Dubai" },
  { name: "TRAVEL & LIFESTYLE", file: "hardik", role: "Habibi Guide" },
  { name: "NIGHTLIFE GUIDES", file: "viral", role: "Abu Dhabi Nightlife" },
  { name: "VIP BOOKINGS", file: "umang", role: "Dubai VIP Booking" },
  { name: "WEB PORTALS", file: "rahul", role: "Platform Engineering" },
  { name: "SEARCH & DATA", file: "bhagirath", role: "AI Architecture" },
  { name: "EXPERIENCE UX", file: "ayaz", role: "Product Design" },
  { name: "DIGITAL MEDIA", file: "dhaval", role: "Content Systems" },
  { name: "PARTNER FLOWS", file: "vaishnavi", role: "Booking Access" },
  { name: "UAE OPERATIONS", file: "nilesh", role: "Masdar City Hub" },
];

function TeamScanner() {
  const { soundEnabled } = useSiteSound();
  const transitionReady = useTransitionReady();
  const soundRef = useRef(soundEnabled);
  const stripeRefs = useRef<(HTMLDivElement | null)[]>([]);
  const outerWrapRef = useRef<HTMLDivElement>(null);
  const suspendedRef = useRef(false);
  const registeredRef = useRef<{
    manager: ReturnType<typeof getCanvasManager>;
    ids: number[];
  } | null>(null);

  useEffect(() => {
    soundRef.current = soundEnabled;
    if (!soundEnabled) cancelRoboticSpeech();
  }, [soundEnabled]);

  const pinRootRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const vignetteRef = useRef<HTMLDivElement>(null);
  const crtRef = useRef<HTMLDivElement>(null);
  const centerFrameRef = useRef<HTMLDivElement>(null);
  const frameOuterRef = useRef<HTMLDivElement>(null);
  const frameInnerRef = useRef<HTMLDivElement>(null);
  const arcCanvasRef = useRef<HTMLCanvasElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);
  const previewImgRef = useRef<HTMLImageElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const scanOverlayRef = useRef<HTMLDivElement>(null);
  const scanLineRef = useRef<HTMLDivElement>(null);
  const detectionRef = useRef<HTMLDivElement>(null);
  const idLabelRef = useRef<HTMLDivElement>(null);
  const detectedLabelRef = useRef<HTMLDivElement>(null);
  const hudWrapRef = useRef<HTMLDivElement>(null);
  const hudLabelRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const captionRef = useRef<HTMLDivElement>(null);
  const nameRef = useRef<(HTMLDivElement & { _twAbort?: (() => void) | null }) | null>(null);
  const roleRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (!transitionReady) return;
      const scene = sceneRef.current;
      const vignette = vignetteRef.current;
      const frameOuter = frameOuterRef.current;
      const hudWrap = hudWrapRef.current;
      const centerFrame = centerFrameRef.current;
      const frameInner = frameInnerRef.current;
      const hint = hintRef.current;
      const previewImg = previewImgRef.current;
      const video = videoRef.current;
      const scanLine = scanLineRef.current;
      const scanOverlay = scanOverlayRef.current;
      const detection = detectionRef.current;
      const detectedLabel = detectedLabelRef.current;
      const idLabel = idLabelRef.current;
      const caption = captionRef.current;
      const nameEl = nameRef.current;
      const roleEl = roleRef.current;
      const hudLabel = hudLabelRef.current;
      const progressBar = progressBarRef.current;
      const arcCanvas = arcCanvasRef.current;

      if (
        !scene ||
        !vignette ||
        !frameOuter ||
        !hudWrap ||
        !centerFrame ||
        !frameInner ||
        !hint ||
        !previewImg ||
        !video ||
        !scanLine ||
        !scanOverlay ||
        !detection ||
        !detectedLabel ||
        !idLabel ||
        !caption ||
        !nameEl ||
        !roleEl ||
        !hudLabel ||
        !progressBar ||
        !arcCanvas
      ) {
        return;
      }

      crtRef.current?.classList.add("visible");
      vignette.classList.add("visible");

      const ratio = 705 / 573;
      const isMobile = window.innerWidth <= 600;
      const isTablet = window.innerWidth > 600 && window.innerWidth <= 1024;
      const isLaptop = window.innerWidth > 1024 && window.innerWidth <= 1500;
      const memberSrc = (file: string) =>
        `/images/team/${file}${isMobile ? "_m" : ""}.webp`;

      const scanHeight = Math.round(
        (isMobile ? 260 : isTablet ? 310 : isLaptop ? 345 : 400) * ratio
      );
      const widths = isMobile
        ? [68, 68, 68, 68]
        : isTablet
        ? [80, 95, 110, 125]
        : isLaptop
        ? [105, 120, 138, 155]
        : [130, 150, 170, 195];

      let zCounter = 10;
      const anchors = isMobile
        ? [
            [0.18, 0.13],
            [0.5, 0.13],
            [0.82, 0.13],
            [0.12, 0.26],
            [0.37, 0.26],
            [0.63, 0.26],
            [0.88, 0.26],
            [0.12, 0.62],
            [0.37, 0.62],
            [0.63, 0.62],
            [0.88, 0.62],
            [0.18, 0.76],
            [0.5, 0.76],
            [0.82, 0.76],
          ]
        : [
            [0.72, 0.08],
            [0.28, 0.2],
            [0.88, 0.46],
            [0.06, 0.59],
            [0.64, 0.72],
            [0.36, 0.86],
            [0.92, 0.2],
            [0.14, 0.08],
            [0.78, 0.59],
            [0.22, 0.72],
            [0.68, 0.86],
            [0.04, 0.33],
            [0.84, 0.33],
            [0.18, 0.46],
          ];

      const canvasState = { gridAlpha: 0, glitchAlpha: 0 };
      const glitches: { x: number; y: number; w: number; h: number; alpha: number }[] = [];

      if (isMobile) hint.textContent = "TAP A MEMBER TO IDENTIFY";

      const cardsState = TEAM_MEMBERS.map((_, idx) => {
        const w = widths[Math.floor(Math.random() * widths.length)];
        const h = Math.round(w * ratio);
        return {
          i: idx,
          w,
          h,
          baseW: w,
          baseH: h,
          ox: 0,
          oy: 0,
          x: 0,
          y: 0,
          angle: Math.random() * Math.PI * 2,
          phaseY: Math.random() * Math.PI * 2,
          speed: 0.00028 + 0.0002 * Math.random(),
          rx: 35 + 50 * Math.random(),
          ry: 25 + 40 * Math.random(),
          floating: true,
          dragging: false,
          flyingBack: false,
          _flyTween: null as gsap.core.Tween | null,
        };
      });

      let sceneHeight = 0;
      let introFinished = false;
      const cardEls: HTMLDivElement[] = [];

      function getCenterExclusion(padW: number, padH: number) {
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const mx = 40 + (padW || 0) / 2;
        const my = (isMobile ? 40 : 120) + (padH || 0) / 2;
        const fw = isMobile ? 214 : isTablet ? 280 : isLaptop ? 300 : 352;
        const fh = isMobile ? 261 : isTablet ? 338 : isLaptop ? 363 : 426;
        const cy = vh / 2;
        return {
          l: vw / 2 - fw / 2 - mx,
          r: vw / 2 + fw / 2 + mx,
          t: cy - fh / 2 - my,
          b: cy + fh / 2 + my,
          cx: vw / 2,
          cy,
        };
      }

      function clampToViewport(x: number, y: number, w: number, h: number) {
        const minX = w / 2 + 40;
        const maxX = window.innerWidth - w / 2 - 40;
        const minY = h / 2 + 80;
        const maxY = window.innerHeight - h / 2 - 96;
        return {
          x: Math.max(minX, Math.min(maxX, x)),
          y: Math.max(minY, Math.min(maxY, y)),
        };
      }

      function repelFromCenter(
        x: number,
        y: number,
        w: number,
        h: number,
        curX?: number,
        curY?: number
      ) {
        const ex = getCenterExclusion(w, h);
        if (!(x > ex.l && x < ex.r && y > ex.t && y < ex.b)) {
          return { x, y };
        }
        let nx = x;
        let ny = y;
        const dx = x - ex.cx;
        const dy = y - ex.cy;
        if (Math.abs(dx) / Math.max(1, ex.r - ex.l) > Math.abs(dy) / Math.max(1, ex.b - ex.t)) {
          nx = dx >= 0 ? ex.r : ex.l;
        } else {
          ny = dy >= 0 ? ex.b : ex.t;
        }
        if (typeof curX === "number" && typeof curY === "number") {
          nx = curX + (nx - curX) * 0.14;
          ny = curY + (ny - curY) * 0.14;
        }
        return clampToViewport(nx, ny, w, h);
      }

      function getOrbitPos(
        card: (typeof cardsState)[number],
        curX?: number,
        curY?: number
      ) {
        const rawX = card.ox + Math.cos(card.angle) * card.rx;
        const rawY = card.oy + Math.sin(0.73 * card.angle + card.phaseY) * card.ry;
        if (isMobile) {
          const minX = card.baseW / 2 + 4;
          const maxX = window.innerWidth - card.baseW / 2 - 4;
          const maxY = (sceneHeight > 0 ? sceneHeight : card.oy + card.ry) - card.baseH / 2;
          return {
            x: Math.max(minX, Math.min(maxX, rawX)),
            y: Math.max(
              card.baseH / 2,
              Math.min(maxY, Math.max(card.oy - card.ry, Math.min(card.oy + card.ry, rawY)))
            ),
          };
        }
        const clamped = clampToViewport(rawX, rawY, card.baseW, card.baseH);
        return repelFromCenter(clamped.x, clamped.y, card.baseW, card.baseH, curX, curY);
      }

      function layoutCards() {
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        if (isMobile) {
          const cardH = Math.round(68 * ratio);
          const rowStep = cardH + 14;
          const topPx = Math.round(vh / 2 - 127);
          const botPx = topPx + 254;
          centerFrame!.style.position = "absolute";
          centerFrame!.style.top = `${topPx}px`;
          centerFrame!.style.left = "50%";
          centerFrame!.style.transform = "translateX(-50%)";
          centerFrame!.style.right = "auto";
          centerFrame!.style.bottom = "auto";

          caption!.style.top = "auto";
          caption!.style.bottom = "14px";
          caption!.style.left = "50%";
          caption!.style.transform = "translateX(-50%)";
          caption!.style.width = "100%";
          caption!.style.position = "absolute";

          frameOuter!.style.width = "214px";
          frameOuter!.style.height = "261px";
          frameOuter!.style.top = "-3px";
          frameOuter!.style.left = "50%";
          frameOuter!.style.transform = "translateX(-50%)";

          arcCanvas!.style.width = "214px";
          arcCanvas!.style.height = "261px";
          arcCanvas!.style.top = "-4px";
          arcCanvas!.style.left = "50%";
          arcCanvas!.style.transform = "translateX(-50%)";

          frameInner!.style.width = "208px";
          frameInner!.style.height = "254px";
          frameInner!.style.margin = "0 auto";

          [
            [3, 4, 5, 6],
            [0, 1, 2],
          ].forEach((row, rIdx) => {
            const cy = topPx - 40 - cardH / 2 - rIdx * rowStep;
            const startX = (vw - (68 * row.length + (row.length - 1) * 14)) / 2 + 34;
            row.forEach((cIdx, idx) => {
              const st = cardsState[cIdx];
              st.baseW = 68;
              st.baseH = cardH;
              st.w = 68;
              st.h = cardH;
              st.ox = startX + 82 * idx;
              st.oy = cy;
              st.rx = 5 + 5 * Math.random();
              st.ry = 5 + 5 * Math.random();
              st.x = st.ox;
              st.y = st.oy;
              if (cardEls[cIdx]) {
                cardEls[cIdx].style.width = "68px";
                cardEls[cIdx].style.height = `${cardH}px`;
              }
            });
          });

          [
            [7, 8, 9, 10],
            [11, 12, 13],
          ].forEach((row, rIdx) => {
            const cy = botPx + 40 + cardH / 2 + rIdx * rowStep;
            const startX = (vw - (68 * row.length + (row.length - 1) * 14)) / 2 + 34;
            row.forEach((cIdx, idx) => {
              const st = cardsState[cIdx];
              st.baseW = 68;
              st.baseH = cardH;
              st.w = 68;
              st.h = cardH;
              st.ox = startX + 82 * idx;
              st.oy = cy;
              st.rx = 5 + 5 * Math.random();
              st.ry = 5 + 5 * Math.random();
              st.x = st.ox;
              st.y = st.oy;
              if (cardEls[cIdx]) {
                cardEls[cIdx].style.width = "68px";
                cardEls[cIdx].style.height = `${cardH}px`;
              }
            });
          });

          sceneHeight = vh;
          scene!.style.minHeight = `${vh}px`;
          scene!.style.height = `${vh}px`;
          return;
        }

        cardsState.forEach((st, idx) => {
          st.ox = anchors[idx][0] * vw;
          st.oy = anchors[idx][1] * vh;
          const padX = st.w / 2 + 40;
          const padY = st.h / 2 + 150;
          st.rx = Math.max(5, Math.min(st.rx, st.ox - padX, vw - st.ox - padX));
          st.ry = Math.max(5, Math.min(st.ry, st.oy - padY, vh - st.oy - padY));
          st.x = st.ox;
          st.y = st.oy;
        });

        for (let iter = 0; iter < 80; iter++) {
          let moved = false;
          for (let a = 0; a < cardsState.length; a++) {
            for (let b = a + 1; b < cardsState.length; b++) {
              const ca = cardsState[a];
              const cb = cardsState[b];
              const dx = ca.ox - cb.ox;
              const dy = ca.oy - cb.oy;
              const dist = Math.sqrt(dx * dx + dy * dy) || 0.001;
              const minDist = (ca.w + cb.w) / 2 + 18;
              if (dist < minDist) {
                const push = (minDist - dist) / 2;
                const px = (dx / dist) * push;
                const py = (dy / dist) * push;
                ca.ox += px;
                ca.oy += py;
                cb.ox -= px;
                cb.oy -= py;
                const ma = Math.max(ca.w, ca.h) / 2 + 4;
                const mb = Math.max(cb.w, cb.h) / 2 + 4;
                ca.ox = Math.max(ma, Math.min(vw - ma, ca.ox));
                ca.oy = Math.max(ma, Math.min(vh - ma, ca.oy));
                cb.ox = Math.max(mb, Math.min(vw - mb, cb.ox));
                cb.oy = Math.max(mb, Math.min(vh - mb, cb.oy));
                moved = true;
              }
            }
          }
          if (!moved) break;
        }

        cardsState.forEach((st) => {
          const ex = getCenterExclusion(st.baseW, st.baseH);
          if (st.ox > ex.l && st.ox < ex.r && st.oy > ex.t && st.oy < ex.b) {
            const dx = st.ox - ex.cx;
            const dy = st.oy - ex.cy;
            if (Math.abs(dx) / (ex.r - ex.l) > Math.abs(dy) / (ex.b - ex.t)) {
              st.ox = dx >= 0 ? ex.r : ex.l;
            } else {
              st.oy = dy >= 0 ? ex.b : ex.t;
            }
            st.ox = Math.max(st.baseW / 2 + 40, Math.min(vw - st.baseW / 2 - 40, st.ox));
            st.oy = Math.max(st.baseH / 2 + 80, Math.min(vh - st.baseH / 2 - 80, st.oy));
          }
          st.x = st.ox + Math.cos(st.angle) * st.rx;
          st.y = st.oy + Math.sin(0.73 * st.angle + st.phaseY) * st.ry;
        });
      }

      TEAM_MEMBERS.forEach((member, idx) => {
        const st = cardsState[idx];
        const card = document.createElement("div");
        card.className = "vcard";
        card.style.cssText =
          "position:absolute;left:0;top:0;z-index:5;will-change:transform;overflow:visible;cursor:grab;user-select:none;";
        card.style.width = `${st.w}px`;
        card.style.height = `${st.h}px`;

        const inner = document.createElement("div");
        inner.className = "card-inner";
        inner.style.cssText =
          "position:relative;width:100%;height:100%;border-radius:8px;overflow:hidden;background:#0c0c10;";

        const img = document.createElement("img");
        img.src = memberSrc(member.file);
        img.alt = member.name;
        img.draggable = false;
        img.style.cssText =
          "position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block;pointer-events:none;z-index:2;opacity:1;transition:opacity .32s ease;";

        const vid = document.createElement("video");
        vid.src = `/video/team/${member.file}.mp4`;
        vid.muted = true;
        vid.playsInline = true;
        vid.preload = "none";
        vid.style.cssText =
          "position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block;pointer-events:none;z-index:1;opacity:0;";

        inner.appendChild(img);
        inner.appendChild(vid);
        card.appendChild(inner);
        scene.appendChild(card);
        cardEls.push(card);
      });

      let lastTick: number | null = null;
      const manager = getCanvasManager();
      const floatTask = manager.register((now) => {
        if (isMobile) return;
        if (lastTick === null) lastTick = now;
        const dt = Math.min(now - lastTick, 50);
        lastTick = now;

        cardsState.forEach((st, idx) => {
          if (!st.floating || st.dragging || st.flyingBack) return;
          st.angle += st.speed * dt;
          const rawX = st.ox + Math.cos(st.angle) * st.rx;
          const rawY = st.oy + Math.sin(0.73 * st.angle + st.phaseY) * st.ry;
          const clamped = clampToViewport(rawX, rawY, st.baseW, st.baseH);
          const xEdge = clamped.x !== rawX;
          const yEdge = clamped.y !== rawY;
          const safe = repelFromCenter(
            xEdge ? st.x + (clamped.x - st.x) * 0.09 : clamped.x,
            yEdge ? st.y + (clamped.y - st.y) * 0.09 : clamped.y,
            st.baseW,
            st.baseH,
            st.x,
            st.y
          );
          st.x = st.x + (safe.x - st.x) * (xEdge ? 0.09 : 0.1);
          st.y = st.y + (safe.y - st.y) * (yEdge ? 0.09 : 0.1);
          cardEls[idx].style.transform = `translate(${st.x - st.baseW / 2}px,${
            st.y - st.baseH / 2
          }px)`;
        });
      });

      const sceneObserver = new IntersectionObserver(
        ([entry]) => manager.setActive(floatTask, entry.isIntersecting),
        { rootMargin: "64px 0px" }
      );
      sceneObserver.observe(scene);

      layoutCards();
      [...cardsState]
        .sort((a, b) => b.baseW - a.baseW)
        .forEach((st) => {
          zCounter++;
          cardEls[st.i].style.zIndex = String(zCounter);
        });

      const onResize = () => layoutCards();
      window.addEventListener("resize", onResize);

      const getSceneOrigin = () => {
        const r = scene.getBoundingClientRect();
        return { dx: r.left, dy: r.top };
      };
      const isOverCenterFrame = (x: number, y: number) => {
        const r = centerFrame.getBoundingClientRect();
        return x > r.left && x < r.right && y > r.top && y < r.bottom;
      };
      const getCenterInScene = () => {
        const cr = centerFrame.getBoundingClientRect();
        const sr = getSceneOrigin();
        return {
          x: cr.left + cr.width / 2 - sr.dx,
          y: cr.top + cr.height / 2 - sr.dy,
        };
      };

      // Entry scatter animation
      const initCenter = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
      cardEls.forEach((card, idx) => {
        const st = cardsState[idx];
        card.style.zIndex = "3";
        gsap.set(card, {
          x: initCenter.x - st.baseW / 2,
          y: initCenter.y - st.baseH / 2,
          opacity: 0,
        });
      });

      let scattered = false;
      const scatterObserver = new IntersectionObserver(
        (entries) => {
          if (scattered || !entries[0].isIntersecting) return;
          scattered = true;
          scatterObserver.disconnect();
          const finalZ = cardEls.map(() => ++zCounter);
          let doneCount = 0;
          cardEls.forEach((card, idx) => {
            const st = cardsState[idx];
            st.floating = false;
            card.style.zIndex = "2";
            gsap.to(card, {
              x: st.x - st.baseW / 2,
              y: st.y - st.baseH / 2,
              opacity: 1,
              duration: 0.9,
              delay: 0.05 + 0.055 * idx,
              ease: "power3.out",
              onComplete() {
                gsap.set(card, { clearProps: "x,y" });
                card.style.transform = `translate(${st.x - st.baseW / 2}px,${
                  st.y - st.baseH / 2
                }px)`;
                st.floating = true;
                doneCount++;
                if (doneCount === cardEls.length) {
                  cardEls.forEach((c, ci) => {
                    c.style.zIndex = String(finalZ[ci]);
                  });
                  introFinished = true;
                }
              },
            });
          });
        },
        { threshold: 0.3 }
      );
      scatterObserver.observe(scene);

      let scanTimeline: gsap.core.Timeline | null = null;
      let activeIndex = -1;
      let stopFlicker: (() => void) | null = null;
      let mobileLinesFrozen = false;

      function scanMember(idx: number) {
        if (
          !scene ||
          !vignette ||
          !scanLine ||
          !scanOverlay ||
          !detection ||
          !detectedLabel ||
          !idLabel ||
          !caption ||
          !nameEl ||
          !roleEl ||
          !hudWrap ||
          !hudLabel ||
          !progressBar ||
          !previewImg ||
          !video
        ) {
          return;
        }
        const _scanLine = scanLine;
        const _detection = detection;
        const _detectedLabel = detectedLabel;
        const _nameEl = nameEl;
        const _roleEl = roleEl;
        const _previewImg = previewImg;
        const _video = video;
        const _vignette = vignette;
        const _scanOverlay = scanOverlay;
        const _caption = caption;
        const _hudWrap = hudWrap;
        const _hudLabel = hudLabel;
        const _progressBar = progressBar;
        mobileLinesFrozen = false;

        if (activeIndex >= 0 && activeIndex !== idx) {
          const prevIdx = activeIndex;
          const prevEl = cardEls[prevIdx];
          const prevSt = cardsState[prevIdx];
          gsap.killTweensOf(prevEl);
          gsap.killTweensOf(prevSt);
          prevSt.flyingBack = true;
          prevSt.floating = false;

          const dest = getOrbitPos(prevSt, prevSt.x, prevSt.y);
          const origin = getCenterInScene();
          const fw = isMobile ? 214 : isTablet ? 280 : isLaptop ? 300 : 352;
          const fh = isMobile ? 261 : isTablet ? 338 : isLaptop ? 363 : 426;
          const bounds = {
            l: origin.x - fw / 2,
            r: origin.x + fw / 2,
            t: origin.y - fh / 2,
            b: origin.y + fh / 2,
          };

          prevSt.x = origin.x;
          prevSt.y = origin.y;
          const nextZ = ++zCounter;
          prevEl.style.zIndex = "2";
          prevEl.style.opacity = "0";
          prevEl.style.width = `${prevSt.baseW}px`;
          prevEl.style.height = `${prevSt.baseH}px`;
          prevEl.style.transform = `translate(${prevSt.x - prevSt.baseW / 2}px,${
            prevSt.y - prevSt.baseH / 2
          }px)`;

          let revealed = false;
          const proxy = { x: origin.x, y: origin.y };
          gsap.to(proxy, {
            x: dest.x,
            y: dest.y,
            duration: 1.2,
            ease: "power2.out",
            onUpdate: () => {
              prevSt.x = proxy.x;
              prevSt.y = proxy.y;
              prevEl.style.transform = `translate(${prevSt.x - prevSt.baseW / 2}px,${
                prevSt.y - prevSt.baseH / 2
              }px)`;
              mobileLinesFrozen = false;
              if (
                !revealed &&
                (prevSt.x < bounds.l ||
                  prevSt.x > bounds.r ||
                  prevSt.y < bounds.t ||
                  prevSt.y > bounds.b)
              ) {
                revealed = true;
                prevEl.style.zIndex = String(nextZ);
                prevEl.style.pointerEvents = "";
                gsap.to(prevEl, { opacity: 1, duration: 0.25 });
              }
            },
            onComplete: () => {
              prevSt.x = dest.x;
              prevSt.y = dest.y;
              prevEl.style.opacity = "1";
              prevSt.flyingBack = false;
              prevSt.floating = true;
            },
          });
        }

        if (scanTimeline) {
          scanTimeline.kill();
          scanTimeline = null;
        }
        if (stopFlicker) {
          stopFlicker();
          stopFlicker = null;
        }

        gsap.killTweensOf([
          scanLine,
          detection,
          detectedLabel,
          idLabel,
          caption,
          scanOverlay,
          hudWrap,
          canvasState,
        ]);
        scanLine.style.opacity = "0";
        scanLine.style.filter = "";
        scanLine.style.top = "0px";
        scanOverlay.style.opacity = "0";
        detection.style.opacity = "0";
        detection.classList.remove("detected", "brackets-in");
        detectedLabel.style.opacity = "0";
        idLabel.style.opacity = "0";
        gsap.set([caption, roleEl, hudWrap], { opacity: 0 });
        gsap.set(canvasState, { gridAlpha: 0, glitchAlpha: 0 });
        glitches.length = 0;

        const barEl = scene.querySelector(".scan-id-bar");
        if (barEl) gsap.set(barEl, { opacity: 1 });

        vignette.classList.remove("intense");
        vignette.classList.add("visible");
        nameEl._twAbort?.();
        nameEl._twAbort = null;
        nameEl.textContent = "";
        roleEl.textContent = "";
        activeIndex = idx;

        const member = TEAM_MEMBERS[idx];
        speakRobotic("identifying", soundRef.current);

        const gWin = window as unknown as { _trionn_ac?: AudioContext };
        const audioCtx =
          gWin._trionn_ac ||
          (gWin._trionn_ac = new (
            window.AudioContext ||
            (window as unknown as { webkitAudioContext: typeof AudioContext })
              .webkitAudioContext
          )());

        previewImg.src = memberSrc(member.file);
        previewImg.style.opacity = "0";
        video.style.opacity = "0";
        const pre = new Image();
        pre.onload = () => {
          previewImg.style.opacity = "0.22";
        };
        pre.src = memberSrc(member.file);
        video.src = `/video/team/${member.file}.mp4`;
        video.load();

        let flickerTimer: ReturnType<typeof setTimeout> | null = null;
        const cancelFlicker = () => {
          if (flickerTimer) clearTimeout(flickerTimer);
          flickerTimer = null;
          _scanLine.style.filter = "";
        };
        stopFlicker = cancelFlicker;

        const tl = gsap.timeline();
        scanTimeline = tl;
        _vignette.classList.add("intense");
        _scanLine.style.top = "0px";
        _scanLine.style.left = "0";
        _scanLine.style.opacity = "0";

        tl.to(canvasState, { gridAlpha: 1, duration: 0.3 })
          .to(
            _scanLine,
            {
              opacity: 1,
              duration: 0.18,
              onComplete: () => {
                const tickFlicker = () => {
                  if (!flickerTimer) return;
                  const b = 0.78 + 0.22 * Math.random();
                  _scanLine.style.filter = `brightness(${b.toFixed(2)})`;
                  flickerTimer = setTimeout(
                    () => requestAnimationFrame(tickFlicker),
                    25 + 55 * Math.random()
                  );
                };
                flickerTimer = setTimeout(() => requestAnimationFrame(tickFlicker), 0);
              },
            },
            "<+=0.1"
          )
          .to(_scanOverlay, { opacity: 1, duration: 0.25 }, "<")
          .to(_detection, { opacity: 1, duration: 0.2 }, "<")
          .to(idLabel, { opacity: 1, duration: 0.28 }, "<+=0.08")
          .add(() => {
            _hudLabel.textContent = "";
            gsap.to(_progressBar, { width: "0%", duration: 0 });
            gsap.to(_progressBar, {
              width: "100%",
              duration: 1.6,
              ease: "power1.inOut",
            });
          })
          .to(_hudWrap, { opacity: 1, duration: 0.3 }, "<")
          .to(_scanLine, { top: `${scanHeight}px`, duration: 0.85, ease: "power1.inOut" })
          .to(_scanLine, { top: "0px", duration: 0.85, ease: "power1.inOut" })
          .add(() => cancelFlicker())
          .to(_scanLine, { opacity: 0, duration: 0.18 })
          .to(_scanOverlay, { opacity: 0, duration: 0.22 }, "<")
          .to(idLabel, { opacity: 0, duration: 0.18 }, "<");

        if (barEl) tl.to(barEl, { opacity: 0, duration: 0.18 }, "<");
        tl.to(canvasState, { gridAlpha: 0, duration: 0.3 }, "<")
          .add(() => {
            let step = 0;
            const runGlitch = () => {
              if (step >= 6) {
                glitches.length = 0;
                canvasState.glitchAlpha = 0;
                return;
              }
              glitches.length = 0;
              for (let i = 0; i < 4; i++) {
                glitches.push({
                  x: (Math.random() - 0.5) * 16,
                  y: Math.random(),
                  w: 1,
                  h: 1 + 3 * Math.random(),
                  alpha: 0.12 + 0.15 * Math.random(),
                });
              }
              if (Math.random() > 0.4) {
                glitches.push({ x: 0, y: Math.random(), w: 1, h: 1, alpha: 0.06 });
              }
              canvasState.glitchAlpha = 0.55 + 0.35 * Math.random();
              step++;
              setTimeout(runGlitch, 50);
            };
            runGlitch();
          })
          .to(_previewImg, { opacity: 1, duration: 0.28, ease: "power2.out" }, "+=0.25")
          .add(() => {
            _detectedLabel.textContent = "DETECTED...";
            _detection.classList.add("detected");
            setTimeout(() => _detection.classList.add("brackets-in"), 50);

            if (soundRef.current) {
              const now = audioCtx.currentTime;
              [0, 0.09].forEach((offset, i) => {
                const osc = audioCtx.createOscillator();
                const gain = audioCtx.createGain();
                osc.type = "sine";
                osc.frequency.value = i === 0 ? 880 : 1100;
                gain.gain.setValueAtTime(0, now + offset);
                gain.gain.linearRampToValueAtTime(0.07, now + offset + 0.01);
                gain.gain.linearRampToValueAtTime(0, now + offset + 0.07);
                osc.connect(gain);
                gain.connect(audioCtx.destination);
                osc.start(now + offset);
                osc.stop(now + offset + 0.1);
              });
            }
            speakRobotic("detected", soundRef.current);
          }, "<+=0.1")
          .to(_detectedLabel, { opacity: 1, duration: 0.4, ease: "power2.out" }, "<")
          .add(() => {
            _roleEl.textContent = member.role;
            _roleEl.style.opacity = "0";
            gsap.set(_caption, { opacity: 1 });
            _nameEl.textContent = "";
            _scanOverlay.style.opacity = "0";
            _video.currentTime = 0;
            _video.style.opacity = "1";
            _video.play().catch(() => {});
            _previewImg.style.opacity = "0";
            gsap.to(_detection, { opacity: 0, duration: 0.4, ease: "power1.in" });
            gsap.to(_hudWrap, { opacity: 0, duration: 0.5, delay: 0.2 });
            _vignette.classList.remove("intense");
            _vignette.classList.add("visible");

            // Typewriter reveal for member name
            let pos = 0;
            let charTimer: ReturnType<typeof setTimeout> | null = null;
            let blinkTimer: ReturnType<typeof setInterval> | null = null;
            let pausedOnce = false;
            let done = false;

            const startBlink = (txt: string) => {
              if (blinkTimer) clearInterval(blinkTimer);
              let cursorOn = true;
              blinkTimer = setInterval(() => {
                if (done) {
                  if (blinkTimer) clearInterval(blinkTimer);
                  return;
                }
                cursorOn = !cursorOn;
                _nameEl.textContent = txt + (cursorOn ? "|" : "");
              }, 300);
            };

            _nameEl._twAbort = () => {
              if (charTimer) clearTimeout(charTimer);
              if (blinkTimer) clearInterval(blinkTimer);
              charTimer = null;
              blinkTimer = null;
              done = true;
              _nameEl.textContent = member.name;
            };

            _nameEl.textContent = "|";
            startBlink("");
            const stepChar = () => {
              if (blinkTimer) clearInterval(blinkTimer);
              if (done) return;
              if (pos >= member.name.length) {
                done = true;
                _nameEl.textContent = member.name;
                gsap.to(_roleEl, { opacity: 1, duration: 0.5, ease: "power2.out" });
                return;
              }
              const ch = member.name[pos];
              pos++;
              const slice = member.name.slice(0, pos);
              _nameEl.textContent = `${slice}|`;
              let delay = 90 + (10 * Math.random() - 5);
              if (ch === " " && !pausedOnce) {
                pausedOnce = true;
                delay = 360;
              }
              startBlink(slice);
              charTimer = setTimeout(stepChar, delay);
            };
            charTimer = setTimeout(stepChar, 300);
          }, "+=0.3")
          .add(() => {
            scanTimeline = null;
          });
      }

      // Drag / drop logic
      let dragIdx = -1;
      let dragOffX = 0;
      let dragOffY = 0;
      let originDx = 0;
      let originDy = 0;
      const cardListeners: (() => void)[] = [];

      const startDrag = (e: Event, idx: number, clientX: number, clientY: number) => {
        e.preventDefault();
        if (dragIdx >= 0) return;
        dragIdx = idx;
        const st = cardsState[idx];
        const el = cardEls[idx];
        const rect = el.getBoundingClientRect();
        const org = getSceneOrigin();
        originDx = org.dx;
        originDy = org.dy;
        st.x = rect.left + rect.width / 2 - originDx;
        st.y = rect.top + rect.height / 2 - originDy;
        dragOffX = clientX - originDx - st.x;
        dragOffY = clientY - originDy - st.y;
        st.floating = false;
        st.flyingBack = false;
        st.dragging = true;
        el.classList.add("dragging");
        zCounter++;
        el.style.zIndex = "10000";
        if (st._flyTween) {
          st._flyTween.kill();
          st._flyTween = null;
        }
        gsap.killTweensOf(st);
      };

      const moveDrag = (clientX: number, clientY: number) => {
        if (dragIdx < 0) return;
        const st = cardsState[dragIdx];
        const el = cardEls[dragIdx];
        st.x = clientX - originDx - dragOffX;
        st.y = clientY - originDy - dragOffY;
        el.style.transform = `translate(${st.x - st.baseW / 2}px,${
          st.y - st.baseH / 2
        }px)`;
        centerFrame.classList.toggle("over", isOverCenterFrame(clientX, clientY));
      };

      const endDrag = (clientX: number, clientY: number) => {
        if (dragIdx < 0) return;
        const idx = dragIdx;
        const st = cardsState[idx];
        const el = cardEls[idx];
        dragIdx = -1;
        st.dragging = false;
        centerFrame.classList.remove("over");

        if (isOverCenterFrame(clientX, clientY)) {
          const target = getCenterInScene();
          gsap.to(hint, { opacity: 0, duration: 0.2 });
          gsap.killTweensOf([previewImg, video, caption, nameEl, roleEl]);
          video.pause();
          gsap.to([previewImg, video, caption], {
            opacity: 0,
            duration: 0.35,
            ease: "power1.in",
          });
          nameEl.querySelector(".tw-cursor")?.remove();
          gsap.killTweensOf("__proxy__");

          const innerRect = frameInner.getBoundingClientRect();
          const proxy = {
            x: st.x,
            y: st.y,
            w: st.baseW,
            h: st.baseH,
          };
          gsap.to(el, { opacity: 0.35, duration: 0.5, ease: "power1.in" });

          if (isMobile) {
            gsap.to(proxy, {
              x: target.x,
              y: target.y,
              duration: 0.35,
              ease: "power2.inOut",
              onUpdate: () => {
                st.x = proxy.x;
                st.y = proxy.y;
                el.style.transform = `translate(${proxy.x - proxy.w / 2}px,${
                  proxy.y - proxy.h / 2
                }px)`;
              },
              onComplete: () => {
                gsap.to(proxy, {
                  w: innerRect.width,
                  h: innerRect.height,
                  duration: 0.3,
                  ease: "power2.inOut",
                  onUpdate: () => {
                    el.style.width = `${proxy.w}px`;
                    el.style.height = `${proxy.h}px`;
                    el.style.transform = `translate(${proxy.x - proxy.w / 2}px,${
                      proxy.y - proxy.h / 2
                    }px)`;
                  },
                  onComplete: () => {
                    el.classList.remove("dragging");
                    el.style.width = `${st.baseW}px`;
                    el.style.height = `${st.baseH}px`;
                    st.x = st.ox;
                    st.y = st.oy;
                    el.style.transform = `translate(${st.x - st.baseW / 2}px,${
                      st.y - st.baseH / 2
                    }px)`;
                    el.style.opacity = "0";
                    el.style.pointerEvents = "none";
                    st.floating = false;
                    scanMember(idx);
                  },
                });
              },
            });
          } else {
            gsap.to(proxy, {
              id: "__proxy__",
              x: target.x,
              y: target.y,
              w: innerRect.width,
              h: innerRect.height,
              duration: 0.5,
              ease: "power2.inOut",
              onUpdate: () => {
                st.x = proxy.x;
                st.y = proxy.y;
                el.style.width = `${proxy.w}px`;
                el.style.height = `${proxy.h}px`;
                el.style.transform = `translate(${proxy.x - proxy.w / 2}px,${
                  proxy.y - proxy.h / 2
                }px)`;
              },
              onComplete: () => {
                el.classList.remove("dragging");
                el.style.width = `${st.baseW}px`;
                el.style.height = `${st.baseH}px`;
                st.x = st.ox;
                st.y = st.oy;
                el.style.transform = `translate(${st.x - st.baseW / 2}px,${
                  st.y - st.baseH / 2
                }px)`;
                el.style.opacity = "0";
                el.style.pointerEvents = "none";
                st.floating = false;
                scanMember(idx);
              },
            });
          }
        } else {
          el.classList.remove("dragging");
          el.style.zIndex = String(zCounter);
          st.flyingBack = true;
          st.floating = false;
          const dest = getOrbitPos(st, st.x, st.y);
          const proxy = { x: st.x, y: st.y };
          st._flyTween = gsap.to(proxy, {
            x: dest.x,
            y: dest.y,
            duration: 2.2,
            ease: "power3.out",
            onUpdate: () => {
              st.x = proxy.x;
              st.y = proxy.y;
              el.style.transform = `translate(${st.x - st.baseW / 2}px,${
                st.y - st.baseH / 2
              }px)`;
            },
            onComplete: () => {
              st.x = dest.x;
              st.y = dest.y;
              st.flyingBack = false;
              st.floating = true;
              st._flyTween = null;
            },
          });
        }
      };

      cardEls.forEach((el, idx) => {
        if (isMobile) {
          const onClick = (ev: MouseEvent) => {
            ev.preventDefault();
            if (activeIndex === idx || dragIdx >= 0) return;
            const st = cardsState[idx];
            st.x = st.ox + Math.cos(st.angle) * st.rx;
            st.y = st.oy + Math.sin(0.73 * st.angle + st.phaseY) * st.ry;
            el.style.transform = `translate(${st.x - st.baseW / 2}px,${
              st.y - st.baseH / 2
            }px)`;
            dragIdx = idx;
            dragOffX = 0;
            dragOffY = 0;
            st.floating = false;
            st.dragging = true;
            el.classList.add("dragging");
            zCounter++;
            el.style.zIndex = "10000";
            const rect = centerFrame.getBoundingClientRect();
            endDrag(rect.left + rect.width / 2, rect.top + rect.height / 2);
          };
          el.addEventListener("click", onClick);
          cardListeners.push(() => el.removeEventListener("click", onClick));
        } else {
          const onMouseDown = (ev: MouseEvent) =>
            startDrag(ev, idx, ev.clientX, ev.clientY);
          const onTouchStart = (ev: TouchEvent) => {
            const t = ev.touches[0];
            if (t) startDrag(ev, idx, t.clientX, t.clientY);
          };
          el.addEventListener("mousedown", onMouseDown);
          el.addEventListener("touchstart", onTouchStart, { passive: false });
          cardListeners.push(() => {
            el.removeEventListener("mousedown", onMouseDown);
            el.removeEventListener("touchstart", onTouchStart);
          });
        }
      });

      const onDocMouseMove = (ev: MouseEvent) => moveDrag(ev.clientX, ev.clientY);
      const onDocTouchMove = (ev: TouchEvent) => {
        if (dragIdx >= 0) {
          ev.preventDefault();
          const t = ev.touches[0];
          if (t) moveDrag(t.clientX, t.clientY);
        }
      };
      const onDocMouseUp = (ev: MouseEvent) => endDrag(ev.clientX, ev.clientY);
      const onDocTouchEnd = (ev: TouchEvent) => {
        const t = ev.changedTouches[0];
        if (t) endDrag(t.clientX, t.clientY);
      };

      if (!isMobile) {
        document.addEventListener("mousemove", onDocMouseMove);
        document.addEventListener("touchmove", onDocTouchMove, { passive: false });
        document.addEventListener("mouseup", onDocMouseUp);
        document.addEventListener("touchend", onDocTouchEnd);
      }

      // Arc canvas border effect + scan grid
      const arcCtx = arcCanvas.getContext("2d")!;
      const mobileCardW = Math.min(170, Math.floor(0.55 * window.innerWidth));
      const mobileCardH = Math.round(mobileCardW * ratio);
      const canvasW = isMobile ? mobileCardW + 8 : isTablet ? 280 : isLaptop ? 300 : 352;
      const canvasH = isMobile ? mobileCardH + 8 : isTablet ? 338 : isLaptop ? 363 : 426;
      arcCanvas.width = canvasW;
      arcCanvas.height = canvasH;

      const pathPts: { x: number; y: number }[] = [];
      const totalPerimeter =
        2 * (canvasW - 16) + 2 * (canvasH - 16) + 2 * Math.PI * 8;
      const stepLen = totalPerimeter / 400;
      const addArc = (cx: number, cy: number, a0: number, a1: number) => {
        const n = Math.max(2, Math.round((8 * Math.abs(a1 - a0)) / stepLen));
        for (let i = 0; i <= n; i++) {
          const ang = a0 + (i / n) * (a1 - a0);
          pathPts.push({ x: cx + 8 * Math.cos(ang), y: cy + 8 * Math.sin(ang) });
        }
      };
      const addLine = (x0: number, y0: number, x1: number, y1: number) => {
        const n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / stepLen));
        for (let i = 0; i <= n; i++) {
          const p = i / n;
          pathPts.push({ x: x0 + (x1 - x0) * p, y: y0 + (y1 - y0) * p });
        }
      };
      addArc(8, 8, Math.PI, 1.5 * Math.PI);
      addLine(8, 0, canvasW - 8, 0);
      addArc(canvasW - 8, 8, -Math.PI / 2, 0);
      addLine(canvasW, 8, canvasW, canvasH - 8);
      addArc(canvasW - 8, canvasH - 8, 0, Math.PI / 2);
      addLine(canvasW - 8, canvasH, 8, canvasH);
      addArc(8, canvasH - 8, Math.PI / 2, Math.PI);
      addLine(0, canvasH - 8, 0, 8);

      const ptCount = pathPts.length;
      const ptJitter = pathPts.map(() => (Math.random() - 0.5) * 1.2);
      let cursorIdx = 0;
      const padX = isMobile ? 2.5 : isTablet || isLaptop ? 14 : 16;
      const padY = isMobile ? 2.9 : isTablet || isLaptop ? 14 : 16;
      const innerW = canvasW - 2 * padX;
      const innerH = canvasH - 2 * padY;

      const samplePt = (idxFloat: number) => {
        const i0 = Math.floor(idxFloat) % ptCount;
        const i1 = (i0 + 1) % ptCount;
        const f = idxFloat - Math.floor(idxFloat);
        return {
          x: pathPts[i0].x + (pathPts[i1].x - pathPts[i0].x) * f,
          y: pathPts[i0].y + (pathPts[i1].y - pathPts[i0].y) * f,
          j: ptJitter[i0] + (ptJitter[i1] - ptJitter[i0]) * f,
        };
      };

      const arcTask = manager.register(() => {
        arcCtx.clearRect(0, 0, canvasW, canvasH);
        cursorIdx = (cursorIdx + 0.55) % ptCount;
        const seg: { x: number; y: number; fade: number }[] = [];
        for (let k = -5; k <= 17; k++) {
          const pt = samplePt((cursorIdx + k + ptCount) % ptCount);
          const s = Math.sin(Math.max(0, Math.min(1, k / 12)) * Math.PI);
          const fade = s * (k < 0 ? (k + 5) / 5 : k > 12 ? (5 - (k - 12)) / 5 : 1);
          seg.push({
            x: pt.x + pt.j * Math.max(0, s),
            y: pt.y + pt.j * Math.max(0, s),
            fade,
          });
        }
        const strokes: [number, (f: number) => string][] = [
          [5, (f) => `rgba(160,190,220,${(0.18 * f).toFixed(3)})`],
          [1.8, (f) => `rgba(180,210,240,${(0.4 * f).toFixed(3)})`],
          [0.9, (f) => `rgba(230,240,255,${(0.95 * f).toFixed(2)})`],
        ];
        for (const [lw, colorFn] of strokes) {
          for (let i = 0; i < seg.length - 1; i++) {
            arcCtx.beginPath();
            arcCtx.moveTo(seg[i].x, seg[i].y);
            arcCtx.lineTo(seg[i + 1].x, seg[i + 1].y);
            arcCtx.strokeStyle = colorFn(seg[i].fade);
            arcCtx.lineWidth = lw;
            arcCtx.lineCap = "round";
            arcCtx.lineJoin = "round";
            arcCtx.stroke();
          }
        }

        if (canvasState.gridAlpha > 0.001) {
          arcCtx.save();
          arcCtx.beginPath();
          arcCtx.rect(padX, padY, innerW, innerH);
          arcCtx.clip();
          arcCtx.strokeStyle = `rgba(220,220,220,${(0.07 * canvasState.gridAlpha).toFixed(
            3
          )})`;
          arcCtx.lineWidth = 0.4;
          for (let i = 0; i <= 12; i++) {
            const x = padX + (i / 12) * innerW;
            arcCtx.beginPath();
            arcCtx.moveTo(x, padY);
            arcCtx.lineTo(x, padY + innerH);
            arcCtx.stroke();
          }
          for (let i = 0; i <= 15; i++) {
            const y = padY + (i / 15) * innerH;
            arcCtx.beginPath();
            arcCtx.moveTo(padX, y);
            arcCtx.lineTo(padX + innerW, y);
            arcCtx.stroke();
          }
          arcCtx.restore();
        }

        if (canvasState.glitchAlpha > 0.001 && glitches.length > 0) {
          arcCtx.save();
          arcCtx.beginPath();
          arcCtx.rect(padX, padY, innerW, innerH);
          arcCtx.clip();
          for (const g of glitches) {
            arcCtx.fillStyle = `rgba(255,255,255,${(
              g.alpha * canvasState.glitchAlpha
            ).toFixed(3)})`;
            arcCtx.fillRect(padX + g.x, padY + g.y * innerH, g.w * innerW, g.h);
          }
          arcCtx.restore();
        }
      });

      const arcObs = new IntersectionObserver(
        ([entry]) => manager.setActive(arcTask, entry.isIntersecting),
        { rootMargin: "64px 0px" }
      );
      arcObs.observe(scene);

      // Proximity pulse
      let pointerX = window.innerWidth / 2;
      let pointerY = window.innerHeight / 2;
      const onPointerMove = (ev: MouseEvent) => {
        pointerX = ev.clientX;
        pointerY = ev.clientY;
      };
      document.addEventListener("mousemove", onPointerMove);

      const proxTask = manager.register(() => {
        if (dragIdx >= 0) {
          const ex = getCenterExclusion(0, 0);
          const near =
            pointerX > ex.l - 60 &&
            pointerX < ex.r + 60 &&
            pointerY > ex.t - 60 &&
            pointerY < ex.b + 60;
          frameOuter.classList.toggle("proximity", near);
        } else {
          frameOuter.classList.remove("proximity");
        }
      });

      // SVG connection + electric pulse lines
      const svgEls: SVGSVGElement[] = [];
      const lineEls: SVGLineElement[] = [];
      TEAM_MEMBERS.forEach(() => {
        const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        svg.style.cssText =
          "position:absolute;top:0;left:0;width:100%;height:100%;pointer-events:none;overflow:visible;";
        svg.style.zIndex = "2";
        scene.appendChild(svg);
        svgEls.push(svg);

        const ln = document.createElementNS("http://www.w3.org/2000/svg", "line");
        ln.setAttribute("stroke", "rgba(255,255,255,0.1)");
        ln.setAttribute("stroke-width", "1");
        svg.appendChild(ln);
        lineEls.push(ln);
      });

      const sparkEl = document.createElementNS("http://www.w3.org/2000/svg", "polyline");
      sparkEl.setAttribute("fill", "none");
      sparkEl.setAttribute("stroke-linecap", "round");
      sparkEl.setAttribute("stroke-linejoin", "round");
      sparkEl.setAttribute("opacity", "0");
      svgEls[0].appendChild(sparkEl);

      const spark = {
        el: sparkEl,
        active: false,
        t: 0,
        lineIdx: -1,
        speed: 0,
        jitter: [] as number[],
      };

      let lastSparkAt = 0;
      let sceneVisible = false;
      const lineVisObs = new IntersectionObserver(
        ([entry]) => {
          sceneVisible = entry.isIntersecting;
        },
        { threshold: 0 }
      );
      lineVisObs.observe(scene);

      const linesTask = manager.register((now) => {
        const sRect = scene.getBoundingClientRect();
        const cRect = centerFrame.getBoundingClientRect();
        const cx = cRect.left + cRect.width / 2 - sRect.left;
        const cy = cRect.top + cRect.height / 2 - sRect.top;

        if (!sceneVisible) {
          lineEls.forEach((l) => l.setAttribute("opacity", "0"));
          spark.active = false;
          spark.el.setAttribute("opacity", "0");
          mobileLinesFrozen = false;
          return;
        }
        if (isMobile && introFinished && mobileLinesFrozen) return;

        cardsState.forEach((_, idx) => {
          const card = cardEls[idx];
          const hidden =
            parseFloat(card.style.opacity) === 0 || card.style.opacity === "0";
          const z = parseInt(card.style.zIndex, 10) || 5;
          svgEls[idx].style.zIndex = String(Math.min(z - 1, 9998));
          if (hidden) {
            lineEls[idx].setAttribute("opacity", "0");
            return;
          }
          const cr = card.getBoundingClientRect();
          const px = cr.left + cr.width / 2 - sRect.left;
          const py = cr.top + cr.height / 2 - sRect.top;
          lineEls[idx].setAttribute("opacity", "1");
          lineEls[idx].setAttribute("x1", String(px));
          lineEls[idx].setAttribute("y1", String(py));
          lineEls[idx].setAttribute("x2", String(cx));
          lineEls[idx].setAttribute("y2", String(cy));
        });

        if (isMobile && introFinished) mobileLinesFrozen = true;

        if (!isMobile && now - lastSparkAt > 800 + 1600 * Math.random()) {
          if (!spark.active) {
            const visibleIdx = lineEls
              .map((_, i) => i)
              .filter(
                (i) =>
                  parseFloat(cardEls[i].style.opacity) !== 0 &&
                  cardEls[i].style.opacity !== "0"
              );
            if (visibleIdx.length) {
              spark.active = true;
              spark.t = 0.02;
              spark.lineIdx = visibleIdx[Math.floor(Math.random() * visibleIdx.length)];
              spark.speed = 0.012 + 0.006 * Math.random();
              spark.jitter = Array.from({ length: 12 }, () => Math.random() - 0.5);
            }
          }
          lastSparkAt = now;
        }

        if (spark.active) {
          spark.t += spark.speed;
          if (spark.t >= 1) {
            spark.active = false;
            spark.el.setAttribute("opacity", "0");
            return;
          }
          const targetCard = cardEls[spark.lineIdx];
          if (
            parseFloat(targetCard.style.opacity) === 0 ||
            targetCard.style.opacity === "0"
          ) {
            spark.active = false;
            spark.el.setAttribute("opacity", "0");
            return;
          }
          const alpha =
            spark.t < 0.05
              ? spark.t / 0.05
              : spark.t > 0.95
              ? (1 - spark.t) / 0.05
              : 1;
          spark.jitter = Array.from({ length: 12 }, () => Math.random() - 0.5);
          const cr = targetCard.getBoundingClientRect();
          const tx = cr.left + cr.width / 2 - sRect.left;
          const ty = cr.top + cr.height / 2 - sRect.top;
          const dx = tx - cx;
          const dy = ty - cy;
          const len = Math.sqrt(dx * dx + dy * dy);
          const halfSpan = (24 / len) * 0.5;
          const t0 = Math.max(0, spark.t - halfSpan);
          const t1 = Math.min(1, spark.t + halfSpan);
          const nx = -dy / len;
          const ny = dx / len;
          const pts: string[] = [];
          for (let s = 0; s <= 6; s++) {
            const p = t0 + (s / 6) * (t1 - t0);
            const env = Math.sin(((p - t0) / (t1 - t0)) * Math.PI);
            const j = 1.5 * spark.jitter[s % spark.jitter.length] * env;
            pts.push(`${(cx + dx * p + nx * j).toFixed(1)},${(cy + dy * p + ny * j).toFixed(1)}`);
          }
          spark.el.setAttribute("points", pts.join(" "));
          spark.el.setAttribute("stroke", "rgba(160,190,220,0.55)");
          spark.el.setAttribute("stroke-width", "0.9");
          spark.el.setAttribute("opacity", String((0.95 * alpha).toFixed(2)));
        }
      });

      registeredRef.current = {
        manager,
        ids: [floatTask, arcTask, proxTask, linesTask],
      };

      return () => {
        manager.unregister(floatTask);
        sceneObserver.disconnect();
        manager.unregister(arcTask);
        arcObs.disconnect();
        manager.unregister(proxTask);
        manager.unregister(linesTask);
        lineVisObs.disconnect();
        window.removeEventListener("resize", onResize);
        document.removeEventListener("mousemove", onDocMouseMove);
        document.removeEventListener("touchmove", onDocTouchMove);
        document.removeEventListener("mouseup", onDocMouseUp);
        document.removeEventListener("touchend", onDocTouchEnd);
        document.removeEventListener("mousemove", onPointerMove);
        cardListeners.forEach((off) => off());
        cardEls.forEach((c) => c.parentNode?.removeChild(c));
        svgEls.forEach((s) => s.parentNode?.removeChild(s));
        scatterObserver.disconnect();
        if (scanTimeline) scanTimeline.kill();
        if (stopFlicker) stopFlicker();
        cancelRoboticSpeech();
      };
    },
    [transitionReady]
  );

  // Pin & stripe transition out to WeNotForSection
  useGSAP(() => {
    if (!pinRootRef.current || !outerWrapRef.current) return;
    const stripes = stripeRefs.current.filter(Boolean) as HTMLDivElement[];
    gsap.set(stripes, { scaleY: 0, transformOrigin: "bottom" });

    let onProgressUpdate: ((progress: number) => void) | null = null;
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: pinRootRef.current,
        start: "top top",
        pin: true,
        end: window.innerWidth < 768 ? "+=180%" : "+=300%",
        scrub: 0.6,
        anticipatePin: 1,
        pinSpacing: true,
        onUpdate: (self) => onProgressUpdate?.(self.progress),
      },
      defaults: { ease: "none" },
    });

    const weNotEl = document.querySelector(".we-not-section");
    if (weNotEl) {
      tl.to({}, { duration: window.innerWidth < 768 ? 0.1 : 0.5 });
      gsap.set(weNotEl, { marginTop: "-100vh", ease: "none" });
    }

    tl.addLabel("stripes_start");
    for (let i = 0; i < 5; i++) {
      const startAt = (0.3 * (4 - i)) / 4;
      tl.to(stripes[i], { scaleY: 1, duration: 0.3, ease: "none" }, `stripes_start+=${startAt}`);
    }

    const threshold =
      ((tl.labels.stripes_start ?? 0) + (window.innerWidth < 768 ? 0.3 : 0.5)) /
      tl.duration();

    onProgressUpdate = (progress) => {
      const shouldSuspend = progress >= threshold;
      if (shouldSuspend === suspendedRef.current) return;
      const reg = registeredRef.current;
      if (!reg) return;
      const scene = sceneRef.current;
      if (shouldSuspend) {
        reg.ids.forEach((id) => reg.manager.suspend(id, "stripes-80"));
        suspendedRef.current = true;
        scene?.querySelectorAll<HTMLElement>(".vcard").forEach((c) => {
          c.style.pointerEvents = "none";
        });
      } else {
        reg.ids.forEach((id) => reg.manager.resume(id, "stripes-80"));
        suspendedRef.current = false;
        scene?.querySelectorAll<HTMLElement>(".vcard").forEach((c) => {
          if (c.style.opacity !== "0") c.style.pointerEvents = "";
        });
      }
    };

    const refresh = () => tl.scrollTrigger?.refresh();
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
    let ro: ResizeObserver | null = new ResizeObserver(() => {
      const st = tl.scrollTrigger;
      if (st && st.progress > 0) {
        ro?.disconnect();
        ro = null;
        return;
      }
      cancelAnimationFrame(raf2);
      raf2 = requestAnimationFrame(refresh);
    });
    ro.observe(document.body);

    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
      window.removeEventListener("load", onLoad);
      ro?.disconnect();
      tl.scrollTrigger?.kill();
      tl.kill();
    };
  }, []);

  return (
    <div ref={outerWrapRef}>
      <div
        ref={pinRootRef}
        className="relative ts-root min-h-dvh w-full overflow-hidden"
      >
        <div className="absolute inset-0 pointer-events-none flex flex-col w-full h-full z-[10001]">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              ref={(el) => {
                stripeRefs.current[i] = el;
              }}
              className="flex-1 w-full"
              style={{
                backgroundColor: "#F7F7F7",
                willChange: "transform",
                transformOrigin: "bottom",
                marginTop: i > 0 ? "-1px" : undefined,
                paddingBottom: "1px",
                zIndex: 10001,
                pointerEvents: "auto",
              }}
            />
          ))}
        </div>

        <div
          ref={sceneRef}
          className="ts-scene relative w-screen min-h-dvh h-dvh overflow-hidden"
        >
          <div
            ref={crtRef}
            className="ts-crt absolute inset-0 z-200 pointer-events-none"
          />
          <div
            ref={vignetteRef}
            className="ts-vignette absolute inset-0 z-199 pointer-events-none"
          />
          <div
            ref={centerFrameRef}
            className="ts-center-frame absolute z-9999 pointer-events-none"
            style={{
              left: "50%",
              top: "50%",
              transform: "translate(-50%, -50%)",
            }}
          >
            <div
              ref={frameOuterRef}
              className="ts-frame-outer absolute rounded-lg pointer-events-none"
              style={{
                border: "1px solid #191D21",
                background: "var(--ts-color-bg)",
              }}
            />
            <div
              ref={frameInnerRef}
              className="ts-center-frame-inner relative rounded-lg overflow-hidden flex items-center justify-center"
              style={{ background: "var(--ts-color-bg)" }}
            >
              <div
                ref={hintRef}
                className="ts-frame-hint absolute inset-0 flex items-center justify-center text-center uppercase z-2 pointer-events-none title"
                style={{ color: "var(--ts-color-hint)", padding: "0 32px" }}
              >
                DRAG A MEMBER TO IDENTIFY
              </div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                ref={previewImgRef}
                className="absolute inset-0 w-full h-full object-cover opacity-0 pointer-events-none z-2"
                alt=""
              />
              <video
                ref={videoRef}
                className="absolute inset-0 w-full h-full object-cover opacity-0 pointer-events-none z-1"
                muted
                playsInline
                preload="metadata"
              />
              <div
                ref={scanOverlayRef}
                className="absolute inset-0 z-15 opacity-0 pointer-events-none"
                style={{ background: "transparent" }}
              />
              <div
                ref={scanLineRef}
                className="ts-scan-line absolute left-0 w-full h-px top-0 z-20 opacity-0 pointer-events-none"
              />
              <div
                ref={detectionRef}
                className="ts-frame-detection absolute inset-0 z-18 flex flex-col items-center justify-center pointer-events-none opacity-0"
              >
                <div
                  ref={idLabelRef}
                  className="title opacity-0 text-center"
                  style={{ color: "var(--ts-color-scan-id)" }}
                >
                  IDENTIFYING...
                </div>
                <div
                  className="scan-id-bar overflow-hidden mt-1.5 rounded-[1px]"
                  style={{
                    width: "60px",
                    height: "1.5px",
                    background: "rgba(255,255,255,0.12)",
                  }}
                >
                  <div
                    ref={progressBarRef}
                    className="h-full w-0 rounded-[1px]"
                    style={{ background: "rgba(255,255,255,0.55)" }}
                  />
                </div>
                <div
                  ref={detectedLabelRef}
                  className="title opacity-0 text-center"
                  style={{ color: "var(--ts-color-detected)" }}
                />
              </div>
              <div
                ref={hudWrapRef}
                className="absolute inset-0 z-17 pointer-events-none opacity-0"
              >
                <div className="absolute bottom-8 left-3.5 flex flex-col gap-0.75">
                  <div
                    ref={hudLabelRef}
                    className="title"
                    style={{ color: "rgba(255,255,255,0.5)" }}
                  />
                </div>
              </div>
            </div>
            <canvas
              ref={arcCanvasRef}
              className="ts-arc-canvas absolute rounded-lg pointer-events-none z-4"
            />
            <div
              ref={captionRef}
              className="ts-frame-caption absolute text-center opacity-0 pointer-events-none flex flex-col items-center"
              style={{
                top: "calc(100% + 32px)",
                left: "50%",
                transform: "translateX(-50%)",
                width: "320px",
              }}
            >
              <div className="ts-frame-name-row block mb-1">
                <div
                  ref={nameRef}
                  className="ts-frame-name small uppercase"
                  style={{ color: "var(--ts-color-name)" }}
                />
              </div>
              <div
                ref={roleRef}
                className="ts-frame-role text-sm lg:text-[0.688rem] 2xl:text-xs leading-none -tracking-[0.02em] uppercase"
                style={{ color: "var(--ts-color-role)" }}
              />
            </div>
          </div>

          <div className="absolute bottom-20 tr__container w-full justify-end z-10000 text-light-font hidden lg:flex">
            <ContactCTA
              text="Connect with WaltX"
              styleVars={{ buttonWrapperColor: "#D8D8D8" }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export function CultureSection() {
  return (
    <section className="bg-[#040508]">
      <div className="tr__container relative w-full text-light-font flex flex-col">
        <div className="min-h-dvh flex flex-col justify-center items-center py-37.5 gap-20">
          <div className="grid grid-cols-12 gap-x-6 w-full">
            <BlurTextReveal
              as="h2"
              text="Different"
              animationType="chars"
              stagger={0.08}
              className="mrquee-text leading-[0.8]! uppercase z-2 col-span-12 md:col-span-11 md:col-start-2 whitespace-nowrap"
            />
            <BlurTextReveal
              as="h2"
              text="skills. One"
              animationType="chars"
              stagger={0.08}
              className="mrquee-text leading-[0.8]! uppercase z-2 col-span-12 md:col-span-8 md:col-start-4 whitespace-nowrap text-center md:text-left"
            />
            <BlurTextReveal
              as="h2"
              text="standard."
              animationType="chars"
              stagger={0.08}
              className="mrquee-text leading-[0.8]! uppercase z-2 col-span-12 md:col-span-6 md:col-start-7 whitespace-nowrap text-right md:text-left"
            />
            <div className="relative col-span-12 lg:col-span-8 lg:col-start-4 max-w-[20rem] mt-10 lg:mt-0 mx-auto lg:mx-0 text-center lg:text-left">
              <BlurTextReveal
                as="span"
                text="A collective shaped by shared standards, not job titles."
                animationType="words"
                stagger={0.05}
                className="title uppercase z-2 lg:absolute lg:-translate-y-full block"
              />
            </div>
          </div>

          <div className="block lg:hidden">
            <ContactCTA
              text="Connect with WaltX"
              styleVars={{ buttonWrapperColor: "#D8D8D8" }}
            />
          </div>
        </div>

        <LinePlusBlock
          lineClass="bg-[#2F323B] left-1/2! -translate-x-1/2"
          plusClass="col-span-12 mx-auto"
          iconColor="#D8D8D8"
        />

        <div className="pt-25 flex flex-col items-center text-center gap-6">
          <BlurTextReveal as="h2" text="Our team" animationType="chars" stagger={0.08} />
          <FadeInOnScroll delay={0.3} className="max-w-86">
            <p className="small">
              Let&apos;s give it up for our designers, coders, and strategists
              who make it all happen!
            </p>
          </FadeInOnScroll>
        </div>
      </div>

      <TeamScanner />
    </section>
  );
}

export default CultureSection;
