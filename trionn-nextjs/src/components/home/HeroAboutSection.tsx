"use client";

import { ElementType, memo, useRef, useState } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import BlurTextReveal from "@/components/common/BlurTextReveal";
import ContactCTA from "@/components/common/ContactCTA";
import FadeInOnScroll from "@/components/common/FadeInOnScroll";
import FadeOnScroll from "@/components/common/FadeOnScroll";
import LinePlusBlock from "@/components/common/LinePlusBlock";
import ScrollDownIndicator from "@/components/common/ScrollDownIndicator";
import WordShiftButton from "@/components/common/WordShiftButton";
import { bookACallUrl } from "@/data/siteData";
import { useTransitionReady } from "@/lib/transitionEvents";

gsap.registerPlugin(SplitText, ScrollTrigger);

const StaticPrefix = memo(
  ({ text, stagger, delay }: { text: string; stagger: number; delay: number }) => (
    <BlurTextReveal
      className="inline-block"
      as="span"
      text={text}
      animationType="chars"
      stagger={stagger}
      once={true}
      delay={delay}
    />
  ),
  () => true
);
StaticPrefix.displayName = "StaticPrefix";

function RotatingHeadline({
  as: Component = "h1",
  texts,
  interval = 3000,
  className = "",
  prefix,
  suffix,
  stagger = 0.05,
  delay = 2,
}: {
  as?: ElementType;
  texts: string[];
  interval?: number;
  className?: string;
  prefix?: string;
  suffix?: string;
  stagger?: number;
  delay?: number;
}) {
  const [idx, setIdx] = useState(0);
  const wordWrapRef = useRef<HTMLSpanElement>(null);

  const splitWords = (el: HTMLElement) =>
    new SplitText(el.querySelector(".words-wrapper"), {
      type: "chars,words,lines",
      aria: "none",
      smartWrap: true,
      wordsClass: "words",
      charsClass: "chars",
      linesClass: "lines",
    });

  return (
    <Component className={className}>
      {prefix && <StaticPrefix text={prefix} stagger={stagger} delay={delay} />}{" "}
      <span ref={wordWrapRef} className="inline-block">
        <BlurTextReveal
          key={idx}
          className="words-wrapper inline-block"
          as="span"
          text={texts[idx]}
          animationType="chars"
          stagger={stagger}
          once={true}
          delay={idx === 0 ? delay : 0}
          onCompleteAnimation={() => {
            if (!wordWrapRef.current || texts.length <= 1) return;
            const host = wordWrapRef.current;
            const tl = gsap.timeline({
              repeat: -1,
              repeatDelay: interval / 1000 - 0.6,
            });
            tl.to(splitWords(host).chars, {
              autoAlpha: 0,
              filter: "blur(12px)",
              ease: "power2.in",
              stagger: { each: stagger, from: "random" },
              onComplete: () => {
                gsap.to(splitWords(host).chars, {
                  autoAlpha: 0,
                  filter: "blur(12px)",
                  ease: "power2.in",
                  stagger: { each: stagger, from: "random" },
                  onComplete: () => {
                    setIdx((prev) => (prev + 1) % texts.length);
                    tl.kill();
                  },
                });
              },
            }).to(splitWords(host).chars, {
              autoAlpha: 1,
              filter: "blur(0px)",
              ease: "power2.out",
              stagger: { each: stagger, from: "random" },
            });
          }}
        />
      </span>
      {suffix && <span> {suffix}</span>}
    </Component>
  );
}

