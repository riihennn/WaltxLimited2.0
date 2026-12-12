"use client";

import { useRef } from "react";
import Image from "next/image";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import BlurTextReveal from "@/components/common/BlurTextReveal";
import ContactCTA from "@/components/common/ContactCTA";
import Marquee from "@/components/common/Marquee";

gsap.registerPlugin(ScrollTrigger);

interface AwardItem {
  title: string;
  images: { image: string }[];
}

interface AwardCategory {
  title: string;
  awards: AwardItem[];
}

const AWARDS_LIST: AwardCategory[] = [
  {
    title: "Yacht Guide UAE",
    awards: [
      { title: "yachtguideuae.com", images: [{ image: "/images/awards/awwwards-sotd.webp" }] },
      { title: "Yacht charters & marine leisure discovery", images: [{ image: "/images/awards/awwwards-dev.webp" }] },
    ],
  },
  {
    title: "Dubai Brunches",
    awards: [
      { title: "dubaibrunches.com", images: [{ image: "/images/awards/thefwa.webp" }] },
      { title: "Brunch venues & dining experiences in Dubai", images: [{ image: "/images/awards/awwwards-honors.webp" }] },
    ],
  },
  {
    title: "Rave Dubai",
    awards: [
      { title: "ravedubai.com", images: [{ image: "/images/awards/cssda_sotd.webp" }] },
      { title: "Electronic music events & nightlife discovery", images: [{ image: "/images/awards/cssda_innovation.webp" }] },
    ],
  },
  {
    title: "Habibi Guide",
    awards: [
      { title: "habibiguide.com", images: [{ image: "/images/awards/orpetron-sotm.webp" }] },
      { title: "UAE travel guides, lifestyle & events", images: [{ image: "/images/awards/orpetron-sotd.webp" }] },
    ],
  },
  {
    title: "Abu Dhabi Nightlife",
    awards: [
      { title: "raveabudhabi.com", images: [{ image: "/images/awards/gsap-sotw.webp" }] },
      { title: "Nightlife venues & experiences in Abu Dhabi", images: [{ image: "/images/awards/orpetron-wda.webp" }] },
    ],
  },
  {
    title: "Dubai VIP Booking",
    awards: [
      { title: "dubaivipbooking.com", images: [{ image: "/images/awards/csswinner-sotd1.webp" }] },
      { title: "VIP tables, guestlists & nightlife bookings", images: [{ image: "/images/awards/csswinner-sotd2.webp" }] },
    ],
  },
  {
    title: "WaltX Limited",
    awards: [{ title: "Masdar City · MC 14979", images: [{ image: "/images/awards/codrops-tcs.webp" }] }],
  },
  {
    title: "UAE Leisure",
    awards: [{ title: "waltx.ae", images: [{ image: "/images/awards/muzli-honor.webp" }] }],
  },
];

