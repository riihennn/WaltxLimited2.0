"use client";

import Image from "next/image";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import BlurTextReveal from "@/components/common/BlurTextReveal";
import FadeInOnScroll from "@/components/common/FadeInOnScroll";
import FadeOnScroll from "@/components/common/FadeOnScroll";
import LinePlusBlock from "@/components/common/LinePlusBlock";

gsap.registerPlugin(ScrollTrigger);

export function FounderSection() {
  return (
    <section className="relative w-full py-20 md:py-30 lg:py-50 bg-[#040508] z-3 overflow-hidden text-light-font bg-[url('/images/founder-mobile.webp')] md:bg-[url('/images/founder.webp')] bg-cover bg-position-[top_center] bg-no-repeat">
      <div className="tr__container flex flex-col justify-between">
        <div className="title-block grid grid-cols-12 gap-x-6">
          <div className="col-span-8 lg:col-start-2 mb-20 md:mb-30">
            <BlurTextReveal
              as="h2"
              text="WaltX Limited"
              animationType="chars"
              stagger={0.05}
              className="mb-2 md:mb-6"
            />
            <h3 className="text-cream/60">Product &amp; Technology Company</h3>
          </div>

          <div className="col-span-4 md:col-span-10 md:col-start-2 flex md:justify-end mb-0 md:mb-60">
            <div className="flex flex-col max-md:items-end gap-2 md:gap-4 ml-auto">
              <Link
                href="https://waltx.ae/"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:opacity-80 transition-opacity duration-300 ease-in-out"
              >
                <Image
                  src="/images/awards-fav.webp"
                  className="w-10 h-auto min-w-10 rounded-sm"
                  alt="WaltX Limited"
                  width={40}
                  height={40}
                />
              </Link>
              <BlurTextReveal
                as="span"
                text="Masdar City Free Zone, Abu Dhabi, UAE · Licence MC 14979."
                animationType="words"
                stagger={0.08}
                className="title max-w-56 hidden md:block"
              />
              <BlurTextReveal
                as="span"
                html="Masdar City <br/>MC 14979"
                animationType="words"
                stagger={0.08}
                className="title block md:hidden text-right"
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-12 gap-x-6">
          <FadeInOnScroll
            delay={0.3}
            className="col-span-12 lg:col-span-10 max-w-80 lg:col-start-2 mb-2 lg:mb-4 flex justify-start"
          >
            <Link
              href="mailto:operations@waltx.ae"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:opacity-80 transition-opacity duration-300 ease-in-out"
            >
              <svg
                width="39"
                height="39"
                viewBox="0 0 39 39"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="w-10 h-auto min-w-10 group"
                aria-label="LinkedIn"
              >
                <rect width="39" height="39" rx="4" fill="black" />
                <path
                  fillRule="evenodd"
                  clipRule="evenodd"
                  d="M16.4616 17.0402C16.4616 16.4879 16.9093 16.0402 17.4616 16.0402H19.3167C19.869 16.0402 20.3167 16.4879 20.3167 17.0402V18.0159C20.3167 18.0349 20.3321 18.0503 20.351 18.0503C20.3635 18.0503 20.375 18.0436 20.3811 18.0327C20.9257 17.063 22.2324 16.0402 24.1793 16.0402C28.2478 16.0402 29 18.603 29 21.9372V27.9874C29 28.5397 28.5523 28.9874 28 28.9874H25.9811C25.4288 28.9874 24.9811 28.5397 24.9811 27.9874V22.7211C24.9811 21.2864 24.9513 19.4397 22.8909 19.4397C20.8305 19.4397 20.4781 21 20.4781 22.6181V28C20.4781 28.5523 20.0303 29 19.4781 29H17.4616C16.9093 29 16.4616 28.5523 16.4616 28V17.0402ZM14.1803 12.1156C14.1803 12.534 14.0577 12.943 13.828 13.2909C13.5984 13.6388 13.2719 13.91 12.89 14.0701C12.5081 14.2302 12.0878 14.2721 11.6824 14.1905C11.2769 14.1089 10.9045 13.9074 10.6122 13.6115C10.3199 13.3156 10.1208 12.9387 10.0402 12.5283C9.95951 12.1179 10.0009 11.6926 10.1591 11.306C10.3173 10.9194 10.5852 10.589 10.9289 10.3565C11.2726 10.1241 11.6768 10 12.0901 10C12.6443 10.0007 13.1755 10.2238 13.5674 10.6204C13.9592 11.017 14.1796 11.5547 14.1803 12.1156ZM10.005 17.0402C10.005 16.4879 10.4527 16.0402 11.005 16.0402H13.1803C13.7326 16.0402 14.1803 16.4879 14.1803 17.0402V27.9874C14.1803 28.5397 13.7326 28.9874 13.1803 28.9874H11.005C10.4527 28.9874 10.005 28.5397 10.005 27.9874V17.0402Z"
                  fill="white"
                />
              </svg>
            </Link>
          </FadeInOnScroll>
          <FadeInOnScroll
            delay={0.3}
            className="col-span-12 lg:col-span-10 max-w-80 lg:col-start-2"
          >
            <p>
              WaltX Limited builds and operates digital platforms that help
              people discover and book leisure experiences across the UAE.
            </p>
          </FadeInOnScroll>
        </div>

        <div className="grid grid-cols-12 gap-x-6 mb-50 mt-[70dvh] sm:mt-[100dvh] md:my-25">
          <div className="col-span-12 lg:col-span-10 lg:col-start-2">
            <LinePlusBlock
              customClass="grid-cols-10!"
              lineClass="opacity-20 bg-cream-line left-1/2! -translate-x-1/2"
              plusClass="col-span-12 mx-auto"
              iconColor="#D8D8D8"
            />
          </div>
        </div>

        <div className="grid grid-cols-12 gap-x-6">
          <div className="col-span-12 lg:col-span-10 lg:col-start-2">
            <div className="flex justify-between items-start mb-20 md:mb-25 gap-6">
              <FadeOnScroll
                as="h2"
                html="True growth is not about adding more, but about becoming more."
                className="w-full max-w-225"
              />
              <h2>”</h2>
            </div>

            <div className="flex flex-col md:flex-row justify-between items-start gap-14">
              <FadeInOnScroll delay={0.3} className="max-w-84">
                <p className="small text-light-font">
                  Operating AI-native discovery and booking platforms across the
                  United Arab Emirates.
                </p>
              </FadeInOnScroll>
              <BlurTextReveal
                as="span"
                text="This belief shapes how we approach every project."
                animationType="words"
                stagger={0.08}
                className="title max-w-64 4xl:max-w-56 pl-4 border-light-font border-l-2"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default FounderSection;