export function HeroAboutSection() {
  const statsRef = useRef<HTMLDivElement>(null);
  const ctaRef = useRef<HTMLDivElement>(null);
  const transitionReady = useTransitionReady();

  useGSAP(() => {
    let st: ScrollTrigger | undefined;
    if (!statsRef.current) return;
    const schedule = window.requestIdleCallback || setTimeout;
    const cancel = window.cancelIdleCallback || clearTimeout;
    const id = schedule(() => {
      if (!statsRef.current) return;
      gsap.set(statsRef.current, { autoAlpha: 1 });
      st = ScrollTrigger.create({
        trigger: statsRef.current,
        start: "top center",
        onEnter: () => gsap.to(statsRef.current, { autoAlpha: 0, duration: 0.3 }),
        onLeaveBack: () => gsap.to(statsRef.current, { autoAlpha: 1, duration: 0.3 }),
      });
    });
    return () => {
      cancel(id);
      st?.kill();
    };
  }, []);

  useGSAP(() => {
    let tween: gsap.core.Tween | undefined;
    if (!ctaRef.current || !transitionReady) return;
    const schedule = window.requestIdleCallback || setTimeout;
    const cancel = window.cancelIdleCallback || clearTimeout;
    const id = schedule(() => {
      if (!ctaRef.current) return;
      gsap.set(ctaRef.current, { autoAlpha: 0, filter: "blur(12px)" });
      tween = gsap.to(ctaRef.current, {
        autoAlpha: 1,
        filter: "blur(0px)",
        duration: 0.8,
        ease: "power2.out",
        scrollTrigger: {
          trigger: ctaRef.current,
          start: "top 90%",
        },
      });
    });
    return () => {
      cancel(id);
      tween?.kill();
    };
  }, [transitionReady]);

  return (
    <div className="text-light-font relative mix-blend-difference" id="sticky-wrap">
      <section className="main-banner relative min-h-dvh pt-25 lg:pt-30 pb-14 flex w-full">
        <div className="tr__container relative flex flex-col justify-between w-full gap-10">
          <div className="banner-top-block flex flex-col w-full items-start">
            <div className="grid grid-cols-12 gap-6 mb-10 w-full -ml-1 md:-ml-1.5">
              <div
                className="banner-title-block w-full flex flex-col items-start col-span-12 lg:col-span-8"
                id="s1-headline"
              >
                <BlurTextReveal
                  as="h1"
                  text="Built for"
                  animationType="chars"
                  stagger={0.08}
                  className="z-2"
                  delay={1.2}
                />
                <RotatingHeadline
                  stagger={0.08}
                  prefix="UAE"
                  delay={1.2}
                  texts={["leisure.", "discovery.", "booking.", "experiences.", "platforms."]}
                  className="z-2"
                />
              </div>
            </div>

            <div
              id="s1-cta"
              ref={ctaRef}
              style={{ visibility: "hidden", willChange: "filter, opacity" }}
            >
              <FadeInOnScroll delay={1.2} className="flex gap-6 flex-wrap">
                <ContactCTA
                  text="Contact WaltX"
                  customClass="min-w-63"
                  styleVars={{ buttonWrapperColor: "#D8D8D8" }}
                />
                <WordShiftButton
                  text="Email Operations"
                  href={bookACallUrl}
                  customClass="min-w-63"
                  styleVars={{ buttonWrapperColor: "#D8D8D8" }}
                />
              </FadeInOnScroll>
            </div>
          </div>

          <div className="banner-text-block grid grid-cols-12 gap-10 w-full">
            <div
              id="s1-scroll"
              className="col-span-4 flex items-end justify-start opacity-50 pointer-events-none banner-scroll"
            >
              <ScrollDownIndicator delay={1.2} />
            </div>

            <div
              ref={statsRef}
              className="col-span-12 lg:col-span-4 hidden lg:flex flex-col text-center items-center justify-end"
              id="s1-stats"
            >
              <BlurTextReveal
                as="span"
                html='hold to&nbsp;<img src="/images/blast-icon.svg" alt="blast" class="w-6 h-8 mx-0.5 inline-block middle"/>&nbsp;blast'
                animationType="words"
                stagger={0.05}
                className="title blast-icon"
                start="top bottom"
                delay={1.2}
              />
              <BlurTextReveal
                as="span"
                text="Dare ⚡ to touch the lines."
                animationType="words"
                stagger={0.05}
                className="title block -mt-1.5"
                start="top bottom"
                delay={1.2}
              />
            </div>

            <div className="col-span-8 lg:col-span-4 flex justify-end lg:col-start-9">
              <div className="flex flex-col max-w-65 gap-6 w-full">
                <div id="s1-box">
                  <FadeInOnScroll
                    delay={1.2}
                    className="flex border border-[#2F323B] overflow-hidden rounded-sm min-h-18 text-light-font title"
                  >
                    <div className="flex flex-col justify-center items-center min-w-26 border-r border-[#2F323B] text-center gap-2 p-4">
                      <svg
                        width="43"
                        height="27"
                        viewBox="0 0 43 27"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                        className="w-10 h-6"
                        aria-hidden="true"
                      >
                        <ellipse
                          cx="21.5"
                          cy="13.5"
                          rx="20.4"
                          ry="12.4"
                          stroke="#D8D8D8"
                          strokeWidth="2.2"
                        />
                        <ellipse
                          cx="21.5"
                          cy="13.5"
                          rx="9"
                          ry="12.4"
                          stroke="#D8D8D8"
                          strokeWidth="2.2"
                        />
                        <line
                          x1="1.1"
                          y1="13.5"
                          x2="41.9"
                          y2="13.5"
                          stroke="#D8D8D8"
                          strokeWidth="2.2"
                        />
                      </svg>
                      <span className="text-sm leading-3.5 -tracking-[0.02em] uppercase block">
                        Masdar City
                      </span>
                    </div>
                    <div className="p-4 flex flex-col justify-center items-center">
                      <span className="text-sm leading-3.5 -tracking-[0.02em] uppercase block">
                        Abu Dhabi, UAE · <br />
                        Licence MC 14979
                      </span>
                    </div>
                  </FadeInOnScroll>
                </div>

                <div id="s1-sub">
                  <FadeInOnScroll delay={1.5} start="top bottom">
                    <p className="text-justify">
                      AI-native discovery and booking for UAE leisure.
                    </p>
                  </FadeInOnScroll>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="home-about relative z-3 pt-20 lg:pt-37.5 pb-20 min-h-dvh flex flex-col justify-center">
        <div className="tr__container relative w-full">
          <div className="about-top-block flex flex-col justify-between" id="s2-text">
            <div className="about-title-block grid grid-cols-12 gap-6">
              <div className="col-span-12 md:col-span-1">
                <BlurTextReveal
                  as="span"
                  text="about"
                  animationType="words"
                  stagger={0.05}
                  className="title mt-4 block"
                />
              </div>
              <div className="col-span-12 md:col-span-11">
                <FadeOnScroll
                  as="h2"
                  html="<span class='w-1/12 inline-block'></span><span class='pl-3 inline!'><span>WaltX Limited builds and operates digital platforms that help people discover and book leisure experiences across the UAE.</span></span>"
                  className=""
                />
              </div>
            </div>

            <LinePlusBlock
              customClass="mt-20 lg:mt-25 mb-20 lg:mb-20"
              lineClass="lg:col-start-2 bg-[#2F323B]"
              plusClass="col-start-4 sm:col-start-7 lg:col-start-9 -translate-x-1/2!"
              iconColor="#D8D8D8"
            />

            <div className="about-subtitle-block grid grid-cols-12 gap-6">
              <div className="col-span-9 col-start-4 sm:col-span-6 lg:col-span-3 lg:col-start-2 max-w-60 lg:max-w-64 4xl:max-w-57">
                <BlurTextReveal
                  as="span"
                  text="AI-native discovery and booking for UAE leisure."
                  animationType="words"
                  stagger={0.05}
                  className="title block"
                />
              </div>
              <FadeInOnScroll
                delay={0.3}
                className="col-span-9 col-start-4 sm:col-span-6 lg:col-span-3 lg:col-start-9 flex flex-col"
              >
                <p className="mb-10 lg:mb-20 md:max-w-100">
                  WaltX is a product-focused technology company registered in
                  Masdar City, Abu Dhabi under Licence No. MC 14979.
                </p>
                <WordShiftButton
                  text="more about waltx"
                  href="/about"
                  styleVars={{ buttonWrapperColor: "#D8D8D8" }}
                />
              </FadeInOnScroll>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

export default HeroAboutSection;
