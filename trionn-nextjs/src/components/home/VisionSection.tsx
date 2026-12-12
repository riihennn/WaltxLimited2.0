"use client";

import { useRef, useState } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import BlurTextReveal from "@/components/common/BlurTextReveal";
import Marquee from "@/components/common/Marquee";
import { useTransitionReady } from "@/lib/transitionEvents";

gsap.registerPlugin(ScrollTrigger);

const PLUS_SVG = (
  <svg
    width="40"
    height="40"
    viewBox="0 0 40 40"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className="mx-10 lg:mx-16 w-6 lg:w-8 h-6 lg:h-8 mt-2"
    aria-hidden="true"
  >
    <line x1="20.2256" y1="-2.18557e-08" x2="20.2256" y2="40" stroke="#D8D8D8" />
    <line x1="40" y1="20.226" x2="-4.37114e-08" y2="20.226" stroke="#D8D8D8" />
  </svg>
);

export function VisionSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const stripeRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [marqueePaused, setMarqueePaused] = useState(false);
  const transitionReady = useTransitionReady();

  useGSAP(() => {
    if (!transitionReady) return;
    const stripes = stripeRefs.current.filter(Boolean) as HTMLDivElement[];

    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: sectionRef.current,
        start: "top top",
        end: ScrollTrigger.isTouch ? "+=150%" : "+=200%",
        pin: true,
        anticipatePin: 1,
        scrub: 0.6,
        pinSpacing: true,
        onUpdate: (self) => {
          const paused = self.progress >= 0.5;
          setMarqueePaused((prev) => (prev === paused ? prev : paused));
        },
      },
      defaults: { ease: "none" },
    });

    const keyFactsEl = document.getElementById("keyfacts-section");
    const syncOverlap = () => {
      if (keyFactsEl && sectionRef.current) {
        gsap.set(keyFactsEl, { marginTop: -sectionRef.current.offsetHeight });
      }
    };
    syncOverlap();
    ScrollTrigger.addEventListener("refreshInit", syncOverlap);

    tl.addLabel("stripes_start");
    for (let i = 0; i < 5; i++) {
      const at = (0.3 * (4 - i)) / 4;
      tl.to(stripes[i], { scaleY: 1, duration: 0.3, ease: "none" }, `stripes_start+=${at}`);
    }
    tl.to({}, { duration: 0.1 });

    const st = tl.scrollTrigger;
    const refresh = () => st?.refresh();
    const raf1 = requestAnimationFrame(refresh);
    const onLoad = () => {
      refresh();
      requestAnimationFrame(refresh);
    };
    if (document.readyState === "complete") {
      requestAnimationFrame(refresh);
    } else {
      window.addEventListener("load", onLoad, { once: true });
    }

    let raf2 = 0;
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(raf2);
      raf2 = requestAnimationFrame(refresh);
    });
    if (sectionRef.current) ro.observe(sectionRef.current);

    return () => {
      ScrollTrigger.removeEventListener("refreshInit", syncOverlap);
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
      window.removeEventListener("load", onLoad);
      ro.disconnect();
      st?.kill();
    };
  }, [transitionReady]);

  return (
    <section
      ref={sectionRef}
      id="vision-section"
      className="relative min-h-dvh h-dvh lg:h-auto lg:min-h-dvh overflow-visible"
    >
      <div
        id="s3-text"
        className="relative z-20 w-full min-h-dvh flex flex-col justify-between bg-transparent text-left overflow-hidden items-center py-50 lg:py-37.5 text-light-font mix-blend-difference"
      >
        <div className="tr__container w-full grid grid-cols-12 gap-x-6">
          <BlurTextReveal
            as="span"
            html="UAE leisure. <br/>AI-native discovery."
            animationType="words"
            stagger={0.05}
            className="title z-3 lg:col-start-2 col-span-12 lg:col-span-11"
          />
        </div>

        <div className="relative z-3 flex-col flex justify-center items-start pointer-events-none py-20">
          <Marquee gap={0} speed={0.8} paused={marqueePaused}>
            <div className="uppercase mrquee-text flex items-center">
              <span className="marquee-text-item">Discover</span>
              {PLUS_SVG}
              <span className="marquee-text-item">Explore</span>
              {PLUS_SVG}
              <span className="marquee-text-item">Book</span>
              {PLUS_SVG}
            </div>
          </Marquee>
        </div>

        <div className="tr__container w-full grid grid-cols-12 gap-x-6 pb-10">
          <BlurTextReveal
            as="span"
            text="✦ Built and operated by WaltX Limited."
            animationType="words"
            stagger={0.05}
            className="title z-3 col-span-12 text-center"
          />
        </div>
      </div>

      <div className="stripes-container absolute inset-0 pointer-events-none flex flex-col w-full h-dvh z-30">
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={i}
            ref={(el) => {
              stripeRefs.current[i] = el;
            }}
            className="stripe-item flex-1 w-full h-full"
            style={{
              backgroundColor: "#D2D2D2",
              willChange: "transform",
              transform: "scaleY(0)",
              transformOrigin: "bottom",
              marginTop: i > 0 ? "-1px" : undefined,
              paddingBottom: "1px",
            }}
          />
        ))}
      </div>
    </section>
  );
}

export default VisionSection;
