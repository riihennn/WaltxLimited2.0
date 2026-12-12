"use client";

import React, { forwardRef, useImperativeHandle, useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import SplitText from "gsap/SplitText";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useTransitionReady } from "@/lib/transitionEvents";

gsap.registerPlugin(SplitText, ScrollTrigger);

export interface BlurTextRevealHandle {
  play: () => void;
}

export interface FlickerConfig {
  every?: number;
  count?: number;
  blur?: number;
  fade?: number;
  duration?: number;
  ease?: string;
}

export interface BlurTextRevealProps {
  text?: string;
  html?: string;
  as?: React.ElementType;
  className?: string;
  animationType?: "chars" | "words" | "lines";
  stagger?: number;
  duration?: number;
  ease?: string;
  delay?: number;
  from?: "start" | "center" | "edges" | "random" | "end" | number;
  start?: string;
  end?: string;
  once?: boolean;
  scrub?: boolean | number;
  flicker?: boolean;
  flickerConfig?: FlickerConfig;
  onCompleteAnimation?: () => void;
  waitForTransition?: boolean;
  manual?: boolean;
  markers?: boolean;
}

const DEFAULT_FLICKER: FlickerConfig = {
  every: 2,
  count: 2,
  blur: 8,
  fade: 0.4,
  duration: 0.3,
};

export const BlurTextReveal = forwardRef<
  BlurTextRevealHandle,
  BlurTextRevealProps
>(
  (
    {
      text,
      html,
      as: Component = "h2",
      className = "",
      animationType = "words",
      stagger = 0.05,
      duration = 0.8,
      ease = "power2.out",
      delay = 0,
      from = "random",
      start = "top 90%",
      end = "bottom 10%",
      once = false,
      scrub = false,
      flicker = false,
      flickerConfig = DEFAULT_FLICKER,
      onCompleteAnimation,
      waitForTransition = true,
      manual = false,
      markers = false,
    },
    ref
  ) => {
    const ready = useTransitionReady();
    const elRef = useRef<HTMLElement>(null);
    const tlRef = useRef<gsap.core.Timeline | null>(null);

    useImperativeHandle(ref, () => ({
      play() {
        tlRef.current?.restart();
      },
    }));

    useGSAP(
      () => {
        const el = elRef.current;
        if (!el || (waitForTransition && !ready)) return;

        const split = new SplitText(el, {
          type: "chars,words,lines",
          smartWrap: true,
          wordsClass: "words",
          charsClass: "chars",
          linesClass: "lines",
        });
        el.removeAttribute("aria-label");

        const targets =
          animationType === "lines"
            ? split.lines
            : animationType === "chars"
            ? split.chars
            : split.words;

        gsap.set([el, targets], {
          autoAlpha: 0,
          filter: "blur(12px)",
          force3D: true,
          willChange: "filter, opacity",
        });

        let flickerTl: gsap.core.Timeline | null = null;
        const tlOpts: gsap.TimelineVars = {
          paused: manual,
          onComplete: () => {
            onCompleteAnimation?.();
            if (flicker) {
              const {
                every = 2,
                count = 2,
                blur = 8,
                fade = 0.4,
                duration: fd = 0.3,
                ease: fe = "power2.out",
              } = flickerConfig;
              flickerTl = gsap.timeline({ repeat: -1, repeatDelay: every }).call(() => {
                const chosen = gsap.utils.shuffle([...targets]).slice(0, count);
                gsap.fromTo(
                  chosen,
                  { autoAlpha: fade, filter: `blur(${blur}px)` },
                  {
                    autoAlpha: 1,
                    filter: "blur(0px)",
                    duration: fd,
                    stagger: 0.05,
                    ease: fe,
                  }
                );
              });
            } else if (!scrub) {
              gsap.set([el, targets], { willChange: "auto", filter: "none" });
            }
          },
        };

        if (!manual) {
          tlOpts.scrollTrigger = {
            trigger: el,
            start,
            end,
            scrub,
            once,
            markers,
            invalidateOnRefresh: true,
          };
        }

        const tl = gsap.timeline(tlOpts);
        tl.to(el, { autoAlpha: 1, filter: "blur(0px)", duration: 0.5, ease }, delay).to(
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

        let rafA = 0;
        let rafB = 0;
        let ro: ResizeObserver | null = null;

        if (!manual && tl.scrollTrigger) {
          const refresh = () => {
            if (tl.progress() <= 0) tl.scrollTrigger?.refresh();
          };
          rafA = requestAnimationFrame(refresh);
          ro = new ResizeObserver(() => {
            if (tl.progress() > 0) {
              ro?.disconnect();
              ro = null;
              return;
            }
            cancelAnimationFrame(rafB);
            rafB = requestAnimationFrame(refresh);
          });
          ro.observe(document.body);
        }

        return () => {
          cancelAnimationFrame(rafA);
          cancelAnimationFrame(rafB);
          ro?.disconnect();
          flickerTl?.kill();
          tl.scrollTrigger?.kill();
          tl.kill();
          tlRef.current = null;
          split.revert();
        };
      },
      [ready, waitForTransition, manual]
    );

    const Tag = Component as React.ElementType;
    if (html) {
      return (
        <Tag
          ref={elRef}
          className={className}
          style={{ visibility: "hidden" }}
          dangerouslySetInnerHTML={{ __html: html }}
        />
      );
    }
    return (
      <Tag ref={elRef} className={className} style={{ visibility: "hidden" }}>
        {text}
      </Tag>
    );
  }
);

BlurTextReveal.displayName = "BlurTextReveal";
export default BlurTextReveal;
