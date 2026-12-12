"use client";

import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ReactLenis, type LenisRef } from "lenis/react";
import { usePathname } from "next/navigation";
import { useTransition } from "@/context/TransitionContext";

gsap.registerPlugin(ScrollTrigger);

export function SmoothScroll({ children }: { children: React.ReactNode }) {
  const lenisRef = useRef<LenisRef>(null);
  const spaceDownRef = useRef(false);
  const pathname = usePathname();
  const { isLoaderComplete, phase } = useTransition();
  const [resizeKey, setResizeKey] = useState(0);

  useEffect(() => {
    const isTouch = "ontouchstart" in window || navigator.maxTouchPoints > 0;
    let prevW = window.innerWidth;
    let prevH = window.innerHeight;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const onResize = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        const wChanged = window.innerWidth !== prevW;
        const hChanged = !isTouch && window.innerHeight !== prevH;
        if (wChanged || hChanged) {
          prevW = window.innerWidth;
          prevH = window.innerHeight;
          lenisRef.current?.lenis?.scrollTo(0, { immediate: true });
          window.scrollTo(0, 0);
          setResizeKey((k) => k + 1);
        }
      }, 200);
    };

    window.addEventListener("resize", onResize);
    return () => {
      if (timer) clearTimeout(timer);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  useLayoutEffect(() => {
    if ("scrollRestoration" in window.history) {
      window.history.scrollRestoration = "manual";
    }
  }, []);

  useLayoutEffect(() => {
    const blockScroll = (e: Event) => {
      if (
        e.type !== "keydown" ||
        [
          " ",
          "ArrowUp",
          "ArrowDown",
          "ArrowLeft",
          "ArrowRight",
          "PageUp",
          "PageDown",
          "Home",
          "End",
        ].includes((e as KeyboardEvent).key)
      ) {
        if (e.cancelable) e.preventDefault();
      }
    };

    if (isLoaderComplete && phase === "idle") {
      document.documentElement.style.overflow = "";
      document.body.style.overflow = "";
      if (lenisRef.current?.lenis) {
        lenisRef.current.lenis.start();
        lenisRef.current.lenis.scrollTo(0, { immediate: true });
      }
      window.scrollTo(0, 0);
    } else {
      document.documentElement.style.overflow = "hidden";
      document.body.style.overflow = "hidden";
      lenisRef.current?.lenis?.stop();
      window.addEventListener("wheel", blockScroll, { passive: false });
      window.addEventListener("touchmove", blockScroll, { passive: false });
      window.addEventListener("keydown", blockScroll, { passive: false });
    }

    return () => {
      window.removeEventListener("wheel", blockScroll);
      window.removeEventListener("touchmove", blockScroll);
      window.removeEventListener("keydown", blockScroll);
    };
  }, [isLoaderComplete, phase]);

  useEffect(() => {
    const lenis = lenisRef.current?.lenis;
    if (lenis) {
      if (isLoaderComplete && phase === "idle") lenis.start();
      else lenis.stop();
    }
  }, [isLoaderComplete, phase]);

  useEffect(() => {
    const onScrollTo = (e: Event) => {
      const { target, offset } = (e as CustomEvent).detail ?? {};
      if (!target) return;
      const el = document.querySelector(target);
      if (!el) return;
      const lenis = lenisRef.current?.lenis;
      if (lenis) lenis.scrollTo(el as HTMLElement, { offset: offset ?? 0, duration: 1.4 });
      else el.scrollIntoView({ behavior: "smooth", block: "start" });
    };
    window.addEventListener("trionn-scroll-to", onScrollTo);
    return () => window.removeEventListener("trionn-scroll-to", onScrollTo);
  }, []);

  useLayoutEffect(() => {
    lenisRef.current?.lenis?.scrollTo(0, { immediate: true });
    window.scrollTo(0, 0);
  }, [pathname]);

  useEffect(() => {
    const enable = () => {
      if (lenisRef.current?.lenis) {
        lenisRef.current.lenis.start();
        document.documentElement.style.overflow = "";
        ScrollTrigger.refresh();
      }
    };
    const disable = () => {
      if (lenisRef.current?.lenis) {
        lenisRef.current.lenis.stop();
        document.documentElement.style.overflow = "hidden";
      }
    };

    window.addEventListener("trionn-loader:complete", enable);
    window.addEventListener("trionn-transition:complete", enable);
    window.addEventListener("trionn-transition:start", disable);
    window.addEventListener("trionn-transition:belts-closed", disable);
    window.addEventListener("trionn-modal:open", disable);
    window.addEventListener("trionn-modal:close", enable);

    if (
      document.readyState === "complete" &&
      document.documentElement.dataset.trionnLoaderComplete === "true"
    ) {
      enable();
    }

    return () => {
      window.removeEventListener("trionn-loader:complete", enable);
      window.removeEventListener("trionn-transition:complete", enable);
      window.removeEventListener("trionn-transition:start", disable);
      window.removeEventListener("trionn-transition:belts-closed", disable);
      window.removeEventListener("trionn-modal:open", disable);
      window.removeEventListener("trionn-modal:close", enable);
    };
  }, []);

  useEffect(() => {
    const onUnload = () => {
      lenisRef.current?.lenis?.scrollTo(0, { immediate: true });
      window.scrollTo(0, 0);
    };
    window.addEventListener("beforeunload", onUnload);
    return () => window.removeEventListener("beforeunload", onUnload);
  }, []);

  useEffect(() => {
    const isInput = () => {
      const el = document.activeElement as HTMLElement | null;
      if (!el) return false;
      return (
        el.tagName === "INPUT" ||
        el.tagName === "TEXTAREA" ||
        el.isContentEditable
      );
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Space" && !isInput()) {
        e.preventDefault();
        spaceDownRef.current = true;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === "Space") spaceDownRef.current = false;
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);

    const lenis = lenisRef.current?.lenis;
    lenis?.on("scroll", ScrollTrigger.update);

    const onTick = (time: number) => {
      lenisRef.current?.lenis?.raf(1000 * time);
      if (spaceDownRef.current && lenisRef.current?.lenis) {
        const y = lenisRef.current.lenis.scroll;
        lenisRef.current.lenis.scrollTo(y + 15, { immediate: true });
      }
    };
    gsap.ticker.add(onTick);
    gsap.ticker.lagSmoothing(500, 33);

    const onVis = () => {
      if (document.visibilityState !== "visible") return;
      const cur = lenisRef.current?.lenis;
      if (cur) {
        cur.scrollTo(cur.scroll, { immediate: true, force: true });
        ScrollTrigger.update();
      }
    };
    document.addEventListener("visibilitychange", onVis);
    const lenisComp = lenisRef.current;

    return () => {
      lenisComp?.lenis?.off("scroll", ScrollTrigger.update);
      gsap.ticker.remove(onTick);
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, []);

  const isTouch =
    typeof window !== "undefined" &&
    ("ontouchstart" in window || navigator.maxTouchPoints > 0);
  const isApple =
    typeof navigator !== "undefined" &&
    /Mac|iPhone|iPad|iPod/.test(navigator.platform);

  const options = isTouch
    ? {
        easing: (t: number) => 1 - Math.pow(1 - t, 3),
        autoRaf: false,
        duration: 1.05,
        smoothWheel: true,
        smoothTouch: false,
        wheelMultiplier: 0.6,
        touchMultiplier: 1.2,
        syncTouch: true,
        lerp: 0.105,
      }
    : {
        easing: (t: number) => 1 - Math.pow(1 - t, 3),
        autoRaf: false,
        duration: 1.05,
        lerp: 0.105,
        smoothWheel: true,
        smoothTouch: false,
        wheelMultiplier: isApple ? 0.6 : 0.85,
        touchMultiplier: 1.1,
        syncTouch: true,
        infinite: false,
      };

  return (
    <ReactLenis key={resizeKey} root options={options} ref={lenisRef}>
      {children}
    </ReactLenis>
  );
}

export default SmoothScroll;
