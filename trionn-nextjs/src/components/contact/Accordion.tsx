"use client";

import React, { useRef, useState } from "react";
import gsap from "gsap";
import LinePlusBlock from "@/components/common/LinePlusBlock";

export interface AccordionItem {
  title: string;
  content: string | string[];
}

export function Accordion({
  items,
  customClass = "",
}: {
  items: AccordionItem[];
  customClass?: string;
}) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const contentRefs = useRef<(HTMLDivElement | null)[]>([]);

  const toggleItem = (idx: number) => {
    const target = contentRefs.current[idx];
    if (!target) return;

    if (openIndex !== null && openIndex !== idx) {
      const prev = contentRefs.current[openIndex];
      if (prev) {
        gsap.to(prev, {
          height: 0,
          opacity: 0,
          duration: 0.5,
          ease: "power3.inOut",
        });
      }
    }

    if (openIndex === idx) {
      gsap.to(target, {
        height: 0,
        opacity: 0,
        duration: 0.5,
        ease: "power3.inOut",
      });
      setOpenIndex(null);
    } else {
      gsap.set(target, { height: "auto" });
      const h = target.scrollHeight;
      gsap.fromTo(
        target,
        { height: 0, opacity: 0 },
        {
          height: h,
          opacity: 1,
          duration: 0.6,
          ease: "power3.inOut",
          onComplete: () => {
            gsap.set(target, { height: "auto" });
          },
        }
      );
      setOpenIndex(idx);
    }
  };

  return (
    <div className={`accordion ${customClass}`}>
      {items.map((item, idx) => {
        const isOpen = openIndex === idx;
        const bodyHtml = Array.isArray(item.content)
          ? item.content.join("")
          : item.content;
        return (
          <div key={idx} className="group">
            <div className="accordion__item py-6 md:py-8">
              <div
                className="accordion__title pr-20 w-full relative cursor-pointer items-center"
                onClick={() => toggleItem(idx)}
              >
                <h2 className="h3">{item.title}</h2>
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
                  contentRefs.current[idx] = el;
                }}
                className="accordion__content w-full overflow-hidden small"
                style={{ height: idx === 0 ? "auto" : 0, opacity: idx === 0 ? 1 : 0 }}
              >
                <div
                  className="pt-4 max-w-132"
                  dangerouslySetInnerHTML={{ __html: bodyHtml }}
                />
              </div>
            </div>
            <LinePlusBlock
              customClass="group-last:hidden"
              lineClass="bg-grey-line/15"
              plusClass="hidden"
            />
          </div>
        );
      })}
    </div>
  );
}

export default Accordion;
