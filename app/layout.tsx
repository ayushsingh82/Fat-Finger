import type { Metadata } from "next";
import { Geist_Mono } from "next/font/google";
import "./globals.css";
import { Band } from "@/components/band";

const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Fat-Finger: catch pricing mistakes before they close", template: "%s - Fat-Finger" },
  description: "Scans shelf prices for fat-finger errors, pays miners to verify price and stock, and only then decides.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={geistMono.variable}>
      <body>
        <Band />
        {children}
      </body>
    </html>
  );
}
