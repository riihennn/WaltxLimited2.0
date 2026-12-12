import type { Metadata } from "next";
import ServicesOrbitHero from "@/components/services/ServicesOrbitHero";
import ServicesListSection from "@/components/services/ServicesListSection";
import TechStackSection from "@/components/services/TechStackSection";
import HowWorkSection from "@/components/common/HowWorkSection";

export const metadata: Metadata = {
  title: "Capabilities & Technology | WaltX Limited — UAE Leisure Platforms",
  description:
    "Explore the AI-native discovery, booking flows, and web portal engineering powering WaltX Limited’s six UAE leisure platforms from Masdar City, Abu Dhabi.",
};

export default function ServicesPage() {
  return (
    <>
      <ServicesOrbitHero />
      <ServicesListSection />
      <TechStackSection />
      <HowWorkSection theme="light" stripeCount={5} stripeColor="#040508" entranceScrollVh={50} />
    </>
  );
}