export function AwardsSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const videoWrapRef = useRef<HTMLDivElement>(null);
  const topMetaRef = useRef<HTMLDivElement>(null);
  const marqueeRef = useRef<HTMLDivElement>(null);
  const videoMaskRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const cardsOuterRef = useRef<HTMLDivElement>(null);
  const cardsTrackRef = useRef<HTMLDivElement>(null);
  const captionRef = useRef<HTMLDivElement>(null);
  const mobileCtaRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const stripeRefs = useRef<(HTMLDivElement | null)[]>([]);

  useGSAP(
    () => {
      const outer = cardsOuterRef.current;
      const track = cardsTrackRef.current;
      if (!outer || !track) return;

      const scrollDist = track.scrollWidth - window.innerWidth + 40;
      const stripes = stripeRefs.current.filter(Boolean) as HTMLDivElement[];
      gsap.set(stripes, { scaleY: 0, transformOrigin: "bottom" });
      gsap.set(track, { xPercent: 100 });

      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top top",
          end: () => (window.innerWidth < 1024 ? "+=400%" : "+=600%"),
          scrub: window.innerWidth < 768 ? 1 : 0.6,
          pin: true,
          anticipatePin: 1,
          pinSpacing: true,
        },
      });

      tl.addLabel("start_animation")
        .fromTo(
          videoMaskRef.current,
          {
            width: () => {
              const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
              const compact = window.innerWidth < 1024;
              return Math.min(33.25 * rem, window.innerWidth - (compact ? 5 : 3) * rem);
            },
            height: () => {
              const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
              return window.innerWidth < 1024 ? 34 * rem : 43.75 * rem;
            },
            y: () =>
              window.innerWidth >= 1024
                ? 0
                : 1.5625 * parseFloat(getComputedStyle(document.documentElement).fontSize),
            borderRadius: 999,
          },
          { width: "100vw", height: "100dvh", y: 0, borderRadius: 0, duration: 0.15 }
        )
        .to(videoWrapRef.current, { paddingLeft: 0, paddingRight: 0, duration: 0.15 }, "<")
        .addLabel("reveal_clip_path")
        .to(topMetaRef.current, { y: 0, duration: 0.15 }, "reveal_clip_path")
        .to(marqueeRef.current, { y: -window.innerHeight, duration: 0.15 }, "<")
        .to(
          track,
          { xPercent: 0, x: () => -scrollDist, ease: "none", duration: 0.8 },
          window.innerWidth < 768 ? "reveal_clip_path-=0.35" : "reveal_clip_path-=0.25"
        )
        .fromTo(captionRef.current, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.05 }, "<50%")
        .fromTo(mobileCtaRef.current, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.05 }, "<50%");

      const brandShowcase = document.querySelector(".brand-showcase");
      if (brandShowcase) gsap.set(brandShowcase, { marginTop: "-120dvh", ease: "none" });

      tl.addLabel("stripes_start");
      const factor = window.innerWidth < 768 ? 0.8 : 0.4;
      for (let i = 0; i < 5; i++) {
        const startAt = ((0.3 * (4 - i)) / 4) * factor;
        tl.to(
          stripes[i],
          { scaleY: 1, duration: 0.3 * factor, ease: "none" },
          `stripes_start+=${startAt}`
        );
      }
      tl.to({}, { duration: 0.1 });

      const refresh = () => tl.scrollTrigger?.refresh();
      window.addEventListener("trionn:about-hero-loaded", refresh);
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
      let ro: ResizeObserver | null = new ResizeObserver(() => {
        const st = tl.scrollTrigger;
        if (st && st.progress > 0) {
          ro?.disconnect();
          ro = null;
          return;
        }
        cancelAnimationFrame(raf2);
        raf2 = requestAnimationFrame(refresh);
      });
      ro.observe(document.body);

      const vid = videoRef.current;
      if (vid) {
        const p = vid.play();
        if (p && typeof p.catch === "function") p.catch(() => {});
      }

      return () => {
        cancelAnimationFrame(raf1);
        cancelAnimationFrame(raf2);
        window.removeEventListener("load", onLoad);
        ro?.disconnect();
        window.removeEventListener("trionn:about-hero-loaded", refresh);
        tl.scrollTrigger?.kill();
        tl.kill();
      };
    },
    { scope: sectionRef }
  );

  // Cycle award trophy images inside each card
  useGSAP(
    () => {
      if (!sectionRef.current) return;
      cardRefs.current.forEach((card) => {
        if (!card) return;
        const imgs = card.querySelectorAll(".awards-image-wrapper img");
        if (imgs.length <= 1) return;
        gsap.set(imgs, { opacity: 0 });
        gsap.set(imgs[0], { opacity: 1 });
        const tl = gsap.timeline({ repeat: -1 });
        imgs.forEach((img, idx) => {
          const next = imgs[(idx + 1) % imgs.length];
          tl.to(img, { opacity: 0, duration: 1.2, ease: "power1.inOut" }, "+=2").to(
            next,
            { opacity: 1, duration: 1.2, ease: "power1.inOut" },
            "<"
          );
        });
      });
    },
    { scope: sectionRef }
  );

  return (
    <section
      ref={sectionRef}
      className="relative h-dvh w-full bg-[#F7F7F7] overflow-hidden"
    >
      <div
        ref={videoWrapRef}
        className="absolute inset-0 flex items-center justify-center px-6 lg:px-0"
      >
        <div ref={videoMaskRef} className="overflow-hidden w-full h-full bg-black">
          <video
            ref={videoRef}
            className="h-dvh w-full object-cover"
            muted
            loop
            playsInline
            src="/video/awards-video.mp4#t=0.001"
            preload="auto"
            disablePictureInPicture
            disableRemotePlayback
          />
        </div>
      </div>

      <div className="z-10 flex flex-col justify-center min-h-dvh pt-37.5 pb-25 mix-blend-difference">
        <div
          ref={topMetaRef}
          className="tr__container w-full absolute top-25 lg:top-37.5 left-0 flex flex-col md:flex-row justify-between items-start md:items-end gap-10"
        >
          <BlurTextReveal
            as="span"
            html="Six UAE leisure <br/>platforms built and <br/>operated by WaltX."
            animationType="words"
            stagger={0.08}
            className="title text-light-font block"
          />
          <ContactCTA
            text="connect with us"
            styleVars={{ buttonWrapperColor: "#D8D8D8" }}
            customClass="hidden lg:block"
          />
        </div>

        <div ref={marqueeRef}>
          <Marquee gap={0} speed={0.8} className="text-white">
            <div className="uppercase mrquee-text flex items-center">
              <span className="marquee-text-item">WALTX</span>
              <svg
                width="40"
                height="40"
                viewBox="0 0 40 40"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="mx-[4.582vw] w-[2.291vw] h-[2.291vw]"
                aria-hidden="true"
              >
                <line x1="20.2256" y1="-2.18557e-08" x2="20.2256" y2="40" stroke="#FFFFFF" />
                <line x1="40" y1="20.226" x2="-4.37114e-08" y2="20.226" stroke="#FFFFFF" />
              </svg>
              <span className="marquee-text-item">PLATFORMS</span>
              <svg
                width="40"
                height="40"
                viewBox="0 0 40 40"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="mx-[4.582vw] w-[2.291vw] h-[2.291vw]"
                aria-hidden="true"
              >
                <line x1="20.2256" y1="-2.18557e-08" x2="20.2256" y2="40" stroke="#FFFFFF" />
                <line x1="40" y1="20.226" x2="-4.37114e-08" y2="20.226" stroke="#FFFFFF" />
              </svg>
            </div>
          </Marquee>
        </div>
      </div>

      <div className="absolute bottom-25 flex flex-col gap-10">
        <div
          ref={captionRef}
          className="w-full max-w-screen flex items-center justify-center tr__container mx-0!"
        >
          <BlurTextReveal
            as="span"
            text="✦ AI-native discovery and booking for UAE leisure."
            animationType="chars"
            stagger={0.03}
            className="title text-light-font block"
          />
        </div>

        <div ref={cardsOuterRef}>
          <div ref={cardsTrackRef} className="col-span-10 col-start-3 flex gap-x-6 w-max">
            {AWARDS_LIST.map((cat, idx) => (
              <div
                key={idx}
                ref={(el) => {
                  cardRefs.current[idx] = el;
                }}
                className="overflow-hidden relative w-[90vw] max-w-134 sm:w-134 min-h-62 sm:min-h-77 p-8 sm:p-10 bg-white/90 hover:bg-black/90 text-dark-font hover:text-light-font rounded-lg flex justify-between transition-all duration-500 ease-in-out"
              >
                <div className="flex-1 flex flex-col items-start justify-between pr-6 sm:pr-10">
                  <BlurTextReveal
                    as="p"
                    text={cat.title}
                    animationType="words"
                    stagger={0.03}
                    className="transition-all duration-500 ease-in-out"
                  />
                  <div className="flex flex-col sm:gap-1">
                    {cat.awards.map((aw, aIdx) => (
                      <p key={aIdx} className="small transition-all duration-500 ease-in-out">
                        {aw.title}
                      </p>
                    ))}
                  </div>
                </div>
                <div className="awards-image-wrapper w-full max-w-32 sm:max-w-40 overflow-hidden relative">
                  {cat.awards.map((aw, aIdx) => (
                    <div key={aIdx}>
                      {aw.images.map((im, iIdx) => (
                        <Image
                          key={iIdx}
                          className="inset-0 absolute rounded-sm"
                          src={im.image}
                          alt={aw.title || cat.title}
                          height={460}
                          width={320}
                        />
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div
          ref={mobileCtaRef}
          className="w-full max-w-screen flex items-center justify-center tr__container mx-0! lg:hidden"
        >
          <ContactCTA
            text="connect with us"
            styleVars={{ buttonWrapperColor: "#D8D8D8" }}
          />
        </div>
      </div>

      <div className="absolute inset-0 pointer-events-none flex flex-col w-full h-full z-30">
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={i}
            ref={(el) => {
              stripeRefs.current[i] = el;
            }}
            className="flex-1 w-full"
            style={{
              backgroundColor: "#fff",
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

export default AwardsSection;
