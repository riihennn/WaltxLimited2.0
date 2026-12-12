"use client";

import React from "react";
import Link from "next/link";
import BlurTextReveal from "@/components/common/BlurTextReveal";
import FadeInOnScroll from "@/components/common/FadeInOnScroll";
import ContactForm from "@/components/common/ContactForm";
import HoverBlur from "@/components/common/HoverBlur";
import { bookACallUrl, enquiry } from "@/data/siteData";

const EMAIL =
  enquiry.find((e) => e.url.startsWith("mailto:"))?.title ?? "operations@waltx.ae";

export function ContactFormsSection() {
  return (
    <section
      id="contact-forms-section"
      className="relative w-full bg-[#040508] text-light-font overflow-hidden flex items-center py-20 lg:py-37.5 contact-forms-section"
    >
      <div className="absolute inset-0 z-0 pointer-events-none">
        <video
          autoPlay
          muted
          loop
          playsInline
          className="w-full h-full object-cover opacity-60"
        >
          <source src="/video/form-background-video.mp4" type="video/mp4" />
        </video>
        <div className="absolute inset-0 bg-[#040508]/40" />
      </div>

      <div className="grid grid-cols-12 tr__container w-full relative z-10">
        <div className="col-span-12 flex flex-col items-center text-center gap-4 mb-12 lg:mb-20 text-light-font">
          <BlurTextReveal
            as="span"
            html="AI-native discovery and booking <br/>for UAE leisure."
            animationType="chars"
            stagger={0.05}
            className="title block mb-2"
          />
          <BlurTextReveal
            as="h2"
            html="Contact WaltX Limited"
            animationType="chars"
            stagger={0.04}
          />
          <FadeInOnScroll delay={0.3}>
            <p className="small mt-2">
              Reach our Masdar City operations team <br />
              regarding partnerships and platforms.
            </p>
          </FadeInOnScroll>
        </div>

        <div className="col-span-12 lg:col-span-10 lg:col-start-2 2xl:col-span-8 2xl:col-start-3 max-w-272 mx-auto w-full">
          <ContactForm variant="dark" layout="grid" />

          <div className="flex flex-col items-center justify-center w-full">
            <div className="flex items-center gap-4 w-full my-10 md:my-22">
              <span className="h-px flex-1 bg-cream-line/20" />
              <span className="title text-light-font">or</span>
              <span className="h-px flex-1 bg-cream-line/20" />
            </div>

            <Link
              href={bookACallUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-center justify-center rounded-lg border border-light-font/20 bg-transparent px-10 py-4 button-text uppercase text-light-font transition-colors duration-300 hover:border-light-font hover:bg-light-font hover:text-dark-font relative w-full max-w-88"
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 20 20"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="w-5 h-5 mr-3 shrink-0"
              >
                <path
                  d="M18.6667 4.38667C18.6657 3.5524 18.3339 2.75257 17.744 2.16265C17.1541 1.57274 16.3543 1.24092 15.52 1.24H14.9524V0.666667C14.9524 0.489856 14.8822 0.320286 14.7571 0.195262C14.6321 0.0702379 14.4625 0 14.2857 0C14.1089 0 13.9394 0.0702379 13.8143 0.195262C13.6893 0.320286 13.6191 0.489856 13.6191 0.666667V1.24H5.04813V0.666667C5.04813 0.489856 4.9779 0.320286 4.85287 0.195262C4.72785 0.0702379 4.55828 0 4.38147 0C4.20466 0 4.03509 0.0702379 3.91006 0.195262C3.78504 0.320286 3.7148 0.489856 3.7148 0.666667V1.24H3.14667C2.3124 1.24092 1.51257 1.57274 0.922651 2.16265C0.332735 2.75257 0.000917591 3.5524 0 4.38667V15.52C0.000917591 16.3543 0.332735 17.1541 0.922651 17.744C1.51257 18.3339 2.3124 18.6657 3.14667 18.6667H10.2753C11.3281 19.5237 12.6426 19.9942 14 20C15.5908 19.9982 17.1159 19.3655 18.2407 18.2407C19.3655 17.1159 19.9982 15.5908 20 14C19.9942 12.6426 19.5237 11.3281 18.6667 10.2753V4.38667ZM3.14667 2.57333H3.71427V3.14227C3.71427 3.31908 3.7845 3.48865 3.90953 3.61367C4.03455 3.7387 4.20412 3.80893 4.38093 3.80893C4.55774 3.80893 4.72731 3.7387 4.85234 3.61367C4.97736 3.48865 5.0476 3.31908 5.0476 3.14227V2.57333H13.618V3.14227C13.618 3.31908 13.6882 3.48865 13.8133 3.61367C13.9383 3.7387 14.1079 3.80893 14.2847 3.80893C14.4615 3.80893 14.631 3.7387 14.7561 3.61367C14.8811 3.48865 14.9513 3.31908 14.9513 3.14227V2.57333H15.52C16.0008 2.5739 16.4617 2.76513 16.8016 3.10507C17.1415 3.44501 17.3328 3.90591 17.3333 4.38667V4.95253H1.33333V4.38667C1.3339 3.90591 1.52513 3.44501 1.86507 3.10507C2.20501 2.76513 2.66591 2.5739 3.14667 2.57333ZM1.33333 15.52V6.28587H17.3333V9.01573C16.18 8.24232 14.794 7.89329 13.4119 8.02824C12.0299 8.16319 10.7376 8.77376 9.75566 9.75566C8.77376 10.7376 8.16319 12.0299 8.02824 13.4119C7.89329 14.794 8.24232 16.18 9.01573 17.3333H3.14667C2.66592 17.3327 2.20504 17.1415 1.86511 16.8016C1.52517 16.4616 1.33393 16.0007 1.33333 15.52ZM14 18.6667C13.077 18.6667 12.1748 18.393 11.4073 17.8802C10.6399 17.3674 10.0418 16.6386 9.68856 15.7859C9.33535 14.9331 9.24294 13.9948 9.423 13.0896C9.60307 12.1843 10.0475 11.3528 10.7002 10.7002C11.3528 10.0475 12.1843 9.60307 13.0896 9.423C13.9948 9.24294 14.9331 9.33535 15.7859 9.68856C16.6386 10.0418 17.3674 10.6399 17.8802 11.4073C18.393 12.1748 18.6667 13.077 18.6667 14C18.6652 15.2372 18.173 16.4233 17.2982 17.2982C16.4233 18.173 15.2372 18.6652 14 18.6667Z"
                  fill="currentColor"
                />
                <path
                  d="M14.6667 13.7243V11.3337C14.6667 11.1568 14.5965 10.9873 14.4714 10.8623C14.3464 10.7372 14.1769 10.667 14 10.667C13.8232 10.667 13.6537 10.7372 13.5286 10.8623C13.4036 10.9873 13.3334 11.1568 13.3334 11.3337V14.0003C13.3333 14.0879 13.3506 14.1746 13.3841 14.2554C13.4176 14.3363 13.4668 14.4098 13.5287 14.4717L14.862 15.805C14.9878 15.9264 15.1562 15.9936 15.331 15.9921C15.5058 15.9906 15.673 15.9205 15.7966 15.7969C15.9202 15.6733 15.9903 15.5061 15.9918 15.3313C15.9933 15.1565 15.9261 14.9881 15.8047 14.8623L14.6667 13.7243Z"
                  fill="currentColor"
                />
              </svg>
              Email Operations
            </Link>

            <p className="small text-center text-light-font/60 mt-6 md:mt-10">
              Prefer email?&nbsp;
              <Link href={`mailto:${EMAIL}`} className="text-light-font">
                <HoverBlur className="text-light-font!">{EMAIL}</HoverBlur>
              </Link>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

export default ContactFormsSection;
