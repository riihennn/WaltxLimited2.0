"use client";

import React, { useEffect, useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import BlurTextReveal from "@/components/common/BlurTextReveal";
import FadeInOnScroll from "@/components/common/FadeInOnScroll";
import ScrollDownIndicator from "@/components/common/ScrollDownIndicator";
import { useTransitionReady } from "@/lib/transitionEvents";
import { useSiteSound } from "@/context/SiteSoundContext";

gsap.registerPlugin(useGSAP, ScrollTrigger);

export function ContactBanner() {
  const sectionRef = useRef<HTMLElement>(null);
  const videoWrapRef = useRef<HTMLDivElement>(null);
  const videoInnerRef = useRef<HTMLDivElement>(null);
  const stripesRef = useRef<(HTMLDivElement | null)[]>([]);
  const ready = useTransitionReady();
  const revealedRef = useRef(false);
  const { soundEnabled } = useSiteSound();
  const soundRef = useRef(soundEnabled);

  useEffect(() => {
    soundRef.current = soundEnabled;
  }, [soundEnabled]);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const inViewRef = useRef(false);
  const progressRef = useRef(0);

  const syncAudio = () => {
    const audio = audioRef.current;
    if (!audio) return;
    const vol = Math.max(0, Math.min(1, (0.6 - progressRef.current) / 0.6));
    if (soundRef.current && inViewRef.current && vol > 0) {
      audio.volume = vol;
      if (audio.paused) audio.play().catch(() => {});
    } else if (!audio.paused) {
      audio.pause();
    }
  };

  useEffect(() => {
    const audio = new Audio("/audio/hanging-lion.mp3");
    audio.loop = true;
    audio.preload = "auto";
    audioRef.current = audio;
    return () => {
      audio.pause();
      audioRef.current = null;
    };
  }, []);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        inViewRef.current = entry.isIntersecting;
        syncAudio();
      },
      { threshold: 0.2 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    syncAudio();
  }, [soundEnabled]);

  useGSAP(
    () => {
      if (!ready) {
        if (!revealedRef.current) {
          gsap.set(videoWrapRef.current, { y: "-10rem", opacity: 0 });
        }
        return;
      }
      revealedRef.current = true;
      gsap.to(videoWrapRef.current, {
        y: 0,
        opacity: 1,
        duration: 0.6,
        ease: "power1.out",
      });
    },
    { scope: videoWrapRef, dependencies: [ready] }
  );

  useGSAP(
    () => {
      if (!ready) return;
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top top",
          end: "+=150%",
          scrub: true,
        },
        defaults: { ease: "none" },
      });
      tl.to(videoInnerRef.current, { y: "-10rem" });
      return () => {
        tl.scrollTrigger?.refresh();
      };
    },
    { dependencies: [ready] }
  );

  useGSAP(
    () => {
      if (!ready) return;
      const stripes = stripesRef.current;
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top top",
          end: ScrollTrigger.isTouch ? "+=150%" : "+=200%",
          pin: true,
          scrub: 0.6,
          pinSpacing: true,
          onUpdate: (self) => {
            progressRef.current = self.progress;
            syncAudio();
          },
        },
        defaults: { ease: "none" },
      });

      const nextSection = document.getElementById("contact-forms-section");
      if (nextSection) gsap.set(nextSection, { marginTop: "-100dvh" });

      tl.addLabel("stripes_start");
      for (let i = 0; i < 5; i++) {
        const startAt = ((0.3 * (4 - i)) / 4) * 1;
        tl.to(
          stripes[i],
          { scaleY: 1, duration: 0.3, ease: "none" },
          `stripes_start+=${startAt}`
        );
      }
      tl.to({}, { duration: 0.1 });

      return () => {
        tl.scrollTrigger?.refresh();
      };
    },
    { dependencies: [ready] }
  );

  return (
    <section
      ref={sectionRef}
      id="contact-banner-section"
      className="pb-20 lg:pb-37.5 relative bg-[#D2D2D2] text-dark-font min-h-dvh h-dvh flex overflow-visible"
    >
      <div className="tr__container flex flex-col items-center text-center">
        <div ref={videoWrapRef} className="w-full flex justify-center bg-[#D2D2D2]">
          <div className="video-block mix-blend-darken -translate-y-10" ref={videoInnerRef}>
            <video
              src="/video/hanging-lion.mp4"
              autoPlay
              loop
              muted
              playsInline
              preload="metadata"
              className="max-h-[77dvh] w-full hidden lg:block opacity-90"
            />
            <video
              src="/video/hanging-lion-mobile.mp4"
              autoPlay
              loop
              muted
              playsInline
              preload="metadata"
              className="max-h-[90dvh] w-full block lg:hidden -translate-y-16 opacity-90"
            />
          </div>
        </div>
        <div className="flex flex-col gap-6 items-center text-center absolute top-[56dvh] lg:top-[60dvh] xl:top-[62dvh] left-0 w-full">
          <BlurTextReveal
            as="h1"
            html="Connect with WaltX."
            animationType="chars"
            stagger={0.08}
          />
          <FadeInOnScroll delay={1}>
            <p className="small max-w-100 lg:max-w-82 4xl:max-w-75">
              WaltX Limited — Masdar City, Abu Dhabi, UAE (Licence No. MC 14979).
            </p>
          </FadeInOnScroll>
        </div>
        <div className="flex items-center absolute bottom-14 left-0 w-full justify-center opacity-50 pointer-events-none banner-scroll">
          <ScrollDownIndicator />
        </div>
      </div>

      <div className="stripes-container absolute inset-0 pointer-events-none flex flex-col w-full h-dvh z-30">
        {Array.from({ length: 5 }).map((_, idx) => (
          <div
            key={idx}
            ref={(el) => {
              stripesRef.current[idx] = el;
            }}
            className="stripe-item flex-1 w-full h-full"
            style={{
              backgroundColor: "#040508",
              willChange: "transform",
              transform: "scaleY(0)",
              transformOrigin: "bottom",
              marginTop: idx > 0 ? "-1px" : undefined,
              paddingBottom: "1px",
            }}
          />
        ))}
      </div>
    </section>
  );
}

export default ContactBanner;
