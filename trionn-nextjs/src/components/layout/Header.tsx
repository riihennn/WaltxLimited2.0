"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import TransitionLink from "@/components/common/TransitionLink";
import HoverBlur from "@/components/common/HoverBlur";
import LinePlusBlock from "@/components/common/LinePlusBlock";
import { useContactPopup } from "@/context/ContactPopupContext";
import { enquiry, menu, social } from "@/data/siteData";

gsap.registerPlugin(useGSAP);

const ROUTE_LABELS: Record<string, string> = {
  "/": "Home",
  "/about": "About",
  "/work": "Our Platforms",
  "/services": "Services",
  "/trionn-story": "The WaltX Story",
};

function formatLabel(label: string) {
  const trimmed = label.trim();
  return trimmed.endsWith(".") ? trimmed : `${trimmed}.`;
}

function MobileMenuList() {
  const pathname = usePathname();
  return (
    <div className="menu-wrapper">
      <ul className="flex flex-col md:flex-row items-center justify-end gap-2 md:gap-x-6">
        {menu.map((item, idx) => (
          <li key={idx} className="menu-item">
            <TransitionLink
              className={`menu block uppercase text-white ${
                pathname === item.url ? "active" : ""
              }`}
              href={item.url}
              transitionLabel={item.title || ROUTE_LABELS[item.url]}
            >
              <HoverBlur>{item.title}</HoverBlur>
            </TransitionLink>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Header({ data }: { data: { logo: string } }) {
  const [isOpen, setIsOpen] = useState(false);
  const { open: openContactPopup } = useContactPopup();

  const rootRef = useRef<HTMLDivElement>(null);
  const desktopMenuRef = useRef<HTMLDivElement>(null);
  const desktopWrapperRef = useRef<HTMLDivElement>(null);
  const mobileDrawerRef = useRef<HTMLDivElement>(null);
  const line1Ref = useRef<SVGPathElement>(null);
  const line2Ref = useRef<SVGPathElement>(null);
  const cross1Ref = useRef<SVGPathElement>(null);
  const cross2Ref = useRef<SVGPathElement>(null);
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      [line1Ref.current, line2Ref.current, cross1Ref.current, cross2Ref.current].forEach(
        (el) => {
          if (!el) return;
          gsap.set(el, { strokeDasharray: el.getTotalLength(), strokeDashoffset: 0 });
        }
      );
      [cross1Ref.current, cross2Ref.current].forEach((el) => {
        if (!el) return;
        gsap.set(el, { strokeDashoffset: el.getTotalLength() });
      });

      mm.add("(min-width: 768px)", () => {
        tlRef.current = gsap
          .timeline({ paused: true })
          .to(desktopWrapperRef.current, { autoAlpha: 1, duration: 0 }, 0)
          .fromTo(
            desktopMenuRef.current,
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
            ".desktop-menu-inner .menu-item",
            { y: 20, autoAlpha: 0 },
            { y: 0, autoAlpha: 1, duration: 0.8, stagger: 0.1, ease: "power2.out" },
            "<0.6"
          )
          .fromTo(
            ".desktop-menu-inner .bottom-stagger-item",
            { y: 20, autoAlpha: 0 },
            { y: 0, autoAlpha: 1, duration: 0.5, stagger: 0.08, ease: "power2.out" },
            "<0.6"
          );
      });

      mm.add("(max-width: 767px)", () => {
        tlRef.current = gsap
          .timeline({ paused: true })
          .to(
            line1Ref.current,
            {
              duration: 0.3,
              strokeDashoffset: (_: number, t: SVGPathElement) => t.getTotalLength(),
              ease: "power2.inOut",
            },
            0
          )
          .to(
            line2Ref.current,
            {
              duration: 0.3,
              strokeDashoffset: (_: number, t: SVGPathElement) => t.getTotalLength(),
              ease: "power2.inOut",
            },
            0.05
          )
          .set([cross1Ref.current, cross2Ref.current], { opacity: 1 }, 0.2)
          .to(cross1Ref.current, { duration: 0.3, strokeDashoffset: 0, ease: "power2.out" }, 0.2)
          .to(cross2Ref.current, { duration: 0.3, strokeDashoffset: 0, ease: "power2.out" }, 0.25)
          .fromTo(
            mobileDrawerRef.current,
            { x: "100%" },
            { duration: 0.8, x: "0%", ease: "expo.inOut" },
            0
          )
          .fromTo(
            ".mobile-menu-inner .menu-item",
            { y: 20, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.8, stagger: 0.1, ease: "power2.out" },
            0.4
          )
          .fromTo(
            ".mobile-menu-inner .header-menu-line .line",
            { width: "0%" },
            { duration: 0.8, width: "100%", ease: "expo.out" },
            "<0.4"
          )
          .fromTo(
            ".mobile-menu-inner .bottom-stagger-item",
            { y: 20, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.5, stagger: 0.05, ease: "power2.out" },
            "<0.2"
          );
      });

      return () => mm.revert();
    },
    { scope: rootRef }
  );

  const toggleMenu = () => {
    setIsOpen((prev) => {
      const next = !prev;
      if (next) tlRef.current?.timeScale(1).play();
      else tlRef.current?.timeScale(1.75).reverse();
      return next;
    });
  };

  useEffect(() => () => { if (timerRef.current) clearTimeout(timerRef.current); }, []);

  useEffect(() => {
    let startY = 0;
    const closeMenu = () => {
      setIsOpen(false);
      tlRef.current?.timeScale(1.75).reverse();
    };
    const onScroll = () => {
      if (Math.abs(window.scrollY - startY) > 50) closeMenu();
    };
    const onBlast = () => {
      if (isOpen) closeMenu();
    };
    const onMouseDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (target.closest("#sound-toggle") && isOpen) {
        closeMenu();
        return;
      }
      if (window.innerWidth >= 768) {
        const outside =
          desktopMenuRef.current && !desktopMenuRef.current.contains(target);
        const onToggle = target.closest(".main-toggle");
        if (isOpen && outside && !onToggle) closeMenu();
      }
    };

    if (isOpen) {
      if (window.innerWidth < 768) {
        document.body.style.overflow = "hidden";
      } else {
        startY = window.scrollY;
        window.addEventListener("scroll", onScroll);
      }
      window.addEventListener("mousedown", onMouseDown);
    } else {
      document.body.style.overflow = "";
    }

    const onResize = () => {
      if (isOpen) closeMenu();
    };
    const onTransitionStart = () => {
      if (isOpen) closeMenu();
    };

    if (isOpen) window.addEventListener("resize", onResize);
    window.addEventListener("trionn-transition:start", onTransitionStart);
    window.addEventListener("trionn-blast:start", onBlast);

    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("trionn-blast:start", onBlast);
      window.removeEventListener("trionn-transition:start", onTransitionStart);
    };
  }, [isOpen]);

  return (
    <div ref={rootRef}>
      <div
        ref={mobileDrawerRef}
        data-lenis-prevent="true"
        className="fixed top-0 right-0 w-full h-dvh bg-[#000000] z-40 overflow-y-auto overscroll-contain md:hidden"
        style={{ transform: "translateX(100%)" }}
      >
        <div className="mobile-menu-inner flex flex-col items-center justify-between gap-20 min-h-full w-full pb-20 px-6 pt-40">
          <MobileMenuList />
          <div className="bottom-stagger-item">
            <TransitionLink
              href="/trionn-story"
              transitionLabel="The WaltX Story"
              className="transition-all duration-300 title pt-1.5 pb-2 px-4 rounded-full border border-light-font/50 group hover:border-light-font relative z-50"
            >
              <HoverBlur>✦ The WaltX Story</HoverBlur>
            </TransitionLink>
          </div>
          <LinePlusBlock
            customClass="header-menu-line w-full"
            disableScrollTrigger
            lineClass="bg-[#2F323B] left-1/2! -translate-x-1/2"
            plusClass="col-span-12 mx-auto"
            iconColor="#D8D8D8"
          />
          <div className="flex flex-col items-center gap-20">
            <div className="flex flex-col">
              <span className="bottom-stagger-item mb-6 text-light-font/50 title block text-center">
                Business enquiry
              </span>
              {enquiry.map((item, idx) => (
                <p
                  key={idx}
                  className="bottom-stagger-item flex gap-2 mb-2 last:mb-0 justify-center"
                >
                  <span className="shrink-0 uppercase text-light-font/50">
                    {formatLabel(item.label)}
                  </span>
                  <Link
                    className="relative z-3 block text-light-font"
                    href={item.url}
                    onClick={() => {
                      if (isOpen) {
                        setIsOpen(false);
                        tlRef.current?.timeScale(1.75).reverse();
                      }
                    }}
                  >
                    <HoverBlur>{item.title}</HoverBlur>
                  </Link>
                </p>
              ))}
            </div>
            <div className="flex flex-col gap-10 text-center">
              <div className="bottom-stagger-item flex border border-[#2F323B] overflow-hidden rounded-sm min-h-18 text-light-font title">
                <div className="flex flex-col justify-center items-center min-w-26 border-r border-[#2F323B] text-center gap-2 p-4">
                  <svg
                    width="43"
                    height="27"
                    viewBox="0 0 43 27"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <mask id="path-1-inside-1_12348_492_mobile" fill="white">
                      <path d="M22.0098 0.00488281C33.425 0.18638 42.5948 5.94967 42.9004 13.1299C42.964 13.2463 43 13.3704 43 13.5C42.9856 13.5991 42.9515 13.6943 42.9033 13.7861C42.6622 21.1215 33.1713 26.9999 21.4551 27C9.58671 27 0 20.9681 0 13.5C7.01302e-06 6.03191 9.58672 0 21.4551 0L22.0098 0.00488281ZM15.2822 14.6484C15.6586 20.8749 19.0438 24.7598 21.4551 24.7598C23.8663 24.7596 27.2505 20.8747 27.627 14.6484H15.2822ZM3.65332 14.6484C4.35225 18.9618 8.94408 22.5637 15.1729 24.04C13.1002 21.666 11.9316 18.1611 11.7217 14.6484H3.65332ZM31.1875 14.6484C30.9775 18.1613 29.8092 21.666 27.7363 24.04C33.9652 22.5638 38.5569 18.9618 39.2559 14.6484H31.1875ZM15.1729 2.95898C8.94443 4.43513 4.35279 8.03764 3.65332 12.3506H11.7217C11.9318 8.83797 13.1 5.33279 15.1729 2.95898ZM21.4551 2.24023C19.044 2.24023 15.6589 6.12472 15.2822 12.3506H27.627C27.2502 6.12487 23.8662 2.24039 21.4551 2.24023ZM27.7363 2.95898C29.8093 5.33278 30.9773 8.83781 31.1875 12.3506H39.2559C38.5564 8.03762 33.9648 4.43511 27.7363 2.95898Z" />
                    </mask>
                    <path
                      d="M22.0098 0.00488281C33.425 0.18638 42.5948 5.94967 42.9004 13.1299C42.964 13.2463 43 13.3704 43 13.5C42.9856 13.5991 42.9515 13.6943 42.9033 13.7861C42.6622 21.1215 33.1713 26.9999 21.4551 27C9.58671 27 0 20.9681 0 13.5C7.01302e-06 6.03191 9.58672 0 21.4551 0L22.0098 0.00488281ZM15.2822 14.6484C15.6586 20.8749 19.0438 24.7598 21.4551 24.7598C23.8663 24.7596 27.2505 20.8747 27.627 14.6484H15.2822ZM3.65332 14.6484C4.35225 18.9618 8.94408 22.5637 15.1729 24.04C13.1002 21.666 11.9316 18.1611 11.7217 14.6484H3.65332ZM31.1875 14.6484C30.9775 18.1613 29.8092 21.666 27.7363 24.04C33.9652 22.5638 38.5569 18.9618 39.2559 14.6484H31.1875ZM15.1729 2.95898C8.94443 4.43513 4.35279 8.03764 3.65332 12.3506H11.7217C11.9318 8.83797 13.1 5.33279 15.1729 2.95898ZM21.4551 2.24023C19.044 2.24023 15.6589 6.12472 15.2822 12.3506H27.627C27.2502 6.12487 23.8662 2.24039 21.4551 2.24023ZM27.7363 2.95898C29.8093 5.33278 30.9773 8.83781 31.1875 12.3506H39.2559C38.5564 8.03762 33.9648 4.43511 27.7363 2.95898Z"
                      fill="#D8D8D8"
                      mask="url(#path-1-inside-1_12348_492_mobile)"
                    />
                  </svg>
                  <span className="text-sm leading-3.5 -tracking-[0.02em] uppercase block">
                    Masdar City
                  </span>
                </div>
                <div className="p-4 flex flex-col justify-center items-center">
                  <span className="text-sm leading-3.5 -tracking-[0.02em] uppercase block">
                    Abu Dhabi, UAE · <br />
                    Licence MC 14979
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div
        ref={desktopWrapperRef}
        className="menu-wrapper invisible fixed top-0 right-0 z-40 h-full w-full justify-end p-4 opacity-0 hidden md:flex pointer-events-none"
      >
        <div
          ref={desktopMenuRef}
          id="desktopMenuRef"
          data-lenis-prevent="true"
          className="menu-block relative z-5 flex w-full max-w-110 items-start overflow-y-auto overscroll-contain max-h-full rounded-lg bg-white text-dark-font pointer-events-auto border-cream border"
          style={{
            clipPath: "circle(0% at 95% 5%)",
            opacity: 0,
            visibility: "hidden",
          }}
        >
          <div className="desktop-menu-inner flex flex-col min-h-full w-full justify-between pt-20 pb-10 px-8 gap-20">
            <div className="flex flex-col items-start w-full my-auto">
              <ul
                className="flex flex-col gap-2 items-start w-full group/menu"
                onMouseLeave={() => {
                  const items = rootRef.current?.querySelectorAll(
                    ".desktop-menu-inner .menu-item"
                  );
                  items?.forEach((el) =>
                    gsap.to(el, {
                      opacity: 1,
                      duration: 0.45,
                      ease: "power3.out",
                      overwrite: "auto",
                    })
                  );
                }}
              >
                {menu.map((item, idx) => (
                  <li
                    key={idx}
                    className="menu-item flex justify-between items-center w-full"
                    onMouseEnter={(e) => {
                      const target = e.currentTarget;
                      const items = rootRef.current?.querySelectorAll(
                        ".desktop-menu-inner .menu-item"
                      );
                      items?.forEach((el) => {
                        gsap.to(el, {
                          opacity: el === target ? 1 : 0.4,
                          duration: 0.45,
                          ease: "power3.out",
                          overwrite: "auto",
                        });
                      });
                    }}
                  >
                    <TransitionLink
                      href={item.url}
                      transitionLabel={item.title}
                      className="group flex justify-between items-center w-full"
                      onClick={() => {
                        setIsOpen(false);
                        tlRef.current?.timeScale(1.75).reverse();
                      }}
                    >
                      <HoverBlur className="h3 transition-all duration-300 block">
                        {item.title}
                      </HoverBlur>
                      <span className="menu-arrow opacity-0 translate-x-0 group-hover:opacity-100 group-hover:translate-x-2 transition-all duration-300 ease-in-out will-change-[transform,opacity] delay-300 pt-1.5">
                        <svg
                          width="10"
                          height="9"
                          viewBox="0 0 10 9"
                          fill="none"
                          xmlns="http://www.w3.org/2000/svg"
                          className="w-2.5 h-2.5"
                        >
                          <path
                            d="M5.47372 8.652V6.552L8.32972 3.752V4.9L5.47372 2.1V-3.09944e-06L9.32372 3.836V4.816L5.47372 8.652ZM-0.000281237 5.11V3.542H8.60972V5.11H-0.000281237Z"
                            fill="currentColor"
                          />
                        </svg>
                      </span>
                    </TransitionLink>
                  </li>
                ))}
              </ul>
              <div className="bottom-stagger-item w-full pt-10">
                <TransitionLink
                  href="/trionn-story"
                  transitionLabel="The WaltX Story"
                  className="transition-all duration-300 title pt-1.5 pb-2 px-4 rounded-full border border-light-font group hover:border-dark-font relative z-50"
                >
                  <HoverBlur>✦ The WaltX Story</HoverBlur>
                </TransitionLink>
              </div>
            </div>

            <div className="flex gap-14 flex-col">
              <div className="flex flex-col items-start gap-4">
                <span className="bottom-stagger-item text-dark-font/50 title block text-center">
                  Business Enquiry
                </span>
                <div className="flex flex-col gap-2">
                  {enquiry.map((item, idx) => (
                    <p key={idx} className="bottom-stagger-item flex gap-2">
                      <span className="w-6 uppercase text-dark-font/50">
                        {formatLabel(item.label)}
                      </span>
                      <Link
                        className="text-dark-font transition relative z-3"
                        href={item.url}
                        onClick={() => {
                          setIsOpen(false);
                          tlRef.current?.timeScale(1.75).reverse();
                        }}
                      >
                        <HoverBlur className="text-dark-font!">{item.title}</HoverBlur>
                      </Link>
                    </p>
                  ))}
                </div>
              </div>

              <div className="flex flex-col items-start gap-4">
                <span className="text-dark-font/50 title block text-center bottom-stagger-item">
                  Platforms
                </span>
                <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-sm font-medium w-full">
                  {social.map((item, idx) => (
                    <p key={idx} className="bottom-stagger-item">
                      <Link
                        className="relative z-3 block text-dark-font"
                        href={item.url}
                        target="_blank"
                      >
                        <HoverBlur className="text-dark-font!">{item.title}</HoverBlur>
                      </Link>
                    </p>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <header
        id="nav"
        className="site-header fixed top-0 left-0 w-full z-99 flex justify-between items-center py-6 md:py-10 transition-all duration-300 ease-in-out mix-blend-difference"
      >
        <div className="tr__container w-full flex items-center justify-between px-4 md:px-8 mx-auto">
          <TransitionLink
            className="logo relative z-50"
            href="/"
            transitionLabel="Home"
          >
            <Image
              src={data.logo}
              className="w-30 h-auto"
              alt="WaltX Limited"
              width={120}
              height={64}
              loading="eager"
              fetchPriority="high"
            />
          </TransitionLink>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (!isOpen) {
                  openContactPopup();
                  return;
                }
                setIsOpen(false);
                const tl = tlRef.current;
                tl?.timeScale(1.75).reverse();
                if (timerRef.current) clearTimeout(timerRef.current);
                timerRef.current = setTimeout(
                  openContactPopup,
                  tl ? (tl.time() / 1.75) * 1000 : 0
                );
              }}
              className="transition-all duration-300 title pt-1.5 pb-2 px-4 rounded-full bg-white border border-white group hover:bg-white/80 hover:border-white/80 relative z-50 cursor-pointer"
            >
              <HoverBlur className="text-[#000000]!">let&apos;s talk</HoverBlur>
            </button>

            <div className="hidden md:block">
              <div
                className="main-toggle relative title flex items-center cursor-pointer z-50 pt-1.5 pb-2 px-4 rounded-full border transition-all duration-300 border-white hover:border-white/60 group"
                onClick={toggleMenu}
              >
                <span className="mr-2 title">
                  <HoverBlur>Menu</HoverBlur>
                </span>
                <div className="main__humburger relative z-30 flex h-3 min-w-3 items-center justify-center mt-0.5">
                  <span
                    className={`h-px w-3 bg-current transition-all duration-500 absolute ${
                      isOpen
                        ? "rotate-45 translate-y-0"
                        : "-translate-y-0.5 group-hover:translate-y-0.5"
                    }`}
                  />
                  <span
                    className={`h-px w-3 bg-current transition-all duration-500 absolute ${
                      isOpen
                        ? "-rotate-45 translate-y-0"
                        : "translate-y-0.5 group-hover:-translate-y-0.5"
                    }`}
                  />
                </div>
              </div>
            </div>

            <div
              className="menu-toggle relative flex items-center md:hidden cursor-pointer z-50 rounded-full border transition-all duration-300 border-white hover:border-white/60"
              onClick={toggleMenu}
            >
              <div className="nav__humburger relative z-30 flex h-8 max-h-8 min-w-12 items-center justify-center text-white">
                <svg viewBox="0 0 40 40" width="24" height="28" className="w-6 h-6">
                  <path
                    ref={line1Ref}
                    d="M0 16 H40"
                    stroke="currentColor"
                    strokeWidth="1"
                    strokeLinecap="round"
                  />
                  <path
                    ref={line2Ref}
                    d="M0 25 H40"
                    stroke="currentColor"
                    strokeWidth="1"
                    strokeLinecap="round"
                  />
                  <path
                    ref={cross1Ref}
                    d="M6.5 6.5 L33.5 33.5"
                    stroke="currentColor"
                    strokeWidth="1.25"
                    style={{ opacity: 0 }}
                    strokeLinecap="butt"
                  />
                  <path
                    ref={cross2Ref}
                    d="M33.5 6.5 L6.5 33.5"
                    stroke="currentColor"
                    strokeWidth="1.25"
                    style={{ opacity: 0 }}
                    strokeLinecap="butt"
                  />
                </svg>
              </div>
            </div>
          </div>
        </div>
      </header>
    </div>
  );
}

export default Header;
