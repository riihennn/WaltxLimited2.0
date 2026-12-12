import type { Metadata } from "next";
import AboutHero from "@/components/about/AboutHero";
import AboutQuote from "@/components/about/AboutQuote";
import AboutTestimonials from "@/components/about/AboutTestimonials";
import AwardsSection from "@/components/about/AwardsSection";
import BrandShowcaseSection from "@/components/about/BrandShowcaseSection";
import CultureSection from "@/components/about/CultureSection";
import FounderSection from "@/components/about/FounderSection";
import OurValues from "@/components/about/OurValues";
import TrionnGallery from "@/components/about/TrionnGallery";
import WeNotForSection from "@/components/about/WeNotForSection";
import HowWorkSection from "@/components/common/HowWorkSection";

export const metadata: Metadata = {
  title: "About WaltX Limited | AI-Native Discovery & Booking for UAE Leisure",
  description:
    "WaltX Limited is a product-focused technology company in Masdar City, Abu Dhabi, UAE (Licence MC 14979) building AI-native discovery and booking platforms for UAE leisure.",
};

export default function AboutPage() {
  return (
    <main>
      <AboutHero />
      <AboutQuote />
      <OurValues />
      <HowWorkSection stripeCount={0} entranceScrollVh={150} />
      <FounderSection />
      <CultureSection />
      <WeNotForSection />
      <AwardsSection />
      <BrandShowcaseSection />
      <AboutTestimonials showBottomLine />
      <TrionnGallery />
    </main>
  );
}
