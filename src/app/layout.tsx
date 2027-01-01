import type { Metadata, Viewport } from "next";
import { Inter, Ropa_Sans } from "next/font/google";
import "./globals.css";

const inter = Inter({
  weight: ["400", "500", "600", "700"],
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const ropaSans = Ropa_Sans({
  weight: ["400"],
  subsets: ["latin"],
  variable: "--font-ropa-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "AIFM Student Stories | Share Your AI Filmmaking Journey",
    template: "%s | AIFM Student Stories",
  },
  description:
    "AIFM Student Stories — Share your AI filmmaking learning experience with AIFM.",
  keywords: ["AIFM", "AI Filmmaking", "Student Stories", "Video Testimonials"],
  authors: [{ name: "AIFM" }],
  openGraph: {
    title: "AIFM Student Stories",
    description: "Every Creator Has A Story.",
    type: "website",
    siteName: "AIFM Student Stories",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#FFFFFF",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${ropaSans.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-white text-[#172033] selection:bg-[#EAF0FF] selection:text-[#172033]">
        {children}
      </body>
    </html>
  );
}
