"use client";

import BlurTextReveal from "@/components/common/BlurTextReveal";
import ContactCTA from "@/components/common/ContactCTA";
import FadeInOnScroll from "@/components/common/FadeInOnScroll";
import LinePlusBlock from "@/components/common/LinePlusBlock";

export function AboutQuote() {
  return (
    <section className="relative w-full max-lg:pt-20 pb-20 lg:pb-37.5 bg-white z-3 overflow-hidden text-dark-font">
      <div className="tr__container flex flex-col justify-between">
        <div className="title-block grid grid-cols-12 gap-x-6">
          <div className="col-span-12 md:col-start-2">
            <BlurTextReveal
              as="span"
              text="At WaltX,"
              animationType="chars"
              stagger={0.05}
              className="title block mb-4"
            />
            <FadeInOnScroll delay={0.3}>
              <h2 className="h3 max-w-136 xl:max-w-167.5 w-full">
                WaltX Limited builds and operates digital platforms that help
                people discover and book leisure experiences across the UAE.
              </h2>
            </FadeInOnScroll>
          </div>
        </div>

        <div className="grid grid-cols-12 gap-x-6 my-20 lg:my-25">
          <div className="col-span-12 md:col-span-10 md:col-start-2">
            <LinePlusBlock
              lineClass="bg-grey-line/15"
              plusClass="col-span-12 sm:col-span-1 sm:col-start-7 lg:col-start-9 sm:-translate-x-1/2! max-sm:mx-auto"
              iconColor="#272727"
            />
          </div>
        </div>

        <div className="grid grid-cols-12 gap-x-6">
          <div className="col-span-12 md:col-span-10 md:col-start-2 grid grid-cols-12 gap-x-6 gap-y-10">
            <FadeInOnScroll
              delay={0.3}
              className="left-block col-span-12 md:col-span-6 lg:col-span-3"
            >
              <div className="flex border border-dark-font overflow-hidden rounded-sm min-h-18 text-dark-font title max-w-70">
                <div className="flex flex-col justify-center items-center min-w-26 text-light-font bg-dark-font border-r border-dark-font text-center gap-2 p-4">
                  <svg
                    width="43"
                    height="27"
                    viewBox="0 0 43 27"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="w-10 h-6"
                    aria-hidden="true"
                  >
                    <ellipse
                      cx="21.5"
                      cy="13.5"
                      rx="20.4"
                      ry="12.4"
                      stroke="#D8D8D8"
                      strokeWidth="2.2"
                    />
                    <ellipse
                      cx="21.5"
                      cy="13.5"
                      rx="9"
                      ry="12.4"
                      stroke="#D8D8D8"
                      strokeWidth="2.2"
                    />
                    <line
                      x1="1.1"
                      y1="13.5"
                      x2="41.9"
                      y2="13.5"
                      stroke="#D8D8D8"
                      strokeWidth="2.2"
                    />
                  </svg>
                  <span className="text-sm leading-3.5 -tracking-[0.02em] uppercase block">
                    MC 14979
                  </span>
                </div>
                <div className="p-6 flex flex-col justify-center items-center">
                  <span className="text-sm leading-3.5 -tracking-[0.02em] uppercase block">
                    Masdar City, Abu Dhabi, UAE
                  </span>
                </div>
              </div>
            </FadeInOnScroll>

            <FadeInOnScroll
              delay={0.5}
              className="right-block flex flex-col col-span-12 md:col-span-6 lg:col-span-4 md:col-start-7 lg:col-start-9"
            >
              <p className="mb-10 lg:mb-18 md:max-w-98">
                WaltX is a product-focused technology company building AI-native
                discovery and booking experiences for UAE leisure.
                <br />
                <br />
                From Masdar City, Abu Dhabi, we develop consumer platforms
                spanning yacht charters, dining, nightlife, travel guides, and
                VIP bookings.
              </p>
              <ContactCTA text="connect with waltx" />
            </FadeInOnScroll>
          </div>
        </div>
      </div>
    </section>
  );
}

export default AboutQuote;
