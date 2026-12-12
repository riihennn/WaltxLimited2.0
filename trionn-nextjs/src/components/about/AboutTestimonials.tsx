"use client";

import { useCallback, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type { Swiper as SwiperInstance } from "swiper";
import { A11y, Autoplay, EffectFade, Navigation } from "swiper/modules";
import { Swiper, SwiperProps, SwiperSlide } from "swiper/react";
import "swiper/css";
import "swiper/css/effect-fade";
import BlurTextReveal from "@/components/common/BlurTextReveal";
import ContactCTA from "@/components/common/ContactCTA";
import FadeInOnScroll from "@/components/common/FadeInOnScroll";
import HoverBlur from "@/components/common/HoverBlur";
import LinePlusBlock from "@/components/common/LinePlusBlock";
import { TestimonialsData } from "@/data/siteData";

gsap.registerPlugin(ScrollTrigger);

function PrevArrowIcon() {
  return (
    <svg
      width="14"
      height="6"
      viewBox="0 0 14 6"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-3.5 h-1.5"
      aria-hidden="true"
    >
      <path
        d="M3.66 5.58C3.48667 5.18 3.30667 4.82667 3.12 4.52C2.93333 4.2 2.74667 3.92667 2.56 3.7H13.94V2.62H2.56C2.74667 2.38 2.93333 2.10667 3.12 1.8C3.30667 1.48 3.48667 1.12667 3.66 0.739999H2.72C1.88 1.71333 0.993333 2.43333 0.0599988 2.9V3.42C0.993333 3.87333 1.88 4.59333 2.72 5.58H3.66Z"
        fill="#434343"
      />
    </svg>
  );
}

function NextArrowIcon() {
  return (
    <svg
      width="14"
      height="6"
      viewBox="0 0 14 6"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-3.5 h-1.5"
      aria-hidden="true"
    >
      <path
        d="M10.34 5.58C10.5133 5.18 10.6933 4.82667 10.88 4.52C11.0667 4.2 11.2533 3.92667 11.44 3.7H0.0600002V2.62H11.44C11.2533 2.38 11.0667 2.10667 10.88 1.8C10.6933 1.48 10.5133 1.12667 10.34 0.739999H11.28C12.12 1.71333 13.0067 2.43333 13.94 2.9V3.42C13.0067 3.87333 12.12 4.59333 11.28 5.58H10.34Z"
        fill="#434343"
      />
    </svg>
  );
}

export interface AboutTestimonialsProps {
  customClass?: string;
  swiperOptions?: SwiperProps;
  showBottomLine?: boolean;
}

export function AboutTestimonials({
  customClass,
  swiperOptions = {},
  showBottomLine = false,
}: AboutTestimonialsProps) {
  const swiperRef = useRef<SwiperInstance | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [modalUrl, setModalUrl] = useState<string | null>(null);

  const closeModal = () => {
    setModalUrl(null);
    window.dispatchEvent(new Event("trionn-modal:close"));
  };

  const handleSlideChange = useCallback((swiper: SwiperInstance) => {
    setActiveIndex(swiper.realIndex);
  }, []);

  const handleCompanyClick = useCallback((idx: number) => {
    swiperRef.current?.slideToLoop(idx);
  }, []);

  return (
    <section
      id="testimonials"
      className="relative z-20 min-h-dvh bg-[linear-gradient(0deg,#C3C3C3_0%,#FFFFFF_100%)] overflow-hidden"
    >
      <div className="tr__container min-h-dvh py-20 lg:py-37.5">
        <div className="grid grid-cols-12 gap-6">
          <BlurTextReveal
            as="h2"
            text="Platform overview"
            animationType="chars"
            stagger={0.05}
            className="text-dark-font col-span-12 sm:col-span-6 lg:col-span-5 lg:col-start-2"
          />
          <div className="col-span-12 sm:col-span-6 lg:col-span-5 flex flex-col justify-end">
            <FadeInOnScroll delay={0.3}>
              <p className="small text-dark-font">
                AI-native discovery and <br />
                booking across six <br />
                UAE leisure platforms.
              </p>
            </FadeInOnScroll>
          </div>
        </div>

        <div className="grid grid-cols-12 gap-6">
          <LinePlusBlock
            customClass="my-10 lg:my-20 col-span-12 lg:col-span-10! lg:col-start-2!"
            lineClass="bg-grey-line/15 left-1/2! -translate-x-1/2"
            plusClass="col-span-12 mx-auto"
            iconColor="#272727"
          />
        </div>

        <div className="w-full relative grid grid-cols-12 gap-6">
          <div className="flex flex-col justify-between col-span-12 md:col-span-6 lg:col-span-5 lg:col-start-2 order-2 md:order-1">
            <div className="testimonial-company-list flex-col gap-4 hidden md:flex">
              {TestimonialsData.map((item, idx) => (
                <button
                  key={item.companyName}
                  type="button"
                  onClick={() => handleCompanyClick(idx)}
                  aria-current={activeIndex === idx ? "true" : undefined}
                  aria-label={`Show testimonial from ${item.companyName}`}
                  className={`title flex gap-4 items-center text-left transition-all duration-500 ease-in-out text-dark-font bg-transparent border-0 p-0 cursor-pointer ${
                    activeIndex === idx ? "opacity-100" : "opacity-30 hover:opacity-100"
                  }`}
                >
                  {item.companyName}
                  <span
                    className={`icon shrink-0 transition-opacity duration-500 ${
                      activeIndex === idx ? "opacity-100" : "opacity-0"
                    }`}
                    aria-hidden={true}
                  >
                    <svg
                      width="10"
                      height="9"
                      viewBox="0 0 10 9"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                      className="w-2.5 h-2.5"
                    >
                      <path
                        d="M5.47399 8.65203V6.55203L8.32999 3.75203V4.90003L5.47399 2.10003V2.74181e-05L9.32399 3.83603V4.81603L5.47399 8.65203ZM-6.57886e-06 5.11003V3.54203H8.60999V5.11003H-6.57886e-06Z"
                        fill="currentColor"
                      />
                    </svg>
                  </span>
                </button>
              ))}
            </div>

            <div className="flex">
              <div className="js-testimonials-prev custom-arrow left cursor-pointer select-none">
                <div className="arrow-icon first">
                  <PrevArrowIcon />
                </div>
                <div className="arrow-icon second">
                  <PrevArrowIcon />
                </div>
              </div>
              <div className="js-testimonials-next custom-arrow right -ml-px cursor-pointer select-none">
                <div className="arrow-icon first">
                  <NextArrowIcon />
                </div>
                <div className="arrow-icon second">
                  <NextArrowIcon />
                </div>
              </div>
            </div>
          </div>

          <div className="col-span-12 md:col-span-6 lg:col-span-5 order-1 md:order-2 mb-10 md:mb-0">
            <Swiper
              {...swiperOptions}
              modules={[Navigation, Autoplay, EffectFade, A11y]}
              effect="fade"
              fadeEffect={{ crossFade: true }}
              speed={600}
              autoplay={{
                delay: 5000,
                disableOnInteraction: false,
                pauseOnMouseEnter: true,
              }}
              loop={true}
              onSlideChange={handleSlideChange}
              onSwiper={(s) => {
                swiperRef.current = s;
              }}
              navigation={{
                prevEl: ".js-testimonials-prev",
                nextEl: ".js-testimonials-next",
              }}
              className={`swiper-row mx-0! md:max-w-203 ${customClass || ""}`}
            >
              {TestimonialsData.map((item, idx) => (
                <SwiperSlide
                  key={idx}
                  className="testimonial-slide h-auto! text-dark-font"
                >
                  <div className="testimonial-item gap-x-6 h-full">
                    <span className="block md:hidden title mb-6">
                      {item.companyName}
                    </span>
                    <div className="flex flex-col justify-between">
                      <h3 className="mb-10 md:mb-20">{item.quoteMessage}</h3>
                      <div className="client-info flex justify-between items-end">
                        <div className="left-block flex items-end">
                          <div className="w-14 h-14 md:w-20 md:h-20 overflow-hidden rounded-sm relative transition-all duration-300 ease-in-out mr-4 md:mr-6">
                            <Image
                              src={item.clientImage}
                              alt={item.companyName}
                              width={80}
                              height={80}
                              className="absolute w-full h-full object-cover object-center top-0 left-0"
                            />
                          </div>
                          <div className="flex flex-col">
                            <p className="md:mb-1 small">{item.clientName}</p>
                            <p className="opacity-60 small">{item.clientDeg}</p>
                          </div>
                        </div>
                        {item.videoURL && (
                          <div className="right-block transition-all duration-300 ease-in-out">
                            <button
                              type="button"
                              onClick={() => {
                                setModalUrl(item.videoURL ?? null);
                                window.dispatchEvent(new Event("trionn-modal:open"));
                              }}
                              className="flex items-center button-text uppercase text-dark-font bg-transparent border-0 p-0 cursor-pointer"
                            >
                              ▷&nbsp;<HoverBlur>Listen to him!</HoverBlur>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </SwiperSlide>
              ))}
            </Swiper>

            <div className="mt-10 md:mt-25">
              <ContactCTA text="connect with waltx" />
            </div>
          </div>
        </div>
      </div>

      {modalUrl &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-9999 flex items-center justify-center bg-black/80"
            onClick={closeModal}
          >
            <div
              className="relative w-full max-w-4xl mx-6 aspect-video"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={closeModal}
                className="absolute -top-10 right-0 text-white text-sm uppercase tracking-widest bg-transparent border-0 cursor-pointer"
              >
                Close ✕
              </button>
              <iframe
                src={modalUrl}
                className="w-full h-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          </div>,
          document.body
        )}

      {showBottomLine && (
        <div className="tr__container z-0">
          <LinePlusBlock
            lineClass="bg-grey-line/15 left-1/2! -translate-x-1/2"
            plusClass="col-span-12 mx-auto"
            iconColor="#272727"
          />
        </div>
      )}
    </section>
  );
}

export default AboutTestimonials;
