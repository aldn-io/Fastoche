import type { Metadata, Viewport } from "next";
import { Bagel_Fat_One, DM_Sans } from "next/font/google";
import Script from "next/script";
import { NIGHT } from "@/game/rules";
import "./globals.css";
import { COPY } from "@/i18n";

const display = Bagel_Fat_One({ variable: "--font-display", weight: "400", subsets: ["latin"] });
const body = DM_Sans({ variable: "--font-body", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Fastoche",
  description: COPY.fr.home.description,
  appleWebApp: { title: "Fastoche" },
};

export const viewport: Viewport = { themeColor: NIGHT };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className={`${display.variable} ${body.variable}`}>
      <body>
        {children}
        {/* Visits, in Umami. Only on the real site, and without what follows ? or # in addresses. */}
        <Script
          src="https://stats.aldn.io/script.js"
          data-website-id="74598305-3a21-46ac-b19d-d0719c283c55"
          data-domains="fastoche.aldn.io"
          data-exclude-search="true"
          data-exclude-hash="true"
        />
      </body>
    </html>
  );
}
