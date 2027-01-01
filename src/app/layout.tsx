import type { Metadata, Viewport } from "next";
import { Roboto, Ropa_Sans } from "next/font/google";
import "./globals.css";

const roboto = Roboto({
  weight: ["300", "400", "500", "700"],
  subsets: ["latin"],
  variable: "--font-roboto",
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
    "AIFM Student Stories — Your Imagination. Your Film. Your Story. Submit your AI filmmaking learning experience with AIFM.",
  keywords: ["AIFM", "AI Filmmaking", "Student Stories", "Video Testimonials"],
  authors: [{ name: "AIFM" }],
  openGraph: {
    title: "AIFM Student Stories",
    description: "YOUR IMAGINATION. YOUR FILM. YOUR STORY.",
    type: "website",
    siteName: "AIFM Student Stories",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#08090D",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${roboto.variable} ${ropaSans.variable} dark h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#08090D] text-white selection:bg-[#3B82F6]/30 selection:text-white">
        {children}
      </body>
    </html>
  );
}
