"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import gsap from "gsap";
import BlurTextReveal from "@/components/common/BlurTextReveal";
import LinePlusBlock from "@/components/common/LinePlusBlock";

export interface BrandItem {
  name: string;
  image: string;
  label?: string;
  titleClassName: string;
}

const DEFAULT_BRANDS: BrandItem[] = [
  {
    name: "Yacht Guide UAE",
    image: "/images/about/Brandshowcase/luxury-presence.png",
    label: "",
    titleClassName: "order-1 lg:order-1",
  },
  {
    name: "Dubai Brunches",
    image: "/images/about/Brandshowcase/credible.png",
    label: "",
    titleClassName: "order-2 lg:order-2",
  },
  {
    name: "Rave Dubai",
    image: "/images/about/Brandshowcase/yellowtail.png",
    label: "",
    titleClassName: "order-3 lg:order-3",
  },
  {
    name: "Habibi Guide",
    image: "/images/about/Brandshowcase/my-worker-ai.png",
    label: "",
    titleClassName: "order-4 lg:order-4",
  },
  {
    name: "Abu Dhabi Nightlife",
    image: "/images/about/Brandshowcase/criss-cross.png",
    label: "",
    titleClassName: "order-6 lg:order-5",
  },
  {
    name: "Dubai VIP Booking",
    image: "/images/about/Brandshowcase/ockto.png",
    label: "",
    titleClassName: "order-5 lg:order-6",
  },
  {
    name: "WaltX Limited",
    image: "/images/about/Brandshowcase/technis.png",
    label: "",
    titleClassName: "order-7 lg:order-7",
  },
  {
    name: "Masdar City · MC 14979",
    image: "/images/about/Brandshowcase/ubiqu.png",
    label: "",
    titleClassName: "order-8 lg:order-8",
  },
];

function resetImageLayer(el: Element) {
  gsap.killTweensOf(el);
  gsap.set(el, {
    visibility: "hidden",
    opacity: 0,
    x: 0,
    y: 0,
    scale: 1,
    rotate: 0,
    zIndex: "auto",
  });
}

export interface BrandShowcaseSectionProps {
  sectionLabel?: string;
  brands?: BrandItem[];
  footerTagline?: string;
  backgroundColor?: string;
  className?: string;
}

