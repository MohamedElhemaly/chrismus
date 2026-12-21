import type { Metadata, Viewport } from "next";
import { Cairo, Playfair_Display, Marhey } from "next/font/google";
import "./globals.css";

const cairo = Cairo({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-cairo",
  display: "swap",
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-playfair",
  display: "swap",
});

const marhey = Marhey({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600"],
  variable: "--font-marhey",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Happy New Year 2027 — Our Little Story",
  description: "A festive New Year & Christmas interactive romantic gift keepsake.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#3d0606",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ar"
      dir="ltr"
      className={`${cairo.variable} ${playfair.variable} ${marhey.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[#1f0202] text-[#fff6ea] font-sans overflow-x-hidden selection:bg-[#d9a85b]/40 selection:text-white">
        {children}
      </body>
    </html>
  );
}
