import type { Metadata } from "next";
import { Doto, Geist_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { Band, Footer } from "@/components/band";

const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const doto = Doto({ variable: "--font-doto", subsets: ["latin"], weight: ["400", "700", "900"] });
const sans = Plus_Jakarta_Sans({ variable: "--font-sans", subsets: ["latin"], weight: ["400", "500", "600", "700", "800"] });

export const metadata: Metadata = {
  title: { default: "Fat-Finger: catch pricing mistakes before they close", template: "%s - Fat-Finger" },
  description: "Scans shelf prices for fat-finger errors, pays miners to verify price and stock, and only then decides.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistMono.variable} ${sans.variable} ${doto.variable}`}>
      <body>
        <Band />
        {children}
        <Footer />
      </body>
    </html>
  );
}
