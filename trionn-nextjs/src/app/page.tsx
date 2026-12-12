import type { Metadata } from "next";
import AboutTestimonials from "@/components/about/AboutTestimonials";
import DribbleSection from "@/components/home/DribbleSection";
import HeroAboutSection from "@/components/home/HeroAboutSection";
import KeyFactsSection from "@/components/home/KeyFactsSection";
import TrionnSymbolAnimation from "@/components/home/TrionnSymbolAnimation";
import VisionSection from "@/components/home/VisionSection";
import WorkServicesSequence from "@/components/home/WorkServicesSequence";

export const metadata: Metadata = {
  title: "WaltX Limited | AI-Native Discovery and Booking for UAE Leisure",
  description:
    "WaltX Limited builds and operates digital platforms that help people discover and book leisure experiences across the UAE. Based in Masdar City, Abu Dhabi (Licence MC 14979).",
};

export default function HomePage() {
  return (
    <main>
      <div
        id="hero-section"
        className="bg-[#0C0C0C] overflow-hidden relative hero-section"
      >
        <TrionnSymbolAnimation
          vibrateElementIds={[
            "nav",
            "s1-headline",
            "s1-sub",
            "s1-scroll",
            "s1-stats",
            "s1-box",
            "s1-cta",
          ]}
        />
        <HeroAboutSection />
        <VisionSection />
      </div>
      <KeyFactsSection />
      <WorkServicesSequence />
      <AboutTestimonials showBottomLine />
      <DribbleSection />
    </main>
  );
}
