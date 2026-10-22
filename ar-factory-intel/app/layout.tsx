import type { Metadata, Viewport } from "next";
import { Barlow, Barlow_Semi_Condensed } from "next/font/google";
import "./globals.css";

// Barlow comes from highway and plate lettering: the voice of an engraved rating plate.
const plate = Barlow({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-plate" });
const stamp = Barlow_Semi_Condensed({ subsets: ["latin"], weight: ["500", "600", "700"], variable: "--font-stamp" });

export const metadata: Metadata = {
  title: { default: "ForgeSight · Plant 04", template: "%s · ForgeSight" },
  description: "Scan a machine's asset tag with your phone to see its live 3D twin, health and failure risk.",
  icons: { icon: "/favicon.svg" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#3a3e3d",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" className={`${plate.variable} ${stamp.variable}`}>
      <body>{children}</body>
    </html>
  );
}
