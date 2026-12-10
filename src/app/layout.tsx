import type { Metadata } from "next";
import { Cormorant_Garamond, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const displaySerif = Cormorant_Garamond({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["500", "600"],
});

const uiSans = Plus_Jakarta_Sans({
  variable: "--font-ui",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Atelier Forma — 3D Furniture Studio",
  description:
    "Interactive 3D architectural furniture viewer for inspecting handcrafted sofas and dining tables in real time.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${displaySerif.variable} ${uiSans.variable} h-full antialiased`}
    >
      <body className="h-full overflow-hidden bg-[#D8D2C8] font-sans text-stone-900 selection:bg-stone-900 selection:text-stone-50">
        {children}
      </body>
    </html>
  );
}
