"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import BlurTextReveal from "@/components/common/BlurTextReveal";
import FadeInOnScroll from "@/components/common/FadeInOnScroll";
import LinePlusBlock from "@/components/common/LinePlusBlock";
import Marquee from "@/components/common/Marquee";
import { partnersLogo } from "@/data/siteData";
import { useTransitionReady } from "@/lib/transitionEvents";

gsap.registerPlugin(ScrollTrigger);

const DIGITS = Array.from({ length: 10 }, (_, i) => i);

function OdometerValue({
  value,
  duration = 2,
  className = "",
  trigger = false,
}: {
  value: string;
  duration?: number;
  className?: string;
  trigger?: boolean;
}) {
  const rootRef = useRef<HTMLSpanElement | null>(null);
  const colRefs = useRef<(HTMLDivElement | null)[]>([]);
  const rulerRef = useRef<HTMLSpanElement>(null);
  const [cellHeight, setCellHeight] = useState(0);
  const playedRef = useRef(false);
  const trigRef = useRef(false);
  const [inView, setInView] = useState(false);

  const tokens = useMemo(
    () =>
      String(value)
        .split("")
        .map((ch) =>
          /\d/.test(ch)
            ? { type: "digit" as const, value: Number(ch) }
            : { type: "static" as const, value: ch }
        ),
    [value]
  );

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          io.disconnect();
        }
      },
      { threshold: 0.5 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useLayoutEffect(() => {
    const ruler = rulerRef.current;
    if (!ruler) return;
    const measure = () => {
      const h = ruler.offsetHeight;
      if (h > 0) setCellHeight((prev) => (Math.abs(prev - h) > 0.5 ? h : prev));
    };
    measure();
    let cancelled = false;
    document.fonts?.ready?.then(() => {
      if (!cancelled) measure();
    });
    const ro = new ResizeObserver(measure);
    ro.observe(ruler);
    window.addEventListener("resize", measure);
    const raf = requestAnimationFrame(measure);
    return () => {
      cancelled = true;
      ro.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", measure);
    };
  }, []);

  const animateDigits = useCallback(() => {
    let digitIdx = 0;
    tokens.forEach((tok, i) => {
      if (tok.type !== "digit") return;
      const col = colRefs.current[i];
      if (!col) return;
      gsap.killTweensOf(col);
      gsap.set(col, { y: 0 });
      gsap.to(col, {
        y: -tok.value * cellHeight,
        duration,
        delay: 0.1 * digitIdx,
        ease: "power3.inOut",
      });
      digitIdx++;
    });
  }, [tokens, cellHeight, duration]);

  useEffect(() => {
    if (!cellHeight || !playedRef.current) return;
    tokens.forEach((tok, i) => {
      if (tok.type !== "digit") return;
      const col = colRefs.current[i];
      if (col) {
        gsap.killTweensOf(col);
        gsap.set(col, { y: -tok.value * cellHeight });
      }
    });
  }, [cellHeight, tokens]);

  useEffect(() => {
    if (!cellHeight) return;
    if (inView && !playedRef.current) {
      animateDigits();
      playedRef.current = true;
    }
    if (trigger && !trigRef.current) {
      animateDigits();
    }
    trigRef.current = trigger;
  }, [inView, trigger, cellHeight, animateDigits]);

  return (
    <span className="relative inline-flex" ref={rootRef}>
      <span
        ref={rulerRef}
        className={`pointer-events-none absolute inline-block tabular-nums opacity-0 ${className}`}
        aria-hidden="true"
      >
        0
      </span>
      <span
        className={`pr-2 whitespace-nowrap tabular-nums ${className} ${
          cellHeight > 0 ? "invisible" : "visible"
        }`}
      >
        {value}
      </span>
      {cellHeight > 0 && (
        <div
          className={`absolute inset-0 flex justify-center overflow-hidden ${className}`}
          style={{ height: cellHeight }}
        >
          {tokens.map((tok, idx) =>
            tok.type === "static" ? (
              <span
                key={idx}
                className="inline-flex items-center justify-center tabular-nums"
                style={{ height: cellHeight }}
              >
                {tok.value}
              </span>
            ) : (
              <div
                key={idx}
                className="flex flex-col"
                ref={(el) => {
                  colRefs.current[idx] = el;
                }}
              >
                {DIGITS.map((d) => (
                  <span
                    key={d}
                    className="inline-flex items-center justify-center tabular-nums"
                    style={{ height: cellHeight }}
                  >
                    {d}
                  </span>
                ))}
              </div>
            )
          )}
        </div>
      )}
    </span>
  );
}

