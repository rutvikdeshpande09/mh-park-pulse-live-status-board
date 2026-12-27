import type { Metadata, Viewport } from "next";
import { Overpass } from "next/font/google";
import "./globals.css";

// Overpass descends from Highway Gothic, the US road-sign alphabet.
const overpass = Overpass({ variable: "--font-overpass", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "MH Park Pulse",
  description:
    "Live, neighbor-reported status of parks, courts, picnic pavilions and the splash pad in Mountain House, CA.",
};

export const viewport: Viewport = { themeColor: "#5a3216", viewportFit: "cover" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${overpass.variable} antialiased`}>
      <body className="bg-slate-300 font-sans text-slate-950">{children}</body>
    </html>
  );
}
