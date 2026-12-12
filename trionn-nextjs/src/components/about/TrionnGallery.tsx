"use client";

import { CSSProperties, useRef, useSyncExternalStore } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import BlurTextReveal from "@/components/common/BlurTextReveal";
import FadeInOnScroll from "@/components/common/FadeInOnScroll";
import { useTransitionReady } from "@/lib/transitionEvents";
import styles from "./TrionnGallery.module.css";

gsap.registerPlugin(ScrollTrigger);

const DEFAULT_BG = "#C3C3C3";

interface GalleryItem {
  src: string;
  alt: string;
  width: { desktop: string; mobile: string };
  aspectRatio: string;
  position: { desktop: [number, number]; mobile: [number, number] };
}

const GALLERY_ITEMS: GalleryItem[] = [
  { src: "/gallery/gallery-01.webp", alt: "", width: { desktop: "clamp(15rem, 25vw, 26.25rem)", mobile: "50vw" }, aspectRatio: "1.38 / 1", position: { desktop: [0.15, 0.17], mobile: [0.3, 0.14] } },
  { src: "/gallery/gallery-02.webp", alt: "", width: { desktop: "clamp(10.313rem, 17vw, 17.813rem)", mobile: "30vw" }, aspectRatio: "0.76 / 1", position: { desktop: [0.38, 0.16], mobile: [0.72, 0.16] } },
  { src: "/gallery/gallery-03.webp", alt: "", width: { desktop: "clamp(16.25rem, 28vw, 28.438rem)", mobile: "54vw" }, aspectRatio: "1.55 / 1", position: { desktop: [0.7, 0.17], mobile: [0.47, 0.3] } },
  { src: "/gallery/gallery-04.webp", alt: "", width: { desktop: "clamp(10.313rem, 17vw, 17.813rem)", mobile: "32vw" }, aspectRatio: "0.72 / 1", position: { desktop: [0.86, 0.32], mobile: [0.25, 0.43] } },
  { src: "/gallery/gallery-05.webp", alt: "", width: { desktop: "clamp(15.625rem, 26vw, 26.875rem)", mobile: "48vw" }, aspectRatio: "1.28 / 1", position: { desktop: [0.18, 0.43], mobile: [0.73, 0.43] } },
  { src: "/gallery/gallery-06.webp", alt: "", width: { desktop: "clamp(10.625rem, 18vw, 18.75rem)", mobile: "30vw" }, aspectRatio: "0.78 / 1", position: { desktop: [0.46, 0.44], mobile: [0.42, 0.57] } },
  { src: "/gallery/gallery-07.webp", alt: "", width: { desktop: "clamp(16.875rem, 29vw, 29.375rem)", mobile: "56vw" }, aspectRatio: "1.62 / 1", position: { desktop: [0.73, 0.47], mobile: [0.72, 0.67] } },
  { src: "/gallery/gallery-08.webp", alt: "", width: { desktop: "clamp(9.688rem, 16vw, 16.875rem)", mobile: "28vw" }, aspectRatio: "0.7 / 1", position: { desktop: [0.28, 0.69], mobile: [0.27, 0.71] } },
  { src: "/gallery/gallery-09.webp", alt: "", width: { desktop: "clamp(15.313rem, 25vw, 25.938rem)", mobile: "48vw" }, aspectRatio: "1.34 / 1", position: { desktop: [0.57, 0.71], mobile: [0.5, 0.84] } },
  { src: "/gallery/gallery-10.webp", alt: "", width: { desktop: "clamp(10.313rem, 17vw, 17.813rem)", mobile: "30vw" }, aspectRatio: "0.74 / 1", position: { desktop: [0.82, 0.69], mobile: [0.76, 0.84] } },
  { src: "/gallery/gallery-11.webp", alt: "", width: { desktop: "clamp(16.875rem, 29vw, 29.375rem)", mobile: "56vw" }, aspectRatio: "1.62 / 1", position: { desktop: [0.5, 0.86], mobile: [0.15, 0.27] } },
];

