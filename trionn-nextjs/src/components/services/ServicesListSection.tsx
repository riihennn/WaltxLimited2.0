"use client";

import React, { useRef, useState } from "react";
import Image from "next/image";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import BlurTextReveal, {
  type BlurTextRevealHandle,
} from "@/components/common/BlurTextReveal";
import LinePlusBlock from "@/components/common/LinePlusBlock";
import LineDrawBlock from "@/components/common/LineDrawBlock";
import { ServicesListData } from "@/data/siteData";
import { useTransitionReady } from "@/lib/transitionEvents";

gsap.registerPlugin(ScrollTrigger);

export function ServicesListSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const itemsRef = useRef<HTMLDivElement[]>([]);
  const [done, setDone] = useState(false);
  const [isDesktop, setIsDesktop] = useState(false);
  const ready = useTransitionReady();
  const revealsRef = useRef<(BlurTextRevealHandle | null)[][]>(
    ServicesListData.map(() => [null, null, null])
  );

  useGSAP(
    () => {
      if (!ready) return;
      const mm = gsap.matchMedia();
      mm.add("(min-width: 768px)", () => {
        setIsDesktop(true);
        const items = itemsRef.current;
        if (!items.length || !sectionRef.current) return;

        gsap.set(items[0], { yPercent: 0 });
        items.slice(1).forEach((el) => gsap.set(el, { yPercent: 100 }));
        const triggered = Array(items.length).fill(false);

        const tl = gsap.timeline({
          onComplete: () => setDone(true),
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top top",
            end: () => `+=${1.2 * window.innerHeight * items.length}`,
            scrub: 0.6,
            pin: listRef.current,
            pinSpacing: true,
            anticipatePin: 0.5,
          },
          defaults: { ease: "none" },
        });

        tl.to({}, { duration: 0.5 });
        items.forEach((item, idx) => {
          if (idx === 0) return;
          const lines = item.querySelectorAll(".service-info-list .line");
          const plusIcons = item.querySelectorAll(".services-item .plus-icon");
          const prevContent = items[idx - 1].querySelector(".content-block");
          gsap.set(lines, { scaleX: 0, transformOrigin: "left" });

          tl.to(item, { yPercent: 0, duration: 1 })
            .to(plusIcons, { rotation: "+=360", duration: 1 }, "<")
            .to(prevContent, { yPercent: -100, duration: 1 }, "<")
            .call(
              () => {
                if (!triggered[idx]) {
                  triggered[idx] = true;
                  revealsRef.current[idx]?.forEach((r) => r?.play());
                }
              },
              undefined,
              "<0.2"
            )
            .call(
              () => {
                gsap.to(lines, { scaleX: 1, stagger: 0.08 });
              },
              undefined,
              "<0.2"
            )
            .to({}, { duration: 0.5 });
        });

        return () => setIsDesktop(false);
      });
      return () => mm.revert();
    },
    { scope: sectionRef, dependencies: [ready] }
  );

  return (
    <section
      ref={sectionRef}
      className="relative text-dark-font bg-white md:min-h-dvh z-31"
    >
      <div
        ref={listRef}
        className="services-list min-h-fit md:min-h-dvh relative flex flex-col group"
      >
        {ServicesListData.map((srv, idx) => (
          <div
            key={idx}
            ref={(el) => {
              if (el) itemsRef.current[idx] = el;
            }}
            className="services-item min-h-fit md:min-h-dvh flex w-full relative md:absolute z-2 bg-white"
          >
            <LinePlusBlock
              customClass="absolute! top-0 left-0 -translate-y-1/2 w-full"
              lineClass="bg-grey-line/15 left-1/2 -translate-x-1/2"
              plusClass="col-span-12 mx-auto plus-icon"
              iconColor="#272727"
            />
            <div className="flex flex-col md:flex-row w-full">
              <div
                className={`image-block w-full md:w-1/2 pt-20 md:py-20 lg:py-37.5 px-6 md:px-10 lg:px-20 text-center flex flex-col items-center justify-center border-r border-grey-line/15 ${
                  idx % 2 !== 0
                    ? "max-lg:pb-20 bg-[#040508] text-light-font"
                    : ""
                }`}
              >
                <BlurTextReveal
                  ref={
                    idx > 0 && isDesktop
                      ? (el) => {
                          revealsRef.current[idx][0] = el;
                        }
                      : undefined
                  }
                  manual={idx > 0 && isDesktop}
                  as="span"
                  html={srv.subText}
                  animationType="words"
                  stagger={0.08}
                  className="title block mb-12"
                />
                <Image
                  src={srv.imgUrl}
                  className="mx-auto w-full max-w-176 rounded-lg hidden md:block"
                  width={704}
                  height={457}
                  alt={srv.title}
                />
                <Image
                  src={srv.mobileImgUrl}
                  className="mx-auto w-full max-w-176 rounded-lg md:hidden"
                  width={704}
                  height={457}
                  alt={srv.title}
                />
              </div>

              <div className="content-block w-full md:w-1/2 pt-16 pb-20 md:py-20 lg:py-37.5 grid grid-cols-6 gap-x-6 px-6 md:px-10 lg:px-0">
                <div className="flex flex-col h-full col-span-6 lg:col-span-5 xl:col-span-4 lg:col-start-2 xl:col-start-2 justify-center">
                  <div className="service-title-block mb-16 lg:mb-25">
                    <h2 className="service-title mb-6 text-[2.5rem]! xl:text-4xl! leading-none! xl:leading-none! -tracking-[0.04em]!">
                      {srv.title}
                    </h2>
                    <p
                      className="small max-w-md 4xl:max-w-99"
                      dangerouslySetInnerHTML={{ __html: srv.description }}
                    />
                  </div>
                  <div className="service-info md:max-w-md 4xl:max-w-99">
                    <span className="title block mb-10 opacity-60!">
                      Our Core Capabilities
                    </span>
                    <div className="service-info-list">
                      {srv.capabilities.map((cap, ci) => (
                        <React.Fragment key={ci}>
                          <div className="service-info-item text-black py-4 first:pt-0 last:pb-0">
                            <p>{cap.capabilitiesItem}</p>
                          </div>
                          <LineDrawBlock
                            customClass="last:hidden"
                            lineClass="bg-dark-font"
                          />
                        </React.Fragment>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="pb-20 md:py-25 relative z-31">
        <BlurTextReveal
          as="span"
          text="✦ Product-focused technology for UAE leisure."
          animationType="words"
          stagger={0.08}
          className="title block text-center"
        />
        {(done || !isDesktop) && (
          <LinePlusBlock
            customClass="absolute! bottom-0 left-0 translate-y-1/2 w-full"
            lineClass="bg-grey-line/15 left-1/2 -translate-x-1/2"
            plusClass="col-span-12 mx-auto"
            iconColor="#272727"
          />
        )}
      </div>
    </section>
  );
}

export default ServicesListSection;
