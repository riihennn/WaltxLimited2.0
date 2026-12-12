"use client";

import React, { useRef, useState } from "react";
import gsap from "gsap";
import BlurTextReveal from "@/components/common/BlurTextReveal";
import LineDrawBlock from "@/components/common/LineDrawBlock";
import { faqData } from "@/data/siteData";

interface TechCategory {
  title: string;
  content: { heading: string; items: string[] }[];
}

function TechAccordion({
  items,
  customClass = "",
}: {
  items: TechCategory[];
  customClass?: string;
}) {
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  const refs = useRef<(HTMLDivElement | null)[]>([]);

  const closeEl = (el: HTMLDivElement) => {
    gsap.killTweensOf(el);
    gsap.to(el, { opacity: 0, duration: 0.2, ease: "power1.out" });
    gsap.to(el, { height: 0, duration: 0.5, ease: "power2.out" });
  };

  const toggle = (idx: number) => {
    const el = refs.current[idx];
    if (!el) return;
    if (openIdx !== null && openIdx !== idx) {
      const prev = refs.current[openIdx];
      if (prev) closeEl(prev);
    }
    if (openIdx === idx) {
      closeEl(el);
      setOpenIdx(null);
    } else {
      gsap.killTweensOf(el);
      gsap.set(el, { height: "auto" });
      const targetH = el.offsetHeight;
      gsap.set(el, { height: 0, opacity: 0 });
      void el.offsetHeight;
      const tl = gsap.timeline();
      tl.to(el, {
        height: targetH,
        duration: 0.5,
        ease: "power2.out",
        onComplete: () => {
          gsap.set(el, { height: "auto" });
        },
      }).to(el, { opacity: 1, duration: 0.3, ease: "none" }, 0.15);
      setOpenIdx(idx);
    }
  };

  return (
    <div className={`accordion ${customClass}`}>
      {items.map((item, idx) => {
        const isOpen = openIdx === idx;
        return (
          <div key={idx}>
            <div className="accordion__item group">
              <div
                className="accordion__title py-8 lg:py-10 grid grid-cols-12 gap-x-6 w-full relative cursor-pointer items-center"
                onClick={() => toggle(idx)}
              >
                <span className="h3 col-span-1">{idx + 1}.</span>
                <h2 className="h3 col-span-11 lg:col-span-8 lg:col-start-5 pr-20">
                  {item.title}
                </h2>
                <span
                  className={`icon absolute top-1/2 right-0 h-3 w-3 -translate-y-1/2 delay-200 flex justify-center items-center transition-all duration-300 ease-in-out ${
                    isOpen ? "rotate-180" : ""
                  }`}
                >
                  <svg
                    width="9"
                    height="10"
                    viewBox="0 0 9 10"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M-2.28882e-05 5.474L2.09998 5.474L4.89998 8.33L3.75198 8.33L6.55198 5.474H8.65198L4.81598 9.324H3.83598L-2.28882e-05 5.474ZM3.54198 0L5.10998 0L5.10998 8.61L3.54198 8.61L3.54198 0Z"
                      fill="#434343"
                    />
                  </svg>
                </span>
              </div>
              <div
                ref={(el) => {
                  refs.current[idx] = el;
                }}
                className="accordion__content grid grid-cols-12 gap-x-6 w-full overflow-hidden"
                style={{ height: idx === 0 ? "auto" : 0, opacity: idx === 0 ? 1 : 0 }}
              >
                <div className="col-span-11 lg:col-span-8 col-start-2 lg:col-start-5 pb-8 lg:pb-12 lg:pr-20 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-8">
                  {Array.isArray(item.content) &&
                    item.content.map((grp, gi) => (
                      <div key={gi}>
                        <span
                          className="title opacity-60 mb-4 block"
                          dangerouslySetInnerHTML={{ __html: grp.heading }}
                        />
                        <ul>
                          {grp.items.map((tech, ti) => (
                            <li
                              key={ti}
                              className="leading-6 text-dark-font"
                              dangerouslySetInnerHTML={{ __html: tech }}
                            />
                          ))}
                        </ul>
                      </div>
                    ))}
                </div>
              </div>
            </div>
            <LineDrawBlock lineClass="bg-grey-line/15" duration={1} />
          </div>
        );
      })}
    </div>
  );
}

export function TechStackSection() {
  return (
    <section className="pt-20 lg:py-37.5 bg-white">
      <div className="tr__container relative w-full text-dark-font flex flex-col">
        <div className="grid grid-cols-12 gap-x-6 pb-20 lg:pb-37.5 text-center lg:text-left">
          <BlurTextReveal
            as="h2"
            text="technology"
            animationType="chars"
            stagger={0.08}
            className="mrquee-text leading-[0.8]! uppercase z-2 col-span-12 lg:col-span-10 lg:col-start-3"
            once
          />
          <BlurTextReveal
            as="h2"
            text="stack"
            animationType="chars"
            stagger={0.08}
            className="mrquee-text leading-[0.8]! uppercase z-2 col-span-12 lg:col-span-5 lg:col-start-8"
            once
          />
          <BlurTextReveal
            as="span"
            text="Technology and operational foundations powering WaltX Limited platforms."
            animationType="words"
            stagger={0.08}
            className="title z-2 col-span-12 lg:col-span-8 lg:col-start-5 max-w-75 4xl:max-w-70 max-lg:mt-10 lg:-translate-y-full block mx-auto lg:mx-0"
            once
          />
        </div>
        <LineDrawBlock lineClass="bg-grey-line/15" />
        <TechAccordion
          items={faqData as unknown as TechCategory[]}
          customClass="tech-faq"
        />
      </div>
    </section>
  );
}

export default TechStackSection;
