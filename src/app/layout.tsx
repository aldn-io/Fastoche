import type { Metadata, Viewport } from "next";
import { Bagel_Fat_One, DM_Sans } from "next/font/google";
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
      <body>{children}</body>
    </html>
  );
}