export function BrandShowcaseSection({
  sectionLabel = "WALTX LIMITED\nPLATFORM PORTFOLIO",
  brands = DEFAULT_BRANDS,
  footerTagline = "✦ AI-NATIVE DISCOVERY AND BOOKING FOR UAE LEISURE.",
  backgroundColor = "#ffffff",
  className = "",
}: BrandShowcaseSectionProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const currentIdxRef = useRef(0);
  const completedIdxRef = useRef<number | null>(null);
  const imageWrapperRef = useRef<HTMLDivElement>(null);
  const itemElsRef = useRef<HTMLSpanElement[]>([]);
  const transitionTlRef = useRef<gsap.core.Timeline | null>(null);
  const transitioningRef = useRef(false);
  const queuedIdxRef = useRef<number | null>(null);
  const handleHoverFnRef = useRef<((idx: number) => void) | null>(null);

  const flushQueue = useCallback((settledIdx: number) => {
    const q = queuedIdxRef.current;
    queuedIdxRef.current = null;
    if (q !== null && q !== settledIdx) {
      handleHoverFnRef.current?.(q);
    }
  }, []);

  const setTextRef = useCallback((el: HTMLSpanElement | null, idx: number) => {
    if (el) itemElsRef.current[idx] = el;
  }, []);

  const handleBrandHover = useCallback(
    (nextIdx: number) => {
      if (window.innerWidth < 1024) return;
      if (nextIdx === currentIdxRef.current && completedIdxRef.current === nextIdx) {
        queuedIdxRef.current = null;
        return;
      }
      if (transitioningRef.current) {
        queuedIdxRef.current = nextIdx;
        return;
      }
      const wrapper = imageWrapperRef.current;
      if (!wrapper) return;
      const layers = wrapper.querySelectorAll(".brand-image-layer");
      const prevIdx = currentIdxRef.current;
      const prevLayer = layers[prevIdx];
      const nextLayer = layers[nextIdx];
      if (!prevLayer || !nextLayer) return;

      currentIdxRef.current = nextIdx;
      setActiveIndex(nextIdx);
      transitioningRef.current = true;

      layers.forEach((layer, idx) => {
        if (idx !== prevIdx && idx !== nextIdx) resetImageLayer(layer);
      });
      gsap.set(prevLayer, { visibility: "visible", opacity: 1, zIndex: 1 });
      gsap.set(nextLayer, { visibility: "visible", opacity: 0, zIndex: 2 });

      const prevOverlay = itemElsRef.current[prevIdx]?.querySelector(".text-fill-overlay");
      const nextOverlay = itemElsRef.current[nextIdx]?.querySelector(".text-fill-overlay");

      transitionTlRef.current?.kill();
      transitionTlRef.current = gsap.timeline({
        onComplete: () => {
          transitionTlRef.current = null;
          transitioningRef.current = false;
          layers.forEach((layer, idx) => {
            if (idx === nextIdx) {
              gsap.set(layer, { visibility: "visible", opacity: 1, zIndex: 1 });
            } else {
              resetImageLayer(layer);
            }
          });
          completedIdxRef.current = nextIdx;
          flushQueue(nextIdx);
        },
      });

      if (prevOverlay) {
        transitionTlRef.current.to(
          prevOverlay,
          { clipPath: "inset(0 100% 0 0)", duration: 0.1, ease: "power2.out" },
          0
        );
      }
      if (nextOverlay) {
        gsap.set(nextOverlay, { clipPath: "inset(0 100% 0 0)" });
        transitionTlRef.current.to(
          nextOverlay,
          { clipPath: "inset(0 0% 0 0)", duration: 0.1, ease: "power2.out" },
          0.08
        );
      }

      transitionTlRef.current
        .to(prevLayer, { opacity: 0, duration: 0.36, ease: "power2.out" }, 0)
        .to(nextLayer, { opacity: 1, duration: 0.42, ease: "power2.out" }, 0.04);
    },
    [flushQueue]
  );

  useEffect(() => {
    handleHoverFnRef.current = handleBrandHover;
  }, [handleBrandHover]);

  const playEntryAnimation = useCallback(() => {
    if (window.innerWidth < 1024) return;
    const wrapper = imageWrapperRef.current;
    if (!wrapper) return;
    wrapper.querySelectorAll(".brand-image-layer").forEach((layer, idx) => {
      if (idx === 0) gsap.set(layer, { visibility: "visible", opacity: 1, zIndex: 1 });
      else resetImageLayer(layer);
    });
    const firstOverlay = itemElsRef.current[0]?.querySelector(".text-fill-overlay");
    if (firstOverlay) {
      gsap.fromTo(
        firstOverlay,
        { clipPath: "inset(0 100% 0 0)" },
        {
          clipPath: "inset(0 0% 0 0)",
          duration: 0.3,
          ease: "power3.out",
          delay: 0.1,
          onComplete: () => {
            completedIdxRef.current = 0;
          },
        }
      );
    }
  }, []);

  const deactivateBrandHover = useCallback(() => {
    if (window.innerWidth < 1024) return;
    transitionTlRef.current?.kill();
    transitionTlRef.current = null;
    transitioningRef.current = false;
    queuedIdxRef.current = null;
    completedIdxRef.current = null;
    itemElsRef.current.forEach((el) => {
      const overlay = el?.querySelector(".text-fill-overlay");
      if (overlay) {
        gsap.killTweensOf(overlay);
        gsap.set(overlay, { clipPath: "inset(0 100% 0 0)" });
      }
    });
    const wrapper = imageWrapperRef.current;
    if (wrapper) {
      const active = currentIdxRef.current;
      wrapper.querySelectorAll(".brand-image-layer").forEach((layer, idx) => {
        if (idx === active) {
          gsap.killTweensOf(layer);
          gsap.set(layer, { visibility: "visible", opacity: 1, zIndex: 1 });
        } else {
          resetImageLayer(layer);
        }
      });
    }
  }, []);

  useEffect(() => {
    currentIdxRef.current = activeIndex;
  }, [activeIndex]);

  const sectionRef = useRef<HTMLElement>(null);
  const gridContainerRef = useRef<HTMLDivElement>(null);
  const floatTlRef = useRef<gsap.core.Timeline | null>(null);
  const hasInteractedRef = useRef(false);
  const pointerInsideRef = useRef(false);
  const [isHovered, setIsHovered] = useState(false);
  const pointerPosRef = useRef({ x: -1, y: -1 });

  useEffect(() => {
    playEntryAnimation();
  }, [playEntryAnimation]);

  const positionFloatingCard = useCallback((el: HTMLElement) => {
    const container = gridContainerRef.current;
    const preview = imageWrapperRef.current;
    if (!container || !preview) return;
    const cRect = container.getBoundingClientRect();
    const eRect = el.getBoundingClientRect();
    const x = eRect.left - cRect.left + eRect.width / 2 - 112.5;
    const topRel = eRect.top - cRect.top;
    const y = topRel - 140 + 8;
    const distFromCenter = eRect.left + eRect.width / 2 - (cRect.left + cRect.width / 2);
    const centered = Math.abs(distFromCenter) < 78.75;
    const swing = distFromCenter < 0 ? -16 : 16;
    const tilt = centered ? 0 : swing > 0 ? 5 : -5;
    const alreadyVisible = Number(gsap.getProperty(preview, "opacity")) > 0.2;

    floatTlRef.current?.kill();
    gsap.killTweensOf(preview);

    if (alreadyVisible) {
      floatTlRef.current = gsap
        .timeline()
        .to(preview, {
          x,
          y,
          opacity: 1,
          scale: 1,
          rotate: tilt,
          duration: 0.58,
          ease: "power3.out",
          overwrite: "auto",
        });
      return;
    }

    floatTlRef.current = gsap
      .timeline({ defaults: { overwrite: "auto" } })
      .set(preview, {
        x,
        y: topRel - 53.2,
        opacity: 0,
        scale: 0.9,
        rotate: swing,
        transformOrigin: "50% 100%",
      })
      .to(preview, { opacity: 1, duration: 0.18, ease: "power1.out" })
      .to(preview, { y, scale: 1, rotate: tilt, duration: 0.82, ease: "power3.out" }, 0.04);
  }, []);

  const hideFloatingCard = useCallback(() => {
    const preview = imageWrapperRef.current;
    if (!preview) return;
    floatTlRef.current?.kill();
    gsap.killTweensOf(preview);
    deactivateBrandHover();
    gsap.to(preview, {
      opacity: 0,
      y: "+=26",
      scale: 0.92,
      rotate: -5,
      duration: 0.44,
      ease: "power2.inOut",
      overwrite: true,
    });
  }, [deactivateBrandHover]);

  const onEnterItem = useCallback(
    (idx: number, el: HTMLSpanElement) => {
      if (window.innerWidth < 1024) return;
      hasInteractedRef.current = true;
      if (idx === activeIndex) positionFloatingCard(el);
      handleBrandHover(idx);
    },
    [activeIndex, handleBrandHover, positionFloatingCard]
  );

  useEffect(() => {
    const preview = imageWrapperRef.current;
    if (!preview) return;
    gsap.set(preview, { opacity: 0, scale: 0.9, rotate: -8, transformOrigin: "50% 100%" });
    return () => {
      floatTlRef.current?.kill();
      gsap.killTweensOf(preview);
    };
  }, []);

  useEffect(() => {
    const container = gridContainerRef.current;
    if (!container) return;
    const onEnter = () => {
      pointerInsideRef.current = true;
      setIsHovered(true);
    };
    const onLeave = () => {
      pointerInsideRef.current = false;
      setIsHovered(false);
      hideFloatingCard();
    };
    container.addEventListener("pointerenter", onEnter);
    container.addEventListener("pointerleave", onLeave);
    return () => {
      container.removeEventListener("pointerenter", onEnter);
      container.removeEventListener("pointerleave", onLeave);
    };
  }, [hideFloatingCard]);

  const checkScrollExit = useCallback(() => {
    const container = gridContainerRef.current;
    const { x, y } = pointerPosRef.current;
    if (!container || x < 0 || y < 0) return;
    const hit = document.elementFromPoint(x, y);
    if (!(hit && container.contains(hit)) && pointerInsideRef.current) {
      pointerInsideRef.current = false;
      setIsHovered(false);
      hideFloatingCard();
    }
  }, [hideFloatingCard]);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      pointerPosRef.current = { x: e.clientX, y: e.clientY };
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  useEffect(() => {
    document.addEventListener("scroll", checkScrollExit, { capture: true, passive: true });
    return () => document.removeEventListener("scroll", checkScrollExit, { capture: true });
  }, [checkScrollExit]);

  useEffect(() => {
    const sec = sectionRef.current;
    if (!sec || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) {
          pointerInsideRef.current = false;
          setIsHovered(false);
          hideFloatingCard();
        }
      },
      { threshold: 0 }
    );
    io.observe(sec);
    return () => io.disconnect();
  }, [hideFloatingCard]);

  useEffect(() => {
    if (!hasInteractedRef.current || !pointerInsideRef.current) return;
    const el = gridContainerRef.current?.querySelectorAll<HTMLElement>(".brand-name-item")[activeIndex];
    if (el) positionFloatingCard(el);
  }, [activeIndex, positionFloatingCard]);

  return (
    <section
      ref={sectionRef}
      className={`brand-showcase relative w-full overflow-hidden ${className}`}
      style={{ backgroundColor }}
    >
      <div className="tr__container text-dark-font relative">
        <div className="flex flex-col py-20 lg:py-37.5 items-center justify-between text-center lg:min-h-dvh">
          <div className="mb-20 lg:mb-40">
            <BlurTextReveal
              as="span"
              text={sectionLabel}
              animationType="words"
              stagger={0.05}
              className="title block text-center text-dark-font max-w-40"
            />
          </div>

          <div className="flex flex-col gap-14">
            <div
              ref={gridContainerRef}
              className="relative isolate w-full max-w-300 mx-auto flex flex-wrap justify-center gap-x-4 gap-y-2 z-10"
            >
              <div className="group flex flex-wrap justify-center">
                {brands.map((brand, idx) => (
                  <span
                    key={brand.name}
                    ref={(el) => setTextRef(el, idx)}
                    className={`brand-name-item inline-flex items-center lg:cursor-pointer relative h2 leading-none! ${
                      brand.titleClassName
                    } ${isHovered && activeIndex === idx ? "z-30" : "z-10"}`}
                    onMouseEnter={(e) => onEnterItem(idx, e.currentTarget)}
                  >
                    <span className="text-dark-font inline-block transition-colors duration-300 lg:group-hover:text-dark-font/20">
                      <span className="-mt-3 sm:pr-px md:pr-1">{brand.name}</span>
                      <span className={idx === brands.length - 1 ? "hidden" : ""}>,&nbsp;</span>
                    </span>
                    <span
                      className="text-dark-font absolute left-0 top-1/2 -translate-y-1/2 pointer-events-none hidden lg:block"
                      aria-hidden="true"
                    >
                      <span
                        className="text-fill-overlay -mt-3 sm:pr-px md:pr-1 duration-300"
                        style={{
                          clipPath: "inset(0 100% 0 0)",
                          pointerEvents: "none",
                          willChange: "clip-path",
                        }}
                      >
                        {brand.name}
                      </span>
                    </span>
                  </span>
                ))}
              </div>

              <div
                ref={imageWrapperRef}
                className="absolute left-0 top-0 z-20 h-40 w-61 overflow-hidden rounded-lg pointer-events-none opacity-0 scale-[0.9] hidden lg:block"
                style={{ perspective: "1400px", willChange: "transform, opacity" }}
              >
                {brands.map((brand, idx) => (
                  <div
                    key={brand.name}
                    className="brand-image-layer absolute inset-0 rounded-lg overflow-hidden"
                    style={{
                      visibility: idx === 0 ? "visible" : "hidden",
                      opacity: idx === 0 ? 1 : 0,
                      transformStyle: "preserve-3d",
                      willChange: "transform, opacity",
                    }}
                  >
                    <Image
                      src={brand.image}
                      alt={brand.name}
                      fill
                      className="object-cover"
                      sizes="245px"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-row flex-flow justify-center -mx-4 md:-mx-8 opacity-70 lg:mb-6">
              <div className="px-8 border-r border-light-font flex flex-col items-start whitespace-nowrap w-1/2 md:w-auto">
                <p className="small my-1 block">Yacht Guide UAE</p>
                <p className="small my-1 block">Dubai Brunches</p>
                <p className="small my-1 block">Rave Dubai</p>
                <p className="small my-1 block">Habibi Guide</p>
                <p className="small my-1 block">Abu Dhabi Nightlife</p>
              </div>
              <div className="px-8 md:border-r border-light-font flex flex-col items-start whitespace-nowrap w-1/2 md:w-auto">
                <p className="small my-1 block">Dubai VIP Booking</p>
                <p className="small my-1 block">Marine Leisure</p>
                <p className="small my-1 block">Brunch &amp; Dining</p>
                <p className="small my-1 block">Electronic Events</p>
                <p className="small my-1 block">UAE Travel Guides</p>
              </div>
              <div className="px-8 border-r border-light-font flex flex-col items-start whitespace-nowrap w-1/2 md:w-auto">
                <p className="small my-1 block">Nightlife Venues</p>
                <p className="small my-1 block">VIP Guestlists</p>
                <p className="small my-1 block">Masdar City, Abu Dhabi</p>
                <p className="small my-1 block">Licence MC 14979</p>
                <p className="small my-1 block">waltx.ae</p>
              </div>
              <div className="px-8 flex flex-col items-start whitespace-nowrap w-1/2 md:w-auto">
                <p className="small my-1 block">AI-Native Discovery</p>
                <p className="small my-1 block">Booking Platforms</p>
                <p className="small my-1 block">UAE Hospitality</p>
                <p className="small my-1 block">Experience Guides</p>
                <p className="small my-1 block opacity-50">And evolving...</p>
              </div>
            </div>

            <BlurTextReveal
              as="span"
              html={footerTagline}
              animationType="words"
              stagger={0.05}
              className="title block text-center text-dark-font"
            />
          </div>
        </div>

        <LinePlusBlock
          lineClass="bg-grey-line/15 left-1/2! -translate-x-1/2"
          plusClass="col-span-12 mx-auto"
          iconColor="#272727"
        />
      </div>
    </section>
  );
}

export default BrandShowcaseSection;
