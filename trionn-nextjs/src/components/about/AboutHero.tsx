"use client";

import {
  ElementType,
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { SplitText } from "gsap/SplitText";
import BlurTextReveal from "@/components/common/BlurTextReveal";
import Marquee from "@/components/common/Marquee";
import ScrollDownIndicator from "@/components/common/ScrollDownIndicator";
import {
  useTransitionEarlyStart,
  useTransitionReady,
} from "@/lib/transitionEvents";
import AboutLion from "./AboutLion";

gsap.registerPlugin(SplitText);

interface HeroBlurHandle {
  play: () => void;
}

interface HeroBlurProps {
  text?: string;
  html?: string;
  as?: ElementType;
  className?: string;
  animationType?: "chars" | "words" | "lines";
  stagger?: number;
  duration?: number;
  ease?: string;
  delay?: number;
  from?: "start" | "center" | "edges" | "random" | "end";
}

const AboutHeroBlurText = forwardRef<HeroBlurHandle, HeroBlurProps>(
  function AboutHeroBlurText(
    {
      text,
      html,
      as: Component = "span",
      className = "",
      animationType = "words",
      stagger = 0.05,
      duration = 0.8,
      ease = "power2.out",
      delay = 0,
      from = "random",
    },
    ref
  ) {
    const elRef = useRef<HTMLElement | null>(null);
    const tlRef = useRef<gsap.core.Timeline | null>(null);
    const cleanupRef = useRef<(() => void) | null>(null);

    useImperativeHandle(ref, () => ({
      play() {
        if (!tlRef.current) {
          cleanupRef.current?.();
          cleanupRef.current = (() => {
            if (!elRef.current) return () => {};
            const split = new SplitText(elRef.current, {
              type: "chars,words,lines",
              smartWrap: true,
              wordsClass: "words",
              charsClass: "chars",
              linesClass: "lines",
            });
            elRef.current.removeAttribute("aria-label");
            const targets =
              animationType === "lines"
                ? split.lines
                : animationType === "chars"
                ? split.chars
                : split.words;

            gsap.set([elRef.current, targets], {
              autoAlpha: 0,
              filter: "blur(12px)",
              force3D: true,
            });
            const tl = gsap.timeline({ paused: true });
            tl.to(
              elRef.current,
              { autoAlpha: 1, filter: "blur(0px)", duration: 0.5, ease },
              delay
            ).to(
              targets,
              {
                autoAlpha: 1,
                filter: "blur(0px)",
                duration,
                stagger: { each: stagger, from },
                ease,
              },
              delay
            );
            tlRef.current = tl;
            return () => {
              tl.kill();
              tlRef.current = null;
              split.revert();
            };
          })();
        }
        tlRef.current?.restart();
      },
    }));

    useGSAP(() => {
      if (!elRef.current) return;
      gsap.set(elRef.current, { autoAlpha: 0, filter: "blur(12px)" });
      return () => {
        cleanupRef.current?.();
        cleanupRef.current = null;
      };
    }, []);

    return (
      <Component
        ref={elRef}
        className={className}
        style={{ visibility: "hidden", willChange: "filter, opacity" }}
        dangerouslySetInnerHTML={html ? { __html: html } : undefined}
      >
        {html ? null : text}
      </Component>
    );
  }
);

const PLUS_ICON = (
  <svg
    width="40"
    height="40"
    viewBox="0 0 40 40"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className="mx-10 lg:mx-16 w-6 lg:w-8 h-6 lg:h-8 mt-2"
    aria-hidden={true}
  >
    <line x1="20.2256" y1="-2.18557e-08" x2="20.2256" y2="40" stroke="currentColor" />
    <line x1="40" y1="20.226" x2="-4.37114e-08" y2="20.226" stroke="currentColor" />
  </svg>
);

export function AboutHero() {
  const marqueeWrapRef = useRef<HTMLDivElement>(null);
  const lionOuterRef = useRef<HTMLDivElement>(null);
  const lionInnerRef = useRef<HTMLDivElement>(null);
  const mobileSubRef = useRef<HeroBlurHandle>(null);
  const desktopSubRef = useRef<HeroBlurHandle>(null);
  const titleRef = useRef<HeroBlurHandle>(null);

  const earlyStart = useTransitionEarlyStart();
  const startedRef = useRef(false);
  const ready = useTransitionReady();
  const [showLion, setShowLion] = useState(false);
  const [introDone, setIntroDone] = useState(false);

  useEffect(() => {
    if (!earlyStart || startedRef.current) return;
    startedRef.current = true;

    const isTabletOrMobile = window.innerWidth <= 1024;
    const baseDelay = 1700;
    titleRef.current?.play();

    const tLion = window.setTimeout(() => {
      document.documentElement.dataset.trionnLionStart = "true";
      window.dispatchEvent(new CustomEvent("trionn:about-lion-start"));
      setShowLion(true);
    }, baseDelay);

    const tSub = window.setTimeout(() => {
      if (isTabletOrMobile) mobileSubRef.current?.play();
      else desktopSubRef.current?.play();
    }, baseDelay + 700);

    const tDone = window.setTimeout(() => {
      document.documentElement.dataset.trionnIntroTextDone = "true";
      window.dispatchEvent(new CustomEvent("trionn:intro-text-finished"));
      setIntroDone(true);
    }, baseDelay + 600);

    return () => {
      window.clearTimeout(tLion);
      window.clearTimeout(tSub);
      window.clearTimeout(tDone);
    };
  }, [earlyStart]);

  useEffect(() => {
    if (!lionOuterRef.current || !lionInnerRef.current) return;
    if (window.innerWidth > 768) {
      lionOuterRef.current.style.marginTop = "";
      lionInnerRef.current.style.marginTop = "";
      return;
    }
    const overlap = Math.round(
      0.272 * Math.round((Math.min(window.innerWidth, 660) / 660) * 1434)
    );
    const outerCap = Math.min(
      overlap,
      Math.round(12 * parseFloat(getComputedStyle(document.documentElement).fontSize))
    );
    lionOuterRef.current.style.marginTop = `-${outerCap}px`;
    lionInnerRef.current.style.marginTop = `-${overlap - outerCap}px`;
  }, []);

  useGSAP(() => {
    if (!ready) return;
    const titleBlock = document.querySelector<HTMLElement>(".title-block");
    const topContent = document.querySelector<HTMLElement>(".top-content");
    if (titleBlock && topContent && window.innerWidth >= 768) {
      gsap.set(topContent, { height: window.innerHeight - titleBlock.offsetHeight });
    }
  }, [ready]);

  return (
    <section className="relative w-full bg-white text-black overflow-hidden flex flex-col items-center">
      <div className="relative z-20 pt-25 md:pt-40 px-6 md:px-10 w-full mix-blend-difference title-block pointer-events-none flex justify-center">
        <AboutHeroBlurText
          ref={titleRef}
          as="h1"
          text="WaltX Limited builds and operates digital platforms that help people discover and book leisure experiences across the UAE."
          animationType="words"
          stagger={0.06}
          className="text-center mx-auto max-w-342 text-[#d8d8d8]"
        />
      </div>

      <div className="md:hidden w-full px-10 pt-8 md:mt-4 pb-0 pointer-events-none mix-blend-difference z-10">
        <span className="title text-center block">
          <AboutHeroBlurText
            ref={mobileSubRef}
            as="span"
            html="AI-native discovery <br/>and booking for UAE leisure."
            animationType="words"
            stagger={0.02}
            className="block text-white uppercase"
          />
        </span>
        <div className="flex items-center absolute top-[calc(100dvh-5rem)] left-0 w-full justify-center text-light-font pointer-events-none banner-scroll">
          <ScrollDownIndicator />
        </div>
      </div>

      <div className="relative w-full flex flex-col items-center mt-12 md:-mt-30">
        <div className="top-content hidden md:flex absolute top-30 left-0 w-full py-15 px-10 z-10 pointer-events-none flex-col justify-between">
          <span className="title text-center z-10 block col-span-12">
            <AboutHeroBlurText
              ref={desktopSubRef}
              as="span"
              html="AI-native discovery <br/>and booking for UAE leisure."
              animationType="words"
              stagger={0.01}
              className="block text-white uppercase"
            />
          </span>
          <div className="flex items-center absolute bottom-14 left-0 w-full justify-start text-dark-font pointer-events-none banner-scroll tr__container">
            <ScrollDownIndicator />
          </div>
          <div className="flex items-center absolute bottom-14 right-6 md:right-10 w-full justify-end text-dark-font pointer-events-none">
            <BlurTextReveal
              as="span"
              html={`Interactive visual <br/>Drag the strips with <br/>sound on.`}
              animationType="words"
              stagger={0.08}
              className="block title"
            />
          </div>
        </div>

        {introDone ? (
          <div className="tr__container grid grid-cols-12 absolute top-[66%] sm:top-[76%] md:top-[60%] 2xl:top-[50%] w-full z-5 translate-y-full pointer-events-none">
            <BlurTextReveal
              as="span"
              text="Product-focused technology platforms registered in Masdar City, Abu Dhabi, UAE."
              animationType="words"
              stagger={0.08}
              className="block title col-span-12 xl:col-span-10 xl:col-start-2 max-w-60"
            />
          </div>
        ) : null}

        <div
          ref={lionOuterRef}
          className={`relative w-full overflow-hidden md:overflow-visible transition-opacity duration-1000 ${
            showLion ? "opacity-100" : "opacity-0"
          }`}
        >
          <div ref={lionInnerRef} className="md:mt-0 w-full">
            <div className="relative pointer-events-auto w-full flex justify-center items-end">
              <AboutLion
                onLoad={() => {
                  if (marqueeWrapRef.current) {
                    marqueeWrapRef.current.classList.remove("opacity-0");
                    marqueeWrapRef.current.classList.add("opacity-100");
                  }
                  window.dispatchEvent(new CustomEvent("trionn:about-hero-loaded"));
                }}
              >
                <div
                  ref={marqueeWrapRef}
                  className="absolute bottom-[2%] md:bottom-[20%] left-0 right-0 z-[1] w-full text-[#D8D8D8] mix-blend-difference pointer-events-none transition-opacity duration-1000 delay-300 opacity-0"
                >
                  <Marquee gap={0} speed={0.8}>
                    <div className="uppercase mrquee-text flex items-center">
                      <span className="marquee-text-item">Discover</span>
                      {PLUS_ICON}
                      <span className="marquee-text-item">Explore</span>
                      {PLUS_ICON}
                      <span className="marquee-text-item">Book</span>
                      {PLUS_ICON}
                    </div>
                  </Marquee>
                </div>
              </AboutLion>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default AboutHero;
