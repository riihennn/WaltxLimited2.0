"use client";

import React, { useCallback, useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { useTransition } from "@/context/TransitionContext";
import { scheduleAboutTrionnReady } from "@/lib/transitionEvents";

const SPIN_DIRS = [1, -1, -1, 1];
const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

class RafQueue {
  private ids = new Set<number>();
  private aborted = false;

  raf(cb: (now: number) => void) {
    if (this.aborted) return;
    const id = requestAnimationFrame((now) => {
      this.ids.delete(id);
      if (!this.aborted) cb(now);
    });
    this.ids.add(id);
  }

  requestVisibleFrame(cb: (now: number) => void) {
    this.raf((now) => {
      if (document.hidden) this.requestVisibleFrame(cb);
      else cb(now);
    });
  }

  abort() {
    this.aborted = true;
    this.ids.forEach((id) => cancelAnimationFrame(id));
    this.ids.clear();
  }
}

function animateProgress(
  q: RafQueue,
  durationMs: number,
  onProgress: (p: number) => void,
  onDone?: () => void
) {
  let elapsed = 0;
  let prev: number | undefined;
  q.requestVisibleFrame(function step(now) {
    if (prev !== undefined) elapsed += now - prev;
    prev = now;
    const p = Math.min(elapsed / durationMs, 1);
    onProgress(p);
    if (p < 1) q.requestVisibleFrame(step);
    else onDone?.();
  });
}

const PLUS_SVG = (
  <svg width="13" height="13" viewBox="0 0 13 13" fill="none" xmlns="http://www.w3.org/2000/svg">
    <line x1="6.5" y1="0" x2="6.5" y2="13" stroke="#555" />
    <line x1="13" y1="6.5" x2="0" y2="6.5" stroke="#555" />
  </svg>
);

export function PageTransitionOverlay() {
  const {
    phase,
    setPhase,
    transitionLabel,
    isLoaderComplete,
    notifyBeltsClosed,
    setContentVisible,
  } = useTransition();

  const overlayRef = useRef<HTMLDivElement>(null);
  const centerRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLDivElement>(null);
  const logoWrapRef = useRef<HTMLDivElement>(null);
  const beltsRef = useRef<HTMLDivElement[]>([]);

  const cornerTLRef = useRef<HTMLDivElement>(null);
  const cornerTRRef = useRef<HTMLDivElement>(null);
  const cornerBLRef = useRef<HTMLDivElement>(null);
  const cornerBRRef = useRef<HTMLDivElement>(null);

  const flyTLRef = useRef<HTMLDivElement>(null);
  const flyTRRef = useRef<HTMLDivElement>(null);
  const flyBLRef = useRef<HTMLDivElement>(null);
  const flyBRRef = useRef<HTMLDivElement>(null);

  const pathname = usePathname();
  const prevPathnameRef = useRef(pathname);
  const queueRef = useRef<RafQueue | null>(null);

  useEffect(() => {
    const q = new RafQueue();
    queueRef.current = q;
    return () => q.abort();
  }, []);

  const getPoints = useCallback(() => {
    const rect = logoWrapRef.current!.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    return {
      corners: [
        { x: rect.left - 12.5 + 6.5, y: rect.top - 12.5 + 6.5 },
        { x: rect.right + 12.5 - 6.5, y: rect.top - 12.5 + 6.5 },
        { x: rect.left - 12.5 + 6.5, y: rect.bottom + 12.5 - 6.5 },
        { x: rect.right + 12.5 - 6.5, y: rect.bottom + 12.5 - 6.5 },
      ],
      screen: [
        { x: 40, y: 40 },
        { x: vw - 40, y: 40 },
        { x: 40, y: vh - 40 },
        { x: vw - 40, y: vh - 40 },
      ],
    };
  }, []);

  const sweepInBelts = useCallback((onDone: () => void) => {
    const belts = beltsRef.current;
    const overlay = overlayRef.current;
    if (!overlay) return onDone();
    belts.forEach((b) => {
      b.style.transform = "scaleY(0.008)";
      b.style.transformOrigin = "center center";
      b.style.opacity = "1";
    });
    const q = queueRef.current!;
    q.raf(() =>
      q.raf(() => {
        overlay.classList.add("active");
        let doneCount = 0;
        belts.forEach((b, idx) => {
          setTimeout(() => {
            animateProgress(
              q,
              500,
              (p) => {
                b.style.transform = `scaleY(${0.008 + 1.092 * easeOutCubic(p)})`;
              },
              () => {
                b.style.transform = "scaleY(1)";
                if (++doneCount === 10) onDone();
              }
            );
          }, 38 * idx);
        });
      })
    );
  }, []);

  const sweepOutBelts = useCallback((onDone: () => void) => {
    const belts = beltsRef.current;
    const q = queueRef.current!;
    let doneCount = 0;
    [...belts].reverse().forEach((b, idx) => {
      setTimeout(() => {
        animateProgress(
          q,
          420,
          (p) => {
            b.style.transform = `scaleY(${1 - p * p * p * 1.092})`;
          },
          () => {
            b.style.transform = "scaleY(0)";
            if (++doneCount === 10) onDone();
          }
        );
      }, 38 * idx);
    });
  }, []);

  const flyCornersIn = useCallback(
    (onDone: () => void) => {
      const fly = [
        flyTLRef.current!,
        flyTRRef.current!,
        flyBLRef.current!,
        flyBRRef.current!,
      ];
      const { corners, screen } = getPoints();
      fly.forEach((el, idx) => {
        el.style.left = `${screen[idx].x}px`;
        el.style.top = `${screen[idx].y}px`;
        el.style.opacity = "1";
      });
      animateProgress(
        queueRef.current!,
        840,
        (p) => {
          const ease = easeOutCubic(p);
          fly.forEach((el, idx) => {
            el.style.left = `${screen[idx].x + (corners[idx].x - screen[idx].x) * ease}px`;
            el.style.top = `${screen[idx].y + (corners[idx].y - screen[idx].y) * ease}px`;
            el.style.transform = `translate(-50%,-50%) rotate(${
              720 * SPIN_DIRS[idx] * (1 - ease)
            }deg)`;
          });
        },
        onDone
      );
    },
    [getPoints]
  );

  const flyCornersOut = useCallback(() => {
    const fly = [
      flyTLRef.current!,
      flyTRRef.current!,
      flyBLRef.current!,
      flyBRRef.current!,
    ];
    const { corners, screen } = getPoints();
    fly.forEach((el, idx) => {
      el.style.left = `${corners[idx].x}px`;
      el.style.top = `${corners[idx].y}px`;
      el.style.opacity = "1";
    });
    animateProgress(
      queueRef.current!,
      760,
      (p) => {
        const e = p * p * p;
        fly.forEach((el, idx) => {
          el.style.left = `${corners[idx].x + (screen[idx].x - corners[idx].x) * e}px`;
          el.style.top = `${corners[idx].y + (screen[idx].y - corners[idx].y) * e}px`;
          if (p > 0.6) el.style.opacity = String(1 - (p - 0.6) / 0.4);
        });
      },
      () =>
        fly.forEach((el) => {
          el.style.opacity = "0";
        })
    );
  }, [getPoints]);

  const showLabel = useCallback((text: string) => {
    const el = labelRef.current;
    if (!el) return;
    el.textContent = text;
    el.style.opacity = "0";
    el.style.transform = "translate(-50%, calc(-50% + 100px))";
    animateProgress(queueRef.current!, 840, (p) => {
      const ease = easeOutCubic(p);
      el.style.opacity = String(ease);
      el.style.transform = `translate(-50%, calc(-50% + ${100 * (1 - ease)}px))`;
    });
  }, []);

  const hideLabel = useCallback((onDone: () => void) => {
    const el = labelRef.current;
    if (!el) return onDone();
    animateProgress(
      queueRef.current!,
      760,
      (p) => {
        const e = p * p * p;
        el.style.opacity = String(1 - e);
        el.style.transform = `translate(-50%, calc(-50% + ${-100 * e}px))`;
      },
      () => {
        el.textContent = "";
        el.style.opacity = "0";
        el.style.transform = "translate(-50%,-50%)";
        onDone();
      }
    );
  }, []);

  useEffect(() => {
    if (phase !== "sweep-in" || !isLoaderComplete) return;
    document.documentElement.dataset.trionnReady = "false";
    const center = centerRef.current;
    const corners = [
      cornerTLRef.current,
      cornerTRRef.current,
      cornerBLRef.current,
      cornerBRRef.current,
    ];
    if (center) center.style.visibility = "visible";
    corners.forEach((c) => {
      if (c) {
        c.style.opacity = "0";
        c.style.visibility = "hidden";
      }
    });
    showLabel(transitionLabel);
    sweepInBelts(() => {});
    flyCornersIn(() => {
      setContentVisible(false);
      setPhase("label-show");
      setTimeout(() => notifyBeltsClosed(), 60);
    });
  }, [
    phase,
    isLoaderComplete,
    sweepInBelts,
    flyCornersIn,
    showLabel,
    transitionLabel,
    setPhase,
    notifyBeltsClosed,
    setContentVisible,
  ]);

  useEffect(() => {
    if (pathname === prevPathnameRef.current) return;
    prevPathnameRef.current = pathname;
    if (phase !== "label-show" && phase !== "sweep-in") return;

    setPhase("sweep-out");
    setContentVisible(true);
    const corners = [
      cornerTLRef.current,
      cornerTRRef.current,
      cornerBLRef.current,
      cornerBRRef.current,
    ];
    const center = centerRef.current;
    const q = queueRef.current!;

    q.raf(() =>
      q.raf(() => {
        if (pathname === "/about") {
          setTimeout(() => {
            document.documentElement.dataset.trionnEarlyStart = "true";
            window.dispatchEvent(
              new CustomEvent("trionn-transition:early-start")
            );
          }, 250);
        }
        sweepOutBelts(() => {
          overlayRef.current?.classList.remove("active");
          if (center) center.style.visibility = "hidden";
          corners.forEach((c) => {
            if (c) {
              c.style.opacity = "";
              c.style.visibility = "";
            }
          });
          setPhase("idle");
          q.raf(() => {
            if (pathname === "/about") {
              scheduleAboutTrionnReady("transition");
            } else {
              setTimeout(() => {
                document.documentElement.dataset.trionnReady = "true";
                window.dispatchEvent(
                  new CustomEvent("trionn-transition:complete")
                );
              }, 50);
            }
          });
        });
        hideLabel(() => {});
        flyCornersOut();
      })
    );
  }, [
    pathname,
    phase,
    setPhase,
    sweepOutBelts,
    flyCornersOut,
    hideLabel,
    setContentVisible,
  ]);

  return (
    <>
      <div ref={overlayRef} className="pl-trans-overlay">
        {Array.from({ length: 10 }, (_, idx) => (
          <div
            key={`trans-belt-${idx}`}
            ref={(el) => {
              if (el) beltsRef.current[idx] = el;
            }}
            className="pl-belt"
          />
        ))}
      </div>
      <div ref={flyTLRef} className="pl-flying-plus" style={{ opacity: 0 }}>
        {PLUS_SVG}
      </div>
      <div ref={flyTRRef} className="pl-flying-plus" style={{ opacity: 0 }}>
        {PLUS_SVG}
      </div>
      <div ref={flyBLRef} className="pl-flying-plus" style={{ opacity: 0 }}>
        {PLUS_SVG}
      </div>
      <div ref={flyBRRef} className="pl-flying-plus" style={{ opacity: 0 }}>
        {PLUS_SVG}
      </div>
      <div ref={centerRef} className="pl-trans-center">
        <div
          ref={logoWrapRef}
          className="pl-overlay-logo-wrap"
          style={{ pointerEvents: "none" }}
        >
          <div ref={cornerTLRef} className="pl-logo-corner-plus tl">
            {PLUS_SVG}
          </div>
          <div ref={cornerTRRef} className="pl-logo-corner-plus tr">
            {PLUS_SVG}
          </div>
          <div ref={cornerBLRef} className="pl-logo-corner-plus bl">
            {PLUS_SVG}
          </div>
          <div ref={cornerBRRef} className="pl-logo-corner-plus br">
            {PLUS_SVG}
          </div>
        </div>
        <div ref={labelRef} className="pl-overlay-page-label" />
      </div>
    </>
  );
}

export default PageTransitionOverlay;
