"use client";

import { useRef, useState } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import BlurTextReveal from "@/components/common/BlurTextReveal";
import FadeInOnScroll from "@/components/common/FadeInOnScroll";
import HoverBlur from "@/components/common/HoverBlur";
import LinePlusBlock from "@/components/common/LinePlusBlock";
import TransitionLink from "@/components/common/TransitionLink";
import WordShiftButton from "@/components/common/WordShiftButton";
import type { ProjectItem } from "@/data/siteData";
import { useTransitionReady } from "@/lib/transitionEvents";

gsap.registerPlugin(ScrollTrigger);

function CaseStudyTabs({
  tabs,
  className = "",
  activeTabId,
  onTabChange,
}: {
  tabs: ProjectItem["tabs"];
  className?: string;
  activeTabId: string;
  onTabChange: (id: string) => void;
}) {
  return (
    <div className={className}>
      <div className="flex gap-5 lg:gap-8 pb-4 lg:mb-2">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => onTabChange(tab.id)}
            className={`pb-2 title link cursor-pointer transition-all ${
              activeTabId === tab.id ? "opacity-100 active" : "opacity-40 hover:opacity-100"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <div className="grid">
        {tabs.map((tab) => (
          <div
            key={tab.id}
            className={`col-start-1 row-start-1 transition-all duration-500 ${
              activeTabId === tab.id
                ? "opacity-100 visible"
                : "opacity-0 invisible pointer-events-none"
            }`}
          >
            <div
              className="small tab-content"
              dangerouslySetInnerHTML={{
                __html: Array.isArray(tab.content)
                  ? tab.content.join("")
                  : tab.content,
              }}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

export interface WorkDetailClientProps {
  project: ProjectItem;
  prevProject: ProjectItem | null;
  nextProject: ProjectItem | null;
}

export function WorkDetailClient({
  project,
  prevProject,
  nextProject,
}: WorkDetailClientProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const leftColRef = useRef<HTMLDivElement>(null);
  const rightColRef = useRef<HTMLDivElement>(null);
  const [activeTabId, setActiveTabId] = useState(project.tabs?.[0]?.id || "");
  const transitionReady = useTransitionReady();

  useGSAP(
    () => {
      if (!transitionReady) return;
      const mm = gsap.matchMedia();
      mm.add("(min-width: 1024px)", () => {
        ScrollTrigger.create({
          trigger: sectionRef.current,
          start: "top top",
          end: "bottom bottom",
          pin: leftColRef.current,
          pinSpacing: false,
          anticipatePin: 1,
        });

        if (project.tabs && project.tabs.length > 0) {
          project.tabs.forEach((tab, idx) => {
            ScrollTrigger.create({
              trigger: rightColRef.current,
              start: () =>
                `top+=${(idx * (rightColRef.current?.offsetHeight || 0)) / project.tabs.length} top`,
              end: () =>
                `top+=${((idx + 1) * (rightColRef.current?.offsetHeight || 0)) / project.tabs.length} top`,
              onToggle: (self) => {
                if (self.isActive) setActiveTabId(tab.id);
              },
            });
          });
        }
      });

      gsap.fromTo(
        rightColRef.current,
        { opacity: 0, y: 20 },
        { opacity: 1, y: 0, duration: 0.8, ease: "power2.out", delay: 0.6 }
      );

      return () => mm.revert();
    },
    { scope: sectionRef, dependencies: [project.tabs, transitionReady] }
  );

  return (
    <section
      ref={sectionRef}
      className="relative w-full bg-[#171717] z-3 overflow-hidden text-light-font"
    >
      <div className="tr__container grid grid-cols-12 gap-6 relative">
        <div className="grid grid-cols-12 gap-10 col-span-12">
          <div
            ref={leftColRef}
            className="col-span-12 lg:col-span-5 xl:col-span-4 pt-30 lg:pt-37.5 pb-10 lg:pb-44 flex flex-col justify-between gap-16 lg:gap-10 min-h-auto lg:min-h-dvh lg:max-h-dvh left-block project-detail-content"
          >
            <div className="title-block flex flex-col relative">
              <div className="absolute left-0 top-0 -translate-y-full w-full lg:px-0 z-2">
                <div className="flex justify-between">
                  <TransitionLink
                    className="navigation-link title block text-light-font mb-4"
                    href="/work"
                    transitionLabel="Platforms"
                  >
                    <HoverBlur>Back to platforms</HoverBlur>
                  </TransitionLink>
                </div>
              </div>

              <LinePlusBlock lineClass="bg-cream-line/20" plusClass="hidden" />

              <div className="flex flex-row justify-between mt-6 lg:mt-10 mb-4 gap-2">
                <BlurTextReveal
                  as="h1"
                  html={project.title}
                  animationType="chars"
                  stagger={0.05}
                  className="text-4xl! leading-none! -tracking-[0.04em]!"
                />
              </div>

              <FadeInOnScroll delay={0.3}>
                <p
                  className="small text-light-font/60 lg:max-w-84 4xl:max-w-75"
                  dangerouslySetInnerHTML={{
                    __html: Array.isArray(project.subTitle)
                      ? project.subTitle.join("")
                      : project.subTitle,
                  }}
                />
              </FadeInOnScroll>

              <FadeInOnScroll delay={0.5}>
                <ul className="mt-6 lg:mt-10">
                  {project.category.map((cat, idx) => (
                    <li key={idx}>{cat}</li>
                  ))}
                </ul>
              </FadeInOnScroll>
            </div>

            {project.tabs && (
              <FadeInOnScroll delay={0.7}>
                <CaseStudyTabs
                  tabs={project.tabs}
                  activeTabId={activeTabId}
                  onTabChange={setActiveTabId}
                  className="lg:max-w-148 4xl:max-w-135"
                />
              </FadeInOnScroll>
            )}

            <div>
              {project.buttonUrl && (
                <FadeInOnScroll delay={1}>
                  <WordShiftButton
                    target="_blank"
                    text={project.buttonText || "View live"}
                    href={project.buttonUrl}
                    styleVars={{ buttonWrapperColor: "#D8D8D8" }}
                  />
                </FadeInOnScroll>
              )}
            </div>

            <div className="fixed lg:absolute left-0 max-lg:bottom-16 lg:bottom-16 w-full px-6 md:px-10 lg:px-0 z-2 project-navigation border-t-cream-line/20 lg:border-t lg:pt-4">
              <div className="flex justify-between">
                {prevProject ? (
                  <TransitionLink
                    className="navigation-link title block text-light-font"
                    href={`/work/${prevProject.slug}`}
                    transitionLabel={prevProject.title}
                  >
                    <HoverBlur>Previous</HoverBlur>
                  </TransitionLink>
                ) : (
                  <TransitionLink
                    className="navigation-link title block text-light-font"
                    href="/work"
                    transitionLabel="Platforms"
                  >
                    <HoverBlur>Back to platforms</HoverBlur>
                  </TransitionLink>
                )}

                {nextProject && (
                  <TransitionLink
                    className="navigation-link title block text-light-font ml-auto"
                    href={`/work/${nextProject.slug}`}
                    transitionLabel={nextProject.title}
                  >
                    <HoverBlur>Next</HoverBlur>
                  </TransitionLink>
                )}
              </div>
            </div>
          </div>

          <div
            ref={rightColRef}
            className="col-span-12 lg:col-span-7 xl:col-span-8 pt-0 lg:pt-37.5 pb-20 lg:pb-25 grid grid-cols-2 gap-6 right-block"
            style={{ opacity: 0 }}
          >
            {project.content.map((block, idx) => (
              <div
                key={idx}
                className={
                  block.layout === "single" ? "col-span-2" : "col-span-2 sm:col-span-1"
                }
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={block.image}
                  alt={`${project.title} - ${idx}`}
                  className="w-full h-auto object-cover rounded-lg"
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export default WorkDetailClient;