export function TrionnGallery() {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const stripeRefs = useRef<(HTMLDivElement | null)[]>([]);
  const transitionReady = useTransitionReady();
  const isClient = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );

  useGSAP(
    () => {
      if (!transitionReady) return;
      const section = sectionRef.current;
      const stage = stageRef.current;
      if (!section || !stage) return;

      const items = gsap.utils.toArray<HTMLElement>(
        stage.querySelectorAll(`.${styles.galleryItem}`)
      );
      let topZ = 50;
      let flipping = false;
      let scrollTl: gsap.core.Timeline | null = null;
      let stripeTl: gsap.core.Timeline | null = null;

      const tweenBg = (color: string, duration = 1.15) => {
        gsap.to([document.body, section, stage], {
          backgroundColor: color,
          duration,
          ease: "power2.inOut",
          overwrite: "auto",
        });
      };

      const computeTone = async (figure: HTMLElement) => {
        const img = figure.querySelector("img");
        if (!img) return;
        try {
          if (!img.complete || img.naturalWidth === 0) await img.decode();
          const canvas = document.createElement("canvas");
          const ctx = canvas.getContext("2d", { willReadFrequently: true });
          canvas.width = 72;
          canvas.height = 72;
          if (!ctx) {
            figure.dataset.bgTone = DEFAULT_BG;
            return;
          }
          ctx.drawImage(img, 0, 0, 72, 72);
          const data = ctx.getImageData(0, 0, 72, 72).data;
          const buckets = new Map<
            string,
            { count: number; r: number; g: number; b: number; score: number }
          >();
          for (let i = 0; i < data.length; i += 4) {
            if (data[i + 3] < 220) continue;
            const r = data[i];
            const g = data[i + 1];
            const b = data[i + 2];
            const hi = Math.max(r, g, b);
            const lo = Math.min(r, g, b);
            const lum = (r + g + b) / 3;
            const chroma = hi - lo;
            if (lum < 25 || lum > 245 || chroma < 12) continue;
            const key = `${22 * Math.round(r / 22)},${22 * Math.round(g / 22)},${
              22 * Math.round(b / 22)
            }`;
            const bkt = buckets.get(key) || { count: 0, r: 0, g: 0, b: 0, score: 0 };
            bkt.count += 1;
            bkt.r += r;
            bkt.g += g;
            bkt.b += b;
            bkt.score += 1.9 * chroma + 0.1 * Math.abs(150 - lum);
            buckets.set(key, bkt);
          }

          let best: { count: number; r: number; g: number; b: number; score: number } | null =
            null;
          let bestVal = -Infinity;
          buckets.forEach((b) => {
            const v = 2 * b.count + 0.12 * b.score;
            if (v > bestVal) {
              best = b;
              bestVal = v;
            }
          });
          const avg = best
            ? {
                r: Math.round((best as { r: number; count: number }).r / (best as { count: number }).count),
                g: Math.round((best as { g: number; count: number }).g / (best as { count: number }).count),
                b: Math.round((best as { b: number; count: number }).b / (best as { count: number }).count),
              }
            : { r: 195, g: 195, b: 195 };

          figure.dataset.bgTone = `rgb(${Math.min(
            246,
            Math.round(0.24 * avg.r + 185.44)
          )}, ${Math.min(246, Math.round(0.24 * avg.g + 185.44))}, ${Math.min(
            246,
            Math.round(0.24 * avg.b + 185.44)
          )})`;
        } catch {
          figure.dataset.bgTone = DEFAULT_BG;
        }
      };

      const clamp = (v: number, min: number, max: number) => Math.min(Math.max(v, min), max);
      const rand = (min: number, max: number) => min + Math.random() * (max - min);
      const resetCardInner = (el: HTMLElement) => {
        const inner = el.querySelector(`.${styles.cardInner}`);
        if (inner) gsap.set(inner, { x: 0, y: 0, rotation: 0, scale: 1, opacity: 1 });
      };

      const buildTimeline = () => {
        if (scrollTl) {
          scrollTl.scrollTrigger?.kill();
          scrollTl.kill();
        }
        gsap.set(items, { xPercent: -50, yPercent: -50, opacity: 1, scale: 0.9 });

        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const compact = vw <= 768;
        const margin = compact ? 14 : 28;
        const shuffledSlots = GALLERY_ITEMS.map((item) =>
          compact ? item.position.mobile : item.position.desktop
        )
          .map((cell) => ({ cell, sort: Math.random() }))
          .sort((a, b) => a.sort - b.sort)
          .map((x) => x.cell);

        const targets = items.map((el, idx) => {
          const rect = el.getBoundingClientRect();
          const r = rand(-4, 4);
          const rad = (Math.abs(r) * Math.PI) / 180;
          const bw = Math.abs(rect.width * Math.cos(rad)) + Math.abs(rect.height * Math.sin(rad));
          const bh = Math.abs(rect.width * Math.sin(rad)) + Math.abs(rect.height * Math.cos(rad));
          const slot = shuffledSlots[idx];
          const jx = compact ? rand(-12, 12) : rand(-36, 36);
          const jy = compact ? rand(-10, 10) : rand(-24, 24);
          return {
            x: clamp(slot[0] * vw - vw / 2 + jx, -vw / 2 + bw / 2 + margin, vw / 2 - bw / 2 - margin),
            y: clamp(slot[1] * vh - vh / 2 + jy, -vh / 2 + bh / 2 + 100, vh / 2 - bh / 2 - 100),
            r,
            s: 1,
          };
        });

        const dist = 0.72 * Math.max(vw, vh);
        const startOffsets = [
          { x: -vw / 2 - dist, y: -vh / 2 - 80 },
          { x: vw / 2 + dist, y: -vh / 2 + 30 },
          { x: -vw / 2 - dist, y: vh / 2 + 70 },
          { x: vw / 2 + dist, y: vh / 2 + 20 },
          { x: -80, y: -vh / 2 - dist },
          { x: 130, y: vh / 2 + dist },
          { x: -vw / 2 - dist, y: 20 },
          { x: vw / 2 + dist, y: -100 },
          { x: -220, y: vh / 2 + dist },
          { x: 260, y: -vh / 2 - dist },
        ];

        items.forEach((el, idx) => {
          const off = startOffsets[idx % startOffsets.length];
          const target = targets[idx];
          gsap.set(el, {
            xPercent: -50,
            yPercent: -50,
            x: off.x,
            y: off.y,
            rotate: 1.5 * target.r,
            scale: 0.92,
            opacity: 1,
            zIndex: idx + 3,
          });
          const img = el.querySelector("img");
          if (img) gsap.set(img, { scale: 1.04 });
          resetCardInner(el);
        });

        const footerCutoff = 3 / 7;
        if (stripeTl) {
          stripeTl.kill();
          stripeTl = null;
        }
        const stripes = stripeRefs.current.filter(Boolean) as HTMLDivElement[];
        if (stripes.length > 0) {
          const st = gsap.timeline({ paused: true, defaults: { ease: "none" } });
          st.addLabel("stripes_start");
          for (let i = 0; i < stripes.length; i++) {
            const at = (0.3 * (stripes.length - 1 - i)) / (stripes.length - 1 || 1);
            st.to(stripes[i], { scaleY: 1, duration: 0.3, ease: "none" }, `stripes_start+=${at}`);
          }
          const footer = document.getElementById("site-footer");
          if (footer) {
            gsap.set(footer, {
              marginTop: "-100dvh",
              yPercent: 100,
              willChange: "transform",
              force3D: true,
            });
            st.to(
              footer,
              { yPercent: 0, ease: "none" },
              compact ? "stripes_start-=1.4" : "stripes_start-=1.2"
            );
          }
          st.to({}, { duration: 0.1 });
          stripeTl = st;
        }

        scrollTl = gsap.timeline({
          defaults: { ease: "power3.out" },
          scrollTrigger: {
            trigger: section,
            start: "top top",
            end: "+=700%",
            scrub: 0.6,
            pin: true,
            pinSpacing: true,
            anticipatePin: 1,
            onUpdate: (self) => {
              if (self.progress < 0.02) {
                items.forEach((el, idx) => {
                  resetCardInner(el);
                  gsap.set(el, { zIndex: idx + 3 });
                });
                topZ = 50;
                tweenBg(DEFAULT_BG, 1.25);
              }
              const sProg = Math.max(0, Math.min(1, (self.progress - footerCutoff) / (1 - footerCutoff)));
              stripeTl?.progress(sProg);
            },
            onLeave: () => tweenBg(DEFAULT_BG, 1.35),
            onLeaveBack: () => tweenBg(DEFAULT_BG, 1.35),
          },
        });

        items.forEach((el, idx) => {
          const t = targets[idx];
          scrollTl!.to(el, { x: t.x, y: t.y, rotate: t.r, scale: t.s, duration: 1.2 }, 0.34 * idx);
          const img = el.querySelector("img");
          if (img) scrollTl!.to(img, { scale: 1, duration: 1.2 }, 0.34 * idx);
        });
        scrollTl.to(items, { duration: 0.8 });
      };

      const listeners: { el: HTMLElement; type: string; fn: EventListener }[] = [];
      items.forEach((el) => computeTone(el));

      items.forEach((el) => {
        const inner = el.querySelector<HTMLElement>(`.${styles.cardInner}`);
        if (!inner) return;

        const onEnter = () => {
          if (!flipping) {
            gsap.to(inner, { scale: 1.025, duration: 0.22, ease: "power2.out", overwrite: "auto" });
          }
        };
        const onLeave = () => {
          if (!flipping) {
            gsap.to(inner, { scale: 1, duration: 0.26, ease: "power2.out", overwrite: "auto" });
          }
        };
        const onClick = () => {
          if (flipping) return;
          flipping = true;
          topZ += 1;
          const dir = Number(gsap.getProperty(el, "x")) < 0 ? 1 : -1;
          const shift = 38 * dir;
          const tone = el.dataset.bgTone;
          if (tone && tone !== DEFAULT_BG) tweenBg(tone, 0.95);
          else void computeTone(el).then(() => tweenBg(el.dataset.bgTone || DEFAULT_BG, 0.95));

          const rect = el.getBoundingClientRect();
          const cx = rect.left + rect.width / 2;
          const cy = rect.top + rect.height / 2;

          items.forEach((other) => {
            if (other === el) return;
            const oRect = other.getBoundingClientRect();
            if (
              rect.right < oRect.left ||
              rect.left > oRect.right ||
              rect.bottom < oRect.top ||
              rect.top > oRect.bottom
            ) {
              return;
            }
            const oInner = other.querySelector(`.${styles.cardInner}`);
            if (!oInner) return;
            const ox = oRect.left + oRect.width / 2 >= cx ? 1 : -1;
            const oy = oRect.top + oRect.height / 2 >= cy ? 1 : -1;
            gsap.killTweensOf(oInner);
            gsap
              .timeline({ defaults: { overwrite: "auto" } })
              .to(oInner, {
                x: ox * gsap.utils.random(18, 34),
                y: oy * gsap.utils.random(12, 24),
                rotation: ox * gsap.utils.random(1.4, 2.8),
                scale: 0.992,
                duration: 0.34,
                ease: "power3.out",
              })
              .to(oInner, { x: 0, y: 0, rotation: 0, scale: 1, duration: 0.52, ease: "power3.out" });
          });

          gsap
            .timeline({
              defaults: { overwrite: "auto" },
              onComplete: () => {
                resetCardInner(el);
                flipping = false;
              },
            })
            .to(inner, {
              x: shift,
              y: -30,
              rotation: 4.5 * dir,
              scale: 1.035,
              opacity: 0.18,
              duration: 0.34,
              ease: "power3.out",
            })
            .set(el, { zIndex: topZ })
            .set(inner, { x: 0.42 * shift, y: -12.6, rotation: 1.6 * dir, scale: 1.02 })
            .to(inner, {
              x: 0,
              y: 0,
              rotation: 0,
              scale: 1,
              opacity: 1,
              duration: 0.56,
              ease: "power3.out",
            });
        };

        el.addEventListener("mouseenter", onEnter);
        el.addEventListener("mouseleave", onLeave);
        el.addEventListener("click", onClick);
        listeners.push({ el, type: "mouseenter", fn: onEnter });
        listeners.push({ el, type: "mouseleave", fn: onLeave });
        listeners.push({ el, type: "click", fn: onClick });
      });

      buildTimeline();

      let resizeTimer: ReturnType<typeof setTimeout> | undefined;
      const onResize = () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => buildTimeline(), 180);
      };
      window.addEventListener("resize", onResize);

      const refresh = () => scrollTl?.scrollTrigger?.refresh();
      window.addEventListener("trionn:about-hero-loaded", refresh);

      return () => {
        window.removeEventListener("resize", onResize);
        clearTimeout(resizeTimer);
        listeners.forEach(({ el, type, fn }) => el.removeEventListener(type, fn));
        window.removeEventListener("trionn:about-hero-loaded", refresh);
        if (scrollTl) {
          scrollTl.scrollTrigger?.kill();
          scrollTl.kill();
          scrollTl = null;
        }
        if (stripeTl) {
          stripeTl.kill();
          stripeTl = null;
        }
      };
    },
    { scope: sectionRef, dependencies: [transitionReady] }
  );

  return (
    <section
      ref={sectionRef}
      className="h-dvh overflow-hidden relative bg-[#c3c3c3] will-change-transform translate-z-0 z-10 text-dark-font -top-px!"
    >
      <div
        ref={stageRef}
        className="overflow-hidden relative bg-[#c3c3c3] h-dvh w-screen transform-[translate3d(0,0,0)] will-change-transform contain-[layout_paint]"
      >
        <div className="absolute top-1/2 left-1/2 -translate-1/2 text-center z-1 pointer-events-none w-[min(50rem,82vw)]">
          <BlurTextReveal
            as="h2"
            text="Work hard. Play loud."
            animationType="chars"
            stagger={0.05}
            className="mb-6"
          />
          <FadeInOnScroll delay={0.3} className="max-w-90 sm:max-w-105 mx-auto">
            <p className="small">
              Visual snapshots across our product engineering environment and
              UAE leisure platforms.
            </p>
          </FadeInOnScroll>
        </div>

        {GALLERY_ITEMS.map((item) => (
          <figure
            key={item.src}
            className={styles.galleryItem}
            style={
              {
                "--gallery-w": item.width.desktop,
                "--gallery-w-mobile": item.width.mobile,
                aspectRatio: item.aspectRatio,
              } as CSSProperties
            }
          >
            <div className={styles.cardInner}>
              {isClient && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={item.src} alt={item.alt} crossOrigin="anonymous" />
              )}
            </div>
          </figure>
        ))}
      </div>

      <div
        className="absolute inset-0 pointer-events-none flex flex-col w-full h-full"
        style={{ zIndex: 98 }}
      >
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={`stripe-${i}`}
            ref={(el) => {
              if (el) stripeRefs.current[i] = el;
            }}
            className="will-change-transform"
            style={{
              flex: 1,
              width: "100%",
              marginTop: i > 0 ? "-1px" : undefined,
              paddingBottom: "1px",
              backgroundColor: "#040508",
              transform: "scaleY(0)",
              transformOrigin: "bottom",
              willChange: "transform",
            }}
          />
        ))}
      </div>
    </section>
  );
}

export default TrionnGallery;
