"use client";

import { useEffect, useRef } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import BlurTextReveal from "@/components/common/BlurTextReveal";
import FadeInOnScroll from "@/components/common/FadeInOnScroll";
import LinePlusBlock from "@/components/common/LinePlusBlock";

gsap.registerPlugin(ScrollTrigger);

export interface ValueCard {
  title: string;
  description: string;
}

const DEFAULT_VALUES: ValueCard[] = [
  {
    title: "Driven by excellence",
    description:
      "Our work is shaped by high standards, continuous learning, and deep respect for craft, pushing every project beyond the expected.",
  },
  {
    title: "Honesty and authenticity",
    description:
      "In an industry full of noise and inflated promises, we focus on clarity, transparency, and results we're proud to stand behind.",
  },
  {
    title: "Designs that last",
    description:
      "We design systems, products, and brands built to endure, balancing creativity, technology, and purpose for long-term impact.",
  },
  {
    title: "Purposeful decisions",
    description:
      "WaltX Limited builds and operates dedicated consumer platforms across marine leisure, dining, nightlife, travel, and events.",
  },
  {
    title: "Creativity with impact",
    description:
      "We don't chase trends. We shape ideas that add real value. For us, creativity matters only when it serves purpose and endures over time.",
  },
  {
    title: "Experience  and attitude",
    description:
      "Our experience comes from years of exploration, learning, and solving complex challenges, evolving with every project we take on.",
  },
];

export interface OurValuesProps {
  sectionTitle?: string;
  sectionSubtitle?: string;
  cards?: ValueCard[];
  footerTagline?: string;
  className?: string;
}

