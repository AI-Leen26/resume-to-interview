import type { Metadata, Viewport } from "next";
import { market } from "@/lib/config/market";
import "./globals.css";

export const metadata: Metadata = {
  title: "Resume to Interview | AG Hackathon",
  description: "Turn your track record into your next executive role.",
  robots: { index: false, follow: false, nocache: true },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0c1514" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang={market.locale}><body>{children}</body></html>;
}
