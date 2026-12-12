"use client";

import React, { useEffect, useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import Draggable from "gsap/Draggable";
import InertiaPlugin from "gsap/InertiaPlugin";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { getCanvasManager } from "@/lib/canvasManager";

gsap.registerPlugin(ScrollTrigger, Draggable, InertiaPlugin);

export function Marquee({
  children,
  speed = 0.5,
  direction = "left",
  gap = 40,
  className = "",
  draggable = false,
  pauseOnHover = false,
  defaultPaused = false,
  stopSpeed = 0.5,
  paused = false,
}: {
  children: React.ReactNode;
  speed?: number;
  direction?: "left" | "right";
  gap?: number;
  className?: string;
  draggable?: boolean;
  pauseOnHover?: boolean;
  defaultPaused?: boolean;
  stopSpeed?: number;
  paused?: boolean;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const pausedRef = useRef(paused);
  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  const offsetRef = useRef(0);
  const dirRef = useRef(direction === "left" ? -1 : 1);
  const itemWRef = useRef(0);
  const entryIdRef = useRef<number | null>(null);
  const hoveredRef = useRef(false);
  const draggingRef = useRef(false);
  const factorRef = useRef(defaultPaused ? 0 : 1);

  useGSAP(
    () => {
      const wrap = wrapRef.current;
      const track = trackRef.current;
      if (!wrap || !track) return;

      const first = track.children[0] as HTMLElement | undefined;
      if (!first) return;
      first.style.marginRight = `${gap}px`;
      itemWRef.current = first.offsetWidth + gap;

      const clones = Math.ceil(wrap.offsetWidth / Math.max(1, itemWRef.current)) + 2;
      for (let i = 0; i < clones; i++) {
        const clone = first.cloneNode(true) as HTMLElement;
        clone.style.marginRight = `${gap}px`;
        track.appendChild(clone);
      }

      const wrapOffset = () => {
        if (offsetRef.current <= -itemWRef.current) {
          offsetRef.current += itemWRef.current;
        } else if (offsetRef.current >= 0) {
          offsetRef.current -= itemWRef.current;
        }
      };

      const manager = getCanvasManager();
      const id = manager.register(() => {
        if (draggingRef.current) return;
        let target = 1;
        if (pausedRef.current) target = 0;
        else if (defaultPaused) target = hoveredRef.current ? 1 : 0;
        else if (pauseOnHover) target = hoveredRef.current ? 0 : 1;

        factorRef.current += (target - factorRef.current) * stopSpeed;
        if (Math.abs(factorRef.current) > 0.001) {
          offsetRef.current += speed * dirRef.current * factorRef.current;
          wrapOffset();
          gsap.set(track, { x: offsetRef.current });
        }
      }, false);
      entryIdRef.current = id;

      const io = new IntersectionObserver(
        ([entry]) => manager.setActive(id, entry.isIntersecting),
        { root: null, threshold: 0, rootMargin: "64px 0px" }
      );
      io.observe(wrap);

      let dragInst: Draggable[] = [];
      if (draggable) {
        dragInst = Draggable.create(track, {
          type: "x",
          inertia: true,
          dragResistance: 0.12,
          throwResistance: 2500,
          onPress() {
            draggingRef.current = true;
            gsap.killTweensOf(track);
          },
          onDrag() {
            offsetRef.current = this.x;
            wrapOffset();
          },
          onThrowUpdate() {
            offsetRef.current = this.x;
            wrapOffset();
          },
          onRelease() {
            draggingRef.current = false;
          },
        });
      }

      const onEnter = () => {
        hoveredRef.current = true;
      };
      const onLeave = () => {
        hoveredRef.current = false;
      };
      if (pauseOnHover || defaultPaused) {
        wrap.addEventListener("mouseenter", onEnter);
        wrap.addEventListener("mouseleave", onLeave);
      }

      return () => {
        if (entryIdRef.current !== null) {
          getCanvasManager().unregister(entryIdRef.current);
          entryIdRef.current = null;
        }
        io.disconnect();
        dragInst.forEach((d) => d.kill());
        wrap.removeEventListener("mouseenter", onEnter);
        wrap.removeEventListener("mouseleave", onLeave);
      };
    },
    { scope: wrapRef, dependencies: [direction, speed, gap, draggable, pauseOnHover, defaultPaused] }
  );

  return (
    <div
      ref={wrapRef}
      className={`relative overflow-hidden w-full marquee-wrapper ${
        draggable ? "cursor-grab active:cursor-grabbing" : ""
      } ${className}`}
    >
      <div ref={trackRef} className="flex whitespace-nowrap will-change-transform">
        <div className="shrink-0">{children}</div>
      </div>
    </div>
  );
}

export default Marquee;
