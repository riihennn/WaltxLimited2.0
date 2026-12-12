"use client";

import { ElementType, useRef } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { useTransitionReady } from "@/lib/transitionEvents";

gsap.registerPlugin(ScrollTrigger, SplitText);

export interface FadeOnScrollProps {
  text?: string;
  html?: string;
  as?: ElementType;
  className?: string;
  scrub?: boolean;
  stagger?: number;
  markers?: boolean;
}

/**
 * Character-by-character scroll-scrubbed opacity/color reveal used on the Founder quote.
 */
export function FadeOnScroll({
  text,
  html,
  as: Component = "h1",
  className = "",
  scrub = true,
  stagger = 0.03,
  markers = false,
}: FadeOnScrollProps) {
  const ref = useRef<HTMLElement | null>(null);
  const transitionReady = useTransitionReady();

  useGSAP(
    () => {
      if (!ref.current || !transitionReady) return;
      const split = new SplitText(ref.current, {
        type: "chars",
        aria: "none",
        charsClass: "chars",
        smartWrap: true,
      });

      let triggered = false;
      const tween = gsap.to(split.chars, {
        color: "#d8d8d8",
        stagger,
        scrollTrigger: {
          trigger: ref.current,
          endTrigger: split.chars[split.chars.length - 1],
          scrub,
          start: "top 80%",
          end: "bottom center",
          markers,
          invalidateOnRefresh: true,
          onToggle: (self) => {
            if (self.isActive) triggered = true;
          },
        },
      });

      let raf1 = 0;
      let raf2 = 0;
      let ro: ResizeObserver | null = null;
      const refresh = () => tween.scrollTrigger?.refresh();

      if (tween.scrollTrigger) {
        raf1 = requestAnimationFrame(refresh);
        ro = new ResizeObserver(() => {
          if (triggered) {
            ro?.disconnect();
            ro = null;
            return;
          }
          cancelAnimationFrame(raf2);
          raf2 = requestAnimationFrame(refresh);
        });
        ro.observe(document.body);
      }

      const onVis = () => {
        if (!document.hidden) requestAnimationFrame(refresh);
      };
      document.addEventListener("visibilitychange", onVis);

      return () => {
        cancelAnimationFrame(raf1);
        cancelAnimationFrame(raf2);
        ro?.disconnect();
        document.removeEventListener("visibilitychange", onVis);
        tween.scrollTrigger?.kill();
        tween.kill();
        split.revert();
      };
    },
    { scope: ref, dependencies: [transitionReady] }
  );

  return (
    <Component
      ref={ref}
      className={`${className} text-[rgba(216,216,216,0.1)]`}
      dangerouslySetInnerHTML={html ? { __html: html } : undefined}
    >
      {html ? null : text}
    </Component>
  );
}

export default FadeOnScroll;
