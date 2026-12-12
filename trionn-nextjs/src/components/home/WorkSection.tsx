"use client";

import { forwardRef, MutableRefObject, useEffect, useImperativeHandle, useRef } from "react";
import Image from "next/image";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import BlurTextReveal from "@/components/common/BlurTextReveal";
import TransitionLink from "@/components/common/TransitionLink";
import WordShiftButton from "@/components/common/WordShiftButton";
import { ProjectItem, projects } from "@/data/siteData";

gsap.registerPlugin(ScrollTrigger, useGSAP);

interface WorkCardHandle {
  play: () => void;
}

const WorkCard = forwardRef<WorkCardHandle, { item: ProjectItem }>(
  function WorkCard({ item }, ref) {
    const cardRef = useRef<HTMLDivElement>(null);
    const titleRef = useRef<HTMLHeadingElement>(null);
    const subRef = useRef<HTMLParagraphElement>(null);
    const btnRef = useRef<HTMLDivElement>(null);
    const tlRef = useRef<gsap.core.Timeline | null>(null);

    useGSAP(
      () => {
        if (!cardRef.current) return;
        gsap.set([titleRef.current, subRef.current, btnRef.current], {
          autoAlpha: 0,
        });
        const tl = gsap.timeline({
          paused: true,
          defaults: { ease: "power3.out" },
        });
        tl.to(titleRef.current, { autoAlpha: 1, ease: "sine", duration: 0.7 }, "<35%")
          .to(subRef.current, { autoAlpha: 1, ease: "sine", duration: 0.6 }, "<")
          .to(btnRef.current, { autoAlpha: 1, duration: 0.4 }, "<50%");
        tlRef.current = tl;
        return () => tl.kill();
      },
      { dependencies: [] }
    );

    useImperativeHandle(ref, () => ({
      play: () => tlRef.current?.play(),
    }));

    return (
      <div
        ref={cardRef}
        className="relative flex flex-col w-full pointer-events-auto py-20 lg:py-16 lg:max-h-dvh"
      >
        <TransitionLink
          href={`/work/${item.slug}`}
          className="relative w-full aspect-670/460 overflow-hidden rounded-lg"
          transitionLabel={item.title}
        >
          <Image
            src={item.image}
            alt={item.title}
            fill
            sizes="(max-width: 768px) 90vw, 45vw"
            className="hidden md:block object-cover"
          />
          {item.mobileImage && (
            <Image
              src={item.mobileImage}
              alt={item.title}
              fill
              sizes="(max-width: 768px) 90vw, 45vw"
              className="md:hidden object-cover"
            />
          )}
        </TransitionLink>

        <div className="mt-6 flex flex-col text-dark-font">
          <div className="content-top relative flex flex-col justify-between gap-4">
            <div className="flex flex-row justify-between gap-2">
              <h3 ref={titleRef} className="m-0">
                {item.title}
              </h3>
            </div>
            <div className="flex flex-col sm:flex-row justify-between gap-10 lg:gap-4">
              <p
                ref={subRef}
                className="small max-w-80 4xl:max-w-75"
                dangerouslySetInnerHTML={{ __html: item.subTitle }}
              />
              <div ref={btnRef}>
                <WordShiftButton
                  text="Explore platform"
                  href={`/work/${item.slug}`}
                  label={item.title}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }
);

export interface WorkHandle {
  playPanel: (index: number) => void;
}

export interface WorkSectionProps {
  trackRef: MutableRefObject<HTMLDivElement | null>;
  workHandleRef: MutableRefObject<WorkHandle | null>;
}

export function WorkSection({ trackRef, workHandleRef }: WorkSectionProps) {
  const cardHandlesRef = useRef<(WorkCardHandle | null)[]>([]);
  const rootRef = useRef<HTMLDivElement>(null);
  const progressLineRef = useRef<HTMLDivElement>(null);
  const plusIconRef = useRef<SVGSVGElement>(null);
  const endPanelRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (!progressLineRef.current || !trackRef.current || !endPanelRef.current) return;
      gsap.set(progressLineRef.current, {
        scaleY: 0,
        transformOrigin: "center center",
      });
      gsap.set(plusIconRef.current, {
        rotation: 0,
        xPercent: -50,
        yPercent: -50,
        autoAlpha: 0,
      });

      let hidden = true;
      const rotatePlus = gsap.quickTo(plusIconRef.current, "rotation", {
        duration: 0.1,
        ease: "none",
      });

      const update = () => {
        if (!trackRef.current || !endPanelRef.current) return;
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        if (vw < 768) {
          const rect = trackRef.current.getBoundingClientRect();
          const maxScroll = Math.max(0, rect.height - vh);
          const p = gsap.utils.clamp(0, 1, maxScroll > 0 ? -rect.top / maxScroll : 0);
          rotatePlus(360 * p);
          gsap.set(progressLineRef.current, {
            scaleY: p,
            transformOrigin: "center center",
          });
          const shouldHide = p >= 0.99;
          if (shouldHide !== hidden) {
            hidden = shouldHide;
            gsap.to(plusIconRef.current, {
              autoAlpha: Number(!shouldHide),
              duration: 0.3,
              ease: "power2.out",
            });
          }
        } else {
          const rect = endPanelRef.current.getBoundingClientRect();
          const p =
            rect.right <= vw ? gsap.utils.clamp(0, 1, (vw - rect.right) / vw) : 0;
          rotatePlus(360 * p);
          gsap.set(progressLineRef.current, {
            scaleY: p,
            transformOrigin: "center center",
          });
          const shouldHide = p <= 0.01 || rect.right < 0;
          if (shouldHide !== hidden) {
            hidden = shouldHide;
            gsap.to(plusIconRef.current, {
              autoAlpha: Number(!shouldHide),
              duration: 0.15,
              ease: "power2.out",
            });
          }
        }
      };

      const st = ScrollTrigger.create({ onUpdate: update });
      let raf = 0;
      const tick = () => {
        update();
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);

      return () => {
        st.kill();
        cancelAnimationFrame(raf);
      };
    },
    { scope: rootRef }
  );

  useEffect(() => {
    workHandleRef.current = {
      playPanel: (idx: number) => {
        cardHandlesRef.current[idx]?.play();
      },
    };
  }, [workHandleRef]);

  const homeProjects = projects.filter((p) => p.visibleInHome);

  return (
    <div
      ref={rootRef}
      className="relative overflow-visible h-full w-full max-md:bg-[linear-gradient(0deg,#D2D2D2_0%,#FFFFFF_100%)] min-h-dvh"
    >
      <div className="relative md:absolute md:inset-0 flex items-start md:items-center overflow-visible z-10">
        <div
          ref={trackRef}
          className="flex flex-col md:flex-row h-auto md:h-dvh flex-nowrap items-center will-change-transform @container w-full"
        >
          <div className="pointer-events-auto flex w-screen md:w-[50%] md:max-w-[50cqw] shrink-0 h-auto md:h-full flex-col justify-center items-center px-6 md:px-10 py-20 md:py-0 md:bg-[linear-gradient(0deg,#D2D2D2_0%,#FFFFFF_100%)]">
            <div className="title-block flex flex-col items-center text-center gap-10 md:gap-12 pt-20">
              <BlurTextReveal
                as="h2"
                html="WaltX platforms <br />&amp; experiences"
                animationType="chars"
                stagger={0.05}
                className="text-dark-font text-[2.5rem] leading-[1.1] md:text-5xl font-medium tracking-tight"
              />
              <div className="whitespace-nowrap hidden md:block">
                <WordShiftButton text="view all platforms" href="/work" />
              </div>
            </div>
          </div>

          {homeProjects.map((project, idx) => (
            <div
              key={project.slug || idx}
              className="js-work-card relative flex w-[calc(100%-3rem)] md:w-[50%] md:max-w-[50cqw] shrink-0 min-w-0 h-auto py-0 md:h-full items-center pointer-events-none md:bg-[linear-gradient(0deg,#D2D2D2_0%,#FFFFFF_100%)]"
            >
              <div
                className="js-card-line hidden md:block absolute left-0 top-1/2 -translate-y-1/2 h-dvh w-px bg-grey-line/15 origin-top"
                style={{ transform: "scaleY(0)" }}
              />
              <div
                className="js-card-line-horizontal block md:hidden absolute left-0 bottom-0 w-full h-px bg-grey-line/15 origin-left"
                style={{ transform: "scaleX(0)" }}
              />
              <div className="js-work-card-inner w-full will-change-transform px-0 md:px-20">
                <WorkCard
                  ref={(el) => {
                    cardHandlesRef.current[idx] = el;
                  }}
                  item={project}
                />
              </div>
            </div>
          ))}

          <div
            ref={endPanelRef}
            className="js-work-card relative flex w-[calc(100%-3rem)] md:w-[50%] md:max-w-[50cqw] shrink-0 min-w-0 h-auto md:h-full items-center pointer-events-none md:min-h-dvh py-40 md:py-16 md:bg-[linear-gradient(0deg,#D2D2D2_0%,#FFFFFF_100%)]"
          >
            <div
              className="js-card-line hidden md:block absolute left-0 top-1/2 -translate-y-1/2 h-dvh w-px bg-grey-line/15 origin-top"
              style={{ transform: "scaleY(0)" }}
            />
            <div className="js-work-card-inner w-full will-change-transform px-0 md:px-10 lg:px-16 xl:px-20">
              <div className="relative flex flex-col items-center justify-center w-full pointer-events-auto">
                <div className="group flex flex-col items-center justify-center gap-10 text-center w-full h-full">
                  <h3 className="text-dark-font transition-transform duration-700 max-w-100 lg:max-w-116">
                    Explore all six WaltX Limited platforms built for UAE leisure
                    discovery and booking.
                  </h3>
                  <div className="relative inline-flex items-center gap-4 transition-transform duration-700 mt-2">
                    <WordShiftButton text="view all platforms" href="/work" />
                  </div>
                </div>
              </div>
            </div>

            <div className="absolute right-0 top-0 bottom-0 h-dvh w-px pointer-events-none z-20 hidden md:block">
              <div
                ref={progressLineRef}
                className="absolute top-0 left-0 h-full w-full bg-grey-line/15"
              />
              <svg
                ref={plusIconRef}
                width="13"
                height="13"
                viewBox="0 0 13 13"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="absolute left-0 top-1/2 overflow-visible z-[30] svg-plus-icon"
                aria-hidden="true"
              >
                <line x1="6.5" y1="0" x2="6.5" y2="13" strokeWidth="1" stroke="#2F323B" />
                <line x1="0" y1="6.5" x2="13" y2="6.5" strokeWidth="1" stroke="#2F323B" />
              </svg>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default WorkSection;
