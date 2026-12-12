"use client";

import React, { useEffect, useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import BlurTextReveal from "@/components/common/BlurTextReveal";
import FadeInOnScroll from "@/components/common/FadeInOnScroll";
import { HowWorkData } from "@/data/siteData";
import { useTransitionReady } from "@/lib/transitionEvents";

gsap.registerPlugin(ScrollTrigger);

export function HowWorkSection({
  theme = "dark",
  stripeCount = 5,
  stripeColor = "#040508",
  entranceScrollVh = 50,
}: {
  theme?: "dark" | "light";
  stripeCount?: number;
  stripeColor?: string;
  entranceScrollVh?: number;
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const pinRef = useRef<HTMLDivElement>(null);
  const cardsRef = useRef<HTMLDivElement[]>([]);
  const stripesRef = useRef<HTMLDivElement[]>([]);
  const mobLinesRef = useRef<HTMLDivElement[]>([]);
  const pinTlRef = useRef<gsap.core.Timeline | null>(null);
  const ready = useTransitionReady();

  useGSAP(
    () => {
      if (!ready || !cardsRef.current.length) return;
      const stripes = stripesRef.current;
      if (stripes.length) gsap.set(stripes, { scaleY: 0, transformOrigin: "bottom" });

      const mm = gsap.matchMedia();

      mm.add("(min-width: 768px)", () => {
        const cards = cardsRef.current;
        cards.forEach((card, idx) => {
          const plus = card.querySelector(".plus");
          const line = card.querySelector(".line");
          const content = card.querySelector(".content");
          const title = card.querySelector(".work-title");
          const stepNo = card.querySelector(".step-no");
          const follow = card.querySelector(".plus-follow");
          gsap.set([stepNo, title, content], { autoAlpha: 0, y: 20 });
          gsap.set([follow, plus], { autoAlpha: 0 });
          gsap.set(plus, { autoAlpha: idx === 0 ? 1 : 0 });
          gsap.set(line, { scaleX: 0, transformOrigin: "left" });
        });
        if (stripes.length) gsap.set(stripes, { scaleY: 0, transformOrigin: "bottom" });

        const enterTl = gsap.timeline({
          scrollTrigger: {
            trigger: pinRef.current,
            start: "top 25%",
            end: `top ${25 - entranceScrollVh}%`,
            scrub: true,
            invalidateOnRefresh: true,
          },
          defaults: { ease: "none" },
        });

        cards.forEach((card, idx) => {
          const line = card.querySelector(".line");
          const content = card.querySelector(".content");
          const title = card.querySelector(".work-title");
          const stepNo = card.querySelector(".step-no");
          const follow = card.querySelector(".plus-follow");
          const label = `card_${idx}_start`;

          enterTl.addLabel(label, 0.5 * idx);
          if (idx === 0) enterTl.set(follow, { autoAlpha: 1 }, `${label}+=0.01`);
          else enterTl.set(follow, { autoAlpha: 1 }, label);

          enterTl
            .fromTo(follow, { rotation: 0 }, { rotation: 720, right: -6, duration: 0.4 }, label)
            .fromTo(line, { scaleX: 0 }, { scaleX: 1, duration: 0.4 }, label)
            .fromTo(stepNo, { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.2 }, label)
            .fromTo(
              title,
              { autoAlpha: 0, y: 20 },
              { autoAlpha: 1, y: 0, duration: 0.2 },
              `${label}+=0.1`
            )
            .fromTo(
              content,
              { autoAlpha: 0, y: 20 },
              { autoAlpha: 0.6, y: 0, duration: 0.25 },
              `${label}+=0.15`
            );

          if (idx < cards.length - 1) {
            const nextPlus = cards[idx + 1]?.querySelector(".plus");
            if (nextPlus) {
              enterTl.to(nextPlus, { autoAlpha: 1, duration: 0.05 }, `${label}+=0.4`);
            }
          }
        });

        const pinTl = gsap.timeline({
          scrollTrigger: {
            trigger: pinRef.current,
            start: "top top",
            end: stripeCount > 0 ? "+=300%" : "+=250%",
            pin: true,
            anticipatePin: 1,
            scrub: 0.6,
            pinSpacing: true,
            invalidateOnRefresh: true,
          },
          defaults: { ease: "none" },
        });

        if (stripeCount === 0) {
          const next = sectionRef.current?.nextElementSibling as HTMLElement | null;
          if (next) {
            pinTl.to({}, { duration: 1 });
            gsap.set(next, { marginTop: "-100dvh" });
          }
        }

        let stripeTl: gsap.core.Timeline | null = null;
        let tickerFn: (() => void) | null = null;

        if (stripeCount > 0) {
          tickerFn = () => {
            const st = pinTl.scrollTrigger;
            if (!st) return;
            const span = st.end - st.start;
            const p =
              span > 0
                ? Math.max(0, Math.min(1, (window.scrollY - st.start) / span))
                : 0;
            if (!stripeTl) {
              const els = stripes.filter(Boolean);
              if (els.length > 0) {
                const tl = gsap.timeline({ paused: true, defaults: { ease: "none" } });
                const footer = document.querySelector("#site-footer");
                if (footer) {
                  gsap.set(footer, {
                    marginTop: "-100dvh",
                    yPercent: 100,
                    willChange: "transform",
                    force3D: true,
                  });
                }
                tl.addLabel("stripes_start");
                const n = els.length;
                for (let i = 0; i < n; i++) {
                  const stAt = ((0.3 * (n - 1 - i)) / (n - 1 || 1)) * 1;
                  tl.to(
                    els[i],
                    { scaleY: 1, duration: 0.3, ease: "none" },
                    `stripes_start+=${stAt}`
                  );
                }
                if (footer) tl.to(footer, { yPercent: 0, ease: "none", duration: 0 }, "stripes_start-=0.6");
                tl.to({}, { duration: 0.1 });
                stripeTl = tl;
              }
            }
            stripeTl?.progress(p);
          };
          gsap.ticker.add(tickerFn);
        }

        pinTlRef.current = pinTl;

        const refresh = () => {
          pinTl.scrollTrigger?.refresh();
          enterTl.scrollTrigger?.refresh();
        };
        const rafA = requestAnimationFrame(refresh);
        const onLoad = () => {
          refresh();
          requestAnimationFrame(refresh);
        };
        if (document.readyState === "complete") requestAnimationFrame(refresh);
        else window.addEventListener("load", onLoad, { once: true });

        let rafB = 0;
        const ro = new ResizeObserver(() => {
          const st = pinTl.scrollTrigger;
          if (st && st.progress > 0) {
            ro.disconnect();
            return;
          }
          cancelAnimationFrame(rafB);
          rafB = requestAnimationFrame(refresh);
        });
        ro.observe(document.body);

        return () => {
          cancelAnimationFrame(rafA);
          cancelAnimationFrame(rafB);
          window.removeEventListener("load", onLoad);
          ro.disconnect();
          enterTl.kill();
          pinTl.kill();
          stripeTl?.kill();
          if (tickerFn) gsap.ticker.remove(tickerFn);
        };
      });

      mm.add("(max-width: 767px)", () => {
        cardsRef.current.forEach((card) => {
          const s = card.querySelector(".step-no");
          const t = card.querySelector(".work-title");
          const c = card.querySelector(".content");
          gsap.set([s, t, c], { autoAlpha: 0, y: 30 });
        });
        mobLinesRef.current.forEach((l) => {
          if (l) gsap.set(l, { scaleX: 0, transformOrigin: "left", autoAlpha: 0 });
        });
        if (stripes.length) gsap.set(stripes, { scaleY: 0, transformOrigin: "bottom" });

        const enterTl = gsap.timeline({
          scrollTrigger: {
            trigger: pinRef.current,
            start: "top center",
            end: "top top",
            scrub: true,
          },
        });
        cardsRef.current.forEach((card, idx) => {
          const s = card.querySelector(".step-no");
          const t = card.querySelector(".work-title");
          const c = card.querySelector(".content");
          const ml = mobLinesRef.current[idx];
          const at = 0.3 * idx;
          enterTl
            .to(s, { autoAlpha: 1, y: 0, duration: 0.4 }, at)
            .to(t, { autoAlpha: 1, y: 0, duration: 0.4 }, at + 0.05)
            .to(c, { autoAlpha: 0.6, y: 0, duration: 0.4 }, at + 0.1);
          if (ml) {
            enterTl.set(ml, { autoAlpha: 1 }, at).to(ml, { scaleX: 1, duration: 0.5 }, at);
          }
        });

        const endPct = stripeCount > 0 ? 230 : 150;
        let stripeTl: gsap.core.Timeline | null = null;
        if (stripeCount > 0) {
          const els = stripes.filter(Boolean);
          if (els.length > 0) {
            const tl = gsap.timeline({ paused: true, defaults: { ease: "none" } });
            tl.addLabel("stripes_start");
            const n = els.length;
            const offs = Array.from(
              { length: n },
              (_, i) => ((0.3 * (n - 1 - i)) / (n - 1 || 1)) * 1
            );
            const minOff = Math.min(...offs);
            for (let i = 0; i < n; i++) {
              const stAt = offs[i] - minOff;
              tl.to(els[i], { scaleY: 1, duration: 0.3, ease: "none" }, `stripes_start+=${stAt}`);
            }
            const footer = document.querySelector("#site-footer");
            if (footer) {
              gsap.set(footer, {
                marginTop: "-100dvh",
                yPercent: 100,
                willChange: "transform",
                force3D: true,
              });
              tl.to(footer, { yPercent: 0, ease: "none" }, "stripes_start-=0.4");
            }
            tl.to({}, { duration: 0.1 });
            stripeTl = tl;
          }
        }

        const pinTl = gsap.timeline({
          scrollTrigger: {
            trigger: pinRef.current,
            start: "top top",
            end: `+=${endPct}%`,
            pin: true,
            scrub: true,
            pinSpacing: true,
            anticipatePin: 1,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              stripeTl?.progress(Math.max(0, Math.min(1, self.progress)));
            },
          },
          defaults: { ease: "none" },
        });
        if (stripeCount === 0) {
          const next = sectionRef.current?.nextElementSibling as HTMLElement | null;
          if (next) gsap.set(next, { marginTop: "-100dvh" });
        }
        pinTlRef.current = pinTl;

        const refresh = () => {
          pinTl.scrollTrigger?.refresh();
          enterTl.scrollTrigger?.refresh();
        };
        window.addEventListener("trionn:about-hero-loaded", refresh);
        const rafA = requestAnimationFrame(refresh);
        const onLoad = () => {
          refresh();
          requestAnimationFrame(refresh);
        };
        if (document.readyState === "complete") requestAnimationFrame(refresh);
        else window.addEventListener("load", onLoad, { once: true });

        let rafB = 0;
        const ro = new ResizeObserver(() => {
          const st = pinTl.scrollTrigger;
          if (st && st.progress > 0) {
            ro.disconnect();
            return;
          }
          cancelAnimationFrame(rafB);
          rafB = requestAnimationFrame(refresh);
        });
        ro.observe(document.body);

        return () => {
          cancelAnimationFrame(rafA);
          cancelAnimationFrame(rafB);
          window.removeEventListener("load", onLoad);
          ro.disconnect();
          window.removeEventListener("trionn:about-hero-loaded", refresh);
          enterTl.kill();
          pinTl.kill();
          stripeTl?.kill();
        };
      });

      return () => mm.revert();
    },
    { scope: pinRef, dependencies: [ready] }
  );

  useEffect(() => {
    const onSettled = () => {
      if (pinTlRef.current) pinTlRef.current.scrollTrigger?.refresh();
      else ScrollTrigger.refresh();
    };
    const onResize = () => ScrollTrigger.refresh();
    window.addEventListener("accordion-settled", onSettled);
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("accordion-settled", onSettled);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  const lineCol = theme === "dark" ? "#2F323B" : "rgba(39,39,39,0.15)";
  const plusCol = theme === "dark" ? "#D8D8D8" : "#272727";

  return (
    <section
      ref={sectionRef}
      className={`relative ${
        theme === "dark"
          ? "bg-[#040508] text-light-font"
          : "bg-[linear-gradient(0deg,#C3C3C3_0%,#FFFFFF_100%)] text-dark-font"
      }`}
    >
      <div
        ref={pinRef}
        className="lg:py-37.5 pt-25 pb-20 relative h-dvh lg:h-auto lg:min-h-dvh overflow-hidden lg:overflow-visible"
      >
        <div className="tr__container relative w-full grid grid-cols-12 gap-x-6">
          <div className="grid grid-cols-12 gap-x-6 mb-10 lg:mb-20 col-span-12">
            <BlurTextReveal
              as="span"
              text="Our process"
              animationType="words"
              stagger={0.05}
              className="title col-span-12 md:col-span-2 pt-4 hidden md:block"
              once
            />
            <div className="col-span-12 md:col-span-10">
              <BlurTextReveal
                as="h2"
                text="How we work"
                animationType="chars"
                stagger={0.05}
                className="mb-6"
                once
              />
              <FadeInOnScroll delay={0.3}>
                <p className="small opacity-60">
                  A repeatable method applied <br />
                  across every engagement.
                </p>
              </FadeInOnScroll>
            </div>
          </div>

          <div className="col-span-12 lg:col-span-9 lg:col-start-3 gap-x-6 relative">
            <div className="grid grid-cols-12 md:grid-cols-12">
              {HowWorkData.map((step, idx) => (
                <div
                  key={idx}
                  ref={(el) => {
                    if (el) cardsRef.current[idx] = el;
                  }}
                  className="col-span-12 md:col-span-4 relative md:pb-20 pb-10 md:pr-6 md:last:pr-0 not-first:mt-10 md:not-first:mt-0"
                >
                  <div className="grid grid-cols-12 gap-x-6 md:items-baseline md:gap-x-0">
                    <span className="col-span-3 md:col-span-12 title block step-no md:mb-10 opacity-50 max-md:mt-1">
                      Step - {step.id}
                    </span>
                    <div className="col-span-9 sm:col-span-9 md:col-span-12 gap-2">
                      <h3 className="work-title md:mb-8 md:mt-0">{step.title}</h3>
                      <p className="content small md:max-w-92 4xl:max-w-87.5 mt-4 md:mt-0 opacity-50">
                        {step.content}
                      </p>
                    </div>
                  </div>
                  <div className="fill-line absolute left-0 bottom-0 w-full hidden md:block">
                    <div
                      className="line absolute top-1/2 -translate-y-1/2 h-px w-full"
                      style={{ backgroundColor: lineCol }}
                    />
                    <svg
                      width="12"
                      height="12"
                      viewBox="0 0 12 12"
                      fill="none"
                      className="plus-follow top-1/2 -translate-y-1/2 absolute z-2"
                    >
                      <line x1="6" y1="0" x2="6" y2="12" stroke={plusCol} />
                      <line x1="12" y1="6" x2="0" y2="6" stroke={plusCol} />
                    </svg>
                    <svg
                      width="12"
                      height="12"
                      viewBox="0 0 12 12"
                      fill="none"
                      className="-translate-x-1/2 plus absolute top-1/2 -translate-y-1/2 left-0"
                    >
                      <line x1="6" y1="0" x2="6" y2="12" stroke={plusCol} />
                      <line x1="12" y1="6" x2="0" y2="6" stroke={plusCol} />
                    </svg>
                  </div>
                  {idx !== HowWorkData.length - 1 && (
                    <div className="absolute left-0 bottom-0 w-full h-px md:hidden">
                      <div
                        ref={(el) => {
                          if (el) mobLinesRef.current[idx] = el;
                        }}
                        className="absolute inset-0 h-px w-full"
                        style={{ backgroundColor: lineCol }}
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {stripeCount > 0 && (
          <div
            className="absolute inset-0 pointer-events-none flex flex-col w-full h-full"
            style={{ zIndex: 98 }}
          >
            {Array.from({ length: stripeCount }).map((_, idx) => (
              <div
                key={idx}
                ref={(el) => {
                  if (el) stripesRef.current[idx] = el;
                }}
                className="will-change-transform"
                style={{
                  flex: 1,
                  width: "100%",
                  marginTop: idx > 0 ? "-1px" : undefined,
                  paddingBottom: "1px",
                  backgroundColor: stripeColor,
                  transform: "scaleY(0)",
                  transformOrigin: "bottom",
                  willChange: "transform",
                }}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export default HowWorkSection;