export function OurValues({
  sectionTitle = "Our values",
  sectionSubtitle = "WaltX Limited is a product-focused technology company based in Masdar City, Abu Dhabi, UAE (Licence No. MC 14979).",
  cards = DEFAULT_VALUES,
  footerTagline = "✦ What we believe shapes better work.",
  className = "",
}: OurValuesProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const titlePinRef = useRef<HTMLDivElement>(null);
  const cardCount = cards.length;

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const cardEls = el.querySelectorAll<HTMLElement>(".paperfold-card");
    const shadowEls = el.querySelectorAll<HTMLElement>(".paperfold-shadow");
    const stackEl = el.querySelector<HTMLElement>(".paperfold-stack");
    if (!cardEls.length || !stackEl) return;

    const ctx = gsap.context(() => {
      cardEls.forEach((card) => {
        gsap.set(card, {
          rotateX: -90,
          transformOrigin: "top center",
          visibility: "hidden",
          opacity: 0,
        });
      });
      shadowEls.forEach((s) => gsap.set(s, { opacity: 0 }));

      const isMobile = window.matchMedia("(max-width: 767px)").matches;
      const isTablet = window.matchMedia(
        "(min-width: 768px) and (max-width: 1024px)"
      ).matches;

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: stackEl,
          start: isMobile ? "top 65%" : isTablet ? "top 70%" : "top 80%",
          end: `+=${(isMobile ? 180 : isTablet ? 200 : 150) * cardCount}`,
          scrub: true,
        },
      });

      for (let i = 0; i < cardCount; i++) {
        const card = cardEls[i];
        const inner = card.querySelector(".paperfold-card-inner");
        const shadow = shadowEls[i];
        const at = 0.5 * i;

        tl.set(card, { visibility: "visible", opacity: 1 }, at);
        tl.to(card, { rotateX: 0, duration: 0.6, ease: "power2.out" }, at);
        if (inner) {
          tl.fromTo(
            inner,
            { opacity: 0 },
            { opacity: 1, duration: 0.36, ease: "power1.in" },
            at + 0.09
          );
        }
        if (shadow) {
          tl.fromTo(
            shadow,
            { opacity: 0.08 },
            { opacity: 0, duration: 0.42, ease: "power1.out" },
            at + 0.18
          );
        }
      }
    }, el);

    return () => ctx.revert();
  }, [cardCount]);

  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add("(min-width: 1024px)", () => {
      ScrollTrigger.create({
        trigger: sectionRef.current,
        start: "top top",
        end: () => {
          const block = document.querySelector<HTMLElement>(".velue-block");
          const bottom = document.querySelector<HTMLElement>(".bottom-text");
          if (!block || !bottom) return "bottom center";
          const padBottom = parseFloat(window.getComputedStyle(block).paddingBottom);
          const headerH =
            document.querySelector<HTMLElement>(".site-header")?.clientHeight || 100;
          return `bottom ${headerH + bottom.clientHeight + 2 * padBottom}px`;
        },
        pin: titlePinRef.current,
        pinSpacing: false,
        scrub: false,
        invalidateOnRefresh: true,
      });

      const refresh = () => ScrollTrigger.refresh();
      window.addEventListener("trionn:about-hero-loaded", refresh);
      return () => {
        window.removeEventListener("trionn:about-hero-loaded", refresh);
      };
    });

    return () => mm.revert();
  });

  return (
    <section
      ref={sectionRef}
      className={`paperfold-section relative w-full bg-[linear-gradient(0deg,#D2D2D2_0%,#FFFFFF_100%)] ${className} -top-px!`}
    >
      <div className="tr__container flex flex-col">
        <div className="grid grid-cols-12 gap-x-6">
          <div className="col-span-12 md:col-span-10 md:col-start-2">
            <LinePlusBlock
              lineClass="bg-grey-line/15"
              plusClass="col-span-12 sm:col-span-1 sm:col-start-7 lg:col-start-5 sm:-translate-x-1/2! max-sm:mx-auto"
              iconColor="#272727"
            />
          </div>
        </div>

        <div className="velue-block text-dark-font flex flex-col py-20 lg:py-37.5">
          <div className="grid grid-cols-12 gap-x-6 mb-16 lg:mb-20">
            <div className="col-span-12 md:col-span-10 md:col-start-2 grid grid-cols-12 gap-6">
              <div className="col-span-12 md:col-span-6 lg:col-span-4" ref={titlePinRef}>
                <BlurTextReveal
                  as="h2"
                  text={sectionTitle}
                  animationType="chars"
                  stagger={0.05}
                  className="text-dark-font block"
                />
              </div>
              <FadeInOnScroll
                delay={0.3}
                className="col-span-12 md:col-span-6 lg:col-span-8 flex items-end"
              >
                <p className="max-w-100 small">{sectionSubtitle}</p>
              </FadeInOnScroll>
            </div>
          </div>

          <div className="grid grid-cols-12 gap-x-6">
            <div className="col-span-12 md:col-span-10 md:col-start-2 grid grid-cols-12 gap-6">
              <div className="col-span-12 lg:col-span-8 lg:col-start-5 flex flex-col">
                <div
                  className="paperfold-stack flex flex-col gap-0.5"
                  style={{ perspective: "2500px" }}
                >
                  {cards.map((card, i) => (
                    <div key={i} className="paperfold-card relative origin-top">
                      <div className="paperfold-card-inner grid grid-cols-12 gap-4 lg:gap-6 p-8 bg-white rounded-sm">
                        <div className="col-span-12 md:col-span-6 flex items-center">
                          <h3>{card.title}</h3>
                        </div>
                        <div className="col-span-12 md:col-span-6 flex items-center">
                          <p className="small">{card.description}</p>
                        </div>
                      </div>
                      <div
                        className="paperfold-shadow absolute inset-0 bg-black/80 pointer-events-none"
                        style={{ opacity: 0 }}
                      />
                    </div>
                  ))}
                </div>

                <BlurTextReveal
                  as="span"
                  text={footerTagline}
                  animationType="words"
                  stagger={0.05}
                  className="text-dark-font title block bottom-text pt-10"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default OurValues;
