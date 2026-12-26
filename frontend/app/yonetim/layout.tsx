import type { ReactNode } from "react";
import { Fraunces, Inter } from "next/font/google";
import "../../src/styles/tokens.css";

// latin-ext carries the Turkish letters (ı, ş, ğ).
const fraunces = Fraunces({
  subsets: ["latin", "latin-ext"],
  variable: "--font-display",
});
const inter = Inter({
  subsets: ["latin", "latin-ext"],
  variable: "--font-body",
});

// The design system and the fonts of the shop, without its header
export default function AdminLayout({ children }: { children: ReactNode }) {
  return <div className={`design-system ${fraunces.variable} ${inter.variable}`}>{children}</div>;
}
