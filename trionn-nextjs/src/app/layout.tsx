import type { Metadata, Viewport } from "next";
import "./globals.css";
import { SiteSoundProvider } from "@/context/SiteSoundContext";
import { TransitionProvider } from "@/context/TransitionContext";
import { ContactPopupProvider } from "@/context/ContactPopupContext";
import PreloaderOverlay from "@/components/layout/PreloaderOverlay";
import PageTransitionOverlay from "@/components/layout/PageTransitionOverlay";
import Header from "@/components/layout/Header";
import ContentGate from "@/components/layout/ContentGate";
import SmoothScroll from "@/components/layout/SmoothScroll";
import Footer from "@/components/layout/Footer";
import ContactPopup from "@/components/layout/ContactPopup";

export const metadata: Metadata = {
  title: "WaltX Limited | AI-Native Discovery and Booking for UAE Leisure",
  description:
    "WaltX Limited builds and operates digital platforms that help people discover and book leisure experiences across the UAE. Based in Masdar City, Abu Dhabi (Licence MC 14979).",
  icons: {
    icon: [
      { url: "/waltx-favicon-circle.png", sizes: "32x32", type: "image/png" },
      { url: "/waltx-favicon-circle.png", sizes: "192x192", type: "image/png" },
      { url: "/waltx-favicon-circle.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      {
        url: "/waltx-favicon-circle.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  },
};

export const viewport: Viewport = {
  themeColor: "#040508",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning>
        <SiteSoundProvider>
          <TransitionProvider>
            <ContactPopupProvider>
              <PreloaderOverlay />
              <PageTransitionOverlay />
              <Header data={{ logo: "/waltx-logo-white.png" }} />
              <ContentGate>
                <main className="relative z-1 overflow-x-clip">
                  <SmoothScroll>{children}</SmoothScroll>
                </main>
              </ContentGate>
              <Footer />
              <ContactPopup />
            </ContactPopupProvider>
          </TransitionProvider>
        </SiteSoundProvider>
      </body>
    </html>
  );
}
