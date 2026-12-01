import type { Metadata, Viewport } from "next";
import { Commissioner, Cormorant_Garamond } from "next/font/google";
import { Suspense } from "react";
import { StoreProvider } from "@/lib/store";
import { Header } from "@/components/Header";
import { BagDrawer } from "@/components/BagDrawer";
import { Footer } from "@/components/Footer";
import { Reveal } from "@/components/Reveal";
import { site } from "@/lib/site";
import "./globals.css";

// onebyone.ua is set in TT Norms Pro (a paid TypeType font). Commissioner is its closest free twin with
// Cyrillic: same geometric grotesk construction and widths. Licensed TT Norms Pro can replace it later.
const sans = Commissioner({ subsets: ["latin", "cyrillic"], weight: ["300", "400", "500", "600", "700"], variable: "--font-sans", display: "swap" });
// the FURS_UA logo on the brand's bags is a classic roman — Cormorant Garamond is used for the wordmark only
const roman = Cormorant_Garamond({ subsets: ["latin", "cyrillic"], weight: ["400", "500"], variable: "--font-roman", display: "swap" });

const description =
  "FURS_UA — luxury fur atelier, est. 2007. Шуби з натурального соболя, куниці, норки, рисі, шиншили та чорнобурки, індивідуальний пошив. Шоуруми в Харкові та Києві, примірка в усіх містах України, розстрочка, оплата криптовалютою, доставка по всьому світу.";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: "FURS_UA — шуби з натурального хутра · Харків, Київ", template: "%s — FURS_UA" },
  description,
  openGraph: { title: "FURS_UA — luxury fur atelier", description, locale: "uk_UA", type: "website" },
  robots: process.env.NEXT_PUBLIC_ALLOW_INDEXING === "true" ? undefined : { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#ffffff", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="uk" className={`${sans.variable} ${roman.variable}`}>
      <body>
        <StoreProvider>
          <a href="#main" className="skip">
            До змісту
          </a>
          <Header />
          <main id="main">{children}</main>
          <Footer />
          <BagDrawer />
          <Suspense>
            <Reveal />
          </Suspense>
        </StoreProvider>
      </body>
    </html>
  );
}
