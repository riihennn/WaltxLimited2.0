"use client";

import React, { useEffect, useRef } from "react";
import Link from "next/link";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import ContactForm from "@/components/common/ContactForm";
import HoverBlur from "@/components/common/HoverBlur";
import { useContactPopup } from "@/context/ContactPopupContext";
import { bookACallUrl, enquiry } from "@/data/siteData";

gsap.registerPlugin(useGSAP);

const CONTACT_EMAIL =
  enquiry.find((e) => e.url.startsWith("mailto:"))?.title ?? "operations@waltx.ae";

export function ContactPopup() {
  const { isOpen, close } = useContactPopup();
  const rootRef = useRef<HTMLDivElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const tlRef = useRef<gsap.core.Timeline | null>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add("(min-width: 768px)", () => {
        gsap.set(panelRef.current, { x: 0 });
        tlRef.current = gsap
          .timeline({ paused: true })
          .to(wrapperRef.current, { autoAlpha: 1, duration: 0 }, 0)
          .fromTo(
            panelRef.current,
            { clipPath: "circle(0% at 95% 5%)", scale: 0.9, rotation: 2, autoAlpha: 0 },
            {
              clipPath: "circle(150% at 0% 5%)",
              scale: 1,
              rotation: 0,
              duration: 1.2,
              autoAlpha: 1,
              ease: "expo.inOut",
            },
            0
          )
          .fromTo(
            ".contact-popup-inner .stagger-item",
            { y: 20, autoAlpha: 0 },
            { y: 0, autoAlpha: 1, duration: 0.6, stagger: 0.07, ease: "power2.out" },
            "<0.6"
          );
      });

      mm.add("(max-width: 767px)", () => {
        gsap.set(panelRef.current, {
          clipPath: "none",
          scale: 1,
          rotation: 0,
          autoAlpha: 1,
          x: "100%",
        });
        tlRef.current = gsap
          .timeline({ paused: true })
          .to(wrapperRef.current, { autoAlpha: 1, duration: 0 }, 0)
          .fromTo(
            panelRef.current,
            { x: "100%" },
            { x: "0%", duration: 0.8, ease: "expo.inOut" },
            0
          )
          .fromTo(
            ".contact-popup-inner .stagger-item",
            { y: 20, autoAlpha: 0 },
            { y: 0, autoAlpha: 1, duration: 0.5, stagger: 0.05, ease: "power2.out" },
            0.4
          );
      });

      return () => mm.revert();
    },
    { scope: rootRef }
  );

  useEffect(() => {
    if (!tlRef.current) return;
    if (isOpen) tlRef.current.timeScale(1).play();
    else tlRef.current.timeScale(1.75).reverse();
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const isMobile = window.innerWidth < 768;
    const startY = window.scrollY;
    const wasDesktop = !isMobile;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    const onScroll = () => {
      if (Math.abs(window.scrollY - startY) > 50) close();
    };
    const onResize = () => {
      if ((window.innerWidth >= 768) !== wasDesktop) close();
    };
    const onTransition = () => close();

    if (isMobile) document.body.style.overflow = "hidden";
    else window.addEventListener("scroll", onScroll, { passive: true });

    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    window.addEventListener("trionn-transition:start", onTransition);

    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("trionn-transition:start", onTransition);
    };
  }, [isOpen, close]);

  return (
    <div ref={rootRef}>
      <div
        ref={wrapperRef}
        role="dialog"
        aria-modal="true"
        aria-label="Contact WaltX Limited"
        aria-hidden={!isOpen}
        className="contact-popup-wrapper invisible opacity-0 fixed inset-0 z-100 flex justify-end md:p-4 pointer-events-none"
      >
        <div
          className={`contact-popup-backdrop absolute inset-0 ${
            isOpen ? "pointer-events-auto" : "pointer-events-none"
          }`}
          onClick={close}
        />
        <div
          ref={panelRef}
          data-lenis-prevent="true"
          className="contact-popup-panel no-scrollbar relative z-5 w-full md:max-w-136 h-full md:max-h-full overflow-y-auto overscroll-contain bg-white text-dark-font md:rounded-lg md:border md:border-cream pointer-events-auto"
          style={{ clipPath: "circle(0% at 95% 5%)", opacity: 0 }}
        >
          <button
            type="button"
            onClick={close}
            aria-label="Close contact dialog"
            className="absolute top-6 right-6 z-20 flex h-10 w-10 items-center justify-center rounded-full border border-grey-line/20 text-dark-font hover:border-dark-font hover:rotate-90 transition-all duration-300 cursor-pointer"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <path
                d="M4 4 L20 20 M20 4 L4 20"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
          </button>

          <div className="contact-popup-inner flex min-h-full w-full flex-col p-6 md:p-10 text-dark-font justify-between">
            <div className="z-3 relative">
              <div className="stagger-item flex flex-col gap-2 mb-4">
                <h2 className="h3">Connect with WaltX Limited.</h2>
                <p className="small max-w-74">
                  WaltX Limited · Masdar City, Abu Dhabi, UAE · Licence MC 14979.
                </p>
              </div>
              <div className="stagger-item mb-8">
                <ContactForm variant="light" layout="stack" showReplyNote={false} />
              </div>
            </div>

            <div className="stagger-item flex flex-col items-center z-2 relative">
              <div className="flex items-center gap-4 mb-6 w-full">
                <span className="h-px flex-1 bg-black/10" />
                <span className="title text-black/60">or</span>
                <span className="h-px flex-1 bg-black/10" />
              </div>
            </div>

            <div className="stagger-item flex flex-col items-center z-2 relative">
              <Link
                href={bookACallUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center justify-center rounded-lg border border-black bg-cream px-10 py-4 button-text uppercase text-dark-font transition-colors duration-300 hover:border-black hover:bg-black hover:text-light-font relative w-full"
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 20 20"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5"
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
                Book a call / Email Operations
              </Link>
              <p className="small text-center text-dark-font/60 mt-6">
                Prefer email?&nbsp;
                <Link className="text-dark-font" href={`mailto:${CONTACT_EMAIL}`}>
                  <HoverBlur className="text-dark-font!">{CONTACT_EMAIL}</HoverBlur>
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ContactPopup;
