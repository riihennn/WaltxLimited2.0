"use client";

import React, { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import DrawSVGPlugin from "gsap/DrawSVGPlugin";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger, DrawSVGPlugin);

export function LinePlusBlock({
  customClass = "",
  lineClass = "bg-[#2F323B]",
  plusClass = "",
  iconColor = "#D8D8D8",
  scrollOffset = "",
  scrub = true,
  markers = false,
  duration,
  once = false,
  disableScrollTrigger = false,
}: {
  customClass?: string;
  lineClass?: string;
  plusClass?: string;
  iconColor?: string;
  scrollOffset?: string;
  scrub?: boolean | number;
  markers?: boolean;
  duration?: number;
  once?: boolean;
  disableScrollTrigger?: boolean;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const lineRef = useRef<HTMLDivElement>(null);
  const plusRef = useRef<SVGSVGElement>(null);
  const completedRef = useRef(false);

  useGSAP(
    () => {
      const line = lineRef.current;
      const plus = plusRef.current;
      const wrap = wrapRef.current;
      if (!line || !plus || !wrap) return;

      const offsetStr = scrollOffset ? ` ${scrollOffset}` : "";
      let lineTween: gsap.core.Tween | null = null;
      let plusTween: gsap.core.Tween | null = null;
      let rafA = 0;
      let rafB = 0;
      let ro: ResizeObserver | null = null;

      if (disableScrollTrigger) {
        completedRef.current = true;
      } else {
        lineTween = gsap.to(line, {
          width: "100%",
          ease: "none",
          ...(duration ? { duration } : {}),
          scrollTrigger: {
            trigger: line,
            start: `top bottom${offsetStr}`,
            end: `top center${offsetStr}`,
            scrub: !duration && !once && scrub,
            once,
            invalidateOnRefresh: true,
            markers,
            onLeave: () => {
              completedRef.current = true;
            },
            onEnterBack: once
              ? undefined
              : () => {
                  completedRef.current = false;
                },
          },
        });
        if (scrub !== false) {
          plusTween = gsap.to(plus, {
            rotation: 360,
            ease: "none",
            scrollTrigger: {
              trigger: line,
              start: `top bottom${offsetStr}`,
              end: `top center${offsetStr}`,
              scrub,
              invalidateOnRefresh: true,
            },
          });
        }
        const refresh = () => {
          lineTween?.scrollTrigger?.refresh();
          plusTween?.scrollTrigger?.refresh();
        };
        rafA = requestAnimationFrame(refresh);
        ro = new ResizeObserver(() => {
          const st = lineTween?.scrollTrigger;
          if (st && st.progress > 0) {
            ro?.disconnect();
            ro = null;
            return;
          }
          cancelAnimationFrame(rafB);
          rafB = requestAnimationFrame(refresh);
        });
        ro.observe(document.body);
      }

      let baseCenterX: number | null = null;
      const onMove = (e: MouseEvent) => {
        if (!completedRef.current || !lineRef.current || !plusRef.current) return;
        const wrapRect = wrap.getBoundingClientRect();
        if (baseCenterX === null) {
          const pr = plusRef.current.getBoundingClientRect();
          baseCenterX = pr.left - wrapRect.left + pr.width / 2;
        }
        const mx = e.clientX - wrapRect.left;
        const lr = lineRef.current.getBoundingClientRect();
        const leftBound = lr.left - wrapRect.left;
        const rightBound = lr.right - wrapRect.left;
        const halfW = plusRef.current.getBoundingClientRect().width / 2;
        const minX = leftBound + halfW;
        const maxX = rightBound - halfW;
        const targetX =
          maxX >= minX
            ? Math.min(Math.max(mx, minX), maxX)
            : (leftBound + rightBound) / 2;
        gsap.to(plusRef.current, {
          x: targetX - baseCenterX,
          duration: 0.3,
          ease: "power2.out",
          overwrite: "auto",
        });
      };

      const onLeave = () => {
        if (completedRef.current) {
          baseCenterX = null;
          gsap.to(plusRef.current, {
            x: 0,
            duration: 0.6,
            ease: "power2.out",
            overwrite: "auto",
          });
        }
      };

      wrap.addEventListener("mousemove", onMove);
      wrap.addEventListener("mouseleave", onLeave);

      return () => {
        wrap.removeEventListener("mousemove", onMove);
        wrap.removeEventListener("mouseleave", onLeave);
        cancelAnimationFrame(rafA);
        cancelAnimationFrame(rafB);
        ro?.disconnect();
        lineTween?.scrollTrigger?.kill();
        lineTween?.kill();
        plusTween?.scrollTrigger?.kill();
        plusTween?.kill();
      };
    },
    [scrollOffset]
  );

  return (
    <div
      ref={wrapRef}
      className={`relative line-plus-block grid grid-cols-12 gap-x-6 ${customClass}`}
    >
      <div
        ref={lineRef}
        className={`line absolute top-1/2 left-0 -translate-y-1/2 h-px w-0 ${lineClass}`}
      />
      <svg
        ref={plusRef}
        width="13"
        height="13"
        viewBox="0 0 13 13"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`w-4 lg:w-3.25 h-4 lg:h-3.25 ${plusClass}`}
      >
        <line x1="6.5" y1="0" x2="6.5" y2="13" strokeWidth="1" style={{ stroke: iconColor }} />
        <line x1="0" y1="6.5" x2="13" y2="6.5" strokeWidth="1" style={{ stroke: iconColor }} />
      </svg>
    </div>
  );
}

export default LinePlusBlock;
