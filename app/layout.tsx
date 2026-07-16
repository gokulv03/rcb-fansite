import type { Metadata } from "next";
import { Playfair_Display, Inter, Space_Mono } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";
import SmoothScroll from "@/components/SmoothScroll";
import BallScrollbar from "@/components/BallScrollbar";

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
  weight: ["400", "700", "900"],
  style: ["normal", "italic"],
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  weight: ["300", "400", "500", "600"],
  display: "swap",
});

// Jedar — custom display face for the hero title.
const jedar = localFont({
  src: "./fonts/Jedar.ttf",
  variable: "--font-display",
  display: "swap",
});

// Space Mono — chapter markers, labels, and archive chrome.
const spaceMono = Space_Mono({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Ee Sala Cup Namde - Royal Challengers Bangalore",
  description: "This year the cup is ours. Royal Challengers Bangalore fan site.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${playfair.variable} ${inter.variable} ${jedar.variable} ${spaceMono.variable} antialiased`}>
        <SmoothScroll />
        <BallScrollbar />
        {children}
      </body>
    </html>
  );
}
