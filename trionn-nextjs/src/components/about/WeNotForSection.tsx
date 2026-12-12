"use client";

import { useRef } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import BlurTextReveal from "@/components/common/BlurTextReveal";
import FadeInOnScroll from "@/components/common/FadeInOnScroll";
import LinePlusBlock from "@/components/common/LinePlusBlock";
import { WeNotData } from "@/data/siteData";

export function WeNotForSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const itemRefs = useRef<(HTMLDivElement | null)[]>([]);

  useGSAP(
    () => {
      const items = itemRefs.current.filter(Boolean) as HTMLDivElement[];
      if (!items.length) return;

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top 90%",
        },
      });

      items.forEach((item, idx) => {
        const content = item.querySelector(".content");
        const icon = item.querySelector(".svg-icon");
        const line = item.querySelector(".line");

        gsap.set(line, { scaleX: 0, transformOrigin: "left" });
        gsap.set(icon, { autoAlpha: 0 });
        gsap.set(content, { autoAlpha: 0 });

        tl.addLabel(`start_${idx}_animation`);
        tl.to(
          icon,
          {
            autoAlpha: 1,
            ...(idx !== WeNotData.length - 1 ? { rotation: 360 } : {}),
            duration: 0.4,
            ease: "none",
          },
          ">"
        );
        tl.to(line, { scaleX: 1, ease: "sine" }, "<");
        tl.to(content, { autoAlpha: 1, ease: "sine" }, "<50%");
        tl.addLabel(`end_${idx}_animation`);
      });

      const refresh = () => tl.scrollTrigger?.refresh();
      window.addEventListener("trionn:about-hero-loaded", refresh);
      return () => {
        window.removeEventListener("trionn:about-hero-loaded", refresh);
      };
    },
    { scope: sectionRef }
  );

  return (
    <section
      ref={sectionRef}
      className="we-not-section relative bg-[#F7F7F7] text-dark-font"
    >
      <div className="tr__container relative w-full">
        <div className="grid grid-cols-12 gap-x-6 py-20 lg:py-37.5">
          <div className="col-span-12 lg:col-span-9 lg:col-start-3">
            <BlurTextReveal
              as="span"
              text="Who we're not for"
              animationType="words"
              stagger={0.05}
              className="title uppercase mb-6 lg:mb-10 block"
            />
            <FadeInOnScroll delay={0.3} className="max-w-50 mb-16 lg:mb-13">
              <p className="small">
                We’re not the right fit for everyone — and that’s intentional.
              </p>
            </FadeInOnScroll>

            <div className="grid grid-cols-9">
              {WeNotData.map((item, idx) => (
                <div
                  key={item.id}
                  ref={(el) => {
                    itemRefs.current[idx] = el;
                  }}
                  className="col-span-11 col-start-2 md:col-span-3 relative max-md:pl-10 max-md:not-last:pb-16 pt-0 md:pt-20 md:pr-6 last:pr-0"
                >
                  <div className="fill-line flex md:items-center w-6 h-full md:h-[1.188rem] absolute left-0 top-0 md:w-full">
                    <div className="line absolute top-0 md:top-1/2 left-0 translate-y-0 md:-translate-y-1/2 bg-dark-font/15 w-px h-full md:h-px md:w-full" />
                    {item.id === 2 ? (
                      <svg
                        width="23"
                        height="23"
                        viewBox="0 0 23 23"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                        className="max-md:-translate-x-1/2 z-2 svg-icon w-6 h-6 md:w-auto md:h-auto"
                        aria-hidden="true"
                      >
                        <rect
                          x="0.5"
                          y="0.5"
                          width="22"
                          height="22"
                          rx="11"
                          fill="#F7F7F7"
                          stroke="#30D34B"
                        />
                        <path d="M10.1194 14.9005L6.12806 10.9971" stroke="#30D34B" />
                        <path d="M9.41626 14.9108L16.6315 7.69556" stroke="#30D34B" />
                      </svg>
                    ) : (
                      <svg
                        width="23"
                        height="23"
                        viewBox="0 0 23 23"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                        className="max-md:-translate-x-1/2 z-2 svg-icon w-6 h-6 md:w-auto md:h-auto"
                        aria-hidden="true"
                      >
                        <rect
                          x="0.5"
                          y="0.5"
                          width="22"
                          height="22"
                          rx="11"
                          fill="#F7F7F7"
                          stroke="#E3E3E3"
                        />
                        <line
                          x1="15.3891"
                          y1="7.61088"
                          x2="7.6109"
                          y2="15.3891"
                          stroke="#FF0000"
                        />
                        <line
                          x1="15.3891"
                          y1="15.3891"
                          x2="7.61095"
                          y2="7.6109"
                          stroke="#FF0000"
                        />
                      </svg>
                    )}
                  </div>
                  <p
                    className="content small max-w-83"
                    dangerouslySetInnerHTML={{ __html: item.content }}
                  />
                </div>
              ))}
            </div>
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

export default WeNotForSection;
