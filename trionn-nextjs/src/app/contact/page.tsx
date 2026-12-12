import type { Metadata } from "next";
import Link from "next/link";
import ContactBanner from "@/components/contact/ContactBanner";
import ContactFormsSection from "@/components/contact/ContactFormsSection";
import Accordion, { type AccordionItem } from "@/components/contact/Accordion";
import BlurTextReveal from "@/components/common/BlurTextReveal";
import FadeInOnScroll from "@/components/common/FadeInOnScroll";
import HoverBlur from "@/components/common/HoverBlur";
import LinePlusBlock from "@/components/common/LinePlusBlock";

export const metadata: Metadata = {
  title: "Contact WaltX Limited | Masdar City, Abu Dhabi, UAE",
  description:
    "Contact WaltX Limited (operations@waltx.ae) in Masdar City, Abu Dhabi, UAE — Licence No. MC 14979.",
};

const CONTACT_FAQ_ITEMS: AccordionItem[] = [
  {
    title: "What does WaltX Limited build and operate?",
    content:
      "WaltX Limited builds and operates digital platforms that help people discover and book leisure experiences across the UAE.",
  },
  {
    title: "Which platforms are part of the WaltX portfolio?",
    content:
      "Our platforms include Yacht Guide UAE, Dubai Brunches, Rave Dubai, Habibi Guide, Abu Dhabi Nightlife, and Dubai VIP Booking.",
  },
  {
    title: "Where is WaltX Limited registered?",
    content:
      "WaltX Limited is registered in Masdar City Free Zone, Abu Dhabi, United Arab Emirates (FD - First Floor, Incubator Building), Licence No. MC 14979.",
  },
  {
    title: "How can we contact WaltX Limited?",
    content:
      "You can reach our operations team at operations@waltx.ae or submit an enquiry using the contact form above.",
  },
  {
    title: "What are WaltX Limited’s licensed activities?",
    content:
      "Our licensed activities span IT Services (Web Portals), E-Commerce (Online), and Advertising & Communication Agency.",
  },
];

export default function ContactPage() {
  return (
    <>
      <ContactBanner />
      <ContactFormsSection />
      <section className="py-20 lg:py-37.5 relative bg-[linear-gradient(0deg,#C3C3C3_0%,#FFFFFF_100%)] text-dark-font">
        <div className="grid grid-cols-12 tr__container w-full relative z-10">
          <div className="col-span-12 md:col-span-10 grid grid-cols-10 gap-y-20 md:gap-6 w-full md:col-start-2">
            <div className="col-span-12 md:col-span-5 flex flex-col gap-6 lg:gap-10">
              <BlurTextReveal as="h2" text="Location" />
              <FadeInOnScroll>
                <p className="small">
                  WaltX Limited <br />
                  FD - First Floor, Incubator Building <br />
                  Masdar City, Abu Dhabi <br />
                  United Arab Emirates · Licence MC 14979
                </p>
              </FadeInOnScroll>
            </div>

            <div className="col-span-12 md:col-span-5 flex flex-col gap-6 lg:gap-10">
              <BlurTextReveal as="h2" text="Join us" />
              <div className="grid grid-cols-12 gap-10">
                <div className="col-span-12 sm:col-span-6 flex flex-col gap-2">
                  <p className="small sm:max-w-85 4xl:max-w-75">
                    WaltX Limited is a product-focused technology company building
                    platforms for UAE leisure.
                  </p>
                  <p className="small sm:max-w-85 4xl:max-w-75">
                    Reach our operations team in Masdar City, Abu Dhabi.
                  </p>
                </div>
                <div className="col-span-12 sm:col-span-6 flex flex-col gap-2 sm:items-end">
                  <div className="flex flex-col items-start gap-2">
                    <Link className="h3 mb-2" href="mailto:operations@waltx.ae">
                      <HoverBlur>operations@waltx.ae</HoverBlur>
                    </Link>
                    <p className="small text-dark-font/60">
                      Or, reach out via the contact form.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <LinePlusBlock
            customClass="col-span-12 md:col-span-10 mt-20 lg:mt-25 mb-20 lg:mb-37.5 md:col-start-2"
            lineClass="bg-grey-line/15 left-1/2! -translate-x-1/2"
            plusClass="col-span-12 mx-auto"
            iconColor="#272727"
          />
        </div>

        <div className="tr__container grid grid-cols-12 gap-6">
          <div className="col-span-12 md:col-span-6 lg:col-span-4 lg:col-start-2 flex flex-col gap-4 md:gap-10">
            <BlurTextReveal as="h2" text="Questions" />
            <FadeInOnScroll>
              <p className="small">
                Common things people <br />
                ask before we begin.
              </p>
            </FadeInOnScroll>
          </div>
          <div className="col-span-12 md:col-span-6 lg:col-span-5 md:col-start-7 lg:col-start-7">
            <Accordion items={CONTACT_FAQ_ITEMS} />
          </div>
        </div>
      </section>
    </>
  );
}
