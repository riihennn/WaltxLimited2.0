"use client";

import React, { useEffect, useRef } from "react";
import gsap from "gsap";

export function HoverBlur({
  children,
  className = "",
}: {
  children: string;
  className?: string;
}) {
  const rootRef = useRef<HTMLSpanElement>(null);
  const origRef = useRef<HTMLSpanElement>(null);
  const cloneRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    const orig = origRef.current;
    const clone = cloneRef.current;
    if (!root || !orig || !clone) return;

    const origChars = orig.querySelectorAll(".char");
    const cloneChars = clone.querySelectorAll(".char");
    let tl: gsap.core.Timeline | null = null;

    const reset = () => {
      gsap.set(orig, { opacity: 1 });
      gsap.set(origChars, { y: 0, opacity: 1, filter: "blur(0px)" });
      gsap.set(clone, { opacity: 0 });
      gsap.set(cloneChars, { opacity: 0, y: 0, filter: "blur(0px)" });
    };

    const onEnter = () => {
      if (tl) {
        tl.kill();
        tl = null;
      }
      reset();
      const nextTl = gsap.timeline({
        onComplete: () => {
          tl = null;
          reset();
        },
      });
      tl = nextTl;
      nextTl.set(clone, { opacity: 1 });
      nextTl.set(cloneChars, { opacity: 0, y: 0, filter: "blur(0px)" });
      nextTl.to(origChars, {
        y: (idx: number) => (idx % 2 === 0 ? -10 : 10),
        opacity: 0,
        filter: "blur(5px)",
        duration: 0.3,
        stagger: 0.025,
        ease: "power2.in",
      });
      nextTl.to(
        cloneChars,
        {
          opacity: 1,
          duration: 0.4,
          stagger: 0.04,
          ease: "power2.out",
        },
        "-=0.02"
      );
    };

    const target = root.closest(".group") || root;
    target.addEventListener("mouseenter", onEnter);

    return () => {
      if (tl) {
        tl.kill();
        tl = null;
      }
      target.removeEventListener("mouseenter", onEnter);
    };
  }, []);

  const renderChars = (text: string) =>
    text.split("").map((ch, idx) => (
      <span
        key={idx}
        className="char inline-block will-change-[transform,opacity,filter]"
      >
        {ch === " " ? "\u00A0" : ch}
      </span>
    ));

  return (
    <span
      ref={rootRef}
      className={`nav-link relative inline-flex cursor-pointer leading-none overflow-visible select-none ${className}`}
    >
      <span ref={origRef} className="text-layer original inline-flex">
        {renderChars(children)}
      </span>
      <span
        ref={cloneRef}
        className="text-layer clone absolute left-0 top-0 inline-flex opacity-0 pointer-events-none"
      >
        {renderChars(children)}
      </span>
    </span>
  );
}

export default HoverBlur;
