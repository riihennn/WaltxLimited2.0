"use client";

import React, { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useTransitionReady } from "@/lib/transitionEvents";

gsap.registerPlugin(ScrollTrigger);

export function LineDrawBlock({
  customClass = "",
  lineClass = "bg-[#2F323B]",
  duration = 1,
}: {
  customClass?: string;
  lineClass?: string;
  duration?: number;
}) {
  const lineRef = useRef<HTMLDivElement>(null);
  const ready = useTransitionReady();

  useGSAP(
    () => {
      if (!ready || !lineRef.current) return;
      const tween = gsap.to(lineRef.current, {
        width: "100%",
        ease: "none",
        duration,
        scrollTrigger: {
          trigger: lineRef.current,
          start: "top 80%",
          once: true,
        },
      });
      return () => {
        tween.scrollTrigger?.kill();
        tween.kill();
      };
    },
    [ready]
  );

  return (
    <div className={`relative line-draw-block grid grid-cols-12 gap-x-6 ${customClass}`}>
      <div
        ref={lineRef}
        className={`line absolute top-1/2 left-0 -translate-y-1/2 h-px w-0 ${lineClass}`}
      />
    </div>
  );
}

export default LineDrawBlock;
