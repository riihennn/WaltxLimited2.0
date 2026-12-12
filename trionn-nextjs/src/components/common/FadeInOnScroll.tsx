"use client";

import React, { useEffect, useRef } from "react";
import gsap from "gsap";
import { useTransitionReady } from "@/lib/transitionEvents";

export function FadeInOnScroll({
  as: Component = "div",
  children,
  className = "",
  y = 20,
  duration = 0.8,
  delay = 0,
  ease = "power2.out",
  start = "top 90%",
  once = true,
}: {
  as?: React.ElementType;
  children: React.ReactNode;
  className?: string;
  y?: number;
  duration?: number;
  delay?: number;
  ease?: string;
  start?: string;
  once?: boolean;
}) {
  const ref = useRef<HTMLElement>(null);
  const ready = useTransitionReady();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let observer: IntersectionObserver | null = null;
    let cancelled = false;

    const ctx = gsap.context(() => {
      gsap.set(el, { opacity: 0, y, force3D: true });
    });

    if (!ready) {
      return () => {
        cancelled = true;
        ctx.revert();
      };
    }

    const match = start.match(/top\s+(\d+)%/);
    const pct = match ? parseInt(match[1], 10) : 100;
    const bottomMargin = match ? `${-(100 - pct)}%` : "0%";

    const reveal = () => {
      if (cancelled) return;
      gsap.to(el, { opacity: 1, y: 0, duration, delay, ease, force3D: true });
      if (once) observer?.disconnect();
    };

    observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) reveal();
      },
      { threshold: 0, rootMargin: `0px 0px ${bottomMargin} 0px` }
    );
    observer.observe(el);

    const rect = el.getBoundingClientRect();
    const thresholdY = (pct / 100) * window.innerHeight;
    if (rect.top <= thresholdY && rect.bottom > 0) {
      reveal();
    }

    return () => {
      cancelled = true;
      observer?.disconnect();
      ctx.revert();
    };
  }, [y, duration, delay, ease, start, once, ready]);

  const Tag = Component as React.ElementType;
  return (
    <Tag ref={ref} className={className}>
      {children}
    </Tag>
  );
}

export default FadeInOnScroll;