const AWARD_LOGOS = [
  "/images/awwwards.svg",
  "/images/ccda.svg",
  "/images/thefwa.svg",
  "/images/csswinner.svg",
  "/images/adesignaward.svg",
  "/images/gsap.svg",
];

function FeaturedAwardsCard() {
  const cardRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (!cardRef.current) return;
      const imgs = gsap.utils.toArray<HTMLElement>(
        cardRef.current.querySelectorAll("[data-img]")
      );
      if (!imgs.length) return;
      gsap.set(imgs, { opacity: 0 });
      gsap.set(imgs[0], { opacity: 1 });
      const tl = gsap.timeline({ repeat: -1 });
      imgs.forEach((img, i) => {
        const next = imgs[(i + 1) % imgs.length];
        tl.to(img, { opacity: 0, duration: 1.2, ease: "power1.inOut" }, "+=2").to(
          next,
          { opacity: 1, duration: 1.2, ease: "power1.inOut" },
          "<"
        );
      });
    },
    { scope: cardRef }
  );

  return (
    <div
      ref={cardRef}
      data-kf-card="true"
      className="featured-card shrink-0 w-[85vw] md:w-[380px] lg:w-full max-w-99 max-md:h-[50svh] max-md:max-h-110 max-md:min-h-[300px] md:h-122 rounded-lg bg-black text-light-font overflow-hidden relative transition-colors duration-500 will-change-transform backface-hidden transform-3d"
    >
      <video
        autoPlay
        src="/video/awards-card-video.mp4"
        muted
        playsInline
        loop
        preload="auto"
        className="absolute inset-0 w-full h-full object-cover hidden md:block"
      />
      <video
        autoPlay
        src="/video/awards-card-video_m.mp4"
        muted
        playsInline
        loop
        preload="auto"
        className="absolute inset-0 w-full h-full object-cover md:hidden"
      />
      <div className="relative z-2 h-full p-8 lg:p-10 flex flex-col justify-between">
        <span className="text-light-font title block">UAE Leisure Platforms</span>
        <div>
          <div className="relative w-4/12 h-12 flex items-end justify-end mb-2 awards-logo-list">
            {AWARD_LOGOS.map((src, i) => (
              <Image
                key={i}
                src={src}
                className="absolute mt-auto w-auto! max-w-30 max-h-20 object-contain"
                data-img="true"
                fill
                alt={`Platform highlight ${i}`}
              />
            ))}
          </div>
          <div className="flex justify-between items-center gap-x-6">
            <p className="small opacity-80 w-9/12">
              Dedicated consumer platforms across yachting, dining, nightlife, and travel.
            </p>
            <span className="flex items-start tabular-nums text-light-font number-small">
              <OdometerValue value="6" className="max-h-12" duration={1.55} />
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

function ProjectsCompletedCard() {
  return (
    <div
      data-kf-card="true"
      className="project-card relative shrink-0 w-[85vw] md:w-[380px] lg:w-full max-w-99 max-md:h-[50svh] max-md:max-h-110 max-md:min-h-[300px] md:h-122 rounded-lg bg-cream p-8 lg:p-10 flex flex-col justify-between overflow-hidden transition-colors duration-500 text-center will-change-transform backface-hidden transform-3d"
    >
      <span className="title block text-dark-font">Masdar City Licence</span>
      <div className="flex flex-col items-center justify-center flex-1 relative">
        <div className="w-50 h-50 rounded-full bg-white absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
        <div className="relative z-2 flex items-center">
          <span className="flex items-start tabular-nums text-dark-font number-small">
            <OdometerValue value="14979" className="max-h-12" duration={1.85} />
          </span>
        </div>
      </div>
      <p className="small text-dark-font opacity-80">
        Registered in Masdar City, <br />
        Abu Dhabi under Licence MC 14979.
      </p>
    </div>
  );
}

function TeamMembersCard() {
  const deskVidRef = useRef<HTMLVideoElement>(null);
  const mobVidRef = useRef<HTMLVideoElement>(null);

  return (
    <div
      data-kf-card="true"
      onMouseEnter={() => {
        for (const v of [deskVidRef.current, mobVidRef.current]) {
          if (v) {
            v.currentTime = 0;
            v.play().catch(() => {});
          }
        }
      }}
      onMouseLeave={() => {
        for (const v of [deskVidRef.current, mobVidRef.current]) {
          if (v) {
            v.pause();
            v.currentTime = 0;
          }
        }
      }}
      className="team-card shrink-0 w-[85vw] md:w-[380px] lg:w-full max-w-99 max-md:h-[50svh] max-md:max-h-110 max-md:min-h-[300px] md:h-122 rounded-lg bg-[#2F3135] text-light-font overflow-hidden relative transition-colors duration-500 will-change-transform backface-hidden transform-3d"
    >
      <div className="relative z-3 h-full p-8 lg:p-10 flex flex-col justify-between">
        <span className="title block text-right">Product Ecosystem</span>
        <div className="team-video overflow-hidden max-lg:py-4 lg:py-10 max-lg:flex-1 rounded-sm">
          <video
            ref={deskVidRef}
            src="/video/team/rushi.mp4#t=0.1"
            muted
            playsInline
            preload="auto"
            disableRemotePlayback
            className="w-full h-full object-cover object-top rounded-sm scale-101 hidden md:block"
          />
          <video
            ref={mobVidRef}
            src="/video/team/rushi_m.mp4#t=0.1"
            muted
            playsInline
            preload="auto"
            disableRemotePlayback
            className="w-full h-full object-cover object-top rounded-sm scale-101 md:hidden"
          />
        </div>
        <div className="flex items-end justify-between">
          <p className="small text-light-font/60">
            AI-native discovery <br />
            for UAE leisure.
          </p>
          <span className="flex items-start tabular-nums text-light-font number-small">
            <OdometerValue value="6" className="max-h-12" duration={1.55} />
          </span>
        </div>
      </div>
    </div>
  );
}

export function KeyFactsSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const transitionReady = useTransitionReady();

  useGSAP(
    () => {
      if (!transitionReady || !sectionRef.current) return;
      const section = sectionRef.current;
      const cards = gsap.utils.toArray<HTMLElement>(
        section.querySelectorAll("[data-kf-card]")
      );
      if (cards.length !== 3) return;
      const list = section.querySelector<HTMLElement>(".key-card-list");

      gsap.set(cards, { autoAlpha: 0, force3D: true });
      const mm = gsap.matchMedia();

      mm.add("(min-width: 768px)", () => {
        gsap.set(cards, { rotateX: -92, transformOrigin: "center top" });
        gsap
          .timeline({
            scrollTrigger: {
              id: "keyfacts-cards-desktop",
              trigger: section,
              start: "top center",
              end: "top top",
              scrub: 2,
            },
          })
          .to(cards, {
            rotateX: 0,
            autoAlpha: 1,
            stagger: { each: 0.6, from: "start" },
            ease: "none",
            force3D: true,
            duration: 2.65,
            overwrite: true,
          });
      });

      mm.add("(max-width: 767px)", () => {
        if (!list) return;
        gsap.set(list, { x: 0 });
        gsap.set(cards, { rotateX: 0, autoAlpha: 1 });
        const tl = gsap.timeline({
          scrollTrigger: {
            id: "keyfacts-cards-mobile-pin",
            trigger: section,
            pin: true,
            start: "top top",
            end: "bottom top",
            anticipatePin: 1,
            scrub: 2,
          },
        });
        tl.to(cards[0], { autoAlpha: 1, ease: "power2.out", force3D: true, duration: 0.15 }, 0);
        tl.to(
          list,
          {
            x: () => {
              const last = cards[cards.length - 1];
              if (!last) return 0;
              const lr = list.getBoundingClientRect();
              const cr = last.getBoundingClientRect();
              const cx = cr.left - lr.left + cr.width / 2;
              return -(cx - window.innerWidth / 2 + 0.04 * window.innerWidth);
            },
            ease: "none",
          },
          0
        );
        cards.forEach((c, idx) => {
          if (idx > 0) {
            const at = cards.length > 1 ? idx / (cards.length - 1) : 0;
            tl.to(
              c,
              { autoAlpha: 1, ease: "power2.out", force3D: true, duration: 0.15 },
              Math.max(0, at - 0.075)
            );
          }
        });
      });

      return () => mm.revert();
    },
    { scope: sectionRef, dependencies: [transitionReady] }
  );

  return (
    <section
      id="keyfacts-section"
      ref={sectionRef}
      className="pt-25 pb-20 lg:pb-40 bg-[linear-gradient(0deg,#FFFFFF_0%,#D2D2D2_100%)] relative z-20 min-h-dvh max-md:overflow-hidden"
    >
      <div>
        <div className="tr__container">
          <div className="title-block flex flex-col items-center mb-10 lg:mb-20 gap-6 text-center">
            <BlurTextReveal
              as="h2"
              text="Key facts"
              animationType="chars"
              stagger={0.05}
              className="text-dark-font block"
            />
            <FadeInOnScroll delay={0.3}>
              <p className="text-dark-font small">
                Verified overview of <br />
                WaltX Limited in the UAE.
              </p>
            </FadeInOnScroll>
          </div>

          <div className="key-card-list perspective-[1400] flex gap-6 justify-start md:justify-center md:flex-wrap lg:flex-nowrap transform-3d max-lg:px-[8.66vw]">
            <FeaturedAwardsCard key={`a-${Number(transitionReady) + 1}`} />
            <ProjectsCompletedCard key={`b-${Number(transitionReady) + 2}`} />
            <TeamMembersCard key={`c-${Number(transitionReady) + 3}`} />
          </div>

          <div className="partners-block mt-20 lg:mt-30 flex flex-col gap-10">
            <BlurTextReveal
              as="span"
              text="Our product ecosystem"
              animationType="words"
              stagger={0.05}
              className="text-black title text-center block"
            />
            <div className="partners-list hidden lg:flex justify-center -mx-4 lg:-mx-10">
              {partnersLogo.map((p, i) => (
                <div
                  key={i}
                  className="px-6 lg:px-10 border-r border-grey-light/15 flex justify-center items-center last:border-0"
                >
                  <Image
                    src={p.logo}
                    width={108}
                    height={50}
                    className={`h-auto ${p.widthClass}`}
                    alt={`WaltX platform ${i}`}
                  />
                </div>
              ))}
            </div>
            <Marquee gap={0} className="-mx-10 block w-auto! lg:hidden">
              <div className="flex flex-wrap">
                {partnersLogo.map((p, i) => (
                  <div
                    key={i}
                    className="px-10 border-r border-grey-light/15 flex justify-center items-center"
                  >
                    <Image
                      src={p.logo}
                      width={108}
                      height={50}
                      className={`h-auto ${p.widthClass}`}
                      alt={`WaltX platform ${i}`}
                    />
                  </div>
                ))}
              </div>
            </Marquee>
          </div>
        </div>

        <div className="js-kf-line-wrap tr__container absolute bottom-0 max-md:translate-y-0 translate-y-1/2 left-0 right-0 z-0 max-md:px-4">
          <LinePlusBlock
            lineClass="bg-grey-line/15 left-1/2! -translate-x-1/2"
            plusClass="col-span-12 mx-auto"
            iconColor="#272727"
          />
        </div>
      </div>
    </section>
  );
}

export default KeyFactsSection;
